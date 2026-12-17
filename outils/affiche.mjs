// Génère l'affiche à encadrer : éventail de huit générations, carte des naissances, deux chiffres, un ancêtre raconté.
//   node outils/affiche.mjs [--exemple | --donnees <dossier>] [--communes] [--preuves | --epreuve] [--pdf]   ->  <dossier>/affiche/affiche.html (et .pdf)
// --communes : télécharge une fois les contours des communes (geo.api.gouv.fr, seuls les numéros de département sont envoyés).
// --preuves : feuille de contrôle (affiche-preuves.html), en pâle les ancêtres qu'une chaîne d'actes ne relie pas à la personne de départ.
// --epreuve : une page A4 à taille réelle (epreuve-a4.html), pour juger les plus petits textes sur une imprimante de bureau.
// --pdf : imprime par le Chrome ou l'Edge installé ; sinon, ouvrir la page et Ctrl+P, « Enregistrer au format PDF ».
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { dossierDonnees, lire, generation, canonique, personne, brancheFermee, rupture } from './arbre.mjs';
import { gabarit, remplir, enScript, html, decoupe, deLieu, aLieu, annees, datesCourtes, lieux, departements, signaler, metier, FAMILLES, lignees, cote, sosas } from './pages.mjs';

const dossier = dossierDonnees(), option = o => process.argv.includes(o);
const { arbre, config } = lire(dossier);
const depart = arbre.personnes['1'];
if (!depart) throw new Error('la personne de départ (Sosa 1) manque');
const LG = lignees(arbre, config), { trouver, absents } = lieux();
const reglage = config.affiche || {}, reste = [];
if (option('--preuves') && option('--epreuve')) throw new Error('--preuves et --epreuve : une seule feuille à la fois');
const mode = option('--preuves') ? 'preuves' : option('--epreuve') ? 'epreuve' : '';

// --- format ---
const format = reglage.format || '50x70', [larg, haut] = (format.match(/^(\d+)x(\d+)$/) || []).slice(1).map(n => n * 10);
if (!larg || haut / larg < 1.24 || haut / larg > 1.5) throw new Error(`config.json, affiche.format « ${format} » : attendu largeur x hauteur en cm, en portrait (50x70, 40x50, 30x40…)`);
const debord = Number(reglage.fond_perdu_mm ?? 3), zoom = larg / 400, hauteur = haut / zoom;
if (reglage.fond && reglage.fond !== 'blanc') throw new Error(`config.json, affiche.fond « ${reglage.fond} » : attendu "blanc", ou rien pour le fond crème`);

