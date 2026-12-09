// 404 page (TJ, 2026-12-08). One timeline from page load:
//   0 - 2.5 s   a ball bounces around inside the O of CAROM (gravity, no energy lost)
//   2.5 - 8 s   the wordmark, ball and all, melts: it wobbles, sags and slides down onto the top of the Home button
//   ~8 s        the melt becomes a liquid puddle lying on the button
//   8 s on      the puddle drips off both ends of the button and the drops fall out of the bottom of the window,
//               until nothing is left. The Home button itself is never touched.
// Reduced motion: the ball sits still in the O and nothing melts.
(() => {
  const h1 = document.querySelector('.melt h1'), wm = h1 && h1.querySelector('.wm'), btn = document.querySelector('.nf .btn');
  if (!h1 || !wm || !btn) return;
  const disp = document.getElementById('meltDisp'), blur = document.getElementById('meltBlur');
  const INK = '#e6e6ec';
  const T_MELT = 2.5, T_POOL = 7.2, T_END_MELT = 8, T_DRAIN = 6.5;   // seconds
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // ---- the O: find its glyph box on the page ----
  const ball = document.createElement('span'); ball.className = 'ball'; h1.appendChild(ball);
  let O = null;   // in h1-local px: centre cx, cy and inner radii rx, ry; ball radius br
  function measure() {
    const cs = getComputedStyle(wm), fs = parseFloat(cs.fontSize);
    const tn = [...wm.childNodes].find(n => n.nodeType === 3 && n.nodeValue.includes('ROM'));
    if (!tn) return;
    const i = tn.nodeValue.indexOf('ROM') + 1, r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1);
    const rr = r.getBoundingClientRect(), hr = h1.getBoundingClientRect();
    const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = c.measureText('O'), fa = m.fontBoundingBoxAscent;
    const base = rr.top + fa;                                            // baseline, page px
    const gx0 = rr.left + m.actualBoundingBoxLeft * -1, gx1 = rr.left + m.actualBoundingBoxRight;
    const gy0 = base - m.actualBoundingBoxAscent, gy1 = base + m.actualBoundingBoxDescent;
    const stroke = fs * .045;
    O = { cx: (gx0 + gx1) / 2 - hr.left, cy: (gy0 + gy1) / 2 - hr.top,
          rx: (gx1 - gx0) / 2 - stroke, ry: (gy1 - gy0) / 2 - stroke, br: Math.max(4, fs * .055) };
    ball.style.width = ball.style.height = 2 * O.br + 'px';
  }
  // ball state, relative to the O's centre
  let bx = 0, by = 0, vx = 0, vy = 0;
  function startBall() { const a = Math.random() * Math.PI * 2, s = O.rx * 7; bx = 0; by = -O.ry * .2; vx = Math.cos(a) * s; vy = Math.sin(a) * s * .3; }
  function stepBall(dt) {
    const g = O.ry * 30;
    for (let k = 0; k < 4; k++) {                                         // substeps
      const h = dt / 4; vy += g * h; bx += vx * h; by += vy * h;
      const ax = O.rx - O.br, ay = O.ry - O.br, u = bx / ax, v = by / ay, d = Math.hypot(u, v);
      if (d > 1) {                                                        // hit the inside of the O: reflect, keep speed
        let nx = u / ax, ny = v / ay; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        bx /= d; by /= d;
        const dot = vx * nx + vy * ny; if (dot > 0) { vx -= 2 * dot * nx; vy -= 2 * dot * ny; }
      }
    }
  }
  const placeBall = () => { ball.style.transform = `translate(${O.cx + bx - O.br}px,${O.cy + by - O.br}px)`; };

  measure(); if (!O) return; startBall(); placeBall();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { bx = 0; by = O.ry - O.br; placeBall(); return; }

  // ---- the liquid layer: puddle + drops, blurred and re-thresholded so they read as one liquid ----
  const goo = document.createElement('div'); goo.className = 'goo'; document.body.appendChild(goo);
  // the puddle: a thin base plus a row of overlapping blobs that swell and settle, so the edge reads as liquid
  const pool = document.createElement('div'); pool.className = 'puddle'; goo.appendChild(pool);
  const NB = 11, blobs = Array.from({ length: NB }, (_, i) => { const e = document.createElement('div'); e.className = 'drop'; goo.appendChild(e); return { e, ph: i * 1.9 + Math.random(), k: .7 + Math.random() * .6 }; });
  const drops = [];
  let poolW = 0, poolW0 = 0, lastDrop = 0;

  let t0 = null, last = 0;
  function frame(now) {
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000, dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    const hb = h1.getBoundingClientRect(), bb = btn.getBoundingClientRect();
    stepBall(dt); placeBall();

    // melt: wobble (displacement + blur), squash onto the baseline, slide down to the button
    const p = ease(clamp((t - T_MELT) / (T_END_MELT - T_MELT)));
    if (t >= T_MELT) {
      disp.setAttribute('scale', (70 * p).toFixed(1)); blur.setAttribute('stdDeviation', (1.6 * p).toFixed(2));
      const layoutBottom = h1.parentElement.getBoundingClientRect().bottom;   // the wrapper isn't transformed
      const dy = (bb.top - 6) - layoutBottom;
      h1.style.transform = `translateY(${(dy * p).toFixed(1)}px) scale(${1 + .3 * p},${1 - .94 * p})`;
      h1.style.opacity = String(1 - clamp((t - T_POOL) / (T_END_MELT - T_POOL)));
    }
    // the puddle takes over from the squashed word on top of the button
    if (t >= T_POOL) {
      if (!poolW0) poolW0 = hb.width * .95;
      const fade = clamp((t - T_POOL) / (T_END_MELT - T_POOL));
      const drain = clamp((t - T_END_MELT) / T_DRAIN);
      poolW = poolW0 * (1 - drain * drain * .2 - drain * .8);
      const cx = bb.left + bb.width / 2, H = 9 * (1 - drain * .6);
      const W = Math.max(0, poolW);
      Object.assign(pool.style, { left: cx - W / 2 + 'px', top: bb.top - H * .7 + 'px', width: W + 'px', height: H * .7 + 'px', opacity: String(fade) });
      blobs.forEach((b, i) => {
        const f = (i + .5) / NB, x = cx - W / 2 + f * W, edge = Math.sin(Math.PI * f);            // thicker in the middle
        const bw = W / NB * 1.9, bh = Math.max(0, H * (.55 + .9 * edge) * b.k * (.8 + .25 * Math.sin(t * 1.6 + b.ph)));
        b.e.style.cssText = `left:${x - bw / 2}px;top:${bb.top - bh}px;width:${bw}px;height:${bh * 1.3}px;opacity:${fade};display:${W > 4 ? 'block' : 'none'}`;
      });
      // drops: only from the overhang past the button's ends, so nothing runs over the button
      if (t >= T_END_MELT - .3 && poolW > 0 && now - lastDrop > 190) {
        const L = cx - poolW / 2, R = cx + poolW / 2, gl = bb.left - 4, gr = bb.right + 4, spans = [];
        if (gl - L > 6) spans.push([L + 3, gl]); if (R - gr > 6) spans.push([gr, R - 3]);
        if (spans.length) {
          const [a, b] = spans[Math.random() * spans.length | 0], x = a + Math.random() * (b - a), s = 7 + Math.random() * 7;
          drops.push({ x, y: bb.top - 2, s, born: t, el: Object.assign(document.createElement('div'), { className: 'drop' }) });
          goo.appendChild(drops[drops.length - 1].el); lastDrop = now;
        }
      }
      if (drain >= 1) { pool.style.display = 'none'; blobs.forEach(b => b.e.style.display = 'none'); }
    }
    // each drop swells and stretches from the puddle, lets go, then falls out of the window
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i], a = t - d.born;
      let y, sy, sc;
      if (a < .55) { const q = a / .55; sc = .35 + .65 * q; sy = 1 + .8 * q; y = d.y + d.s * .9 * q; }
      else { const f = a - .55; sc = 1; sy = 1.8 + Math.min(1.2, f * 2); y = d.y + d.s * .9 + 1400 * f * f + 30 * f; }
      d.el.style.cssText = `left:${d.x - d.s / 2}px;top:${y}px;width:${d.s}px;height:${d.s}px;transform:scale(${sc},${sc * sy})`;
      if (y > innerHeight + 80) { d.el.remove(); drops.splice(i, 1); }
    }
    if (t < T_END_MELT + T_DRAIN + 1 || drops.length) requestAnimationFrame(frame);
    else goo.remove();
  }
  addEventListener('resize', () => { if (!t0 || (performance.now() - t0) / 1000 < T_MELT) measure(); });
  requestAnimationFrame(frame);
})();
