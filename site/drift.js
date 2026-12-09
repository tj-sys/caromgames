// The games row (TJ, 2026-12-08): drifts slowly right to left forever. Grab it with the mouse and drag or toss it
// either way; on release it keeps the toss's momentum, slows, and eases back into the drift. Touch and trackpad use
// the browser's own scrolling, and the drift eases back in once they stop. Hover does nothing.
// The five cards are on the page three times; the row jumps by one copy's width at the edges, which looks seamless.
(() => {
  const row = document.getElementById('row'); if (!row) return;
  const SPEED = 28;          // drift, px per second (content moves right to left)
  const EASE = 0.9;          // seconds: how quickly a toss settles back to the drift
  const MAXV = 5000;         // cap on a toss, px per second
  const target = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SPEED;
  const cards = row.querySelectorAll('.g'), n = cards.length / 3;
  const period = () => cards[n].offsetLeft - cards[0].offsetLeft;
  let pos = 0, v = 0, last = 0, drag = null, moved = false, touching = false, native = 0;
  // keep the row on the middle copy, so a hard fling either way has a full copy of room before the real edge
  const wrap = () => { const p = period(); if (p > 0) { while (pos >= 2 * p) pos -= p; while (pos < p) pos += p; } };
  const put = () => { wrap(); row.scrollLeft = pos; };

  // mouse: grab and toss
  row.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, dist: 0, s: [] }; moved = false; v = 0; row.classList.add('grab');
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x; drag.x = e.clientX; drag.dist += Math.abs(dx);
    if (drag.dist > 6) moved = true;
    pos -= dx; put();
    drag.s.push([e.timeStamp, -dx]); while (drag.s.length && e.timeStamp - drag.s[0][0] > 100) drag.s.shift();
  });
  const release = e => {
    if (!drag) return;
    const s = drag.s.filter(([t]) => e.timeStamp - t < 100), span = s.length > 1 ? s[s.length - 1][0] - s[0][0] : 0;
    v = span > 0 ? Math.max(-MAXV, Math.min(MAXV, s.reduce((a, [, d]) => a + d, 0) / span * 1000)) : 0;
    drag = null; row.classList.remove('grab');
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);   // a drag isn't a click
  row.addEventListener('dragstart', e => e.preventDefault());

  // touch and trackpad: the browser scrolls; follow it, then ease back into the drift
  row.addEventListener('touchstart', () => { touching = true; v = 0; }, { passive: true });
  row.addEventListener('touchend', () => { touching = false; }, { passive: true });
  // while the browser is scrolling (finger or momentum) only follow it; never set scrollLeft mid-fling, which on
  // iPhone stops the momentum and blanks the row for a moment. The jump back to the middle copy waits until it's
  // idle, unless the fling is about to hit the real end of the row.
  row.addEventListener('scroll', () => {
    if (Math.abs(row.scrollLeft - Math.round(pos)) > 2) {
      pos = row.scrollLeft; v = 0; native = performance.now();
      const p = period(), max = row.scrollWidth - row.clientWidth;
      if (p > 0 && (pos < p * .25 || pos > max - p * .25)) { wrap(); row.scrollLeft = pos; }
    }
  }, { passive: true });

  pos = period(); row.scrollLeft = pos;   // start on the middle copy (looks identical to the first)
  const tick = t => {
    const dt = last ? Math.min(t - last, 100) / 1000 : 0; last = t;
    if (!drag && !touching && t - native > 150 && !document.hidden) {
      v += (target - v) * (1 - Math.exp(-dt / EASE));
      pos += v * dt; put();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
