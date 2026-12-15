// Génère le site de l'arbre : constellation, territoires, statistiques, fiches et pièces d'archives.
//   node outils/site.mjs [--exemple | --donnees <dossier>]   ->  <dossier>/site/index.html
// La page s'ouvre d'un double-clic, sans serveur. Les cases vides des quatre premières générations y figurent « à compléter ».
import fs from 'node:fs';
import path from 'node:path';
import { dossierDonnees, lire, generation, enfant, estPere, canonique, brancheFermee } from './arbre.mjs';
import { gabarit, remplir, enScript, html, decoupe, aLieu, annees, lieux, departements, signaler, metier, lignees, cote, sosas } from './pages.mjs';

const dossier = dossierDonnees();
const { arbre, config } = lire(dossier);
const depart = arbre.personnes['1'];
if (!depart) throw new Error('la personne de départ (Sosa 1) manque');
const LG = lignees(arbre, config), { trouver, absents } = lieux();
const prenom = decoupe(depart.nom).premier;

// --- pièces : « actes/Martel/1751_bapteme_sn_Martel_Jacques.jpg » donne l'année et le type ---
const LIB = { naissance: 'Naissance', bapteme: 'Baptême', deces: 'Décès', inhumation: 'Inhumation', mariage: 'Mariage', matricule: 'Registre matricule', recensement: 'Recensement', table: 'Table' };
const GENRE = { naissance: 'naissance', bapteme: 'naissance', mariage: 'mariage', deces: 'deces', inhumation: 'deces' };
const ORDRE = { naissance: 0, mariage: 1, autre: 2, deces: 3 };
const piece = f => {
  const m = path.posix.basename(f).match(/^(\d{4})(?:-\d{4})?_([a-z-]+)_/i);
  return { f, an: m ? +m[1] : null, lib: (LIB[m?.[2]] || 'Pièce') + (/_candidat/i.test(f) ? ' (candidat)' : ''), g: GENRE[m?.[2]] || 'autre' };
};
const simple = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '-');

const fait = x => [x.date, x.lieu && x.lieu + (x.dep || x.pays ? ` (${x.dep || x.pays})` : '')].filter(Boolean).join(', ');
const P = {}, LIEUX = {}, citees = new Set(), perdues = [];
for (const s of sosas(arbre)) {
  const p = arbre.personnes[s], m = metier(p);
  const q = P[s] = { s, nom: p.nom, st: p.niveau, cote: cote(s), an: annees(p) };
  const l = trouver(p.naissance);
  if (l) { q.l = l.cle; LIEUX[l.cle] = { nom: l.nom, xy: l.xy }; }
  const faits = [['Naissance', p.naissance], ['Mariage', p.mariage], ['Décès', p.deces]].filter(([, x]) => x && fait(x)).map(([k, x]) => [k, fait(x)]);
  if (faits.length) q.faits = faits;
  if (p.metier) q.met = p.metier;
  if (m) { q.met1 = m.premier; q.fam = m.famille; }
  if (p.enfant_trouve) q.trouve = 1;
  if (p.pere_inconnu) q.pereInconnu = 1;
  if (p.mere_inconnue) q.mereInconnue = 1;
  if (p.vivant) continue;   // ni notice, ni fratrie, ni source, ni pièce sur une personne vivante
  if (p.fiche) q.txt = p.fiche;
  if (p.freres?.length) q.fr = p.freres.map(t => ({ t }));
  if (p.sources?.length) q.sources = p.sources.map(x => x.ref).filter(Boolean);
  for (const f of p.pieces || []) {
    if (!fs.existsSync(path.join(dossier, f))) { perdues.push(`${s} ${p.nom} : ${f}`); continue; }
    citees.add(f);
    (q.pieces ??= []).push(piece(f));
  }
  q.pieces?.sort((a, b) => ORDRE[a.g] - ORDRE[b.g] || a.an - b.an);
}

