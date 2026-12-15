// Crée le dossier de données de l'utilisateur à partir de modele/.
//   node outils/demarrer.mjs "Prénoms NOM" [--naissance 23/05/2020] [--lieu Commune] [--dep 75] [--donnees <dossier>]
import fs from 'node:fs';
import path from 'node:path';
import { RACINE, dossierDonnees, argsLibres } from './arbre.mjs';

const dossier = dossierDonnees();
const [nom] = argsLibres();
const opt = c => { const i = process.argv.indexOf(c); return i > 0 ? process.argv[i + 1] : undefined; };
if (!nom) { console.error('usage : node outils/demarrer.mjs "Prénoms NOM" [--naissance jj/mm/aaaa] [--lieu Commune] [--dep 75]'); process.exit(1); }
if (fs.existsSync(path.join(dossier, 'arbre.json'))) { console.error(`${dossier} contient déjà un arbre : rien n'est écrasé.`); process.exit(1); }

fs.cpSync(path.join(RACINE, 'modele'), dossier, { recursive: true });
for (const d of ['actes', 'rapports', 'sauvegardes']) fs.mkdirSync(path.join(dossier, d), { recursive: true });
const naissance = opt('--naissance') ? { date: opt('--naissance'), lieu: opt('--lieu'), dep: opt('--dep') } : undefined;
const arbre = {
  format: 'genealogic/1',
  personnes: { 1: { nom, niveau: 'fam', vivant: true, ...(naissance && { naissance }) } },
  implexes: {},
};
fs.writeFileSync(path.join(dossier, 'arbre.json'), JSON.stringify(arbre, null, 2) + '\n', 'utf8');
console.log(`Arbre créé dans ${dossier}, avec ${nom} en Sosa 1.`);
console.log('Ensuite : ajouter les parents et grands-parents que la famille connaît, puis node outils/trous.mjs');
