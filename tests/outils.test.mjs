import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RACINE, generation, lignee, enfant, canonique, annee, brancheFermee, rupture, places, gains } from '../outils/arbre.mjs';
import { datesCourtes, decoupe, deLieu, lieux, metier } from '../outils/pages.mjs';

// Les outils tournent dans ce processus, sans en lancer d'autres : sur certains postes d'entreprise,
// le lanceur `node --test` suivi d'une rafale de `node` enfants est pris pour un malware par l'antivirus.
let tour = 0;
const outil = async (nom, ...args) => {
  const { argv, exit } = process, log = console.log, err = console.error, sortie = [];
  process.argv = [argv[0], path.join(RACINE, 'outils', nom), ...args];
  console.log = console.error = (...m) => sortie.push(m.join(' '));
  let code = 0;
  process.exit = c => { code = c ?? 0; throw Object.assign(new Error('exit'), { sortie: true }); };
  try {
    await import(pathToFileURL(path.join(RACINE, 'outils', nom)).href + '?tour=' + ++tour);
  } catch (e) {
    if (!e.sortie) throw e;
  } finally {
    Object.assign(process, { argv, exit });
    console.log = log; console.error = err;
  }
  if (code) throw new Error(`${nom} sortie ${code} : ${sortie.join('\n')}`);
  return sortie.join('\n') + '\n';
};
const copieExemple = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'genealogic-'));
  fs.cpSync(path.join(RACINE, 'exemple'), d, { recursive: true });
  return d;
};

test('numérotation Sosa', () => {
  assert.equal(generation(1), 1);
  assert.equal(generation(7), 3);
  assert.equal(generation(8), 4);
  assert.deepEqual([4, 9, 21, 46, 95].map(lignee), [4, 4, 5, 5, 5]);
  assert.equal(lignee(3), null);
  assert.equal(enfant(13), 6);
});

test('implexes : le Sosa en double et ses ascendants renvoient au couple canonique', () => {
  const arbre = { implexes: { 204: 200 } };
  assert.equal(canonique(arbre, 204), 200);
  assert.equal(canonique(arbre, 205), 201);
  assert.equal(canonique(arbre, 409), 401);
  assert.equal(canonique(arbre, 1000), 1000);
});

test('années et bornes', () => {
  assert.deepEqual(annee('17/03/1751'), { annee: 1751, approx: false, borne: false });
  assert.equal(annee('v. 1730').approx, true);
  assert.equal(annee('av. 1805').borne, true);
  assert.equal(annee(''), null);
});

test('branche fermée par un père inconnu', () => {
  const arbre = { personnes: { 13: { nom: 'x', pere_inconnu: true } } };
  assert.equal(brancheFermee(arbre, 26), true);
  assert.equal(brancheFermee(arbre, 53), true);
  assert.equal(brancheFermee(arbre, 27), false);
});

test('chaîne de preuve : le lien faible le plus proche de la personne de départ la casse', () => {
  const arbre = { personnes: { 1: { niveau: 'fam' }, 2: { niveau: 'fam' }, 4: { niveau: 'ama' }, 8: { niveau: 'sur' }, 9: { niveau: 'sur' }, 3: { niveau: 'sur' }, 6: { niveau: 'sur' }, 7: { niveau: 'sur' } } };
  assert.equal(rupture(arbre, 6), null);
  assert.equal(rupture(arbre, 4), 4);
  assert.equal(rupture(arbre, 8), 4, 'un acte lu plus haut ne répare pas le lien du dessous');
  assert.equal(rupture(arbre, 14), 14, 'une case vide casse la chaîne');
});

test('gain d\'un lien faible : les ancêtres qu\'il relierait seul, implexes compris', () => {
  const sur = { niveau: 'sur' }, arbre = { implexes: { 14: 8 }, personnes: { 1: { niveau: 'fam' }, 2: { niveau: 'fam' }, 3: { niveau: 'fam' },
    4: sur, 5: sur, 6: sur, 7: { niveau: 'ama' }, 8: sur, 9: sur, 16: sur, 17: { niveau: 'ama' } } };
  assert.deepEqual(places(arbre).filter(s => s > 9), [14, 15, 16, 17, 28, 29], 'le couple 8-9 et ses parents figurent aussi en 14-15');
  assert.deepEqual(gains(arbre), { 7: 4, 17: 1 }, '7, 14, 15 et 28 ; 29 a un second lien faible, 17 en 29');
});

