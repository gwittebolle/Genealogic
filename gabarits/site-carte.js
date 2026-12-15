// Onglet « Territoires » du site (carte des naissances) : s'appuie sur les globales du script de la page (D, P, F, suivre, chaine, COUL…).
(() => {
  const cc = document.getElementById('carte'), cx = cc.getContext('2d');
  const LAT0 = 46.6, KX = Math.cos(LAT0 * Math.PI / 180) * 1000;
  const proj = ([lon, lat]) => [(lon - 2.5) * KX, -(lat - LAT0) * 1000];
  // une pastille par commune, ses naissances triées par année
  const lieux = {};
  for (const p of Object.values(P)) if (p.l && p.an.n) (lieux[p.l] = lieux[p.l] || { cle: p.l, nom: D.LIEUX[p.l].nom, xy: proj(D.LIEUX[p.l].xy), gens: [] }).gens.push(p);
  const L = Object.values(lieux);
  L.forEach(l => l.gens.sort((a, b) => a.an.n - b.an.n));
  const AN1 = D.annee, AN0 = L.length ? Math.floor(Math.min(...L.map(l => l.gens[0].an.n)) / 10) * 10 : AN1 - 10;
  const fond = D.FOND.map(d => ({ nom: d.nom, centre: proj(d.centre), anneaux: d.anneaux.map(a => a.map(proj)) }));
  let v = { k: 1, x: 0, y: 0 }, vc = null, an = AN1, joue = null, sv = null, choisi = null;

  // la métropole va de -5,2 à 9,6 degrés de longitude et de 41,3 à 51,1 de latitude
  const [fx0, fy1] = proj([-5.2, 41.3]), [fx1, fy0] = proj([9.6, 51.1]);
  const france = () => ({ k: Math.min(W / (fx1 - fx0), H / (fy1 - fy0)) * .92, x: -(fx0 + fx1) / 2, y: -(fy0 + fy1) / 2 });
  const cadre = () => {
    // la vue d'ensemble cadre toutes les naissances ; la France entière se voit avec le bouton ◎
    if (!L.length) return france();
    const pts = L.map(l => l.xy), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min(Math.max(W - 300, 160) / Math.max(x1 - x0, 60), Math.max(H - 240, 160) / Math.max(y1 - y0, 60));
    return { k, x: -(x0 + x1) / 2, y: -(y0 + y1) / 2 - 20 / k };
  };
  const ecran = xy => [W / 2 + (xy[0] + v.x) * v.k, H / 2 + (xy[1] + v.y) * v.k];
  const taille = () => { cc.width = W * dpr; cc.height = H * dpr; };

  function dessine(t) {
    requestAnimationFrame(dessine);
    if (window.ONGLET !== 'carte') return;
    if (cc.width !== Math.round(W * dpr)) taille();
    if (vc) { for (const c of ['k', 'x', 'y']) v[c] += (vc[c] - v[c]) * .14; if (Math.abs(vc.k - v.k) < .001 * v.k && Math.hypot(vc.x - v.x, vc.y - v.y) < .2) { v = vc; vc = null; } }
    const k = v.k, px = 1 / k;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    cx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 + v.x * k), dpr * (H / 2 + v.y * k));
    // départements
    cx.lineWidth = px; cx.strokeStyle = 'rgba(140,200,255,.3)'; cx.fillStyle = 'rgba(127,214,255,.028)'; cx.lineJoin = 'round';
    for (const d of fond) for (const a of d.anneaux) { cx.beginPath(); a.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); cx.fill(); cx.stroke(); }
    cx.font = `${11 * px}px ${css('--mono')}`; cx.textAlign = 'center'; cx.fillStyle = 'rgba(130,150,173,.5)';
    if (k > .28) for (const d of fond) cx.fillText(d.nom.toUpperCase().split('').join(' '), d.centre[0], d.centre[1]);
    // le fil : de la naissance de la personne de départ à celle de l'ancêtre suivi
    const fil = chaine(F).map(n => P[n]).filter(p => lieux[p.l]).reverse(), surFil = new Set(fil.map(p => p.l));
    if (fil.length > 1) {
      cx.strokeStyle = COUL.fil; cx.lineWidth = 1.8 * px; cx.shadowColor = COUL.fil; cx.shadowBlur = 12 * dpr; cx.globalAlpha = .85;
      cx.beginPath(); fil.forEach((p, i) => { const q = lieux[p.l].xy; i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); }); cx.stroke();
      cx.shadowBlur = 0; cx.globalAlpha = 1;
      if (!calme) {
        const seg = fil.length - 1, u = (t / (1200 + seg * 420) % 1) * seg, i = Math.min(seg - 1, Math.floor(u)), a = lieux[fil[i].l].xy, b = lieux[fil[i + 1].l].xy;
        cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i), 3 * px, 0, 7); cx.fill();
      }
    }
    // pastilles : taille selon le nombre de naissances jusqu'à l'année choisie, couleur de la lignée majoritaire
    const vus = [];
    for (const l of L) {
      const tout = l.gens.filter(p => p.an.n <= an); if (!tout.length) continue;
      // lignée choisie dans la légende : seules ses naissances comptent, les autres communes restent en gris pâle
      const LG = window.LIGNEE, g = LG ? tout.filter(p => p.cote === LG) : tout;
      if (!g.length) { cx.globalAlpha = .13; cx.fillStyle = COUL.doux; cx.beginPath(); cx.arc(l.xy[0], l.xy[1], (2.2 + 2.1 * Math.sqrt(tout.length)) * px, 0, 7); cx.fill(); cx.globalAlpha = 1; continue; }
      const nb = {}; g.forEach(p => { const c = p.cote || 'fil'; nb[c] = (nb[c] || 0) + 1; });
      const coul = LG ? COUL[LG] : surFil.has(l.cle) || nb.fil ? COUL.fil : COUL[Object.keys(nb).sort((a, b) => nb[b] - nb[a])[0]];
      const r = (2.2 + 2.1 * Math.sqrt(g.length)) * px, [x, y] = l.xy;
      cx.globalAlpha = .16; cx.fillStyle = coul; cx.beginPath(); cx.arc(x, y, r * 2.1, 0, 7); cx.fill();
      cx.globalAlpha = .9; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
      // une naissance récente au regard de l'année choisie : onde
      const neuf = an - g[g.length - 1].an.n;
      if (an < AN1 && neuf < 12) { cx.globalAlpha = 1 - neuf / 12; cx.strokeStyle = '#fff'; cx.lineWidth = 1.4 * px; cx.beginPath(); cx.arc(x, y, r + (4 + neuf * 2.2) * px, 0, 7); cx.stroke(); }
      cx.globalAlpha = 1;
      if (l === sv || l === choisi) { cx.strokeStyle = '#fff'; cx.lineWidth = 1.2 * px; cx.beginPath(); cx.arc(x, y, r + 4 * px, 0, 7); cx.stroke(); }
      vus.push([l, g.length, r * k]);
    }
    // noms : le fil d'abord, puis les communes les plus peuplées tant qu'il reste de la place
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.font = `12.5px ${css('--ui')}`; cx.lineJoin = 'round'; cx.textAlign = 'left';
    const poses = [];
    vus.sort((a, b) => (surFil.has(b[0].cle) - surFil.has(a[0].cle)) || b[1] - a[1]);
    for (const [l, n, r] of vus) {
      const [x, y] = ecran(l.xy);
      if (x < 0 || x > W || y < 60 || y > H - 40 || (x < 270 && y < 250) || poses.some(q => Math.abs(q[1] - y) < 16 && Math.abs(q[0] - x) < 130)) continue;
      if (!surFil.has(l.cle) && l !== choisi && poses.length > 26) continue;
      poses.push([x, y]);
      const txt = `${l.nom} · ${n}`;
      cx.strokeStyle = 'rgba(4,6,12,.9)'; cx.lineWidth = 4; cx.strokeText(txt, x + r + 7, y + 4);
      cx.fillStyle = surFil.has(l.cle) ? COUL.fil : 'rgba(223,234,247,.85)'; cx.fillText(txt, x + r + 7, y + 4);
    }
  }

  // --- souris ---
  const pres = (x, y) => { let m = null, dm = 18; for (const l of L) { if (l.gens[0].an.n > an) continue; const [a, b] = ecran(l.xy), d = Math.hypot(a - x, b - y); if (d < dm) { dm = d; m = l; } } return m; };
  const panneau = document.getElementById('lieu');
  const montre = l => {
    choisi = l; if (!l) { panneau.style.display = 'none'; return; }
    const g = l.gens.filter(p => p.an.n <= an);
    panneau.innerHTML = `<div class="mono">Nés à ${esc(l.nom)} · ${g.length} <button id="lieuFerme" aria-label="Fermer">✕</button></div>` +
      g.map(p => `<button data-s="${p.s}"><span>${esc(p.nom)}</span><small>${p.an.n} · G${gen(p.s)}</small></button>`).join('');
    panneau.style.display = 'block';
    panneau.querySelectorAll('button[data-s]').forEach(b => b.onclick = () => suivre(+b.dataset.s, true));
    document.getElementById('lieuFerme').onclick = () => montre(null);
  };
  let gl = null;
  cc.addEventListener('pointerdown', e => { gl = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, b: 0 }; cc.setPointerCapture(e.pointerId); });
  cc.addEventListener('pointermove', e => {
    const r = cc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (gl) { gl.b = Math.max(gl.b, Math.hypot(e.clientX - gl.x, e.clientY - gl.y)); if (gl.b > 4) { vc = null; v.x = gl.vx + (e.clientX - gl.x) / v.k; v.y = gl.vy + (e.clientY - gl.y) / v.k; bulle.style.display = 'none'; return; } }
    sv = pres(x, y); cc.classList.toggle('main', !!sv);
    if (sv) { const g = sv.gens.filter(p => p.an.n <= an); bulle.innerHTML = `${esc(sv.nom)}<small>${g.length} naissance${g.length > 1 ? 's' : ''} · ${g[0].an.n}${g.length > 1 ? ' – ' + g[g.length - 1].an.n : ''}</small>`; bulle.style.display = 'block'; bulle.style.left = Math.min(x + 16, W - 240) + 'px'; bulle.style.top = (y + 14) + 'px'; }
    else bulle.style.display = 'none';
  });
  cc.addEventListener('pointerup', e => { const g = gl; gl = null; if (g && g.b <= 4) { const r = cc.getBoundingClientRect(); montre(pres(e.clientX - r.left, e.clientY - r.top)); } });
  cc.addEventListener('pointerleave', () => { sv = null; bulle.style.display = 'none'; });
  const zoomC = (f, x = W / 2, y = H / 2) => { const k = Math.min(60, Math.max(france().k * .8, v.k * f)), wx = (x - W / 2) / v.k - v.x, wy = (y - H / 2) / v.k - v.y; vc = null; v = { k, x: (x - W / 2) / k - wx, y: (y - H / 2) / k - wy }; };
  cc.addEventListener('wheel', e => { e.preventDefault(); const r = cc.getBoundingClientRect(); zoomC(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

  // cadre sur le barycentre des naissances d'une lignée (appelé par la légende) ; sans lignée, retour au cadre d'ensemble
  window.viserLignee = lg => {
    if (!lg) { vc = cadre(); return; }
    const pts = L.map(l => [l.xy, l.gens.filter(p => p.cote === lg).length]).filter(x => x[1]), n = pts.reduce((s, x) => s + x[1], 0);
    if (!n) return;
    const bx = pts.reduce((s, x) => s + x[0][0] * x[1], 0) / n, by = pts.reduce((s, x) => s + x[0][1] * x[1], 0) / n;
    const rayon = Math.sqrt(pts.reduce((s, x) => s + ((x[0][0] - bx) ** 2 + (x[0][1] - by) ** 2) * x[1], 0) / n);
    vc = { k: Math.min(18, Math.min(W, H) / 2 / Math.max(rayon * 2.4, 40)), x: -bx, y: -by };
  };

  // --- le temps ---
  const curseur = document.getElementById('an'), lecture = document.getElementById('joue'), affiche = document.getElementById('anTxt');
  curseur.min = AN0; curseur.max = AN1; curseur.value = AN1;
  const pose = a => { an = Math.round(a); curseur.value = an; const n = L.reduce((s, l) => s + l.gens.filter(p => p.an.n <= an).length, 0); affiche.innerHTML = `<b>${an}</b> ${n} naissance${n > 1 ? 's' : ''} située${n > 1 ? 's' : ''}`; if (choisi) montre(choisi); };
  const stop = () => { cancelAnimationFrame(joue); joue = null; lecture.textContent = '▶'; };
  curseur.oninput = () => { stop(); pose(+curseur.value); };
  lecture.onclick = () => {
    if (joue) return stop();
    lecture.textContent = '❚❚'; const t0 = performance.now(), d = an >= AN1 ? AN0 : an;
    const pas = t => { const a = d + (t - t0) / 1000 * 14; if (a >= AN1) { pose(AN1); return stop(); } pose(a); joue = requestAnimationFrame(pas); };
    joue = requestAnimationFrame(pas);
  };

  // --- onglets ---
  const onglets = document.querySelectorAll('.onglets button');
  const va = o => {
    window.ONGLET = o; scene.dataset.onglet = o;
    onglets.forEach(b => b.setAttribute('aria-pressed', b.dataset.o === o));
    if (o === 'carte' && v.k === 1) { taille(); v = cadre(); }
    bulle.style.display = 'none';
  };
  onglets.forEach(b => b.onclick = () => va(b.dataset.o));
  document.getElementById('zp').onclick = () => window.ONGLET === 'carte' ? zoomC(1.5) : zoom(1.5);
  document.getElementById('zm').onclick = () => window.ONGLET === 'carte' ? zoomC(1 / 1.5) : zoom(1 / 1.5);
  document.getElementById('zo').onclick = () => { if (window.ONGLET === 'carte') vc = v.k > cadre().k * .7 && !vc ? france() : cadre(); else cible = { k: kFit(), x: 0, y: 0 }; };
  pose(AN1); va(location.search.includes('carte') ? 'carte' : 'ciel');
  requestAnimationFrame(dessine);
})();
