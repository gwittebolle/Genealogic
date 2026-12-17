// Lecture, écriture et règles communes de l'arbre (format décrit dans FORMAT.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Du plus faible au plus fort ; « fam » (dit par la famille) est à part : il n'a pas de pièce mais n'est pas un arbre en ligne.
export const NIVEAUX = ['ama', 'ded', 'prob', 'sur'];
export const TOUS_NIVEAUX = [...NIVEAUX, 'fam'];
export const NOM_NIVEAU = { ama: 'arbre amateur', ded: 'déduit', prob: 'probable', sur: 'sûr', fam: 'dit par la famille' };

export function dossierDonnees(argv = process.argv.slice(2)) {
  const i = argv.indexOf('--donnees');
  if (i >= 0 && argv[i + 1]) return path.resolve(argv[i + 1]);
  if (argv.includes('--exemple')) return path.join(RACINE, 'exemple');
  return path.join(RACINE, 'mes-donnees');
}

export function argsLibres(argv = process.argv.slice(2)) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--donnees') { i++; continue; }
    if (!argv[i].startsWith('--')) out.push(argv[i]);
  }
  return out;
}

export function lire(dossier) {
  const f = path.join(dossier, 'arbre.json');
  if (!fs.existsSync(f)) {
    throw new Error(`Pas d'arbre dans ${dossier}. Lancez « node outils/demarrer.mjs » (ou /demarrer avec votre agent), ou ajoutez --exemple.`);
  }
  const arbre = JSON.parse(fs.readFileSync(f, 'utf8'));
  const fc = path.join(dossier, 'config.json');
  const config = fs.existsSync(fc) ? JSON.parse(fs.readFileSync(fc, 'utf8')) : {};
  return { arbre, config };
}

// Écrit l'arbre après en avoir gardé une copie datée dans sauvegardes/.
export function ecrire(dossier, arbre, etiquette = 'modif') {
  const f = path.join(dossier, 'arbre.json');
  if (fs.existsSync(f)) {
    const s = path.join(dossier, 'sauvegardes');
    fs.mkdirSync(s, { recursive: true });
    const t = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
    fs.copyFileSync(f, path.join(s, `arbre-${t}-${etiquette.replace(/[^\w-]/g, '_')}.json`));
  }
  const p = arbre.personnes;
  arbre.personnes = Object.fromEntries(Object.keys(p).sort((a, b) => a - b).map(k => [k, p[k]]));
  fs.writeFileSync(f, JSON.stringify(arbre, null, 2) + '\n', 'utf8');
}

// Numérotation Sosa : 1 = la personne de départ, père = 2n, mère = 2n + 1.
export const generation = s => Math.floor(Math.log2(s)) + 1;
export const enfant = s => Math.floor(s / 2);
export const estPere = s => s % 2 === 0;
// Lignée = celui des quatre grands-parents (Sosa 4 à 7) dont la personne descend ; null pour 1 à 3.
export const lignee = s => (s < 4 ? null : s >> (generation(s) - 3));

// Un implexe (même couple par deux chemins) se déclare { "Sosa en double": Sosa canonique }.
export function canonique(arbre, s) {
  const imp = arbre.implexes || {};
  for (let g = s, decal = 0; g >= 2; g = enfant(g), decal++) {
    if (imp[g]) return imp[g] * 2 ** decal + (s - g * 2 ** decal);
    // L'implexe se déclare par le père ; la mère (père + 1) suit.
    if (g % 2 && imp[g - 1]) return (imp[g - 1] + 1) * 2 ** decal + (s - g * 2 ** decal);
  }
  return s;
}

export function personne(arbre, s) {
  return arbre.personnes[String(canonique(arbre, s))];
}

// Années : « 17/03/1751 », « 11/1756 », « 1756 », « v. 1730 », « av. 1805 », « ap. 1790 ».
export function annee(date) {
  if (!date) return null;
  const m = String(date).match(/(\d{4})/);
  if (!m) return null;
  return { annee: +m[1], approx: /^(v\.|vers|~|av\.|ap\.)/i.test(String(date).trim()), borne: /^(av\.|ap\.)/i.test(String(date).trim()) };
}

// Un enfant marqué « pere_inconnu » ou « mere_inconnue » ferme la branche : ce n'est pas un trou.
export function brancheFermee(arbre, s) {
  for (let g = s; g >= 2; g = enfant(g)) {
    const e = personne(arbre, enfant(g));
    if (!e) continue;
    if (estPere(g) && e.pere_inconnu) return true;
    if (!estPere(g) && e.mere_inconnue) return true;
    if (e.enfant_trouve) return true;
  }
  return false;
}

// Chaîne de preuve : un ancêtre est relié à la personne de départ si chaque lien, de lui jusqu'à elle,
// repose sur un acte lu (« sur ») ou sur ce que dit la famille (« fam »). Une case vide casse la chaîne.
export const SOLIDES = ['sur', 'fam'];
// Les liens faibles du chemin, du plus haut au plus proche de la personne de départ.
export function liensFaibles(arbre, s) {
  const l = [];
  for (let g = s; g >= 2; g = enfant(g)) if (!SOLIDES.includes(personne(arbre, g)?.niveau)) l.push(g);
  return l;
}
// Le lien le plus proche de la personne de départ qui casse la chaîne, ou null si elle est continue.
export const rupture = (arbre, s) => liensFaibles(arbre, s).at(-1) ?? null;

// Les places occupées, implexes compris : un couple saisi une fois figure à chacune de ses places.
export function places(arbre) {
  const vues = new Set(Object.keys(arbre.personnes).map(Number).filter(k => k > 1 && canonique(arbre, k) === k));
  const file = [1, ...vues];
  for (let i = 0; i < file.length; i++) for (const p of [2 * file[i], 2 * file[i] + 1]) {
    if (!vues.has(p) && generation(p) <= 52 && personne(arbre, p)) { vues.add(p); file.push(p); }
  }
  return [...vues].sort((a, b) => a - b);
}

// Ce que rapporterait la preuve de chaque lien faible : le nombre d'ancêtres dont c'est le seul lien faible,
// donc qu'elle relierait à la personne de départ (lui compris).
export function gains(arbre) {
  const g = {};
  for (const s of places(arbre)) { const l = liensFaibles(arbre, s); if (l.length === 1) g[l[0]] = (g[l[0]] || 0) + 1; }
  return g;
}

export function lireRapports(dossier) {
  const d = path.join(dossier, 'rapports');
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => ({ fichier: f, texte: fs.readFileSync(path.join(d, f), 'utf8') }));
}