// --- le fil : la lignée du nom (2, 4, 8…) ou celle des mères (3, 7, 15…), d'une seule couleur du centre au bord ---
const FILS = { pere: s => (s & (s - 1)) === 0, mere: s => ((s + 1) & s) === 0 };
if (reglage.fil && !FILS[reglage.fil]) throw new Error(`config.json, affiche.fil « ${reglage.fil} » : attendu "pere" ou "mere"`);
if (reglage.fil_couleur && !/^#[0-9a-f]{6}$/i.test(reglage.fil_couleur)) throw new Error(`config.json, affiche.fil_couleur « ${reglage.fil_couleur} », attendu #rrggbb`);
const surFil = s => !!reglage.fil && FILS[reglage.fil](s);

// --- l'éventail ---
const cases = {}, fermees = [];
for (let s = 2; s < 256; s++) {
  const p = personne(arbre, s);
  if (!p) continue;
  const d = decoupe(p.nom), sansNom = !!p.enfant_trouve;   // enfant trouvé : ses prénoms tiennent lieu de nom
  const mots = p.nom.split(/\s+/);
  cases[s] = { premier: sansNom ? mots.slice(0, -1).join(' ') : d.premier, nom: sansNom ? mots.at(-1) : d.nom, dates: datesCourtes(arbre, s), sansNom };
  if (surFil(s)) cases[s].fil = true;
  if (rupture(arbre, s) !== null) cases[s].pale = true;
}
const nommes = Object.keys(cases).length, pales = Object.values(cases).filter(c => c.pale).length;
if (mode !== 'preuves') for (const c of Object.values(cases)) delete c.pale;
for (let s = 1; s < 128; s++) {
  const p = personne(arbre, s);
  if (!p || (s > 1 && brancheFermee(arbre, s))) continue;
  const deux = p.enfant_trouve || (p.pere_inconnu && p.mere_inconnue);
  if (deux) fermees.push({ sosa: 2 * s, deux: true, texte: s % 2 ? 'née de parents inconnus' : 'né de parents inconnus' }, { sosa: 2 * s + 1, texte: '', muet: true });
  else if (p.pere_inconnu) fermees.push({ sosa: 2 * s, texte: 'père inconnu' });
  else if (p.mere_inconnue) fermees.push({ sosa: 2 * s + 1, texte: 'mère inconnue' });
}

// --- ceux que l'affiche compte : jusqu'à la 8e génération, puis seulement ce qui n'est pas qu'un arbre en ligne ---
const compte = sosas(arbre).filter(s => s > 1 && (s < 256 || arbre.personnes[s].niveau !== 'ama'));
const proches = compte.filter(s => s < 256);

// --- l'ancêtre raconté : celui de config.json, sinon le plus ancien dont le lien n'est pas un simple arbre en ligne ---
const AR = config.ancetre_raconte || {};
if (AR.sosa && !personne(arbre, AR.sosa)) throw new Error(`config.json, ancetre_raconte : pas de Sosa ${AR.sosa} dans l'arbre`);
const raconte = AR.sosa || compte.filter(s => !arbre.personnes[s].vivant && arbre.personnes[s].niveau !== 'ama' && annees(arbre.personnes[s]).n)
  .sort((a, b) => annees(arbre.personnes[a]).n - annees(arbre.personnes[b]).n)[0] || null;
const gmaxConnu = compte.length ? Math.max(...compte.map(generation)) : 1;
const gmax = AR.sosa ? Math.max(generation(AR.sosa), 2) : gmaxConnu;   // le sous-titre s'arrête à la génération de l'ancêtre choisi
const comptes = compte.filter(s => generation(s) <= gmax);

let blocAieul;
if (raconte) {
  const p = personne(arbre, raconte), a = annees(p), vers = /^(v\.|vers|~)/i.test(p.naissance?.date || '') ? 'vers ' : '';
  const ans = a.n && a.d ? `${vers}${a.n} – ${a.d}` : a.n ? `${raconte % 2 ? 'née' : 'né'} ${vers || 'en '}${a.n}` : a.d ? `${raconte % 2 ? 'morte' : 'mort'} en ${a.d}` : '';
  const lieu = p.naissance?.lieu || p.mariage?.lieu || p.deces?.lieu, vie = AR.details || [p.metier, lieu && aLieu(lieu)].filter(Boolean).join(' ');
  blocAieul = `<div class="aieul" style="--p:var(--l${cote(canonique(arbre, raconte))})"><h3>L’un des plus anciens ancêtres retrouvés</h3><b>${html(p.nom)}</b><i>${generation(raconte)}<sup>e</sup> génération${ans ? ' · ' + ans : ''}${vie ? '<br>' + html(vie) : ''}</i>`
    + (AR.texte ? `<p>${html(AR.texte)}</p>` : `<div class="a-completer">À compléter : une ou deux phrases sur sa vie, dans config.json, champ ancetre_raconte (Sosa ${raconte}).</div>`) + '</div>';
  if (!AR.texte) reste.push(`ancetre_raconte : ${AR.sosa ? '' : `choix par défaut, Sosa ${raconte} ${p.nom} ; `}texte à écrire`);
} else {
  blocAieul = '<div class="aieul"><h3>L’un des plus anciens ancêtres retrouvés</h3><div class="a-completer">À compléter : l’ancêtre à raconter apparaîtra ici dès qu’un ascendant aura une année de naissance.</div></div>';
  reste.push('ancetre_raconte : aucun ascendant daté');
}

// --- la carte : tout le monde est placé en kilomètres autour d'un point, puis cadré ---
const naissances = [1, ...proches].map(s => ({ s, p: arbre.personnes[s], l: trouver(arbre.personnes[s].naissance) })).filter(x => x.l);
const LIEUX = Object.fromEntries(naissances.map(x => [x.l.cle, x.l]));
const ancetres = naissances.filter(x => x.s > 1);
const KX = 111.32 * Math.cos(46.6 * Math.PI / 180), km = ([lon, lat]) => [lon * KX, -lat * 110.57];
const dist = (a, b) => {   // grand cercle, en km
  const r = Math.PI / 180, h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const LR = config.lieu_reference || {}, rayon = LR.rayon_km || 10;
const autour = xy => ancetres.filter(x => dist(x.l.xy, xy) <= rayon).length;
let ref = null;
if (LR.commune) {
  ref = trouver({ lieu: LR.commune, dep: LR.dep, coord: LR.coord });
  if (!ref) throw new Error(`config.json, lieu_reference : « ${LR.commune} » (${LR.dep || 'dep manquant'}) introuvable`);
} else if (naissances.length) ref = Object.values(LIEUX).sort((a, b) => autour(b.xy) - autour(a.xy))[0];   // seule la personne de départ placée : son lieu

const W = 640, H = 400, M = reglage.carte || {};
let cadre;   // centre et largeur en km
if (!naissances.length && !ref) cadre = { c: km([2.5, 46.5]), l: 1650 };
else if (M.largeur_km) cadre = { c: km(ref.xy), l: M.largeur_km };
else {
  // les communes les plus éloignées sortent du cadre (flèches) si elles comptent peu de naissances et obligent à voir beaucoup plus large
  const boite = l => { const xs = l.map(x => km(x.l.xy)[0]), ys = l.map(x => km(x.l.xy)[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { c: [(x0 + x1) / 2, (y0 + y1) / 2], l: Math.max((x1 - x0) * 1.3, (y1 - y0) * 1.3 * W / H, 30) }; };
  const tri = naissances.toSorted((a, b) => dist(a.l.xy, ref.xy) - dist(b.l.xy, ref.xy));
  const tout = boite(tri), coeur = boite(tri.slice(0, Math.ceil(tri.length * .85)));
  cadre = tout.l > 1.6 * coeur.l ? coeur : tout;
}
const pxkm = W / cadre.l, proj = ll => { const [x, y] = km(ll); return [+((x - cadre.c[0]) * pxkm + W / 2).toFixed(1), +((y - cadre.c[1]) * pxkm + H / 2).toFixed(1)]; };
const touche = pts => { let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return a < W && c > 0 && b < H && d > 0; };
const trace = pts => pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]).map((p, i) => (i ? 'L' : 'M') + p).join('');
const deps = departements().map(d => ({ ...d, px: d.anneaux.map(a => a.map(proj)) })).filter(d => d.px.some(touche));
let contours = [], limites = deps.flatMap(d => d.px.filter(touche).map(a => trace(a) + 'Z'));
const terre = limites;   // les départements fermés : les alvéoles restent dedans, pas en mer

// contours des communes : demandés par --communes, gardés dans <dossier>/fonds/, repris ensuite sans réseau
const fonds = path.join(dossier, 'fonds'), fichier = d => path.join(fonds, `communes-${d}.json`);
if (cadre.l <= 160 && naissances.length) {
  if (option('--communes')) {
    fs.mkdirSync(fonds, { recursive: true });
    for (const d of deps) if (!fs.existsSync(fichier(d.dep))) {
      const r = await fetch(`https://geo.api.gouv.fr/communes?codeDepartement=${d.dep}&fields=code,contour&format=json&geometry=contour`);
      if (!r.ok) throw new Error(`geo.api.gouv.fr, département ${d.dep} : réponse ${r.status}`);
      const l = (await r.json()).filter(c => c.contour).map(c => (c.contour.type === 'Polygon' ? [c.contour.coordinates] : c.contour.coordinates).map(p => p[0]));
      fs.writeFileSync(fichier(d.dep), JSON.stringify(l), 'utf8');
      console.log(`contours du département ${d.dep} : ${l.length} communes`);
    }
  }
  if (deps.every(d => fs.existsSync(fichier(d.dep)))) {
    limites = [];
    for (const d of deps) {
      const anneaux = JSON.parse(fs.readFileSync(fichier(d.dep), 'utf8')).flat(), vus = new Map();
      // un côté qui n'appartient qu'à une commune du département est une limite de département
      const cle = (a, b) => { const x = a.join(), y = b.join(); return x < y ? x + ';' + y : y + ';' + x; };
      for (const a of anneaux) for (let i = 1; i < a.length; i++) { const k = cle(a[i - 1], a[i]); vus.set(k, (vus.get(k) || 0) + 1); }
      for (const a of anneaux) {
        const px = a.map(proj);
        if (!touche(px)) continue;
        contours.push(trace(px) + 'Z');
        let suite = [];
        const pose = () => { if (suite.length > 1) limites.push(trace(suite)); suite = []; };
        for (let i = 1; i < a.length; i++) if (vus.get(cle(a[i - 1], a[i])) === 1) { if (!suite.length) suite.push(px[i - 1]); suite.push(px[i]); } else pose();
        pose();
      }
    }
  } else console.log('La carte tient sur quelques cantons : ajouter --communes pour y dessiner les contours des communes.');
}
// départements à nommer : ceux où il y a des naissances ; emplacements possibles du plus proche au plus loin de leur milieu visible
const dansPoly = ([x, y], a) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) d = !d; return d; };
const noms = deps.filter(d => naissances.some(x => d.px.some(a => dansPoly(proj(x.l.xy), a)))).map(d => {
  const pts = [];
  for (let x = 20; x < W; x += 12) for (let y = 16; y < H - 24; y += 10) if (d.px.some(a => dansPoly([x, y], a))) pts.push([x, y]);
  const m = [0, 1].map(i => pts.reduce((s, p) => s + p[i], 0) / (pts.length || 1));
  return { nom: d.nom, points: pts.sort((a, b) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(b[0] - m[0], b[1] - m[1])).slice(0, 250) };
});