test('valider : dates qui se contredisent et même personne à deux Sosa', async () => {
  const d = copieExemple(), f = path.join(d, 'arbre.json'), a = JSON.parse(fs.readFileSync(f, 'utf8'));
  a.personnes[17].deces = { date: '1890' };   // mère morte avant la naissance de son enfant (8, 1932)
  a.personnes[16].naissance = { date: '1900' }; a.personnes[16].mariage = { date: '1910' };
  a.personnes[18].naissance = { ...a.personnes[9].naissance }; a.personnes[18].nom = a.personnes[9].nom;
  fs.writeFileSync(f, JSON.stringify(a));
  const t = await outil('valider.mjs', '--donnees', d);
  assert.match(t, /17 .* : morte en 1890, avant la naissance de son enfant \(1932\)/);
  assert.match(t, /16 .* : marié à 10 ans/);
  assert.match(t, /9 et 18 .* : même nom et même naissance/);
  assert.match(t, /0 erreur/, 'des avertissements, pas des erreurs');
});

test('etat et trous : la chaîne de preuve et le gain de chaque lien faible', async () => {
  const e = await outil('etat.mjs', '--exemple');
  assert.match(e, /chaîne/);
  assert.match(e, /16 Pierre Martel \[ama\] : 5\n/);
  assert.match(await outil('trous.mjs', '--exemple'), /16 \(gén\. 5\) Pierre Martel \[ama\], relierait 5 ancêtres/);
});

test("l'exemple est valide", async () => {
  assert.match(await outil('valider.mjs', '--exemple'), /0 erreur/);
});

test('reporter : à blanc ne touche à rien, --appliquer écrit et sauvegarde', async () => {
  const d = copieExemple();
  const avant = fs.readFileSync(path.join(d, 'arbre.json'), 'utf8');
  const blanc = await outil('reporter.mjs', 'rapports/E1.md', '--donnees', d);
  assert.match(blanc, /niveau gardé « ama »/);
  assert.match(blanc, /37 \+ Rose Anquetil/);
  assert.equal(fs.readFileSync(path.join(d, 'arbre.json'), 'utf8'), avant);

  await outil('reporter.mjs', 'rapports/E1.md', '--donnees', d, '--appliquer');
  const a = JSON.parse(fs.readFileSync(path.join(d, 'arbre.json'), 'utf8')).personnes;
  assert.equal(a[16].niveau, 'ama', 'le niveau ne change pas sans --niveaux');
  assert.equal(a[16].mariage.lieu, 'Torigny-les-Villes');
  assert.ok(a[16].freres.includes('Jean Martel (1912)'));
  assert.equal(a[37].nom, 'Rose Anquetil');
  assert.equal(fs.readdirSync(path.join(d, 'sauvegardes')).length, 1);

  await outil('reporter.mjs', 'rapports/E1.md', '--donnees', d, '--appliquer', '--niveaux');
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'arbre.json'), 'utf8')).personnes[16].niveau, 'sur');
});

test('reporter : les capitales passent en casse ordinaire, apostrophes comprises', async () => {
  const d = copieExemple();
  fs.writeFileSync(path.join(d, 'rapports', 'C.md'), '```faits\n{"sosa": 37, "nom": "Anne GUIVARC\'H"}\n{"sosa": 75, "nom": "Jean L\'HÉRITIER"}\n```\n');
  const t = await outil('reporter.mjs', 'rapports/C.md', '--donnees', d);
  assert.match(t, /Anne Guivarc'h \[ded\]/);
  assert.match(t, /Jean L'Héritier/);
});

test('reporter : une personne vivante est ignorée', async () => {
  const d = copieExemple();
  fs.writeFileSync(path.join(d, 'rapports', 'V.md'), '```faits\n{"sosa": 4, "nom": "X", "metier": "y", "niveau": "sur"}\n```\n');
  assert.match(await outil('reporter.mjs', 'rapports/V.md', '--donnees', d), /personne vivante, ligne ignorée/);
});

test('demarrer crée un arbre et refuse d\'écraser', async () => {
  const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'genealogic-')), 'donnees');
  await outil('demarrer.mjs', 'Camille Exemple', '--donnees', d);
  const a = JSON.parse(fs.readFileSync(path.join(d, 'arbre.json'), 'utf8'));
  assert.equal(a.personnes[1].nom, 'Camille Exemple');
  assert.equal(a.personnes[1].vivant, true);
  for (const f of ['MISSIONS.md', 'METHODE.md', 'REGISTRES.md']) assert.ok(fs.existsSync(path.join(d, f)), f);
  await assert.rejects(() => outil('demarrer.mjs', 'Autre', '--donnees', d));
});

