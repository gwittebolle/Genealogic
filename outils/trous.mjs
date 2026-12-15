// Les cases vides et les liens faibles, triés par gain : d'abord les générations proches.
//   node outils/trous.mjs [--max 8]
import { dossierDonnees, lire, personne, enfant, generation, brancheFermee, estPere } from './arbre.mjs';

const { arbre } = lire(dossierDonnees());
const i = process.argv.indexOf('--max');
const max = i > 0 ? +process.argv[i + 1] : 8;
const trous = [], faibles = [];

for (let s = 2; s < 2 ** max; s++) {
  if (brancheFermee(arbre, s)) continue;
  const p = personne(arbre, s), e = personne(arbre, enfant(s));
  if (!e) continue;
  // Parent d'un vivant : c'est à la famille de le donner, pas à un agent de le chercher.
  if (!p) { trous.push(`${s} (gén. ${generation(s)}) ${estPere(s) ? 'père' : 'mère'} de ${enfant(s)} ${e.nom}${e.vivant ? ' : à demander à la famille' : ''}`); continue; }
  if (p.niveau === 'ama' || p.niveau === 'ded') faibles.push(`${s} (gén. ${generation(s)}) ${p.nom} [${p.niveau}]`);
}
console.log(`Cases vides jusqu'à la génération ${max} : ${trous.length}`);
trous.slice(0, 60).forEach(t => console.log('  ' + t));
if (trous.length > 60) console.log(`  … et ${trous.length - 60} autres`);
console.log(`\nLiens à prouver (arbre amateur ou déduit) : ${faibles.length}`);
faibles.slice(0, 60).forEach(t => console.log('  ' + t));
if (faibles.length > 60) console.log(`  … et ${faibles.length - 60} autres`);