// --- les deux chiffres ---
const chiffre = (n, l) => `<div class="n">${n}</div><div class="l">${html(l)}</div>`;
const metiers = proches.map(s => metier(arbre.personnes[s])).filter(Boolean), chiffres = [];
if (metiers.length >= 5) {
  const [nom, libelle, k] = FAMILLES.map(([nom, libelle]) => [nom, libelle, metiers.filter(m => m.famille === nom).length]).sort((a, b) => b[2] - a[2])[0];
  if (k) chiffres.push(chiffre(Math.round(100 * k / metiers.length) + ' %', libelle));
}
if (ancetres.length >= 5) {
  // des lignées groupées : la part née autour du lieu de référence ; dispersées : le nombre de communes
  const part = 5 * Math.round(20 * autour(ref.xy) / ancetres.length);
  chiffres.push(part >= 40 || LR.commune ? chiffre(part + ' %', `nés à moins de ${rayon} km ${deLieu(ref.nom)}`) : chiffre(new Set(ancetres.map(x => x.l.cle)).size, 'communes de naissance différentes'));
}
if (chiffres.length < 2) {
  chiffres.push(`<div class="a-completer">À compléter : ${metiers.length < 5 ? `métiers (${metiers.length} connus, 5 au moins)` : ''}${metiers.length < 5 && ancetres.length < 5 ? ' et ' : ''}${ancetres.length < 5 ? `lieux de naissance (${ancetres.length} situés, 5 au moins)` : ''} pour que les chiffres s’affichent.</div>`);
  reste.push(`chiffres : ${metiers.length} métiers et ${ancetres.length} naissances situées, il en faut 5 de chaque`);
}