test('pages : noms, dates, lieux, métiers', () => {
  assert.deepEqual(decoupe('Marie Anne Le Goff'), { prenom: 'Marie Anne', premier: 'Marie', nom: 'Le Goff' });
  assert.deepEqual([deLieu('Le Molay-Littry'), deLieu('Arras'), deLieu('Caen')], ['du Molay-Littry', "d'Arras", 'de Caen']);
  const d = (p, reste = {}) => datesCourtes({ personnes: { 4: p, ...reste } }, 4);
  assert.equal(d({ naissance: { date: '17/03/1751' }, deces: { date: 'v. 1812' } }), '1751-v. 1812');
  assert.equal(d({ naissance: { date: '1756' }, deces: { date: 'av. 1805' } }), '1756 - ?', 'une borne n\'est pas un décès');
  assert.equal(d({}, { 5: { mariage: { date: '1782' } } }), '≈ 1782');
  assert.equal(d({ vivant: true, naissance: { date: '1956' } }), '1956');
  const l = lieux();
  assert.equal(l.trouver({ lieu: 'Saint Lo', dep: '50' }).nom, 'Saint Lo');
  assert.equal(l.trouver({ lieu: 'Paris 12e', dep: '75' }).xy.length, 2);
  assert.deepEqual(l.trouver({ lieu: 'Gand', pays: 'Belgique', coord: [3.72, 51.05] }).xy, [3.72, 51.05]);
  assert.equal(l.trouver({ lieu: 'Saint-Lô', dep: '14' }), null);
  assert.equal(l.absents.size, 1);
  assert.equal(metier({ metier: 'aubergiste' }).famille, 'Commerce et services');
  assert.equal(metier({ metier: 'fileuse' }).premier, 'fileur');
});

test('agents, skills et recettes : fiches complètes, sommaire à jour, fichiers cités présents', () => {
  const agents = fs.readdirSync(path.join(RACINE, '.claude', 'agents')), skills = fs.readdirSync(path.join(RACINE, '.claude', 'skills'));
  const recettes = fs.readdirSync(path.join(RACINE, 'archives'));
  const lus = [...agents.map(a => ['.claude/agents/' + a, a.replace('.md', '')]), ...skills.map(s => [`.claude/skills/${s}/SKILL.md`, s])];
  for (const [f, nom] of lus) {
    const t = fs.readFileSync(path.join(RACINE, f), 'utf8');
    assert.match(t, new RegExp(`^---\\r?\\nname: ${nom}\\r?\\ndescription: .+`), f);
  }
  const sommaire = fs.readFileSync(path.join(RACINE, 'archives', 'README.md'), 'utf8');
  for (const r of recettes.filter(r => r !== 'README.md')) assert.ok(sommaire.includes(`(${r})`), `${r} absent du sommaire`);
  for (const f of [...lus.map(([f]) => f), ...recettes.map(r => 'archives/' + r), 'README.md', 'CLAUDE.md', 'AGENTS.md', 'CONTRIBUER.md', 'REGLES.md', 'FORMAT.md']) {
    const t = fs.readFileSync(path.join(RACINE, f), 'utf8');
    for (const [, c] of t.matchAll(/\]\((?!https?:)([^)#]+)\)/g)) assert.ok(fs.existsSync(path.join(RACINE, path.dirname(f), c)), `${f} cite ${c}`);
    for (const [, c] of t.matchAll(/`((?:archives|outils|exemple|\.claude)\/[\w./-]+\.(?:md|mjs|json))`/g)) assert.ok(fs.existsSync(path.join(RACINE, c)), `${f} cite ${c}`);
  }
});

const donneesDe = page => JSON.parse(fs.readFileSync(page, 'utf8').match(/^const D = (\{.*\})(?:, P = D\.P)?;$/m)[1]);

test('site et affiche : un arbre d\'une seule personne donne la structure à compléter', async () => {
  const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'genealogic-')), 'donnees');
  await outil('demarrer.mjs', 'Camille Exemple', '--donnees', d);
  assert.match(await outil('site.mjs', '--donnees', d), /14 cases à compléter/);
  const s = donneesDe(path.join(d, 'site', 'index.html'));
  assert.equal(s.P[2].nom, 'Père de Camille');
  assert.equal(Object.values(s.P).filter(p => p.vide).length, 14);
  assert.match(await outil('affiche.mjs', '--donnees', d), /254 cases vides sur 254/);
});

