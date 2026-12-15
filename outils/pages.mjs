// Ce que le site et l'affiche ont en commun : lecture de l'arbre, dates, lieux, métiers, réglages par défaut.
// Tout réglage laissé vide dans config.json est déduit de l'arbre, pour qu'une page sorte dès la première personne saisie.
import fs from 'node:fs';
import path from 'node:path';
import { RACINE, annee, canonique, lignee, personne } from './arbre.mjs';

const lireJson = f => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));
export const gabarit = f => fs.readFileSync(path.join(RACINE, 'gabarits', f), 'utf8');
// « < » échappé : un texte de l'arbre ne peut pas fermer la balise script.
export const enScript = o => JSON.stringify(o).replace(/</g, '\\u003c');
export const html = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Remplace les __REPERES__ d'un gabarit ; un repère oublié est une erreur, pas un trou dans la page.
export function remplir(texte, valeurs) {
  return texte.replace(/__([A-Z]+)__/g, (m, k) => {
    if (!(k in valeurs)) throw new Error(`repère ${m} sans valeur`);
    return valeurs[k];
  });
}

// --- noms ---
export function decoupe(nom) {
  const m = nom.replace(/\s*\[\?\]/g, '').replace(/\s*\(.*?\)/g, '').trim().split(/\s+/);
  let i = m.length - 1;
  while (i > 1 && /^(de|du|des|le|la|les)$/i.test(m[i - 1])) i--;
  return m.length < 2 ? { prenom: m[0], premier: m[0], nom: '' } : { prenom: m.slice(0, i).join(' '), premier: m[0], nom: m.slice(i).join(' ') };
}
export const deLieu = l => /^Le /.test(l) ? 'du ' + l.slice(3) : /^Les /.test(l) ? 'des ' + l.slice(4) : /^[AEIOUYÉÈÊÎŒH]/i.test(l) ? "d'" + l : 'de ' + l;
export const aLieu = l => /^Le /.test(l) ? 'au ' + l.slice(3) : /^Les /.test(l) ? 'aux ' + l.slice(4) : 'à ' + l;

// --- dates ---
const sure = d => { const a = annee(d); return a && !a.borne ? a : null; };
export const annees = p => ({
  n: sure(p.naissance?.date)?.annee ?? null,
  d: p.vivant ? null : sure(p.deces?.date)?.annee ?? null,
  m: sure(p.mariage?.date)?.annee ?? null,
  ...(p.vivant && { vivant: true }),
});
// Affiche : « 1756-1812 », « ? » pour l'année qui manque, « ≈ 1782 » quand seule une autre année atteste la personne.
// Une borne (« av. 1805 ») n'est jamais montrée comme un décès.
export function datesCourtes(arbre, s) {
  const p = personne(arbre, s), a = annees(p);
  if (p.vivant) return a.n ? String(a.n) : '';
  if (a.n || a.d) {
    const d = a.d ? (sure(p.deces.date).approx ? 'v. ' : '') + a.d : '?';
    return a.n && a.d ? `${a.n}-${d}` : `${a.n || '?'} - ${d}`;
  }
  const conj = s > 1 && personne(arbre, s % 2 ? s - 1 : s + 1), enf = s > 1 && personne(arbre, Math.floor(s / 2));
  const atteste = a.m || (conj && annees(conj).m) || (enf && (annees(enf).n || annees(enf).m));
  return atteste ? `≈ ${atteste}` : '';
}

// --- lieux ---
const plat = t => t.replace(/œ/gi, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^st /, 'saint ').replace(/^ste /, 'sainte ');
export function lieux() {
  const index = {};
  for (const [dep, l] of Object.entries(lireJson('fonds/communes.json'))) for (const nom in l) (index[plat(nom)] ??= {})[dep] = l[nom];
  const absents = new Set();
  // Rend { cle, nom, xy: [longitude, latitude] } ; `coord` dans l'arbre prime (étranger, hameau, commune disparue).
  const trouver = x => {
    if (!x?.lieu) return null;
    const cle = `${x.lieu}|${x.dep || x.pays || ''}`;
    if (Array.isArray(x.coord) && x.coord.length === 2) return { cle, nom: x.lieu, xy: x.coord };
    if (!x.pays || x.pays === 'France') {
      const c = index[plat(x.lieu.replace(/\s+\d+(er|e|ème)?(\s+arrondissement)?$/i, ''))], deps = c ? Object.keys(c) : [];
      if (x.dep && c?.[x.dep]) return { cle, nom: x.lieu, xy: c[x.dep] };
      if (!x.dep && deps.length === 1) return { cle, nom: x.lieu, xy: c[deps[0]] };
    }
    const p = plat(x.lieu), proches = x.dep ? Object.keys(index).filter(k => index[k][x.dep] && k.startsWith(p + ' ')) : [];
    absents.add(`${x.lieu} (${x.dep || x.pays || 'département non précisé'})${proches.length ? ' : peut-être ' + proches.slice(0, 3).join(', ') : ''}`);
    return null;
  };
  return { trouver, absents };
}
export const departements = () => lireJson('fonds/departements.json');
export function signaler(absents) {
  if (absents.size) console.log(`Lieux non placés sur la carte (vérifier l'orthographe et le département, ou ajouter "coord": [longitude, latitude]) :\n  ${[...absents].sort().join('\n  ')}`);
}

