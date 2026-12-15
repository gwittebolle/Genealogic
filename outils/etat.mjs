// Ce qu'on sait, génération par génération.
//   node outils/etat.mjs [--max 8]
import { dossierDonnees, lire, generation, personne, brancheFermee, NIVEAUX, NOM_NIVEAU } from './arbre.mjs';

const { arbre } = lire(dossierDonnees());
const i = process.argv.indexOf('--max');
const max = i > 0 ? +process.argv[i + 1] : 8;
const pc = (a, b) => (b ? Math.round((100 * a) / b) + ' %' : '-').padStart(6);

console.log(`Arbre de ${arbre.personnes['1']?.nom ?? '(personne de départ absente)'}\n`);
console.log('gén.  cases  connues  sûr     lieu    décès   métier');
const tot = { cases: 0, connues: 0, sur: 0, lieu: 0, deces: 0, metier: 0 };
for (let g = 2; g <= max; g++) {
  const l = { cases: 0, connues: 0, sur: 0, lieu: 0, deces: 0, metier: 0 };
  for (let s = 2 ** (g - 1); s < 2 ** g; s++) {
    if (brancheFermee(arbre, s)) continue;
    l.cases++;
    const p = personne(arbre, s);
    if (!p) continue;
    l.connues++;
    if (p.niveau === 'sur' || p.niveau === 'fam') l.sur++;
    if (p.naissance?.lieu) l.lieu++;
    if (p.deces?.date || p.vivant) l.deces++;
    if (p.metier) l.metier++;
  }
  for (const c in tot) tot[c] += l[c];
  console.log(`${String(g).padStart(4)} ${String(l.cases).padStart(6)} ${String(l.connues).padStart(8)} ${pc(l.sur, l.connues)} ${pc(l.lieu, l.connues)} ${pc(l.deces, l.connues)} ${pc(l.metier, l.connues)}`);
}
console.log(`total ${String(tot.cases).padStart(5)} ${String(tot.connues).padStart(8)} ${pc(tot.sur, tot.connues)} ${pc(tot.lieu, tot.connues)} ${pc(tot.deces, tot.connues)} ${pc(tot.metier, tot.connues)}`);

const compte = {};
for (const [k, p] of Object.entries(arbre.personnes)) if (+k > 1) compte[p.niveau] = (compte[p.niveau] || 0) + 1;
const gmax = Math.max(...Object.keys(arbre.personnes).map(k => generation(+k)));
console.log(`\n${Object.keys(arbre.personnes).length} personnes, ${gmax} générations ; niveaux : ` +
  [...NIVEAUX, 'fam'].filter(n => compte[n]).map(n => `${compte[n]} ${NOM_NIVEAU[n]}`).join(', '));
