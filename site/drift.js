// The games row (TJ, 2026-12-08). It drifts slowly right to left forever. Grab it (mouse or finger) and drag or
// toss it either way; on release it keeps the toss's momentum, slows, and eases back into the drift. Hover does
// nothing; a horizontal trackpad scroll moves it too.
//
// No native scrolling: on iPhone, a fast fling through a wide scroller of tall images outruns Safari's drawing and
// the row blanks to black for a moment. Instead every card is its own layer, moved with a transform and wrapped
// around individually, so nothing new has to be drawn while it moves.
// The page holds the five cards three times; only as many copies as the screen needs are kept.
(() => {
  const row = document.getElementById('row'); if (!row) return;
  const SPEED = 28;          // drift, px per second (content moves right to left)
  const EASE = 0.9;          // seconds: how quickly a toss settles back to the drift
  const MAXV = 6000;         // cap on a toss, px per second
  const target = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SPEED;
  const all = [...row.querySelectorAll('.g')], N = all.length / 3;
  let cards = [], base = [], T = 1, L = 0;   // visible cards, their untransformed x, loop length, left bound

  function layout() {
    all.forEach(c => { c.style.display = ''; c.style.transform = ''; });
    row.scrollLeft = 0;
    const P = all[N].offsetLeft - all[0].offsetLeft, cw = all[0].offsetWidth;
    const sets = Math.min(3, Math.max(1, Math.ceil((row.clientWidth + cw + 40) / P)));
    all.forEach((c, i) => { c.style.display = i < sets * N ? '' : 'none'; });
    cards = all.slice(0, sets * N); base = cards.map(c => c.offsetLeft);
    T = sets * P; L = -cw - 20;
    // the extra copies are only for looks; keep them out of the tab order and away from screen readers
    cards.forEach((c, i) => { const clone = i >= N; clone ? c.setAttribute('aria-hidden', 'true') : c.removeAttribute('aria-hidden'); c.querySelectorAll('a').forEach(a => clone ? a.setAttribute('tabindex', '-1') : a.removeAttribute('tabindex')); });
    place();
  }
  let pos = 0, v = 0, last = 0;
  const mod = (a, m) => ((a % m) + m) % m;
  function place() {
    for (let i = 0; i < cards.length; i++) {
      const x = mod(base[i] - pos - L, T) + L;                       // where this card sits on screen
      cards[i].style.transform = `translate3d(${(x - base[i]).toFixed(2)}px,0,0)`;
    }
  }

  // grab and toss: mouse and touch alike
  let drag = null, moved = false;
  row.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0, s: [], axis: e.pointerType === 'mouse' ? 'x' : null };
    moved = false; v = 0; row.classList.add('grab');
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) { if (Math.abs(dx) + Math.abs(dy) < 6) return; drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; }
    if (drag.axis !== 'x') return;
    drag.x = e.clientX; drag.y = e.clientY; drag.dist += Math.abs(dx);
    if (drag.dist > 6) moved = true;
    pos -= dx; place();
    drag.s.push([e.timeStamp, -dx]); while (drag.s.length && e.timeStamp - drag.s[0][0] > 100) drag.s.shift();
  });
  const release = e => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const s = drag.s.filter(([t]) => e.timeStamp - t < 100), span = s.length > 1 ? s[s.length - 1][0] - s[0][0] : 0;
    v = span > 0 ? Math.max(-MAXV, Math.min(MAXV, s.reduce((a, [, d]) => a + d, 0) / span * 1000)) : 0;
    drag = null; row.classList.remove('grab');
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);   // a drag isn't a click
  row.addEventListener('dragstart', e => e.preventDefault());

  // trackpad: horizontal two-finger scroll moves the row; it eases back into the drift afterwards
  row.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); pos += e.deltaX; v = 0; place();
  }, { passive: false });

  // keyboard: bring a focused card into view
  row.addEventListener('focusin', e => {
    row.scrollLeft = 0;
    const i = cards.findIndex(c => c.contains(e.target)); if (i < 0) return;
    pos = base[i] - (row.clientWidth - cards[i].offsetWidth) / 2; v = 0; place();
  });

  const tick = t => {
    const dt = last ? Math.min(t - last, 100) / 1000 : 0; last = t;
    if (!drag && !document.hidden) {
      v += (target - v) * (1 - Math.exp(-dt / EASE));
      pos = mod(pos + v * dt, T); place();
    }
    requestAnimationFrame(tick);
  };
  layout();
  addEventListener('resize', layout);
  if (document.readyState !== 'complete') addEventListener('load', layout);
  requestAnimationFrame(tick);
})();
