/* Bud, from his own vector drawing. The shapes live once, in index.html, as groups named b-ring, b-prop, b-head, b-eyes, b-mouth, b-hands. */
(function () {
  const HB = window.HB, NS = 'http://www.w3.org/2000/svg', ALL = ['ring', 'prop', 'head', 'eyes', 'mouth', 'hands'];
  const BOX = { badge: [40, -175, 1940, 2165], head: [70, -175, 1720, 1800], peek: [70, -175, 1720, 2130] };
  HB.bud = {
    BOX,
    /* a live SVG for the page: cls names it, parts picks what is drawn, box is badge, head or peek */
    svg(cls, parts = ALL, box = 'badge') { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', BOX[box].join(' ')); s.setAttribute('class', 'bud ' + (cls || '')); s.setAttribute('aria-hidden', 'true'); for (const p of parts) { const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#b-' + p); u.setAttribute('class', 'b-' + p); s.append(u); } return s; },
    /* the same drawing on a canvas, for signs and floors inside the world. x, y, w place the chosen box. */
    draw(g, x, y, w, parts = ALL, box = 'badge') { const b = BOX[box], k = w / b[2]; g.save(); g.translate(x, y); g.scale(k, k); g.translate(-b[0], -b[1]); for (const p of parts) for (const e of document.querySelectorAll(`#b-${p} > *`)) { g.fillStyle = e.getAttribute('fill'); if (e.tagName === 'circle') { g.beginPath(); g.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7); g.fill(); } else g.fill(new Path2D(e.getAttribute('d'))); } g.restore(); return w * b[3] / b[2]; }
  };
})();
