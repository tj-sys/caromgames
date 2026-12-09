const ABar = (() => {
  const cache = {};
  // the hole in em units: x from the glyph's origin, y up from the baseline (positive = above)
  function hole(font) {
    if (cache[font] !== undefined) return cache[font];
    const M = 400, c = document.createElement('canvas'); c.width = M * 2; c.height = M * 2;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `${fontWeight(font)} ${M}px ${fontFamily(font)}`; g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
    const ox = M * .25, by = M * 1.5; g.fillText('A', ox, by);
    const d = g.getImageData(0, 0, c.width, c.height).data, runs = y => {
      const r = []; let on = false;
      for (let x = 0; x < c.width; x++) { const a = d[(y * c.width + x) * 4 + 3] > 40; if (a && !on) r.push([x, x]); if (a) r[r.length - 1][1] = x; on = a; }
      return r;
    };
    // up from the baseline: two legs, then the bar (one run), then two legs again
    let y = by - 2, seen2 = false, bot = -1, top = -1;
    for (; y > by - M * 1.2; y--) { const n = runs(y).length; if (n === 2) { seen2 = true; if (bot >= 0) { top = y + 1; break; } } else if (n === 1 && seen2 && bot < 0) bot = y; }
    if (bot < 0 || top < 0) return (cache[font] = null);
    const pad = Math.max(3, Math.round((bot - top + 1) * 1.5)), yb = by - 2, yt = top - pad, rb = runs(yb), rt = runs(yt);   // Balls: hole runs from just above the baseline (empty between the legs anyway) to well over the bar, so sub-pixel layout differences can't leave a hairline
    if (rb.length !== 2 || rt.length !== 2) return (cache[font] = null);
    const e = .5;   // stay half a measuring pixel inside the legs
    const P = [[rb[0][1] + 1 + e, yb], [rb[1][0] - e, yb], [rt[1][0] - e, yt], [rt[0][1] + 1 + e, yt]];
    return (cache[font] = P.map(([x, yy]) => [(x - ox) / M, (by - yy) / M]));
  }
  const fontWeight = f => (f.match(/^\s*(\d{3}|bold|normal|lighter|bolder)/) || [, '400'])[1];
  const fontFamily = f => f.replace(/^\s*(\d{3}|bold|normal|lighter|bolder)\s*/, '').replace(/^\d+(\.\d+)?px\s*(\/\S+\s*)?/, '');
  // canvas: use drawA(g, 'A'-position x, baseline y, font size px, weight+family) in place of g.fillText('A', x, y).
  // It draws the A on its own small canvas, removes the bar there, and copies it over, so the card's
  // background under the bar is left as it was. Uses g's fillStyle; assumes left-aligned, alphabetic baseline.
  function drawA(g, x, y, px, font) {
    const h = hole(font), pad = Math.ceil(px * .4), w = Math.ceil(px * 1.2) + pad * 2, ht = Math.ceil(px * 1.6) + pad * 2;
    const o = document.createElement('canvas'); o.width = w; o.height = ht; const q = o.getContext('2d');
    q.font = `${fontWeight(font)} ${px}px ${fontFamily(font)}`; q.fillStyle = g.fillStyle; q.textBaseline = 'alphabetic'; q.textAlign = 'left';
    const bx = pad, by = pad + Math.ceil(px * 1.1); q.fillText('A', bx, by);
    if (h) { q.globalCompositeOperation = 'destination-out'; q.beginPath(); h.forEach(([hx, hy], i) => (i ? q.lineTo : q.moveTo).call(q, bx + hx * px, by - hy * px)); q.closePath(); q.fill(); }
    g.drawImage(o, x - bx, y - by);
  }
  function clipSpan(s) {
    const cs = getComputedStyle(s), px = parseFloat(cs.fontSize), font = `${cs.fontWeight} ${cs.fontFamily}`, h = hole(font);
    if (!h || !px) return;
    const m = document.createElement('canvas').getContext('2d'); m.font = `${cs.fontWeight} ${px}px ${cs.fontFamily}`;
    const t = m.measureText('A'), fa = t.fontBoundingBoxAscent, fd = t.fontBoundingBoxDescent;
    const lh = cs.lineHeight === 'normal' ? fa + fd : parseFloat(cs.lineHeight), base = (lh - (fa + fd)) / 2 + fa;
    const pts = h.map(([hx, hy]) => `${(hx * px).toFixed(2)}px ${(base - hy * px).toFixed(2)}px`);
    s.style.clipPath = `polygon(evenodd, -999px -999px, 999px -999px, 999px 999px, -999px 999px, -999px -999px, ${pts.join(', ')}, ${pts[0]}, -999px -999px)`;
  }
  function carveWordmarks(root = document) {
    for (const ed of root.querySelectorAll('.ed')) {
      const p = ed.parentNode; let s = p.querySelector(':scope > .wmA');
      if (!s) {
        const tn = [...p.childNodes].find(n => n.nodeType === 3 && n.nodeValue.includes('CAROM')); if (!tn) continue;
        const i = tn.nodeValue.indexOf('CAROM') + 1, rest = tn.splitText(i); rest.nodeValue = rest.nodeValue.slice(1);
        s = document.createElement('span'); s.className = 'wmA'; s.textContent = 'A'; s.style.display = 'inline-block'; s.style.textIndent = '0'; /* a wordmark's text-indent would shift the A inside its box */ p.insertBefore(s, rest); p.style.whiteSpace = 'nowrap'; /* the A's box would otherwise let CAROM break after it */
      }
      clipSpan(s);
    }
  }
  return { drawA, carveWordmarks };
})();
ABar.carveWordmarks();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ABar.carveWordmarks());
addEventListener("resize", () => ABar.carveWordmarks());