// --- métiers : le premier cité compte, l'ordre des familles départage ---
export const FAMILLES = [
  ['Travail de la terre', 'de cultivateurs, laboureurs et fermiers', /cultivat|agricult|laboureu|fermi|métay|closi|bordag|\bcolon|propriétaire|herbag|\bberg|jardini|vigneron|ménager\b/],
  ['Journaliers et domestiques', 'de journaliers et de domestiques', /journali|manouvri|domestique|servante|man(œ|oe)uvre|terrassier|cocher|cuisini|charretier|indigent/],
  ['Mer, rivières et mines', 'de marins, pêcheurs et mineurs', /\bmarin|matelot|pêcheu|goémon|batelier|\bmineur|carrier|saunier|paludier/],
  ['Artisans et ouvriers', "d'artisans et d'ouvriers", /charron|sabotier|tisserand|mulquini|toilier|tuilier|maréchal|charpentier|cloutier|couvreur|tailleu|scieur|menuisier|meunier|vitrier|boulang|brasseu|bouch|cordonnier|bourreli|maçon|tonnelier|serrurier|forgeron|fileu|filandi|couturi|blanchiss|lingère|charcutier|cardeu|tissier|filassier|ouvri/],
  ['Commerce et services', 'de commerçants et de gens de service', /marchand|épici|aubergiste|cabaretier|buraliste|garde|cantonnier|institut|soldat|militaire|gendarme|notaire|\bsieur|receveur|employé/],
];
export function metier(p) {
  if (!p.metier || /sans profession|ménagère/i.test(p.metier)) return null;
  const premier = p.metier.split(/[;,(]| puis | et /)[0].trim().toLowerCase()
    .replace(/trice\b/, 'teur').replace(/ière\b/, 'ier').replace(/euse\b/, 'eur').replace(/ande\b/, 'and');
  return { premier, famille: FAMILLES.find(f => f[2].test(premier))?.[0] || 'Autres' };
}

// --- lignées ---
const ORIGINE = { 4: 'le père du père', 5: 'la mère du père', 6: 'le père de la mère', 7: 'la mère de la mère' };
const COULEURS = { 4: ['#8a4b2a', '#7fd6ff'], 5: ['#3f5a3c', '#c7a6ff'], 6: ['#45586b', '#7ff0c8'], 7: ['#8b9a7a', '#ff9ec7'] };
export function lignees(arbre, config) {
  return [4, 5, 6, 7].map(s => {
    const c = config.lignees?.[s] || {}, p = personne(arbre, s);
    const nom = c.nom || (p && decoupe(p.nom).nom) || '';
    const hexa = (v, defaut) => {
      if (v && !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`config.json, lignée ${s} : couleur « ${v} », attendu #rrggbb`);
      return v || defaut;
    };
    return { s, nom: nom || 'à compléter', origine: ORIGINE[s], couleur: hexa(c.couleur, COULEURS[s][0]), couleur_site: hexa(c.couleur_site, COULEURS[s][1]) };
  });
}
// Le père prend la couleur de son propre père, la mère celle du sien ; la personne de départ n'en a pas.
export const cote = s => (s === 1 ? null : String(s === 2 ? 4 : s === 3 ? 6 : lignee(s)));

// Sosa saisis, sans les doubles d'un implexe.
export const sosas = arbre => Object.keys(arbre.personnes).map(Number).filter(s => canonique(arbre, s) === s).sort((a, b) => a - b);