// --- textes ---
const D0 = decoupe(depart.nom), a0 = annees(depart), ln = depart.naissance?.lieu;
const ne = depart.sexe === 'F' ? 'née ' : depart.sexe === 'M' ? 'né ' : '';
const origine = a0.n ? `${ne}${ne ? 'en ' : ''}${a0.n}${ln ? ' ' + aLieu(ln) : ''}` : ln ? `${ne}${aLieu(ln)}` : '';
// le début annoncé est celui de l'ancêtre raconté : deux dates différentes sur l'affiche se contrediraient
const debut = raconte && annees(personne(arbre, raconte)).n;
const titre = config.titre || `Les ancêtres ${deLieu(depart.nom)}`;
let sousTitre = [origine, comptes.length ? `${comptes.length} ancêtre${comptes.length > 1 ? 's' : ''} retrouvé${comptes.length > 1 ? 's' : ''} sur ${gmax} générations${debut ? `, de ${Math.floor(debut / 10) * 10} à nos jours` : ''}` : 'arbre à compléter'].filter(Boolean).join(' · ');
if (mode === 'preuves') sousTitre = `Feuille de contrôle : en pâle, ${pales} ancêtre${pales > 1 ? 's' : ''} sur ${nommes} qu'une chaîne d'actes lus ne relie pas à ${decoupe(depart.nom).premier}`;
const nomFil = reglage.fil === 'pere' ? decoupe((personne(arbre, 2) || depart).nom).nom : '';
const legendeFil = !reglage.fil ? '' : `<div class="fil"><i></i>${reglage.fil === 'pere' ? (nomFil ? `Les ${html(nomFil)}, de père en fils` : 'De père en fils') : 'De mère en fille'}</div>`;
const conjoint = config.conjoint?.nom ? { ...decoupe(config.conjoint.nom), annee: config.conjoint.annee || '', lien: config.conjoint.lien || '' } : null;
const descendants = (config.descendants || []).filter(e => e?.nom);
if (descendants.length > 5) console.log(`${descendants.length} enfants dans config.json : au-delà de 5, les prénoms se touchent.`);
const manquent = 254 - Object.keys(cases).length - Array.from({ length: 254 }, (_, i) => i + 2).filter(s => !cases[s] && brancheFermee(arbre, s)).length;