// --- les pièces du dossier de famille qui ne sont citées par personne ---
const DOSSIERS = {}, actes = path.join(dossier, 'actes');
if (fs.existsSync(actes)) for (const fam of fs.readdirSync(actes, { withFileTypes: true })) {
  if (!fam.isDirectory() || fam.name.startsWith('_')) continue;
  const l = fs.readdirSync(path.join(actes, fam.name)).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).map(f => `actes/${fam.name}/${f}`).filter(f => !citees.has(f));
  if (l.length) DOSSIERS[simple(fam.name)] = l.map(piece);
}
for (const q of Object.values(P)) { const k = simple(decoupe(q.nom).nom); if (!q.an.vivant && DOSSIERS[k]) q.dos = k; }

// --- la structure à compléter : parents, grands-parents et arrière-grands-parents encore inconnus ---
const LIEN = ['', '', 'Père', 'Mère'];
for (let s = 2; s < 16; s++) {
  if (P[s] || P[canonique(arbre, s)] || brancheFermee(arbre, s)) continue;
  const e = P[enfant(s)];
  const nom = s < 4 ? `${LIEN[s]} de ${prenom}` : !e || e.vide ? (estPere(s) ? 'Père' : 'Mère') + ' à trouver' : `${estPere(s) ? 'Père' : 'Mère'} de ${decoupe(e.nom).premier}`;
  P[s] = { s, nom, st: 'vide', cote: cote(s), an: {}, vide: 1 };
}

const connus = Object.values(P).filter(p => p.s > 1 && !p.vide);
const gmax = Math.max(...Object.values(P).filter(p => !p.vide).map(p => generation(p.s)));
const ne = depart.sexe === 'F' ? 'Née' : depart.sexe === 'M' ? 'Né' : '', n = depart.naissance || {};
const naissance = n.date || n.lieu ? `${ne || 'Naissance'} ${n.date ? (/^\d{1,2}\//.test(n.date) ? 'le ' : 'en ') + n.date : ''}${n.lieu ? ' ' + aLieu(n.lieu) : ''}. `.replace('  ', ' ') : '';
const D = {
  prenom, annee: new Date().getFullYear(), P, LIEUX, DOSSIERS, IMPLEXES: arbre.implexes || {}, FOND: departements(),
  lignees: LG.map(({ s, nom }) => ({ s, nom })),
  accroche: naissance + (connus.length
    ? `D'ici partent ${connus.length} ancêtres retrouvés sur ${gmax} générations. Pour suivre un fil, cliquer sur un point de la constellation ou sur un parent ci-dessous.`
    : "L'arbre commence ici : les cases en pointillé attendent les parents et les grands-parents."),
};

const sortie = path.join(dossier, 'site');
fs.mkdirSync(sortie, { recursive: true });
fs.writeFileSync(path.join(sortie, 'index.html'), remplir(gabarit('site.html'), {
  PRENOM: html(prenom),
  SUJET: html([prenom, n.date?.replaceAll('/', '.')].filter(Boolean).join(' · ')),
  TEINTES: LG.map(l => `--l${l.s}: ${l.couleur_site};`).join(' '),
  LEGENDE: LG.map(l => `<button data-l="${l.s}" aria-pressed="false" title="Mettre cette lignée en valeur">lignée ${html(l.nom)}<i style="background:var(--l${l.s})"></i></button>`).join(''),
  DONNEES: enScript(D), CARTE: gabarit('site-carte.js'), STATS: gabarit('site-stats.js'),
}), 'utf8');

console.log(`Site écrit : ${path.join(sortie, 'index.html')}`);
console.log(`${connus.length} ancêtres, ${gmax} générations, ${Object.values(P).filter(p => p.vide).length} cases à compléter parmi les 14 premières, ${Object.values(P).filter(p => p.l).length} naissances situées`);
signaler(absents);
if (perdues.length) console.log(`Pièces citées mais introuvables :\n  ${perdues.join('\n  ')}`);
const vivants = Object.values(P).filter(p => p.an.vivant).length;
if (vivants) console.log(`La page nomme ${vivants} personne(s) vivante(s) : à garder en famille, ne pas la mettre en ligne telle quelle.`);
