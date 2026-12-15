// Ce qu'on sait déjà d'un nom avant d'écrire une consigne de mission : arbre, comptes rendus, pièces.
//   node outils/deja.mjs <nom> [sosa]
import fs from 'node:fs';
import path from 'node:path';
import { dossierDonnees, argsLibres, lire, lireRapports } from './arbre.mjs';

const dossier = dossierDonnees();
const [terme, sosa] = argsLibres();
if (!terme) { console.error('usage : node outils/deja.mjs <nom> [sosa]'); process.exit(1); }
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const t = norm(terme);
const { arbre } = lire(dossier);

console.log('Dans l\'arbre :');
for (const [k, p] of Object.entries(arbre.personnes)) {
  if ((sosa && k === sosa) || norm(p.nom).includes(t)) {
    console.log(`  ${k} ${p.nom}${p.vivant ? ' (VIVANT : aucune recherche)' : ''} [${p.niveau}] ${p.naissance?.date || ''} ${p.naissance?.lieu || ''}${p.deces?.date ? ' - ' + p.deces.date : ''}`);
    if (p.fiche) console.log(`     ${p.fiche.slice(0, 220)}`);
    for (const s of p.sources || []) console.log(`     source : ${s.ref.slice(0, 160)}${s.rapport ? ` (${s.rapport})` : ''}`);
  }
}
console.log('\nDans les comptes rendus :');
for (const r of lireRapports(dossier)) {
  const lignes = r.texte.split('\n').filter(l => norm(l).includes(t));
  if (lignes.length) console.log(`  ${r.fichier} (${lignes.length} ligne(s)) : ${lignes[0].trim().slice(0, 160)}`);
}
console.log('\nPièces :');
const actes = path.join(dossier, 'actes');
const parcourir = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? parcourir(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
for (const f of parcourir(actes)) if (norm(f).includes(t)) console.log('  ' + path.relative(dossier, f));
