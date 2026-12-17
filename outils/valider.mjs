// Contrôle l'arbre : format, niveaux, personnes vivantes, ancêtres sans enfant dans l'arbre,
// dates qui se contredisent, même personne saisie à deux Sosa (implexe à déclarer).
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
  // années sûres seulement : une date « vers » ou une borne ne contredit rien
  const an = d => { const a = annee(d); return a && !a.approx ? a.annee : null; };
  const n = an(p.naissance?.date), m = an(p.mariage?.date), d = p.vivant ? null : an(p.deces?.date);
  const e = s > 1 ? P[String(enfant(s))] : null, ne = an(e?.naissance?.date), mere = s % 2 === 1;
  if (n && ne && (ne - n < 13 || ne - n > (mere ? 50 : 70))) avert.push(`${k} ${p.nom} : ${ne - n} ans à la naissance de son enfant`);
  if (n && d && (d < n || d - n > 105)) avert.push(`${k} ${p.nom} : ${d < n ? 'mort avant sa naissance' : `${d - n} ans de vie`}`);
  if (n && m && m - n < 13) avert.push(`${k} ${p.nom} : marié${mere ? 'e' : ''} à ${m - n} ans`);
  // un père peut mourir dans l'année qui précède la naissance de son enfant, pas une mère
  if (d && ne && d < ne - (mere ? 0 : 1)) avert.push(`${k} ${p.nom} : mort${mere ? 'e' : ''} en ${d}, avant la naissance de son enfant (${ne})`);
}
// même nom et même date de naissance à deux Sosa : souvent un implexe (cousins mariés) qu'il faut déclarer
const vus = {};
for (const [k, p] of Object.entries(P)) {
  const date = p.naissance?.date, a = annee(date);
  if (+k > 1 && p.nom && a && !a.approx) (vus[`${p.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}|${date}`] ??= []).push(k);
}
for (const ks of Object.values(vus)) if (ks.length > 1) avert.push(`${ks.join(' et ')} ${P[ks[0]].nom} : même nom et même naissance ; si c'est la même personne, déclarer un implexe (FORMAT.md)`);
for (const [d, c] of Object.entries(arbre.implexes || {})) if (!P[String(c)]) err.push(`implexe ${d} → ${c} : ${c} absent de l'arbre`);

avert.forEach(a => console.log('avertissement : ' + a));
err.forEach(e => console.log('ERREUR : ' + e));
console.log(`${Object.keys(P).length} personnes, ${err.length} erreur(s), ${avert.length} avertissement(s)`);
process.exit(err.length ? 1 : 0);
