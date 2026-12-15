// Contrôle l'arbre : format, niveaux, personnes vivantes, ancêtres sans enfant dans l'arbre.
//   node outils/valider.mjs     sortie 1 s'il y a une erreur
import { dossierDonnees, lire, enfant, TOUS_NIVEAUX, annee, canonique } from './arbre.mjs';

const { arbre } = lire(dossierDonnees());
const err = [], avert = [];
if (arbre.format !== 'genealogic/1') err.push(`format « ${arbre.format} » : attendu « genealogic/1 »`);
const P = arbre.personnes || {};
if (!P['1']) err.push('la personne de départ (Sosa 1) manque');

for (const [k, p] of Object.entries(P)) {
  const s = +k;
  if (!Number.isInteger(s) || s < 1) { err.push(`clé « ${k} » : un Sosa est un entier positif`); continue; }
  if (!p.nom) err.push(`${k} : nom absent`);
  if (!TOUS_NIVEAUX.includes(p.niveau)) err.push(`${k} ${p.nom} : niveau « ${p.niveau} » inconnu (${TOUS_NIVEAUX.join(', ')})`);
  if (s > 1 && !P[String(enfant(s))] && canonique(arbre, s) === s) avert.push(`${k} ${p.nom} : son enfant (${enfant(s)}) n'est pas dans l'arbre`);
  if (p.sexe && !['F', 'M'].includes(p.sexe)) err.push(`${k} ${p.nom} : sexe « ${p.sexe} », attendu F ou M`);
  if (p.vivant && p.sources?.length) avert.push(`${k} ${p.nom} : personne vivante avec des sources ; rien ne doit être cherché sur elle`);
  for (const c of ['naissance', 'deces', 'mariage']) {
    if (p[c] && typeof p[c] !== 'object') err.push(`${k} ${p.nom} : ${c} doit être un objet { date, lieu, dep }`);
    if (p[c]?.coord && !(Array.isArray(p[c].coord) && p[c].coord.length === 2 && p[c].coord.every(Number.isFinite))) err.push(`${k} ${p.nom} : coord de ${c}, attendu [longitude, latitude]`);
    if (p[c]?.date && !annee(p[c].date)) avert.push(`${k} ${p.nom} : date de ${c} sans année lisible « ${p[c].date} »`);
  }
  const n = annee(p.naissance?.date)?.annee, e = annee(P[String(enfant(s))]?.naissance?.date)?.annee;
  if (n && e && (e - n < 13 || e - n > 70)) avert.push(`${k} ${p.nom} : ${e - n} ans à la naissance de son enfant`);
}
for (const [d, c] of Object.entries(arbre.implexes || {})) if (!P[String(c)]) err.push(`implexe ${d} → ${c} : ${c} absent de l'arbre`);

avert.forEach(a => console.log('avertissement : ' + a));
err.forEach(e => console.log('ERREUR : ' + e));
console.log(`${Object.keys(P).length} personnes, ${err.length} erreur(s), ${avert.length} avertissement(s)`);
process.exit(err.length ? 1 : 0);
