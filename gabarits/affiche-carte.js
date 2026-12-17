// La carte de l'affiche : un hexagone par naissance, sur une grille commune, groupés par commune et par lignée.
// o : cadre [largeur, hauteur], pxkm (unités par km), lieux { cle: { nom, xy } } déjà projetés, gens [{ lieu, br, an }], centre (clé du lieu de référence),
//     contours [tracés des communes], deps [tracés des départements], noms [{ nom, points }] (départements à nommer, emplacements possibles),
//     terre [départements fermés, si deps ne l'est pas] : une alvéole ne tombe pas en mer.
// Une naissance hors du cadre devient une flèche au bord, avec sa distance au lieu de référence.
function carteHexagones(svg, o) {
  const NS = 'http://www.w3.org/2000/svg', ALV = o.pxkm < 1 ? 2.8 : 6.5, TAILLE = 11,   // hexagones plus petits quand la carte couvre plusieurs régions : assez pour que les communes du littoral restent à terre sans partir à 100 km
     ff = 'system-ui, sans-serif', encre = '#23211d', gris = '#786e60';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const [W, H] = o.cadre, couleur = br => br === 'moi' ? 'var(--or)' : `var(--l${br})`, position = l => o.lieux[l].xy;
  const boite = t => { const b = t.getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; };
  const chevauche = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el('rect', { width: W, height: H }, el('clipPath', { id: 'cadre-carte' }, el('defs', {}, svg)));
  const g = el('g', { 'clip-path': 'url(#cadre-carte)', fill: 'none', 'stroke-linejoin': 'round' }, svg);
  o.contours.forEach(d => el('path', { d, stroke: '#e3d8c4', 'stroke-width': .7 }, g));
  o.deps.forEach(d => el('path', { d, ...(o.contours.length ? { stroke: '#a59d8e', 'stroke-width': 1.6, 'stroke-dasharray': '6 3' } : { stroke: '#cfc3ac', 'stroke-width': 1 }) }, g));

  // règle graduée, d'une longueur ronde adaptée à l'échelle
  const pas = [1, 2, 5, 10, 25, 50, 100, 200].find(k => 2 * k * o.pxkm >= 100) || 200, u = pas * o.pxkm, rx = W - 14 - 2 * u, ry = H - 9;
  el('line', { x1: rx, y1: ry, x2: rx + 2 * u, y2: ry, stroke: gris, 'stroke-width': 1.3 }, svg);
  [0, 1, 2].forEach(i => el('line', { x1: rx + i * u, y1: ry - 4, x2: rx + i * u, y2: ry, stroke: gris, 'stroke-width': 1.3 }, svg));
  [[pas, rx + u, 'middle'], [`${2 * pas} km`, rx + 2 * u, 'end']].forEach(([t, x, a]) => el('text', { x, y: ry - 7, 'text-anchor': a, 'font-size': 9.5, fill: gris, 'font-family': ff }, svg).textContent = t);
  const prises = [[rx - 6, ry - 20, W, H]];

  const dedans = l => { const [x, y] = position(l); return x > ALV && x < W - ALV && y > ALV && y < H - ALV; };
  const parLieu = {};
  o.gens.forEach(p => (parLieu[p.lieu] = parLieu[p.lieu] || []).push(p));

  // grille commune à toute la carte : deux communes voisines ne se chevauchent jamais et gardent une case vide entre elles
  const hexagone = (x, y, s) => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const pris = new Set(), hexas = [], boites = {};
  // la terre : un tracé invisible des départements fermés, pour savoir si une case tombe en mer
  const terre = el('path', { d: (o.terre || o.deps).join(''), fill: 'none', stroke: 'none' }, svg), surTerre = (x, y) => terre.isPointInFill(new DOMPoint(x, y));
  const surCarte = Object.keys(parLieu).filter(dedans).sort((a, b) => parLieu[b].length - parLieu[a].length);
  surCarte.forEach(lieu => {
    const [px, py] = position(lieu), ici = [...parLieu[lieu]].sort((a, b) => a.br.localeCompare(b.br) || a.an - b.an);
    // les cases libres les plus proches du bourg, rangées par angle : chaque lignée forme un quartier
    const r0 = Math.round(py / (1.5 * ALV)), libres = [];
    for (let r = r0 - 12; r <= r0 + 12; r++) {
      const q0 = Math.round(px / (Math.sqrt(3) * ALV) - r / 2);
      for (let q = q0 - 12; q <= q0 + 12; q++) {
        if (pris.has(q + ',' + r)) continue;
        const x = Math.sqrt(3) * ALV * (q + r / 2), y = 1.5 * ALV * r;
        libres.push({ q, r, x, y, d: Math.hypot(x - px, y - py) });
      }
    }
    // les cases à terre d'abord ; un lieu hors des départements dessinés (étranger) garde les plus proches, où qu'elles soient
    libres.sort((a, b) => a.d - b.d);
    const aTerre = surTerre(px, py), terriennes = [];
    if (aTerre) for (const c of libres) { if (surTerre(c.x, c.y)) terriennes.push(c); if (terriennes.length === ici.length) break; }
    const cases = (terriennes.length === ici.length ? terriennes : libres).slice(0, ici.length);
    cases.sort((a, b) => Math.atan2(a.y - py, a.x - px) - Math.atan2(b.y - py, b.x - px));
    cases.forEach(({ q, r, x, y }, i) => {
      [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].forEach(([dq, dr]) => pris.add((q + dq) + ',' + (r + dr)));
      hexas.push({ lieu, b: [x - ALV, y - ALV, x + ALV, y + ALV] });
      el('polygon', { points: hexagone(x, y, ALV * .91), fill: couleur(ici[i].br), stroke: 'var(--papier)', 'stroke-linejoin': 'round' }, svg);
    });
    boites[lieu] = [Math.min(...cases.map(c => c.x)) - ALV, Math.min(...cases.map(c => c.y)) - ALV, Math.max(...cases.map(c => c.x)) + ALV, Math.max(...cases.map(c => c.y)) + ALV];
  });
  prises.push(...hexas.map(h => h.b));

  // naissances hors du cadre : une flèche par direction, les communes voisines (moins de 20° d'écart) partagent la leur
  const c0 = [W / 2, H / 2], ref = o.centre ? position(o.centre) : c0, groupes = [];
  Object.keys(parLieu).filter(l => !dedans(l)).forEach(l => {
    const [tx, ty] = position(l), a = Math.atan2(ty - c0[1], tx - c0[0]);
    let gr = groupes.find(x => Math.abs(x.a - a) < .35);
    if (!gr) groupes.push(gr = { a, lieux: [], gens: [] });
    gr.lieux.push(l); gr.gens.push(...parLieu[l]);
  });
  groupes.forEach(gr => {
    const ux = Math.cos(gr.a), uy = Math.sin(gr.a), m = 14;
    const t = Math.min(Math.abs(ux) > 1e-6 ? (W / 2 - m) / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? (H / 2 - m) / Math.abs(uy) : Infinity);
    const ex = c0[0] + ux * t, ey = c0[1] + uy * t, bx = ex - ux * 22, by = ey - uy * 22, f = el('g', {}, svg);
    el('line', { x1: bx, y1: by, x2: ex, y2: ey, stroke: encre, 'stroke-width': 1.5 }, f);
    const pointe = k => [ex - 7 * Math.cos(gr.a + k), ey - 7 * Math.sin(gr.a + k)].join(',');
    el('polygon', { points: `${ex},${ey} ${pointe(.45)} ${pointe(-.45)}`, fill: encre }, f);
    const kms = gr.lieux.map(l => Math.round(Math.hypot(position(l)[0] - ref[0], position(l)[1] - ref[1]) / o.pxkm)), k0 = Math.min(...kms), k1 = Math.max(...kms);
    const noms = [...new Set(gr.lieux.sort((a, b) => parLieu[b].length - parLieu[a].length).map(l => o.lieux[l].nom))], montres = noms.length > 6 ? [...noms.slice(0, 5), `${noms.length - 5} autres`] : noms;
    const rangs = montres.reduce((r, l, i) => (i % 2 ? r[r.length - 1] += ', ' + l : r.push(l), r), []).map((l, i, tt) => i < tt.length - 1 ? l + ',' : l);
    const parBr = {}; gr.gens.forEach(p => parBr[p.br] = (parBr[p.br] || 0) + 1);
    const lignes = [...rangs.map(l => [l, encre, TAILLE, 600]), [k0 === k1 ? `${k0} km` : `${k0} à ${k1} km`, gris, 9.5, 400],
      ...Object.entries(parBr).map(([br, k]) => [`${k} naissance${k > 1 ? 's' : ''}`, couleur(br), 9.5, 600])];
    const w = Math.max(...lignes.map(([s, , fs]) => s.length * fs * .55)), h = 4 + lignes.length * 11.5;
    const place = (x, y) => {
      x = Math.min(Math.max(x, 4), W - w - 4); y = Math.min(Math.max(y, 2), H - h - 2);
      return { x, y, libre: !prises.some(b => chevauche(b, [x, y, x + w, y + h])) };
    };
    // d'abord à côté de la flèche (le bord de carte est vide), sinon sous son pied, puis de plus en plus loin
    const my = (by + ey) / 2 - h / 2, ax = bx - ux * 4 - w / 2, ay = by - uy * 4 + 4;
    let p = [place(Math.max(bx, ex) + 6, my), place(Math.min(bx, ex) - 6 - w, my), place(ax, ay)].find(q => q.libre) || place(ax, ay);
    for (let k = 1; !p.libre && k < 40; k++) { const c = [place(ax - 6 * k, ay), place(ax + 6 * k, ay), place(ax, ay + 4 * k), place(ax, ay - 4 * k)].find(q => q.libre); if (c) p = c; }
    prises.push([p.x, p.y, p.x + w, p.y + h], [Math.min(bx, ex) - 4, Math.min(by, ey) - 4, Math.max(bx, ex) + 4, Math.max(by, ey) + 4]);
    const txt = el('text', { 'text-anchor': 'middle', 'font-family': ff, 'paint-order': 'stroke', stroke: 'var(--papier)', 'stroke-width': 3 }, f);
    lignes.forEach(([s, fill, fs, fw], i) => { el('tspan', { x: p.x + w / 2, y: p.y + 10 + i * 11.5, 'font-size': fs, 'font-weight': fw, fill }, txt).textContent = s; });
  });

  // noms des communes, les plus peuplées d'abord : à la place qui recouvre le moins d'hexagones et d'autres noms ; sans place, une commune n'est pas nommée
  const poids = l => l === o.centre ? Infinity : parLieu[l].length;
  surCarte.sort((a, b) => poids(b) - poids(a)).forEach(l => {
    const [x0, y0, x1, y1] = boites[l], fs = TAILLE, e = 3;
    const t = el('text', { 'font-size': fs, fill: encre, 'font-family': ff, 'font-weight': 600, 'paint-order': 'stroke', stroke: 'var(--papier)', 'stroke-width': 3 }, svg);
    t.textContent = o.lieux[l].nom;
    const L = t.getComputedTextLength(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + fs * .35;
    const places = [[cx - L / 2, y0 - e], [x1 + e, cy], [x0 - e - L, cy], [cx - L / 2, y1 + fs], [x1 + e, y0 + fs * .6], [x0 - e - L, y0 + fs * .6], [x1 + e, y1], [x0 - e - L, y1], [cx, y0 - e], [cx - L, y0 - e], [cx, y1 + fs], [cx - L, y1 + fs]];
    // un nom ne touche pas l'hexagone d'une autre commune : on le croirait sien
    const siens = new Set(hexas.filter(h => h.lieu === l).map(h => h.b)), autres = prises.filter(b => !siens.has(b)), hex = new Set(hexas.map(h => h.b));
    const gene = ([x, y]) => {
      const b = [x - 1, y - fs * .8, x + L + 1, y + fs * .22], hors = b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2;
      return (hors ? 1e6 : 0) + autres.reduce((s, q) => { const mg = hex.has(q) ? 4 : 0; return s + Math.max(0, Math.min(b[2] + mg, q[2]) - Math.max(b[0] - mg, q[0])) * Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])); }, 0);
    };
    const [x, y] = places.reduce((m, p) => gene(p) < gene(m) - 1 ? p : m);
    if (gene([x, y]) > (l === o.centre ? Infinity : .1 * L * fs)) { t.remove(); return; }
    t.setAttribute('x', x); t.setAttribute('y', y);
    prises.push([x - 4, y - fs * .8, x + L + 4, y + fs * .22]);
  });

  // noms des départements, en dernier : au plus près de leur milieu, là où rien n'est écrit
  o.noms.forEach(({ nom, points }) => {
    const t = el('text', { 'font-size': 12, 'letter-spacing': '.2em', 'text-anchor': 'middle', fill: '#a59d8e', 'font-family': ff }, svg);
    t.textContent = nom.toUpperCase();
    const b = boite(t), w = b[2] - b[0] + 8, p = points.find(([x, y]) => x - w / 2 > 4 && x + w / 2 < W - 4 && !prises.some(q => chevauche(q, [x - w / 2, y - 12, x + w / 2, y + 4])));
    if (!p) { t.remove(); return; }
    t.setAttribute('x', p[0]); t.setAttribute('y', p[1]);
    prises.push([p[0] - w / 2, p[1] - 12, p[0] + w / 2, p[1] + 4]);
  });
}