const D = {
  cases, fermees, centre: { prenom: D0.prenom, nom: D0.nom, annee: a0.n || '' }, conjoint, descendants, raconte,
  carte: { cadre: [W, H], pxkm, centre: ref && LIEUX[ref.cle] ? ref.cle : null, lieux: Object.fromEntries(Object.values(LIEUX).map(l => [l.cle, { nom: l.nom, xy: proj(l.xy) }])),
    gens: naissances.map(x => ({ lieu: x.l.cle, br: x.s === 1 ? 'moi' : cote(x.s), an: annees(x.p).n || 0 })), contours, deps: limites, noms,
    ...(limites !== terre && { terre }) },   // avec --communes, les limites sont des segments ouverts : la terre part à part
};
const sortie = path.join(dossier, 'affiche'), base = { preuves: 'affiche-preuves', epreuve: 'epreuve-a4' }[mode] || 'affiche';
const page = path.join(sortie, base + '.html'), pdf = path.join(sortie, mode === 'epreuve' ? 'epreuve-a4.pdf' : `${base}-${format}.pdf`);
const L = larg + 2 * debord, HT = haut + 2 * debord;
// l'épreuve : une feuille A4 découpée dans l'affiche à taille réelle, au milieu du haut de l'éventail, là où sont les plus petits noms
const ex = Math.max(0, L / 2 - 105), ey = Math.min(Math.max(0, .14 * HT), Math.max(0, HT - 297));
const EPREUVE = mode !== 'epreuve' ? '' : `@page { size: 210mm 297mm; margin: 0; }
  html, body { width: 210mm; height: 297mm; overflow: hidden; margin: 0; background: var(--papier); }
  .page { margin: 0; box-shadow: none; position: fixed; left: -${ex.toFixed(1)}mm; top: -${ey.toFixed(1)}mm; }   /* fixed : l'affiche ne compte pas dans la largeur du document, Chrome ne la réduit pas */
  .epreuve { position: fixed; left: 8mm; bottom: 8mm; z-index: 2; background: #fff; padding: 2.5mm 3.5mm; font: 9pt/1.4 system-ui, sans-serif; color: #23211d; }
  .epreuve i { display: block; width: 100mm; border-top: .4mm solid; margin-top: 1.5mm; }`;
