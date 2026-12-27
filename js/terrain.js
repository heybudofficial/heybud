/* The ground of the city: lawns, streets, cliffs, everything planted on it, and the moon */
(function () {
  const HB = window.HB, T = THREE, P = HB.prim, PI = Math.PI, S = 136;
  const mix = T.MathUtils.lerp, ss = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 5, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 9) * .15;
  const PL = Object.values(HB.PL).filter((p) => p.x < 400);
  const edge = HB.edge = (a) => 119 + 7 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 5 + 2.4) + 3 * Math.sin(a * 11);

  const raw = (x, z) => {
    let h = .5 + 2.7 * fbm(x * .021 + 11, z * .021 + 4);
    for (const p of PL) {
      const dx = x - p.x, dz = z - p.z, q = Math.sqrt(dx * dx + dz * dz) / p.r; if (q > 1.7) continue; let f = p.h;
      if (p === HB.PL.feel) f += q < .62 ? -3.4 * (1 - Math.pow(q / .62, 2.2)) : 1.5 * Math.exp(-Math.pow((q - .8) / .13, 2));
      if (p === HB.PL.orange) f += .9 * Math.cos(Math.min(1, q) * PI / 2) + .35 * Math.sin(dx * .32) * Math.cos(dz * .27);
      h = mix(h, f, ss(-q, -1.6, -.92));
    }
    return h;
  };
  /* the moon sits far off the map; the rocket is the only way there */
  const M = HB.MOON = { x: HB.PL.stage.x, z: HB.PL.stage.z, r: 54 }, CR = [[-34, 14, 6], [30, 24, 8], [37, -14, 5], [-30, -26, 7], [8, 40, 5], [-12, 37, 3.5], [-42, -4, 4], [22, -38, 5]];
  const moon = (dx, dz) => { const d = Math.hypot(dx, dz); if (d > M.r) return -1e3; let h = ss(d, 27, 42) * (.6 + 3.2 * fbm(dx * .06 + 3, dz * .06)); for (const [x, z, r] of CR) { const q = Math.hypot(dx - x, dz - z) / r; if (q < 1.6) h += q < 1 ? r * .2 * (q * q * 1.35 - 1) : r * .07 * (1 - (q - 1) / .6); } const k = ss(d, 46, M.r); return h - k * k * 8; };
  HB.terrain = (x, z) => { if (x > 400) return moon(x - M.x, z - M.z); const d = Math.hypot(x, z), e = edge(Math.atan2(z, x)); if (d > e + .7) return -1e3; const k = ss(d, e - 7, e + 2); return raw(x, z) - k * k * 5; };
  /* distance to the nearest street, for keeping props off it */
  HB.pathDist = (x, z) => { let m = 1e9; for (const [a, b] of HB.PATHS) { const A = HB.PL[a], B = HB.PL[b], ux = B.x - A.x, uz = B.z - A.z, t = clamp(((x - A.x) * ux + (z - A.z) * uz) / (ux * ux + uz * uz), 0, 1); m = Math.min(m, Math.hypot(x - A.x - ux * t, z - A.z - uz * t)); } return m; };

  /* ---------- painted ground: soft colour only. Anything with an edge is real geometry. ---------- */
  const TINT = { pad: '#83879a', play: '#4f9f26', feel: '#3b2a63', orange: '#2c7a24', humba: '#a2582f', city: '#566379', tale: '#6f62b8', energy: '#666e84', gallery: '#8f84c4' };
  function paint(N, map) {
    const c = HB.canvas(N), g = c.getContext('2d'), k = N / (2 * S); HB.seed(21); g.setTransform(k, 0, 0, k, N / 2, N / 2);
    const G = (x, y, r, a, b) => { const z = g.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, a); z.addColorStop(1, b); g.fillStyle = z; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    g.fillStyle = '#3f8f1f'; g.fillRect(-S, -S, 2 * S, 2 * S);
    for (let i = 0; i < 260; i++) { const x = HB.rnd(-S, S), y = HB.rnd(-S, S), v = HB.rnd(); G(x, y, HB.rnd(4, 20), v > .6 ? 'rgba(140,205,48,.30)' : v > .3 ? 'rgba(22,92,30,.34)' : 'rgba(96,170,30,.30)', 'rgba(60,140,30,0)'); }
    for (const n in TINT) { const p = HB.PL[n], z = g.createRadialGradient(p.x, p.z, 0, p.x, p.z, p.r * 1.35); z.addColorStop(0, TINT[n]); z.addColorStop(.70, TINT[n]); z.addColorStop(1, TINT[n] + '00'); g.fillStyle = z; g.beginPath(); g.arc(p.x, p.z, p.r * 1.35, 0, 7); g.fill(); }
    { const p = HB.PL.pad; for (let i = 0; i < 80; i++) { const a = HB.rnd(0, 7), r = HB.rnd(3, 13); g.strokeStyle = `rgba(18,14,30,${HB.rnd(.08, .28)})`; g.lineWidth = HB.rnd(.2, 1.2); g.beginPath(); g.moveTo(p.x + Math.cos(a) * 2, p.z + 6 + Math.sin(a) * 2); g.lineTo(p.x + Math.cos(a) * r, p.z + 6 + Math.sin(a) * r); g.stroke(); } }
    for (const [n, cs] of [['orange', ['rgba(255,214,170,.35)', 'rgba(255,170,70,.34)', 'rgba(120,200,60,.5)', 'rgba(20,90,36,.6)']], ['play', ['rgba(255,110,200,.30)', 'rgba(255,150,40,.32)', 'rgba(150,215,60,.45)', 'rgba(26,104,30,.45)']]]) { const p = HB.PL[n]; for (let i = 0; i < 560; i++) { const a = HB.rnd(0, 7), r = Math.sqrt(HB.rnd()) * p.r * 1.15; g.fillStyle = cs[i % 4]; g.beginPath(); g.ellipse(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, i % 4 > 1 ? .8 : .28, i % 4 > 1 ? .32 : .2, HB.rnd(0, 6), 0, 7); g.fill(); } }
    if (map) { for (const [a, b] of HB.PATHS) { const A = HB.PL[a], B = HB.PL[b]; for (const [w, q] of [[7.2, '#d6d0c4'], [5.2, '#474f63'], [.5, '#f2d23a']]) { g.strokeStyle = q; g.lineWidth = w; g.setLineDash(w < 1 ? [3, 3] : []); g.beginPath(); g.moveTo(A.x, A.z); g.lineTo(B.x, B.z); g.stroke(); } } g.setLineDash([]); for (const n in TINT) { const p = HB.PL[n]; g.fillStyle = TINT[n]; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .8; g.beginPath(); g.arc(p.x, p.z, p.r * .82, 0, 7); g.fill(); g.stroke(); }
      for (const o of HB.lots || []) { g.save(); g.translate(o.x, o.z); g.rotate(-o.ry); g.fillStyle = o.k === 'tower' ? '#0d5d86' : '#8a1226'; g.fillRect(-o.w / 2, -o.d / 2, o.w, o.d); g.fillStyle = o.k === 'tower' ? '#57d8f1' : '#c3dc3c'; g.fillRect(-o.w / 2, -o.d / 2, o.w, .8); g.restore(); } }
    return c;
  }

  const DETAIL = (s, moon) => { /* close-up texture, and neon contours that only show after dark */
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      float gh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 w = vHB.xz; float near = smoothstep(55., 8., vFogDepth); float n = gn(w*.9)*.5 + gn(w*2.7)*.3 + gn(w*9.)*.2; diffuseColor.rgb *= .74 + .54*n; float gr = smoothstep(.02,.16,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)); float bl = gn(vec2(w.x*26.+gn(w*3.)*4., w.y*7.)); diffuseColor.rgb *= 1. + near*gr*(bl-.5)*.55; diffuseColor.rgb *= 1. - .16*near*(1.-gr)*step(.62, gn(w*21.));
        ${moon ? '' : `vec3 wn = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); float hh = vHB.y / 1.15, fw = max(fwidth(hh), 1e-3); float ln = 1. - smoothstep(0., 1.6, abs(fract(hh - .5) - .5) / fw); float sl = smoothstep(.02, .10, 1. - clamp(wn.y, 0., 1.)), ng = smoothstep(.45, .0, hbDay);
        totalEmissiveRadiance += ng * ln * sl * mix(vec3(.10,.05,.75), vec3(.95,.05,.55), clamp(vHB.y*.1,0.,1.)) * (.22 + .6*hbBeat);
        vec2 gp = floor(w*9.), gq = fract(w*9.)-.5; float gl = gh(gp*.37); totalEmissiveRadiance += ng * step(.992, gl) * smoothstep(.42,.1,length(gq)) * pow(.5+.5*sin(hbT*1.6+gl*900.), 6.) * vec3(.8,.6,1.3) * smoothstep(30.,6.,vFogDepth);`} }`); };

  HB.makeTerrain = function (scene, low) {
    const pic = paint(low ? 1024 : 1536); HB.mapCanvas = paint(900, true);
    const st = low ? 1.7 : 1.25, n = Math.ceil(2 * S / st), W = n + 1, pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3), uv = new Float32Array(W * W * 2), H = new Float32Array(W * W), idx = [];
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = -S + i * st, z = -S + j * st, k = j * W + i; const d = Math.hypot(x, z), e = edge(Math.atan2(z, x)); const r = d > e + .5 ? (e + .5) / d : 1, X = x * r, Z = z * r; H[k] = d > e + 7 ? -99 : HB.terrain(X, Z); pos[k * 3] = X; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = Z; uv[k * 2] = (X + S) / (2 * S); uv[k * 2 + 1] = 1 - (Z + S) / (2 * S); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (H[a] > -50 && H[b] > -50 && H[c] > -50 && H[d] > -50) idx.push(a, c, b, b, c, d); }
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i, h = (I, J) => { const v = H[clamp(J, 0, n) * W + clamp(I, 0, n)]; return v < -50 ? H[k] : v; }; const nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1), l = Math.hypot(nx, 2 * st, nz); nor[k * 3] = nx / l; nor[k * 3 + 1] = 2 * st / l; nor[k * 3 + 2] = nz / l; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    /* the height of the drawn surface, so streets lie on it exactly */
    HB.ground = (x, z) => { const u = (x + S) / st, w = (z + S) / st, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, k = j * W + i, h00 = H[k], h10 = H[k + 1], h01 = H[k + W], h11 = H[k + W + 1]; return a + b <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); };
    const m = new T.MeshStandardMaterial({ map: HB.tex(pic, { aniso: 8 }), roughness: .88, metalness: 0, envMapIntensity: .42 }); m.userData.key = 'ground'; m.userData.patch = (s) => DETAIL(s, false);
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh);
    /* the cliff under the city: topsoil, then strata like stacked waveforms */
    { const seg = 150, L = [[1, 0, .4], [1.0, -1.6, .3], [.985, -3.4, .8], [.94, -7, 1.6], [.9, -11, .8], [.72, -19, 3], [.52, -30, 4], [.27, -43, 4], [.02, -54, 0]], COL = [0x3f8f1f, 0x3a7a1c, 0x8a5a34, 0x9a6a44, 0x7a4a3c, 0x5a3450, 0x3c2358, 0x24154a, 0x160a34], ps = [], cs = [], ix = [], k = new T.Color();
      L.forEach(([r, y, j], a) => { for (let i = 0; i <= seg; i++) { const an = i / seg * PI * 2, e = edge(an) + .55, w = 1 + (vn(Math.cos(an) * 5 + 9, Math.sin(an) * 5 + a * 3) - .5) * j * .06, X = Math.cos(an) * e * r * w, Z = Math.sin(an) * e * r * w; ps.push(X, a ? y + (vn(i * .35, a * 7) - .5) * j * 1.6 : HB.terrain(Math.cos(an) * (e - .1), Math.sin(an) * (e - .1)) + .02, Z); k.set(COL[a]); cs.push(k.r, k.g, k.b); } });
      for (let a = 0; a < L.length - 1; a++) for (let i = 0; i < seg; i++) { const p = a * (seg + 1) + i, q = p + seg + 1; ix.push(p, p + 1, q, q, p + 1, q + 1); }
      const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); c.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); c.setIndex(ix); const f = c.toNonIndexed(); f.computeVertexNormals();
      const cm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .5, side: T.DoubleSide }); cm.userData.key = 'cliff'; cm.userData.patch = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float st = abs(fract(vHB.y*.42 + sin(vHB.x*.11+vHB.z*.09)*.35) - .5); diffuseColor.rgb *= 1. - .22*smoothstep(.10,.0,st); totalEmissiveRadiance += smoothstep(.45,.0,hbDay) * smoothstep(.06,.0,st) * mix(vec3(.9,.03,.45), vec3(.06,.10,1.0), clamp(-vHB.y*.035,0.,1.)) * (.45+.7*hbLow);'); };
      const cl = new T.Mesh(f, cm); cl.matrixAutoUpdate = false; scene.add(cl); }
  };

  /* ---------- the moon: the logo's rings, painted on real dust ---------- */
  HB.makeMoon = function (scene) {
    const N = 1024, c = HB.canvas(N), g = c.getContext('2d'), k = N / (2 * M.r); g.setTransform(k, 0, 0, k, N / 2, N / 2); HB.seed(8); g.fillStyle = '#6f6a94'; g.fillRect(-60, -60, 120, 120); const disc = (r, q) => { g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    for (let i = 0; i < 160; i++) { const x = HB.rnd(-54, 54), y = HB.rnd(-54, 54), r = HB.rnd(2, 9), z = g.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, HB.rnd() > .5 ? 'rgba(170,164,214,.35)' : 'rgba(52,44,96,.35)'); z.addColorStop(1, 'rgba(90,84,140,0)'); g.fillStyle = z; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    disc(31.5, '#4c1ffe'); disc(29.4, '#ece9ff'); disc(26.6, '#3a14d0'); for (let i = 0; i < 700; i++) { g.fillStyle = HB.rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(10,0,40,.10)'; const a = HB.rnd(0, 7), r = Math.sqrt(HB.rnd()) * 32; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, HB.rnd(.1, .9), 0, 7); g.fill(); }
    for (const [x, z, r] of CR) { const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, 'rgba(40,32,80,.8)'); q.addColorStop(.85, 'rgba(60,52,110,.5)'); q.addColorStop(1, 'rgba(190,184,230,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
    const nr = 44, na = 110, ps = [], uv = [], ix = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const r = Math.pow(j / nr, .85) * (M.r - .05), a = i / na * PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; ps.push(M.x + x, HB.terrain(M.x + x, M.z + z), M.z + z); uv.push((x + M.r) / (2 * M.r), 1 - (z + M.r) / (2 * M.r)); }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + na + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); const m = new T.MeshStandardMaterial({ map: HB.tex(c, { aniso: 8 }), roughness: .95, envMapIntensity: .35 }); m.userData.key = 'moon'; m.userData.patch = (s) => DETAIL(s, true); const o = new T.Mesh(q, m); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o);
    /* its underside, so the edge never looks like paper */
    const u = new T.Mesh(new T.SphereGeometry(M.r, 48, 16, 0, PI * 2, PI / 2, PI / 2), new T.MeshStandardMaterial({ color: 0x4a4478, roughness: 1 })); u.scale.y = .55; u.position.set(M.x, -7.6, M.z); scene.add(u);
    const kt = new HB.Kit(M.x, 0, M.z); HB.seed(44); for (let i = 0; i < 34; i++) { const a = HB.rnd(0, 7), r = HB.rnd(33, 47), s = HB.rnd(.3, 1.3), x = Math.cos(a) * r, z = Math.sin(a) * r; kt.add('toy', P.ico(1), [x, HB.terrain(M.x + x, M.z + z) + s * .2, z], [a, a * 2, 0], [s, s * .7, s * .9], 0x8a84b8, { top: 0xc9c4ec }); } kt.build(scene);
  };

  /* ---------- streets ---------- */
  function asphalt() {
    const c = HB.canvas(512), g = c.getContext('2d'); HB.seed(77); const k = 512 / 7.4, v = 512 / 6; g.fillStyle = '#4b5468'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) { g.fillStyle = HB.rnd() > .5 ? `rgba(255,255,255,${HB.rnd(.02, .09)})` : `rgba(10,12,30,${HB.rnd(.03, .14)})`; g.fillRect(HB.rnd(0, 512), HB.rnd(0, 512), HB.rnd(1, 3), HB.rnd(1, 3)); }
    for (const x of [0, 512 - 1.15 * k]) { const w = 1.15 * k; g.fillStyle = '#c9c3bb'; g.fillRect(x, 0, w, 512); for (let i = 0; i < 700; i++) { g.fillStyle = HB.rnd() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(60,50,70,.09)'; g.fillRect(x + HB.rnd(0, w), HB.rnd(0, 512), 2, 2); } g.fillStyle = 'rgba(70,60,80,.45)'; for (let y = 0; y < 512; y += v * 1.5) g.fillRect(x, y, w, 3); const e = x ? x : w; g.fillStyle = '#efeae2'; g.fillRect(e - 5, 0, 10, 512); g.fillStyle = 'rgba(20,16,40,.45)'; g.fillRect(x ? e - 9 : e + 5, 0, 4, 512); }
    g.fillStyle = '#f4cf2e'; g.beginPath(); g.roundRect(256 - .1 * k, 70, .2 * k, 2.3 * v, 5); g.fill(); return HB.tex(c, { repeat: 1, aniso: 8 });
  }
  HB.makePaths = function (scene) {
    const ps = [], uv = [], ix = [], ext = new HB.Kit(), CR = 8, WD = 7.4;
    for (const [a, b] of HB.PATHS) {
      const A = HB.PL[a], B = HB.PL[b], L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, s = A.r * (A.in || .72), f = L - B.r * (B.in || .72), n = Math.round((f - s) / .62), b0 = ps.length / 3; if (f - s < 3) continue;
      for (let i = 0; i <= n; i++) { const d = s + (f - s) * i / n, x = A.x + ux * d, z = A.z + uz * d; for (let j = 0; j <= CR; j++) { const o = (j / CR - .5) * WD, X = x - uz * o, Z = z + ux * o; ps.push(X, HB.ground(X, Z) + .07, Z); uv.push(j / CR, (d - s) / 6); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < CR; j++) { const p = b0 + i * (CR + 1) + j, q = p + CR + 1; ix.push(p, p + 1, q, q, p + 1, q + 1); }
      /* zebra crossings where a street meets a district */
      const ry = Math.atan2(ux, uz); for (const d of [s + 2.2, f - 2.2]) for (let j = -3; j <= 3; j++) { const o = j * .66, x = A.x + ux * d - uz * o, z = A.z + uz * d + ux * o; ext.box('toy', [x, HB.ground(x, z) + .085, z], [.36, .03, 2.2], 0xf4f1ec, { r: [0, ry, 0], sharp: 1 }); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }
    const m = new T.MeshStandardMaterial({ map: asphalt(), roughness: .78, metalness: 0, envMapIntensity: .5, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh); ext.build(scene, { cast: false });
  };

  /* ---------- things in numbers: egg trees, hedges, picket fences, lamps, flowers, grass ---------- */
  /* splits a crowd into map quarters so the camera only draws the ones it can see */
  const inst = HB.inst = (scene, parts, list, o = {}) => {
    const geos = Object.entries(parts.b).map(([mat, b]) => [mat, b.geo()]), d = new T.Object3D(), qs = o.whole ? [list] : [[], [], [], []]; if (!o.whole) for (const p of list) qs[(p.x > (o.cx || 0) ? 1 : 0) + (p.z > (o.cz || 0) ? 2 : 0)].push(p);
    for (const L of qs) { if (!L.length) continue; for (const [mat, g] of geos) { const m = new T.InstancedMesh(g, HB.M[mat], L.length); L.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.setScalar(p.s || 1); if (p.sy) d.scale.y *= p.sy; d.updateMatrix(); m.setMatrixAt(i, d.matrix); (p.ms || (p.ms = [])).push(m); p.i = i; }); m.castShadow = !!o.cast && !mat.startsWith('glow'); m.receiveShadow = !!o.recv; m.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m); } }
    return list;
  };
  const LEAF = 0x1e6a12, LEAF2 = 0x8be02a, BARK = 0x4a2c20, BARK2 = 0x7a4e36;
  /* egg trees, the way they stand behind the fence in Sage's clip */
  HB.eggTree = (k, v) => {
    const egg = (x, y, z, r, t = 0) => k.sph('leaf', [x, y, z], [r, r * 1.24, r], LEAF, { a: 12, b: 8, top: LEAF2, r: [t, x * 3 + z, t * .6] }), limb = (pts, r) => k.add('toy', P.tube(pts, r, 5, 5), [0, 0, 0], null, 1, BARK, { top: BARK2 });
    limb([[0, -.4, 0], [.06, .7, .02], [-.04, 1.5, 0], [.02, 2.3, 0]], .19); for (const a of [.4, 2.6, 4.6]) limb([[0, .35, 0], [Math.cos(a) * .26, .02, Math.sin(a) * .26], [Math.cos(a) * .5, -.25, Math.sin(a) * .5]], .10);
    if (v === 0) { limb([[0, 1.5, 0], [.45, 2.1, .1], [.85, 2.7, .1]], .09); limb([[0, 1.3, 0], [-.45, 1.9, 0], [-.8, 2.4, .1]], .09); egg(.05, 3.75, -.1, .98); egg(.98, 3.05, .15, .70, .12); egg(-.92, 2.85, .2, .74, -.1); egg(.1, 2.75, .62, .66, .15); }
    else if (v === 1) { limb([[0, 1.4, 0], [.5, 2.2, 0], [.75, 3.0, 0]], .09); egg(-.2, 3.55, 0, 1.12); egg(.86, 3.3, .1, .78, .1); }
    else { limb([[0, 1.2, 0], [-.6, 1.8, .1], [-1.1, 2.3, .1]], .09); limb([[0, 1.4, 0], [.6, 2.0, -.1], [1.1, 2.6, -.1]], .09); limb([[0, 1.6, 0], [.1, 2.4, -.4], [.1, 3, -.7]], .08); egg(0, 4.1, 0, 1.05); egg(1.15, 3.2, -.05, .82, .1); egg(-1.15, 2.95, .1, .86, -.1); egg(.1, 3.3, -.95, .8); egg(.25, 2.9, .85, .72, .18); egg(-.55, 3.9, .55, .62); }
  };
  HB.makeScatter = function (scene, low) {
    const far = (x, z, r) => { for (const o of HB.lots || []) if (Math.hypot(o.x - x, o.z - z) < o.R + r) return false; return true; };
    const open = (x, z, pad, path, lot = 0) => { if (Math.hypot(x, z) > edge(Math.atan2(z, x)) - 6) return false; for (const p of PL) if (Math.hypot(x - p.x, z - p.z) < p.r + pad) return false; return HB.pathDist(x, z) > path && far(x, z, lot); };
    const spots = (n, pad, path, gap, seed, lot) => { HB.seed(seed); const L = []; let k = 0; while (L.length < n && k++ < n * 40) { const x = HB.rnd(-122, 122), z = HB.rnd(-122, 122); if (!open(x, z, pad, path, lot) || L.some((q) => Math.hypot(q.x - x, q.z - z) < gap)) continue; L.push({ x, z, y: HB.terrain(x, z) - .08, ry: HB.rnd(0, 7), s: 1 }); } return L; };
    { const L = spots(low ? 66 : 96, 2, 5.6, 5.2, 31, 1.6); L.forEach((p) => { p.s = HB.rnd(1.1, 2.1); HB.solids.push({ t: 'cyl', x: p.x, z: p.z, r: .34 * p.s, R: .34 * p.s, y0: p.y - 1, y1: p.y + 2.2 * p.s }); }); HB.trees = L; [0, 1, 2].forEach((v) => { const k = new HB.Kit(); HB.eggTree(k, v); inst(scene, k, L.filter((_, i) => i % 3 === v), { cast: 1 }); }); }
    { const k = new HB.Kit(); k.sph('leaf', [0, .30, 0], [.95, .72, .8], LEAF, { a: 12, b: 7, top: LEAF2 }); const L = spots(low ? 60 : 100, -2, 4.6, 2.6, 41, .4); L.forEach((p) => { p.s = HB.rnd(.7, 1.35); HB.solids.push({ t: 'cyl', x: p.x, z: p.z, r: .74 * p.s, R: .74 * p.s, y0: p.y - 1, y1: p.y + .92 * p.s }); }); inst(scene, k, L, { cast: 1 }); }
    { const k = new HB.Kit(); for (let i = 0; i < 6; i++) { const a = i * 2.4, h = .34 + (i % 3) * .1; k.add('toy', P.blade(), [Math.cos(a) * .10, 0, Math.sin(a) * .10], [Math.sin(a) * .3, a, -Math.cos(a) * .3], [.075, h, .05], 0x2a7a14, { top: i % 2 ? 0x9fe23a : 0x5fc024 }); } const L = spots(low ? 420 : 900, -5, 4.0, .7, 61, .2); L.forEach((p) => { p.s = HB.rnd(.9, 1.7); p.y += .06; });
      /* and patches of tall grass that hide things */
      for (const c of spots(low ? 22 : 30, -4, 6.2, 11, 81, 2.4)) for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = c.x + (i + (j & 1) * .5) * .56 + HB.rnd(-.12, .12), z = c.z + j * .5 + HB.rnd(-.12, .12); if (Math.hypot(x - c.x, z - c.z) < 2.5 && open(x, z, -5, 4.0, .3)) L.push({ x, z, y: HB.terrain(x, z) - .02, ry: HB.rnd(0, 7), s: HB.rnd(1.5, 2.3), tall: 1 }); }
      HB.grass = inst(scene, k, L); }
    { /* pink and orange flowers, thick as they are in the clip */ const F = [0xff4fb0, 0xff8a2a, 0xf23a78, 0xffb03a]; HB.flowers = []; const L = spots(low ? 600 : 1300, -4, 4.0, .5, 71, .1); F.forEach((c, v) => { const k = new HB.Kit(); for (let j = 0; j < 3; j++) { const a = j * 2.1 + v, x = Math.cos(a) * .13, z = Math.sin(a) * .13, h = .20 + j * .07; k.add('toy', P.blade(), [x, 0, z], null, [.03, h + .02, .03], 0x3a8a1a); k.add('toy', P.cone(5), [x, h + .03, z], [.3 * Math.cos(a), 0, .3 * Math.sin(a)], [.135, .06, .135], c); k.add('toy', P.cone(4), [x, h + .06, z], null, [.045, .05, .045], 0xffe04a); } const Q = L.filter((_, i) => i % 4 === v); Q.forEach((p) => { p.s = HB.rnd(.8, 1.7); p.y += .06; }); HB.flowers.push(...inst(scene, k, Q)); }); }
    { /* street lamps: the logo's ring on a post */ const k = new HB.Kit(); k.cyl('toy', [0, 1.5, 0], .07, 3, 0x17486a, { seg: 8 }); k.cyl('toy', [0, .12, 0], .2, .24, 0x17486a, { seg: 10 }); k.tor('toy', [0, 3.3, 0], .36, .075, 0x4c1ffe, { b: 22, a: 7 }); k.sph('glow', [0, 3.3, 0], .19, 0xfff4d8, { a: 10, b: 8, lit: 1.25 }); const L = [];
      for (const [a, b] of HB.PATHS) { const A = HB.PL[a], B = HB.PL[b], D = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / D, uz = (B.z - A.z) / D; let s = 1; for (let d = A.r * .95; d < D - B.r * .85; d += 12) { const x = A.x + ux * d - uz * 3.3 * s, z = A.z + uz * d + ux * 3.3 * s; s = -s; if (L.some((q) => Math.hypot(q.x - x, q.z - z) < 5) || HB.pathDist(x, z) < 2.9 || !far(x, z, 0)) continue; const y = HB.terrain(x, z); L.push({ x, y, z, ry: Math.atan2(ux, uz) }); HB.solids.push({ t: 'cyl', x, z, r: .14, R: .14, y0: y, y1: y + 3.4 }); } } inst(scene, k, L); }
  };
})();
