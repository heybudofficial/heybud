/* Everything drawn in HTML over the city: hearts, records, prompts, talk, the menu */
(function () {
  const HB = window.HB, A = HB.audio, $ = (q, r = document) => r.querySelector(q);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const svg = (box, inner, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', box); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = inner; return s; };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const link = (href, cls, txt) => { const a = el('a', cls, txt); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  /* a record: grey until it's found, then the label lights up in the song's colour */
  const disc = (id, on) => { const c = HB.STEM[id].c, s = svg('0 0 30 30', '<circle cx="15" cy="15" r="14" class="v"/><circle cx="15" cy="15" r="10.5" class="g"/><circle cx="15" cy="15" r="8" class="g"/><circle cx="15" cy="15" r="5.6" class="l"/><circle cx="15" cy="15" r="1.4" class="h"/>', 'disc'); s.style.setProperty('--c', c); if (on) s.classList.add('on'); return s; };
  const HEART = 'M12 21C5 15.6 1.4 12 1.4 7.3 1.4 3.9 4 1.4 7.1 1.4c2 0 3.8 1 4.9 2.700C13.100 2.400 14.900 1.400 16.900 1.400 20 1.400 22.600 3.900 22.600 7.300 22.600 12 19 15.600 12 21z';
  /* what you've found on the way */
  const IC = {
    bomb: '<circle cx="16" cy="18.500" r="11" fill="#3a1f7a" stroke="#fff" stroke-width="2"/><circle cx="16" cy="18.500" r="5.500" fill="none" stroke="#fff" stroke-width="1.800"/><circle cx="16" cy="18.500" r="2.600" fill="#ff5fb8"/><path d="M16 7.500V4l4-2" stroke="#ffc04a" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
    cord: '<path d="M6 28c8 0 2-9 9-9s3 7 9 5" stroke="#fff" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="M14 17l5-5 4 4-5 5z" fill="#19d8ff" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/><path d="M21 14l7-8" stroke="#ffc04a" stroke-width="4" stroke-linecap="round"/>',
    kicks: '<path d="M4 9h8l2 5c4 3 10 2 14 6v4H4z" fill="#ff2436" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M4 26h24" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><path d="M15 13l3-2M18 15l3-2" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>',
    glide: '<rect x="4" y="9" width="10" height="19" rx="2.500" fill="#1a1030" stroke="#fff" stroke-width="2"/><rect x="18" y="9" width="10" height="19" rx="2.500" fill="#1a1030" stroke="#fff" stroke-width="2"/><path d="M4 16h10M18 16h10" stroke="#ff8a1f" stroke-width="6"/><path d="M7 6h4M21 6h4" stroke="#fff" stroke-width="3"/>',
    mic: '<circle cx="20" cy="11" r="7.500" fill="#cfc8e6" stroke="#fff" stroke-width="2"/><path d="M14.500 6l11 11M13 11l7 7M20 4l7 7" stroke="#5a4a80" stroke-width="1.300"/><path d="M14 16L4 28" stroke="#ff4fc4" stroke-width="6" stroke-linecap="round"/>'
  };
  const STICK = '<path d="M7 25L24 8" stroke="#3df0ff" stroke-width="6" stroke-linecap="round"/><path d="M4.500 27.500L9 23" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M26 15l4 1M17 6l-1-4M27.500 4.500l2.500-2.500" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>';
  const tapePic = (c) => svg('0 0 58 38', `<rect x="1" y="1" width="56" height="36" rx="5" fill="${c}"/><rect x="7" y="7" width="44" height="18" rx="3" fill="#f6f3fc"/><circle cx="19" cy="17" r="5.4" fill="#140826"/><circle cx="39" cy="17" r="5.4" fill="#140826"/><circle cx="19" cy="17" r="2" fill="#f6f3fc"/><circle cx="39" cy="17" r="2" fill="#f6f3fc"/><path d="M14 37l3-7h24l3 7z" fill="#140826" opacity=".55"/>`);
  const TC = ['#ff8a1f', '#19b8e0', '#8a3bff', '#ff4fc4', '#ff2436', '#7a1cf2', '#19b8c8', '#e23b6e', '#5a4cf0', '#2ec48a', '#f2c21a', '#d9cdf2'];
  let talk = null, tab = 'map', wasFocus = null, last = {};

  const UI = HB.ui = {
    $, el, calm,
    init(G) {
      this.G = G; const st = $('.set'); st.textContent = ''; for (const id of HB.ORDER) { const w = disc(id, false); w.dataset.id = id; st.append(w); } const me = $('.me'); me.textContent = ''; me.append(HB.bud.svg('', ['prop', 'head', 'eyes', 'mouth'], 'head'));
      $('#talk').addEventListener('click', (e) => { if (!e.target.closest('button')) this.next(); });
      $('#bMenu').onclick = () => G.menu(); $('#bSound').onclick = () => { A.start(); G.sound(); }; $('.goal').onclick = () => G.menu('quests');
      $('#menu .shut').onclick = () => G.unmenu(); $('#skip').onclick = () => G.skip();
      const tabs = $('#menu .tabs'); tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { A.ui(); this.menu(b.dataset.tab); } });
      tabs.addEventListener('keydown', (e) => { const L = [...tabs.children], i = L.indexOf(document.activeElement), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; this.menu(b.dataset.tab); b.focus(); } });
      $('#menu').addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const f = [...$('#menu').querySelectorAll('button,a,input')].filter((x) => x.offsetParent && x.tabIndex >= 0); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); } });
      this.sound(A.muted);
    },
    sound(m) { const b = $('#bSound'); b.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); b.firstElementChild.innerHTML = m ? '<path d="M4 9.5v5h3.6L13 19V5L7.6 9.5zM17 9.5l4.5 5M21.5 9.5l-4.5 5"/>' : '<path d="M4 9.5v5h3.6L13 19V5L7.6 9.5zM16.5 9a4.2 4.2 0 010 6M19.2 6.4a8 8 0 010 11.2"/>'; },
    show(id, on) { const e = $(id); if (e) e.hidden = !on; },
    hud(on) { $('#hud').classList.toggle('off', !on); $('#hud').inert = !on; },

    /* only touches the page when a number really changed */
    set(k, v, f) { if (last[k] !== v) { last[k] = v; f(v); } },
    vitals(S, hp) {
      this.set('hp', hp + '/' + S.hearts, () => { const v = $('.hearts'); v.setAttribute('aria-label', `${hp / 2} of ${S.hearts} hearts`); if (v.children.length !== S.hearts) { v.classList.toggle('many', S.hearts > 5); v.textContent = ''; for (let i = 0; i < S.hearts; i++) v.append(svg('0 0 24 22', `<path class="e" d="${HEART}"/><path class="f" d="${HEART}"/>`)); } [...v.children].forEach((h, i) => { h.lastChild.style.clipPath = `inset(0 ${100 - Math.max(0, Math.min(2, hp - i * 2)) * 50}% 0 0)`; }); $('.vitals').classList.toggle('low', hp <= 2); });
      this.set('juice', S.juice, (n) => { const j = $('.juice'); j.hidden = !n; $('b', j).textContent = n; });
      this.set('tix', S.tix, (n) => { const t = $('.tix'); t.hidden = !n; $('b', t).textContent = n; t.classList.remove('up'); void t.offsetWidth; t.classList.add('up'); });
      for (const w of $('.set').children) this.set('st' + w.dataset.id, !!S.stems[w.dataset.id], (on) => w.classList.toggle('on', on));
    },
    hurt() { const v = $('.vitals'); v.classList.remove('hit'); void v.offsetWidth; v.classList.add('hit'); },
    /* the big button: a glow stick until there is something better to do */
    act(v, on) { this.set('act', v + '|' + !!on, () => { const b = $('#bAct'), i = $('span', b); b.hidden = !on; b.classList.toggle('use', !!v); i.textContent = ''; if (v) i.textContent = v; else i.append(svg('0 0 34 34', STICK)); b.setAttribute('aria-label', v || 'Swing the glow stick'); }); },
    /* the item button, and a small one to change what's on it */
    item(k, many) { this.set('item', (k || '') + !!many, () => { const b = $('#bItem'), i = $('span', b); b.hidden = !k; $('#bSwap').hidden = !k || !many; i.textContent = ''; if (k) { i.append(svg('0 0 32 32', IC[k])); b.setAttribute('aria-label', 'Use ' + HB.ITEMS[k].n); } }); },
    keys(n, pass) { this.set('keys', n + '|' + !!pass, () => { const k = $('.keyring'); k.hidden = !n && !pass; $('b', k).textContent = n || ''; $('.k', k).style.display = n ? '' : 'none'; $('.p', k).style.display = pass ? '' : 'none'; }); },
    boss(n, k) { this.set('boss', n ? n + '|' + k.toFixed(3) : '', () => { const b = $('#boss'); b.hidden = !n; if (n) { $('#place').classList.remove('on'); $('b', b).textContent = n; $('i i', b).style.width = Math.round(k * 100) + '%'; b.setAttribute('aria-label', `${n}, ${Math.round(k * 100)} percent left`); } }); },
    count(n) { const c = $('#count'); c.hidden = !n; c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); },
    goal(t, d, a) { const g = $('.goal'); this.set('goal', t, () => { g.hidden = !t; $('span', g).textContent = t || ''; }); this.set('gd', d, () => { $('em', g).textContent = d ? d + ' m' : ''; }); if (d) g.firstElementChild.style.transform = `rotate(${a}rad)`; this.set('ga', !!d, (on) => { g.firstElementChild.style.display = on ? '' : 'none'; }); },
    lap(t) { this.set('lap', t, () => { $('#lap').hidden = !t; $('#lap').textContent = t || ''; }); },
    prompt(v, t, x, y) { const p = $('#prompt'); this.set('prompt', (v || '') + '|' + (t || ''), () => { p.hidden = !v; if (v) { p.textContent = ''; p.append(el('b', '', v), t || ''); } }); if (v) p.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; },
    ring(phase, on) { const b = $('#bHey'); b.style.setProperty('--ring', (1 + .4 * (1 - phase)).toFixed(3)); b.style.setProperty('--ro', (.15 + .75 * phase).toFixed(2)); this.set('good', on, () => b.classList.toggle('good', on)); },

    place(n, sub, c) { const p = $('#place'); $('h2', p).textContent = n; $('p', p).textContent = sub || ''; p.style.setProperty('--c', c); p.classList.add('on'); clearTimeout(this.pt); this.pt = setTimeout(() => p.classList.remove('on'), 3000); },
    hush() { $('#place').classList.remove('on'); for (const d of [...$('#toast').children]) if (!d.classList.contains('tape')) d.remove(); },
    toast(t, ms = 3200) { const d = el('div', '', t); this.put(d, ms); },
    toasting() { return !!$('#toast .tape'); },
    put(d, ms) { const b = $('#toast'); while (b.children.length > (innerHeight < 520 ? 0 : 1)) b.firstChild.remove(); b.append(d); setTimeout(() => d.remove(), ms); },
    tape(t, n) { const d = el('div', 'tape'), s = el('div'); s.append(el('strong', '', t.t), el('span', '', `${t.kind}. Mixtape ${n} of ${HB.TAPES.length}.`), el('br'), link(t.url, '', 'Play it on SoundCloud')); d.append(tapePic(TC[HB.TRACKS.indexOf(t)]), s); this.put(d, 7000); },

    /* a conversation. lines, then maybe a question; resolves with the answer */
    say(o) {
      const lines = Array.isArray(o.say) ? o.say : o.say.lines, ask = o.say.ask; const box = $('#talk'); this.show('#talk', true); $('strong', box).textContent = o.n; box.setAttribute('aria-label', o.n + ' says');
      return new Promise((done) => { talk = { lines, ask, i: -1, k: 0, v: o.v || 0, done, face: o.face, box }; this.next(); });
    },
    talking() { return !!talk; },
    next() {
      const t = talk; if (!t) return false; const p = $('p', t.box), as = $('.asks', t.box);
      if (t.i >= 0 && t.k < t.len) { t.k = t.len; this.type(0); return true; } if (t.i >= 0 && t.i === t.lines.length - 1 && t.ask) { const b = as.querySelector('button'); if (b) b.focus(); return true; }
      t.i++; A.ui(); if (t.i >= t.lines.length) { this.end(null); return true; }
      p.textContent = ''; const s = t.lines[t.i]; for (const w of s.split(/(\s+)/)) { if (!w.trim()) { p.append(w); continue; } const n = el('span'); n.dataset.w = w.length; n.textContent = w; p.append(n); } t.len = s.length; t.k = calm() ? t.len : 0; t.at = 0; as.textContent = ''; this.type(0);
      if (t.i === t.lines.length - 1 && t.ask) t.ask.forEach(([n, v], i) => { const b = el('button', '', n); b.onclick = (e) => { e.stopPropagation(); A.ui(); this.end(v); }; as.append(b); if (!i) setTimeout(() => b.focus({ preventScroll: true }), 60); });
      return true;
    },
    type(dt) {
      const t = talk; if (!t || t.k === undefined) return; if (t.k < t.len) { t.at += dt; while (t.at > .021 && t.k < t.len) { t.at -= .021; t.k++; if (t.k % 3 === 0) { A.talk(t.v + (t.k * 7 % 5)); t.face && t.face(); } } }
      let c = 0; for (const s of $('p', t.box).children) { const on = c < t.k; if ((s.style.opacity === '1') !== on) s.style.opacity = on ? '1' : ''; c += +s.dataset.w + 1; } $('.nx', t.box).style.visibility = t.k >= t.len && !(t.ask && t.i === t.lines.length - 1) ? 'visible' : 'hidden';
    },
    end(v) { const t = talk; if (!t) return; talk = null; this.show('#talk', false); $('.asks', t.box).textContent = ''; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); t.done(v); },

    /* something held up over your head */
    gift(o) {
      const b = $('#gift'); b.textContent = ''; b.style.setProperty('--c', o.c || '#e60000'); const g = el('button', 'seg go'); g.append(el('i'), el('span', '', 'Keep going')); b.append(el('h2', '', o.n)); if (o.heart) { const r = el('div', 'bits'); for (let i = 0; i < 4; i++) r.append(svg('0 0 24 22', `<path class="${i < o.heart ? 'f' : 'e'}" d="${HEART}"/>`)); b.append(r); } if (o.sub) b.append(el('h3', '', o.sub)); if (o.p) b.append(el('p', '', o.p)); const row = el('div', 'gifts'); if (o.link) row.append(link(o.link, 'quiet', 'Hear it on SoundCloud')); row.append(g); b.append(row); b.hidden = false;
      return new Promise((ok) => { const f = () => { b.hidden = true; A.ui(); ok(); }; g.onclick = f; setTimeout(() => g.focus({ preventScroll: true }), 80); });
    },
    modal() { return !$('#gift').hidden; },

    credits(i) { const c = $('#credits'); if (!c.children.length) { const f = el('div'); f.append(el('p', '', 'Live from the moon'), el('h2', '', 'HeyBud!')); c.append(f); for (const [k, v] of HB.CREDITS) { const d = el('div'); d.append(el('p', '', k), el('h2', '', v)); c.append(d); } const z = el('div'); z.append(el('p', '', 'Thanks for finding his set.'), el('h2', '', 'THiS AiN\u2019T OVER, TiL iT OVER.')); c.append(z); } c.hidden = i < 0; [...c.children].forEach((d, j) => d.classList.toggle('on', j === i)); return c.children.length; },

    /* ---------- menu ---------- */
    menu(t) {
      tab = t || tab; const m = $('#menu'); if (m.hidden) { wasFocus = document.activeElement; m.hidden = false; } for (const b of $('.tabs', m).children) { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      const main = $('main', m); main.textContent = ''; main.scrollTop = 0; main.setAttribute('aria-labelledby', 'tab-' + tab); main.append(this['tab_' + tab](this.G.S)); if (!m.contains(document.activeElement)) $('.tabs [aria-selected=true]', m).focus({ preventScroll: true });
      if (tab === 'map') this.draw();
    },
    unmenu() { $('#menu').hidden = true; if (wasFocus && wasFocus.focus) wasFocus.focus({ preventScroll: true }); wasFocus = null; },
    open() { return !$('#menu').hidden; }, tab() { return tab; },

    tab_map(S) {
      if (this.G.zone === 'deep' && HB.deep.map) { const s = el('section'), st = HB.deep.st(), two = el('div', 'two'), c = el('canvas'); s.append(el('h1', '', HB.deep.def.n), el('p', 'lead', st.boss ? 'All clear. Yellow marks what you haven\u2019t opened.' : 'The red mark is where he\u2019s waiting. Yellow marks what you haven\u2019t opened.')); c.width = c.height = 900; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Map of ' + HB.deep.def.n); two.append(c, this.bag(S)); s.append(two); return s; }
      const s = el('section'), n = Object.keys(S.stems).length; s.append(el('h1', '', S.done ? 'The whole city\u2019s back on' : 'Gray means he hushed it'), el('p', 'lead', 'Pick a place and TWEETER will show you the way.')); const two = el('div', 'two'), c = el('canvas'); c.width = c.height = 900; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Map of the city'); two.append(c); const ul = el('ul', 'list');
      for (const id in HB.PL) { const p = HB.PL[id]; if (p.moon) continue; const seen = S.places.includes(id), li = el('li'), b = el('button'), dot = svg('0 0 30 30', '<circle cx="15" cy="15" r="8" fill="none" stroke="#fff" stroke-width="3.500"/>'); b.append(p.stem ? disc(p.stem, !!S.stems[p.stem]) : dot);
        const t = el('span'); t.append(el('strong', '', p.n), el('small', '', p.stem ? (S.stems[p.stem] ? 'Record found' : S.gates[id] ? 'Door open: ' + HB.DEEP[id].n : 'One of Bud\u2019s records is here') : id === 'pad' ? (n === 5 ? 'Ready to launch' : `Needs ${5 - n} more record${n === 4 ? '' : 's'}`) : seen ? 'You\u2019ve been here' : 'Not visited yet')); b.append(t); if (S.track === id) { b.classList.add('on'); b.append(el('em', '', 'Tracking')); } b.onclick = () => { S.track = id; A.ui(); this.G.save(); if (document.body.classList.contains('flat')) return; this.menu('map'); }; li.append(b); ul.append(li); }
      c.onclick = (e) => { const r = c.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - .5) * 272, z = ((e.clientY - r.top) / r.height - .5) * 272; let best = null, d = 1e9; for (const id in HB.PL) { const p = HB.PL[id], q = Math.hypot(p.x - x, p.z - z); if (!p.moon && q < d && q < p.r * 1.3) { d = q; best = id; } } if (best) { S.track = best; A.ui(); this.G.save(); this.menu('map'); } };
      two.append(ul); s.append(two); return s;
    },
    /* everything Bud is carrying */
    bag(S) { const d = el('div'), ul = el('ul', 'list'); d.append(el('h2', '', 'WHAT YOU\u2019VE GOT')); for (const k in HB.ITEMS) { const o = HB.ITEMS[k], li = el('li', 'row'), t = el('span'), on = !!S.items[k]; const ic = on ? svg('0 0 32 32', IC[k]) : svg('0 0 32 32', '<circle cx="16" cy="16" r="10" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2.500" stroke-dasharray="4 4"/>'); t.append(el('strong', '', on ? o.n : 'Not found yet'), el('small', '', on ? o.p : 'It\u2019s behind one of the five doors.')); li.append(ic, t); ul.append(li); } d.append(ul); return d; },
    draw() { if (this.G.zone === 'deep' && HB.deep.map) { const c = $('#menu canvas'); if (c) { const g = c.getContext('2d'); g.clearRect(0, 0, 900, 900); HB.deep.draw(g, 900); } return; }
      const c = $('#menu canvas'), S = this.G.S; if (!c || !HB.mapCanvas) return; const g = c.getContext('2d'), N = c.width, k = N / 272, X = (x) => (x + 136) * k; g.clearRect(0, 0, N, N); const isle = new Path2D(); for (let i = 0; i <= 180; i++) { const a = i / 180 * Math.PI * 2, e = HB.edge(a); isle[i ? 'lineTo' : 'moveTo'](X(Math.cos(a) * e), X(Math.sin(a) * e)); }
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26; g.fillStyle = '#2a6a14'; g.fill(isle); g.restore(); g.save(); g.clip(isle); g.drawImage(HB.mapCanvas, 0, 0, N, N); for (const [x, z, r] of this.G.hushed()) { g.fillStyle = 'rgba(120,120,132,.72)'; g.beginPath(); g.arc(X(x), X(z), r * k, 0, 7); g.fill(); } g.restore(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(isle);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const id in HB.PL) { const p = HB.PL[id]; if (p.moon) continue; const on = S.track === id, x = X(p.x), y = X(p.z), lit = !p.stem || S.done || S.stems[p.stem]; g.globalAlpha = lit ? .82 : .6; g.fillStyle = lit ? '#' + p.c.toString(16).padStart(6, '0') : '#4a4a58'; g.beginPath(); g.arc(x, y, p.r * .8 * k, 0, 7); g.fill(); g.globalAlpha = 1; if (on) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([14, 10]); g.beginPath(); g.arc(x, y, p.r * k, 0, 7); g.stroke(); g.setLineDash([]); } g.font = '400 25px "Titan One", "Arial Black", sans-serif'; const w = p.n.split(' '), L = p.n.length > 12 && w.length > 1 ? [w.slice(0, -1).join(' '), w[w.length - 1]] : [p.n]; L.forEach((t, i) => { const yy = y + (i - (L.length - 1) / 2) * 27; g.lineWidth = 9; g.strokeStyle = 'rgba(3,0,14,.85)'; g.strokeText(t, x, yy); g.fillStyle = '#fff'; g.fillText(t, x, yy); }); }
      for (const t of this.G.near()) { g.fillStyle = '#ffd23a'; g.strokeStyle = '#03000e'; g.lineWidth = 4; g.beginPath(); g.rect(X(t.x) - 9, X(t.z) - 6, 18, 12); g.stroke(); g.fill(); }
      const P = this.G.P; if (P && this.G.zone === 'city') { g.save(); g.translate(X(P.p.x), X(P.p.z)); g.save(); g.rotate(Math.PI - P.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -46); g.lineTo(15, -26); g.lineTo(-15, -26); g.closePath(); g.fill(); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fill(); HB.bud.draw(g, -29, -33, 58, ['prop', 'head', 'eyes', 'mouth'], 'head'); g.restore(); }
    },
    meter(n, k, of, t) { const d = el('div', 'meter'), h = el('div'); h.append(el('span', '', n), el('span', '', `${k} of ${of}`)); const b = el('div', 'seg'); b.append(el('i')); b.firstChild.style.setProperty('--p', k / of * 100 + '%'); d.append(h, b); if (t) d.append(el('p', '', t)); return d; },
    tab_quests(S) {
      const s = el('section'), n = Object.keys(S.stems).length; s.append(el('h1', '', S.done ? 'Bud played the moon' : n === 5 ? 'The whole set. Get to the launchpad.' : 'Find Bud\u2019s set'), el('p', 'lead', S.done ? 'The city\u2019s all yours. There may still be mixtapes and pieces of heart out there.' : n === 5 ? 'WOOFER has the countdown. The festival\u2019s waiting on the moon.' : 'The festival\u2019s on the moon tonight. THE AVERAGE LiSTENER hid all five records. You can hear each one when you get close.'));
      const how = { drums: 'Stand on the drum and HEY! in time.', bass: 'Bounce on the big speaker until you reach the key.', chords: 'Wake all seven orange trees.', lead: 'Light four pylons, then climb to the key.', vox: 'Bring PAiGE her four missing pages.' };
      const two = el('div', 'two'), ul = el('ul', 'list'); for (const id of HB.ORDER) { const q = HB.STEM[id], li = el('li'), b = el('button'); const t = el('span'); t.append(el('strong', '', q.n), el('small', '', S.stems[id] ? `The ${q.part} ${/bass|lead/.test(q.part) ? 'is' : 'are'} back.` : S.gates[q.place] ? `Go in: ${HB.DEEP[q.place].n}.` : how[id])); b.append(disc(id, !!S.stems[id]), t); if (S.stems[id]) b.append(el('em', '', 'Found')); else if (S.track === q.place) { b.classList.add('on'); b.append(el('em', '', 'Tracking')); } b.onclick = () => { S.track = q.place; A.ui(); this.G.save(); this.menu('quests'); }; li.append(b); ul.append(li); }
      const r = this.bag(S), boxes = HB.things.chests.filter((c) => c.room === undefined).length; r.append(this.meter('MEETiNG PEOPLE', Object.keys(S.met).length, Object.keys(HB.BUDS).length, 'Everyone who lives here.'), this.meter('GOiNG PLACES', S.places.length, Object.keys(HB.PL).length - 1, 'Every corner of the city.'), this.meter('DOiNG THINGS', S.tapes.length, HB.TAPES.length, 'Mixtapes found. Each one is a real mix or live set.')); if (boxes) r.append(this.meter('FLiGHT CASES', S.chests.filter((k) => !k.includes(':')).length, boxes, 'Hearts and TiX, tucked away.')); if (S.lap) r.append(el('p', 'lead', `HOT LAP best: ${S.lap.toFixed(1)} seconds.`)); two.append(ul, r); s.append(two); return s;
    },
    tab_music(S) {
      const s = el('section'); s.append(el('h1', '', 'Hear the real thing'), el('p', 'lead', 'Every release, mix and live set, on SoundCloud. They\u2019re hidden around the city, too.')); const row = (t, i, got) => { const li = el('li'), a = link(t.url), q = el('span'); q.append(el('strong', '', t.t), el('small', '', [t.kind, t.len].filter(Boolean).join(', '))); a.append(tapePic(TC[i]), q); if (got) a.append(el('em', '', 'Found')); li.append(a); return li; };
      const ul = el('ul', 'list'); HB.TRACKS.forEach((t, i) => ul.append(row(t, i, t.rec ? !!S.stems[t.rec] : S.tapes.includes(t.id)))); HB.EXTRA.forEach((t) => ul.append(row(t, 11, false))); ul.style.marginTop = '18px'; const p = el('div', 'pair'); p.append(link(HB.LINKS.soundcloud, 'quiet', 'Follow HeyBud! on SoundCloud')); s.append(ul, p);
      if (!document.body.classList.contains('flat')) { s.append(el('h2', '', 'Play your own song through the city'), el('p', '', 'The skyline, the lights and the locals will follow it. The file stays on your device.')); const f = el('label', 'quiet file', A.aux ? 'Pick another song' : 'Pick a song'), inp = el('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.id = 'ownsong'; f.append(inp); const m = el('p', '', A.aux ? `Playing ${A.aux.name}` : ''); m.setAttribute('role', 'status'); const pr = el('div', 'pair'); pr.append(f); if (A.aux) { const x = el('button', 'quiet', 'Back to TAKE MEE'); x.onclick = () => { A.stopFile(); this.menu('music'); }; pr.append(x); } inp.onchange = async () => { const file = inp.files[0]; if (!file) return; m.textContent = 'Loading your song.'; try { await A.playFile(file); this.menu('music'); } catch (e) { m.textContent = 'That file won\u2019t play here. Try an MP3 or WAV.'; } }; s.append(pr, m); }
      return s;
    },
    tab_book() {
      const s = el('section'); s.append(el('h1', '', 'Book HeyBud!'), el('p', 'lead', 'Send the date, the city, the venue and how long you want the set. He\u2019s based in Phoenix, Arizona.')); const m = el('div', 'mail'), a = el('a', '', HB.LINKS.email), c = el('button', 'quiet', 'Copy email'); a.href = 'mailto:' + HB.LINKS.email + '?subject=' + encodeURIComponent('Booking HeyBud!'); c.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(HB.LINKS.email); ok = true; } catch (e) { const r = document.createRange(); r.selectNodeContents(a); const q = getSelection(); q.removeAllRanges(); q.addRange(r); } c.textContent = ok ? 'Copied' : 'Press and hold to copy'; setTimeout(() => { c.textContent = 'Copy email'; }, 2200); }; m.append(a, c); s.append(m);
      s.append(el('h2', '', 'See him play first')); const ul = el('ul', 'list'); for (const id of ['gem', 'sunbar', 'pg3']) { const t = HB.TRACKS.find((x) => x.id === id), li = el('li'), l = link(t.url), q = el('span'); q.append(el('strong', '', t.t), el('small', '', [t.kind, t.len].filter(Boolean).join(', '))); l.append(tapePic(TC[HB.TRACKS.indexOf(t)]), q); li.append(l); ul.append(li); } s.append(ul); const p = el('div', 'pair'); p.append(link(HB.LINKS.instagram, 'quiet', 'Instagram'), link(HB.LINKS.soundcloud, 'quiet', 'SoundCloud'), link(HB.LINKS.facebook, 'quiet', 'Facebook')); s.append(p); return s;
    },
    tab_epk() {
      const E = HB.EPK, s = el('section', 'epk'), pic = (n, big) => { const i = el('img'); i.width = big ? 960 : 720; i.height = big ? 1200 : 900; i.alt = E.photos[n - 1]; i.decoding = 'async'; if (!big) i.loading = 'lazy'; i.src = `img/epk/p${n}.webp`; return i; };
      const top = el('div', 'top'), ph = el('div', 'ph'), t = el('div'); ph.append(pic(1, true), svg('-265 -62 530 124', '<use href="#word"/>', 'word')); t.append(el('h1', '', 'Press kit'), ...E.bio.map((b, i) => el('p', i ? '' : 'lead', b)));
      const go = el('div', 'pair'), dl = link(E.zip, 'quiet dl', 'Download everything'), bk = el('button', 'quiet', 'Book HeyBud!'), cp = el('button', 'quiet', 'Copy press link'); dl.append(el('small', '', `Photos, logos, bio. ZIP, ${E.mb}`)); bk.onclick = () => { A.ui(); this.menu('book'); };
      cp.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(E.page); ok = true; } catch (e) { /* no clipboard here */ } cp.textContent = ok ? 'Copied' : 'heybudmusic.com/epk'; if (ok) setTimeout(() => { cp.textContent = 'Copy press link'; }, 2200); }; go.append(dl, bk, cp); t.append(go); top.append(ph, t); s.append(top);
      const sets = (h, L) => { const ul = el('ul', 'list'); for (const r of L) { const li = el('li'), q = el('span'), b = r.s ? link(r.s) : el('div'); q.append(el('strong', '', r.n), el('small', '', r.v)); if (r.s) q.append(el('small', 'hear', 'Hear the set')); b.append(q, el('em', '', r.d)); li.append(b); ul.append(li); } const d = el('div'); d.append(el('h2', '', h), ul); return d; };
      const two = el('div', 'sets'); two.append(sets('Festivals', E.fest), sets('Support and club sets', E.club)); s.append(two);
      s.append(el('h2', '', 'Photos'), el('p', '', 'Tap one for the full-size file.')); const g = el('ul', 'shots'); E.photos.forEach((alt, i) => { const li = el('li'), a = link(E.full.replace('%02d', String(i + 1).padStart(2, '0'))); a.append(pic(i + 1)); li.append(a); g.append(li); }); s.append(g);
      s.append(el('h2', '', 'Logos and art')); const m = el('ul', 'marks'), tile = (n, x) => { const li = el('li'); li.append(x, el('small', '', n)); m.append(li); }, im = (src, alt, w, h) => { const i = el('img'); i.src = src; i.alt = alt; i.width = w; i.height = h; i.loading = 'lazy'; return i; };
      tile('Lettering', svg('-265 -62 530 124', '<use href="#word"/>', 'word')); tile('Bud', svg('0 -190 2010 2210', '<use href="#b-ring"/><use href="#b-prop"/><use href="#b-head"/><use href="#b-eyes"/><use href="#b-mouth"/><use href="#b-hands"/>')); tile('Bud in 3D', im('img/kid.webp', 'Bud in 3D, in a purple propeller cap worn backwards', 680, 784)); tile('ORANGE BLOSSOMS.', im('img/orange-blossoms.jpg', 'ORANGE BLOSSOMS. cover', 512, 512)); s.append(m, el('p', 'fine', E.art)); return s;
    },
    tab_more(S) {
      const s = el('section'), who = (h) => { s.append(el(h, '', 'Who made this place')); const ul = el('ul', 'names'); for (const [k, v] of HB.CREDITS) { const li = el('li'); li.append(el('small', '', k), el('strong', '', v)); ul.append(li); } s.append(ul); return s; }; if (document.body.classList.contains('flat')) return who('h1'); s.append(el('h1', '', 'Settings and credits'));
      const pick = (label, list, cur, f) => { s.append(el('h2', '', label)); const d = el('div', 'pick'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', label); list.forEach(([v, n]) => { const b = el('button', '', n); b.setAttribute('aria-pressed', v === cur); b.onclick = () => { f(v); A.ui(); this.menu('more'); }; d.append(b); }); s.append(d); };
      pick('Sound', [[false, 'On'], [true, 'Off']], A.muted, (v) => { A.start(); this.G.sound(v); }); pick('Detail', [['auto', 'Automatic'], ['full', 'Full'], ['light', 'Light']], S.q, (v) => this.G.detail(v));
      s.append(el('h2', '', 'Controls')); const how = el('ul', 'names'); (document.body.classList.contains('keys') ? [['Move', 'W A S D or arrow keys'], ['Look around', 'Drag with the mouse, or Z and C'], ['Jump', 'Space'], ['Swing, talk, open', 'E, or click. Hold for a spin.'], ['HEY!', 'F. Hit it as the white ring closes.'], ['808s and AUX CORD', 'Q. R changes which one.'], ['Map', 'M'], ['Sound', 'N']] : [['Move', 'Left thumb, anywhere on the left side'], ['Look around', 'Drag on the right side'], ['Swing, talk, open', 'Big button. Hold for a spin.'], ['HEY!', 'Red button. Hit it as the white ring closes.'], ['808s and AUX CORD', 'Small button above the big one'], ['Jump', 'Purple button']]).forEach(([k, v]) => { const li = el('li'); li.append(el('small', '', k), el('strong', '', v)); how.append(li); }); s.append(how); who('h2');
      s.append(el('h2', '', 'Start over')); const b = el('button', 'quiet', 'Erase my progress'), p = el('div', 'pair'); p.append(b); b.onclick = () => { p.textContent = ''; const y = el('button', 'quiet', 'Yes, erase it'), n = el('button', 'quiet', 'Keep it'); y.onclick = () => this.G.wipe(); n.onclick = () => this.menu('more'); p.append(y, n); y.focus(); }; s.append(p); return s;
    }
  };
})();