fs.mkdirSync(sortie, { recursive: true });
fs.writeFileSync(page, remplir(gabarit('affiche.html'), {
  TITRE: html(titre), SOUSTITRE: html(sousTitre), PAGE: mode === 'epreuve' ? '210mm 297mm' : `${L}mm ${HT}mm`, COTES: `width: ${L}mm; height: ${HT}mm; padding: ${debord}mm;`,
  PAPIER: reglage.fond === 'blanc' ? '#ffffff' : '#f6f0e4', EPREUVE,
  ETIQUETTE: mode === 'epreuve' ? `<div class="epreuve">Épreuve à taille réelle, format ${format}. Imprimer à 100 %, sans ajuster à la page : ce trait doit mesurer 10 cm.<i></i></div>` : '',
  HAUTEUR: `${hauteur.toFixed(2)}mm`, ZOOM: zoom, CLASSE: hauteur >= 530 ? 'haute' : '',
  TEINTES: LG.map(l => `--l${l.s}: ${l.couleur};`).join(' ') + ` --fil: ${reglage.fil_couleur || '#b3261e'};`,
  LIGNEES: LG.map(l => `<div style="--c:var(--l${l.s})"><b>${html(l.nom)}</b>${l.origine}</div>`).join('') + legendeFil,
  DROITE: chiffres.join('') + blocAieul, DONNEES: enScript(D), EVENTAIL: gabarit('affiche-eventail.js'), HEXAGONES: gabarit('affiche-carte.js'),
}), 'utf8');
console.log(`Affiche écrite : ${page}`);
console.log(`${larg} x ${haut} mm${debord ? `, plus ${debord} mm de fond perdu de chaque côté` : ''} ; ${manquent} cases vides sur 254 ; ${naissances.length} naissances sur la carte, ${Math.round(cadre.l)} km de large`);
if (pales && mode !== 'preuves') console.log(`${nommes - pales} noms sur ${nommes} sont reliés à la personne de départ par une chaîne d'actes lus ; --preuves montre les ${pales} autres`);
if (mode === 'epreuve') console.log('Épreuve : imprimer à 100 % sur une feuille A4, puis vérifier que le trait mesure 10 cm et que les noms se lisent');
signaler(absents);
if (reste.length) console.log(`Reste à compléter (consignes visibles à l'écran, absentes de l'impression) :\n  ${reste.join('\n  ')}`);

if (option('--pdf')) {
  const candidats = [process.env.CHROME,
    ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(d => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const chrome = candidats.find(c => c && fs.existsSync(c));
  if (!chrome) throw new Error('Chrome introuvable : indiquer son chemin dans la variable CHROME, ou ouvrir la page et imprimer en PDF');
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'genealogic-chrome-'));
  fs.rmSync(pdf, { force: true });
  try {
    execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 90000 });
  } finally { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
  if (!fs.existsSync(pdf)) throw new Error('Chrome n\'a pas écrit le PDF');
  console.log(`PDF écrit : ${pdf}`);
}
