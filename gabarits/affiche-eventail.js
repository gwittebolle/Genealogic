// L'éventail d'ascendance de l'affiche : huit générations, couleurs pleines par lignée, sans niveaux de preuve.
// D.cases[sosa] = { premier, nom, dates, sansNom, fil, pale } ; D.fermees = [{ sosa, texte }] : parents inconnus, zone hachurée au-dessus.
// fil : la case prend la couleur --fil (lignée du nom ou des mères) ; pale : feuille de contrôle, lien non prouvé jusqu'au centre.
function dessinerEventail(svg, D) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const R = [0, 70, 132, 194, 262, 338, 424, 530, 640], GMAX = 8, SPAN = 240, A0 = -SPAN / 2;
  const rad = d => d * Math.PI / 180, pt = (r, a) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a))];
  const gen = n => Math.floor(Math.log2(n)) + 1;
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue('--' + k).trim();
  const couleur = n => { if (D.cases[n]?.fil) return v('fil'); if (n < 4) return v('centre'); while (n >= 8) n = Math.floor(n / 2); return v('l' + n); };
  const clair = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .3; };
  const encreSur = c => clair(c) ? v('encre') : '#fffdf8';
  const secteur = (r0, r1, a0, a1) => {
    const g = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${g} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${g} 0 ${x3},${y3}Z`;
  };
  const angles = n => { const nb = 2 ** (gen(n) - 1), pas = SPAN / nb, a0 = A0 + (n - nb) * pas; return [a0, a0 + pas]; };
  // case vide sous une zone « parents inconnus »
  const ferme = n => D.fermees.some(f => { for (let m = n; m >= f.sosa; m = Math.floor(m / 2)) if (m === f.sosa) return true; return false; });

  const W = R[GMAX] + 6, H = W + R[GMAX] * .5 + 4;
  svg.setAttribute('viewBox', `${-W} ${-W} ${2 * W} ${H}`);
  const motif = el('pattern', { id: 'hachure', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, el('defs', {}, svg));
  el('rect', { width: 7, height: 7, fill: '#e2dccf' }, motif);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 7, stroke: '#a39b8d', 'stroke-width': 2 }, motif);

  for (let g = 2; g <= GMAX; g++) for (let n = 2 ** (g - 1); n < 2 ** g; n++) {
    const a = D.cases[n], [a0, a1] = angles(n), c = couleur(n);
    el('path', { d: secteur(R[g - 1], R[g], a0, a1), stroke: v('papier'), 'stroke-width': g > 7 ? .7 : 1.4, fill: a ? c : ferme(n) ? 'url(#hachure)' : v('vide'), ...(a?.pale && { 'fill-opacity': .25 }) }, svg);
    if (!a) continue;
    const am = (a0 + a1) / 2, rm = (R[g - 1] + R[g]) / 2, [x, y] = pt(rm, am), fs = [0, 0, 13, 12, 10, 9.5, 9, 8, 6.8][g];
    const NOM = a.sansNom ? a.nom : a.nom.toUpperCase();
    let lignes, rot, long = 0;
    if (g <= 3) { rot = am; lignes = [a.premier, NOM, a.dates]; }
    else {
      rot = am >= 0 ? am - 90 : am + 90;
      long = R[g] - R[g - 1] - 6;
      const largeur = rm * rad(a1 - a0) - 3, rangs = Math.max(1, Math.floor(largeur / (fs * 1.08)));
      const tient = t => t.length * fs * .56 <= long;
      const coupe = t => tient(t) ? t : t.slice(0, Math.max(3, Math.floor(long / (fs * .56)) - 1)) + '.';
      const entier = `${a.premier} ${NOM}`.trim();
      if (g === 7 && tient(entier)) lignes = [entier, a.dates];
      else if (rangs >= 3) lignes = [a.premier, NOM, a.dates];
      else if (rangs === 2) lignes = [tient(entier) ? entier : `${a.premier[0]}. ${NOM}`, a.dates];
      else lignes = [NOM];
      lignes = lignes.map(t => t && coupe(t));
    }
    const t = el('text', { transform: `translate(${x},${y}) rotate(${rot})`, 'text-anchor': 'middle', 'font-size': fs, fill: a.pale ? v('encre') : encreSur(c), 'font-family': g <= 3 ? 'Georgia, serif' : 'system-ui, sans-serif', ...(a.pale && { opacity: .45 }) }, svg);
    const avecPrenomSeul = lignes.length === 3;
    lignes.map((l, i) => [l, i]).filter(([l]) => l).forEach(([l, i], k, arr) => {
      const s = el('tspan', { x: 0, dy: k === 0 ? `${(-(arr.length - 1) / 2) * 1.12 + .35}em` : '1.12em' }, t);
      const estDate = lignes.length > 1 && i === lignes.length - 1;
      if (estDate) s.setAttribute('opacity', .85);
      else if (!a.sansNom && (avecPrenomSeul ? i === 1 : i === 0)) s.setAttribute('font-weight', 600);
      s.textContent = l;
      // mesuré une fois écrit : un nom en capitales plus long que sa case se réduit
      const reel = long && s.getComputedTextLength();
      if (reel > long) s.setAttribute('font-size', (fs * long / reel).toFixed(2));
    });
  }

  // branches fermées : un trait épais au-dessus de l'enfant, la raison au milieu de la zone hachurée
  D.fermees.forEach(({ sosa, deux, texte }) => {
    const g = gen(sosa); if (g > GMAX) return;
    const a0 = angles(sosa)[0], a1 = angles(deux ? sosa + 1 : sosa)[1], [x0, y0] = pt(R[g - 1], a0 + .4), [x1, y1] = pt(R[g - 1], a1 - .4);
    el('path', { d: `M${x0},${y0}A${R[g - 1]},${R[g - 1]} 0 0 1 ${x1},${y1}`, fill: 'none', stroke: '#23211d', 'stroke-width': 3.5 }, svg);
    const am = (a0 + a1) / 2, rm = (R[g - 1] + R[GMAX]) / 2, fs = Math.min(13, (rm * rad(a1 - a0) - 4) / 1.2), [x, y] = pt(rm, am);
    if (fs < 7 || texte.length * fs * .5 > R[GMAX] - R[g - 1] - 8) return;
    el('text', { transform: `translate(${x},${y}) rotate(${am >= 0 ? am - 90 : am + 90})`, 'text-anchor': 'middle', dy: '.35em', 'font-size': fs, fill: '#23211d', 'font-family': 'Georgia, serif', 'font-style': 'italic',
      'paint-order': 'stroke', stroke: '#efe9dc', 'stroke-width': 4 }, svg).textContent = texte;
  });

  // au centre : la personne de départ
  el('circle', { r: R[1], fill: v('or'), stroke: v('papier'), 'stroke-width': 2 }, svg);
  const ecrit = (t, x, y, o = {}) => { const e = el('text', { x, y, 'text-anchor': 'middle', 'font-size': 13, fill: v('encre'), 'font-family': 'Georgia, serif', ...o }, svg); e.textContent = t; return e; };
  const serre = (t, fs) => Math.min(fs, 126 / (t.length * .62));   // le nom tient dans le cercle
  ecrit(D.centre.prenom, 0, D.centre.nom ? -11 : 4, { 'font-size': serre(D.centre.prenom, 19) });
  if (D.centre.nom) ecrit(D.centre.nom.toUpperCase(), 0, 11, { 'font-size': serre(D.centre.nom, 19) * .97, 'font-weight': 700 });
  if (D.centre.annee) ecrit(D.centre.annee, 0, 31);

  // dans le creux de l'éventail : conjoint et descendance, s'il y en a dans config.json
  const gris = { 'font-style': 'italic', fill: v('gris') }, trait = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: v('gris'), 'stroke-width': 1.2 }, svg);
  let y0 = R[1] + 2;
  if (D.conjoint) {
    const { prenom, nom, annee, lien } = D.conjoint, lignes = [[prenom], [nom.toUpperCase(), { 'font-weight': 700 }], [annee]].filter(l => l[0]);
    const large = Math.max(116, 24 + 9.5 * Math.max(...lignes.map(l => String(l[0]).length)));
    trait(0, y0, 0, y0 + 18);
    el('rect', { x: -large / 2, y: y0 + 18, width: large, height: 14 + 14.5 * lignes.length, rx: 18, fill: v('centre') }, svg);
    lignes.forEach(([t, o], i) => ecrit(t, 0, y0 + 36.5 + 14.5 * i, o));
    y0 += 34 + 14.5 * lignes.length;
    if (lien) { ecrit(lien, 0, y0 + 15.5, gris); y0 += 22; }
  }
  const enfants = D.descendants;
  if (enfants.length) {
    const pas = enfants.length > 1 ? Math.min(190, 340 / (enfants.length - 1)) : 0, xs = enfants.map((e, i) => (i - (enfants.length - 1) / 2) * pas), yb = y0 + 16;
    trait(0, y0, 0, yb);
    if (pas) trait(xs[0], yb, xs.at(-1), yb);
    enfants.forEach((e, i) => {
      const x = xs[i]; let y = yb + 14;
      trait(x, yb, x, y);
      ecrit(e.nom, x, y += 16);
      if (e.annee) ecrit(e.annee, x, y += 15.5, gris);
      if (!e.enfants?.length) return;
      trait(x, y + 8, x, y + 23); y += 25;
      const seul = e.enfants.length === 1;
      e.enfants.forEach(p => { ecrit(seul || !p.annee ? p.nom : `${p.nom}, ${p.annee}`, x, y += 16, { 'font-style': 'italic' }); if (seul && p.annee) ecrit(p.annee, x, y += 15.5, gris); });
    });
  }

  // l'ancêtre raconté, au-delà de la 8e génération : un rond par génération dans l'axe de son descendant, plein pour lui
  if (D.raconte && gen(D.raconte) > GMAX) {
    const G = gen(D.raconte), n8 = Math.floor(D.raconte / 2 ** (G - GMAX)), am = angles(n8).reduce((a, b) => a + b) / 2, c = couleur(n8);
    for (let g = GMAX + 1; g <= G; g++) {
      const [cx, cy] = pt(R[GMAX] + 10 + 14 * (g - GMAX - 1), am);
      el('circle', g < G ? { cx, cy, r: 4.3, fill: 'none', stroke: c, 'stroke-width': 1.4 } : { cx, cy, r: 5, fill: c }, svg);
    }
  }
}