test('site et affiche : la famille fictive, branche fermée, personnes vivantes, texte piégé', async () => {
  const d = copieExemple(), f = path.join(d, 'arbre.json'), a = JSON.parse(fs.readFileSync(f, 'utf8'));
  a.personnes[4].fiche = 'SECRET'; a.personnes[4].freres = ['SECRET'];
  a.personnes[8].fiche = '</script><b>x';
  a.personnes[8].pieces = ['actes/Martel/1932_naissance_4_Martel_Charles.jpg'];
  fs.mkdirSync(path.join(d, 'actes', 'Martel'), { recursive: true });
  fs.writeFileSync(path.join(d, 'actes', 'Martel', '1932_naissance_4_Martel_Charles.jpg'), '');
  fs.writeFileSync(f, JSON.stringify(a));
  await outil('site.mjs', '--donnees', d);
  const page = path.join(d, 'site', 'index.html'), s = donneesDe(page), texte = fs.readFileSync(page, 'utf8');
  assert.ok(!texte.includes('SECRET'), 'ni fiche ni fratrie sur une personne vivante');
  assert.ok(!texte.includes('</script><b>'), 'un texte ne ferme pas la balise script');
  assert.deepEqual(s.P[8].pieces, [{ f: 'actes/Martel/1932_naissance_4_Martel_Charles.jpg', an: 1932, lib: 'Naissance', g: 'naissance' }]);
  assert.ok(!texte.match(/__[A-Z]+__/));
  await outil('affiche.mjs', '--donnees', d);
  const v = donneesDe(path.join(d, 'affiche', 'affiche.html'));
  assert.deepEqual(v.fermees, [{ sosa: 26, texte: 'père inconnu' }]);
  assert.equal(v.cases[26], undefined);
});

test('affiche : fil du nom, fond blanc, feuille de contrôle, épreuve A4, réglages refusés', async () => {
  const d = copieExemple(), fc = path.join(d, 'config.json'), c = JSON.parse(fs.readFileSync(fc, 'utf8'));
  const regler = r => fs.writeFileSync(fc, JSON.stringify({ ...c, affiche: { ...c.affiche, ...r } }));
  regler({ fil: 'pere', fond: 'blanc' });
  assert.match(await outil('affiche.mjs', '--donnees', d), /30 noms sur 144 sont reliés/);
  const page = path.join(d, 'affiche', 'affiche.html'), v = donneesDe(page), texte = fs.readFileSync(page, 'utf8');
  assert.deepEqual(Object.keys(v.cases).filter(s => v.cases[s].fil).map(Number), [2, 4, 8, 16, 32, 64]);
  assert.ok(!Object.values(v.cases).some(x => x.pale), 'rien de pâle sur l\'affiche à encadrer');
  assert.match(texte, /--papier: #ffffff/);
  assert.match(texte, /Les Martel, de père en fils/);

  regler({ fil: 'mere' });
  await outil('affiche.mjs', '--donnees', d, '--preuves');
  const p = donneesDe(path.join(d, 'affiche', 'affiche-preuves.html'));
  assert.deepEqual(Object.keys(p.cases).filter(s => p.cases[s].fil).map(Number), [3, 7, 15, 31, 63, 127].filter(s => p.cases[s]));
  assert.equal(p.cases[10].pale, true, 'Charles Le Goff, lien vu dans un arbre en ligne');
  assert.equal(p.cases[2].pale, undefined);

  await outil('affiche.mjs', '--donnees', d, '--epreuve');
  assert.match(fs.readFileSync(path.join(d, 'affiche', 'epreuve-a4.html'), 'utf8'), /@page \{ size: 210mm 297mm/);

  for (const [r, motif] of [[{ fil: 'oncle' }, /affiche\.fil/], [{ fond: 'gris' }, /affiche\.fond/], [{ fil_couleur: 'rouge' }, /fil_couleur/]]) {
    regler(r);
    await assert.rejects(() => outil('affiche.mjs', '--donnees', d), motif);
  }
});

test('affiche : largeur de carte imposée quand seule la personne de départ est placée', async () => {
  const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'genealogic-')), 'donnees');
  await outil('demarrer.mjs', 'Camille Exemple', '--naissance', '01/01/2000', '--lieu', 'Caen', '--dep', '14', '--donnees', d);
  const fc = path.join(d, 'config.json'), c = JSON.parse(fs.readFileSync(fc, 'utf8'));
  c.affiche.carte.largeur_km = 50;
  fs.writeFileSync(fc, JSON.stringify(c));
  assert.match(await outil('affiche.mjs', '--donnees', d), /50 km de large/);
});
