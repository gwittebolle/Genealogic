// Reporte dans l'arbre le bloc ```faits d'un compte rendu de mission.
//   node outils/reporter.mjs rapports/M12.md              à blanc : montre ce qui changerait
//   node outils/reporter.mjs rapports/M12.md --appliquer  écrit (copie de sauvegarde avant)
//   --niveaux : accepte aussi les changements de niveau proposés (sinon le niveau existant est gardé et signalé)
import fs from 'node:fs';
import path from 'node:path';
import { dossierDonnees, argsLibres, lire, ecrire, TOUS_NIVEAUX, NIVEAUX, canonique } from './arbre.mjs';

const dossier = dossierDonnees();
const [fichier] = argsLibres();
if (!fichier) { console.error('usage : node outils/reporter.mjs rapports/<id>.md [--appliquer] [--niveaux]'); process.exit(1); }
const appliquer = process.argv.includes('--appliquer');
const niveaux = process.argv.includes('--niveaux');

const chemin = fs.existsSync(fichier) ? fichier : path.join(dossier, fichier);
const texte = fs.readFileSync(chemin, 'utf8');
const id = path.basename(chemin, '.md');
const bloc = texte.match(/```faits\r?\n([\s\S]*?)```/);
if (!bloc) { console.error('Pas de bloc ```faits dans ce compte rendu.'); process.exit(1); }

const { arbre } = lire(dossier);
const P = arbre.personnes;
const casse = nom => nom.replace(/[^\s\-']+/g, w => (w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w)).replace(/'H(?!\p{L})/gu, "'h");
const vide = v => v == null || v === '' || (typeof v === 'object' && !Object.values(v).some(x => x));
let n = 0;

for (const [i, ligne] of bloc[1].split(/\r?\n/).entries()) {
  if (!ligne.trim()) continue;
  let x;
  try { x = JSON.parse(ligne); } catch { console.log(`ligne ${i + 1} illisible, à reporter à la main : ${ligne.slice(0, 160)}`); continue; }
  if (!Number.isInteger(x.sosa) || x.sosa < 1) { console.log(`ligne ${i + 1} sans Sosa, à reporter à la main : ${ligne.slice(0, 160)}`); continue; }
  const k = String(canonique(arbre, x.sosa));
  const vieux = P[k];
  if (vieux?.vivant) { console.log(`${k} ${vieux.nom} : personne vivante, ligne ignorée`); continue; }

  if (x.frere || x.piece) {
    if (!vieux) { console.log(`${k} absent de l'arbre : frère, sœur ou pièce à reporter après la fiche`); continue; }
    const champ = x.frere ? 'freres' : 'pieces', val = x.frere || x.piece;
    const liste = (vieux[champ] ||= []);
    if (!liste.includes(val)) { liste.push(val); n++; console.log(`${k} ${champ === 'freres' ? 'frère ou sœur' : 'pièce'} + ${val}`); }
    continue;
  }

  if (x.niveau && !TOUS_NIVEAUX.includes(x.niveau)) { console.log(`${k} niveau inconnu « ${x.niveau} », ligne ignorée`); continue; }
  const neuf = {
    nom: x.nom ? casse(x.nom) : undefined,
    naissance: x.naissance, deces: x.deces, mariage: x.mariage,
    metier: x.metier, fiche: x.fiche?.trim(), niveau: x.niveau || 'ded',
  };
  const source = x.source ? { ref: x.source, rapport: id } : null;

  if (!vieux) {
    if (!neuf.nom) { console.log(`${k} nouvelle personne sans nom, ignorée`); continue; }
    const p = Object.fromEntries(Object.entries(neuf).filter(([, v]) => !vide(v)));
    if (source) p.sources = [source];
    P[k] = p; n++;
    console.log(`${k} + ${p.nom} [${p.niveau}] ${p.naissance?.date || ''} ${p.naissance?.lieu || ''}`.trimEnd());
    continue;
  }

  for (const c of ['nom', 'naissance', 'deces', 'mariage', 'metier', 'fiche']) {
    if (vide(neuf[c])) continue;
    const avant = JSON.stringify(vieux[c] ?? ''), apres = JSON.stringify(neuf[c]);
    if (avant === apres) continue;
    if (!vide(vieux[c])) console.log(`${k} ${vieux.nom} : ${c} remplacé\n    avant : ${avant}\n    après : ${apres}`);
    else console.log(`${k} ${vieux.nom} : ${c} = ${apres}`);
    vieux[c] = neuf[c]; n++;
  }
  if (x.niveau && x.niveau !== vieux.niveau) {
    const monte = NIVEAUX.indexOf(x.niveau) > NIVEAUX.indexOf(vieux.niveau);
    if (niveaux) { console.log(`${k} ${vieux.nom} : niveau ${vieux.niveau} → ${x.niveau}`); vieux.niveau = x.niveau; n++; }
    else console.log(`${k} ${vieux.nom} : niveau gardé « ${vieux.niveau} », le compte rendu propose « ${x.niveau} »${monte ? '' : ' (BAISSE)'} ; --niveaux pour l'accepter`);
  }
  if (source && !(vieux.sources ||= []).some(s => s.ref === source.ref)) { vieux.sources.push(source); n++; }
}

if (appliquer && n) { ecrire(dossier, arbre, id); console.log(`\n${n} changement(s) écrit(s) dans ${path.join(dossier, 'arbre.json')}`); }
else console.log(`\n${n} changement(s)${appliquer ? '' : ' (à blanc ; --appliquer pour écrire)'}`);
