// Avant de pousser : cherche dans les fichiers que git publierait ce qui ne doit pas sortir.
//   node outils/controle.mjs [--termes fichier.txt]
// Termes cherchés : les noms de famille de mes-donnees/arbre.json (s'il existe), ceux d'un fichier --termes
// (un par ligne, gardé hors du dépôt), et des motifs généraux (chemins de machine, adresses, identifiants d'archives).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { RACINE } from './arbre.mjs';

const i = process.argv.indexOf('--termes');
const termes = new Set();
const fa = path.join(RACINE, 'mes-donnees', 'arbre.json');
if (fs.existsSync(fa)) {
  for (const p of Object.values(JSON.parse(fs.readFileSync(fa, 'utf8')).personnes)) {
    const nom = p.nom?.split(/\s+/).pop();
    if (nom && nom.length > 3) termes.add(nom);
  }
}
if (i > 0) for (const l of fs.readFileSync(process.argv[i + 1], 'utf8').split(/\r?\n/)) if (l.trim()) termes.add(l.trim());

const motifs = [
  [/[A-Z]:[\\/]Users[\\/]/i, 'chemin de machine Windows'],
  [/\/(home|Users)\/[a-z]/, 'chemin de machine'],
  [/[\w.-]+@[\w-]+\.[a-z]{2,}/i, 'adresse électronique'],
  [/ark:\/\d+\/\w+/, 'identifiant ark d\'un registre'],
  [/geneanet\.org\/[^\s)]*\?[^\s)]*(n|p)=/i, 'lien vers un arbre Geneanet'],
];
const permis = /noreply@anthropic\.com|exemple@exemple\.fr/;

const fichiers = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: RACINE, encoding: 'utf8' })
  .split('\n').filter(f => f && !/\.(png|jpe?g|gif|webp|pdf|ico)$/i.test(f) && f !== 'outils/controle.mjs');
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Termes rangés par premier mot : chaque ligne n'est lue qu'une fois, au lieu d'une expression régulière par terme
// (plus de mille sur un arbre complet).
const parMot = new Map();
for (const t of termes) {
  const c = norm(t).replace(/^\W+|\W+$/g, ''), mot = c.match(/^\w+/)?.[0];
  if (mot) parMot.set(mot, [...(parMot.get(mot) ?? []), [t, c]]);
}
const nomsDans = ln => {
  const vus = new Set();
  for (const m of ln.matchAll(/\w+/g)) for (const [t, c] of parMot.get(m[0]) ?? []) {
    if (ln.startsWith(c, m.index) && !/\w/.test(ln[m.index + c.length] ?? '')) vus.add(t);
  }
  return vus;
};
let n = 0;   // fonds/ : des noms de communes, où un nom de famille se retrouve forcément
for (const f of fichiers) {
  const lignes = fs.readFileSync(path.join(RACINE, f), 'utf8').split('\n');
  lignes.forEach((l, k) => {
    for (const [re, quoi] of motifs) if (re.test(l) && !permis.test(l)) { console.log(`${f}:${k + 1} ${quoi} : ${l.trim().slice(0, 120)}`); n++; }
    const ln = norm(l);
    if (!f.startsWith('fonds/')) for (const t of nomsDans(ln)) { console.log(`${f}:${k + 1} nom de votre arbre « ${t} »`); n++; }
  });
}
console.log(`${fichiers.length} fichiers publiables relus, ${termes.size} noms cherchés, ${n} alerte(s)`);
process.exit(n ? 1 : 0);
