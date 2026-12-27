/* Building kit: primitives merged into a few meshes per place, plus the solid shapes the player bumps into */
(function () {
  const HB = window.HB, T = THREE;
  const cache = {};
  const geo = (k, f) => cache[k] || (cache[k] = f());
  const P = HB.prim = {
    box: () => geo('box', () => new T.BoxGeometry(1, 1, 1)),
    rbox: (r = .12, s = 3) => geo('rb' + r + s, () => roundBox(r, s)),
    cyl: (s = 24, t = 1, open = false) => geo('cy' + s + '_' + t + open, () => new T.CylinderGeometry(t, 1, 1, s, 1, open)),
    sph: (a = 24, b = 16) => geo('sp' + a + '_' + b, () => new T.SphereGeometry(1, a, b)),
    dome: (a = 24, b = 8) => geo('do' + a + '_' + b, () => new T.SphereGeometry(1, a, b, 0, Math.PI * 2, 0, Math.PI / 2)),
    tor: (r = .1, a = 8, b = 32, arc = Math.PI * 2) => geo('to' + r + '_' + a + '_' + b + '_' + arc, () => new T.TorusGeometry(1, r, a, b, arc)),
    flat: (ri, ro, n = 72) => geo('fl' + ri + '_' + ro + n, () => (ri ? new T.RingGeometry(ri, ro, n, 1) : new T.CircleGeometry(ro, n)).rotateX(-Math.PI / 2)),
    ico: (d = 1) => geo('ic' + d, () => new T.IcosahedronGeometry(1, d)),
    cone: (s = 16) => geo('co' + s, () => new T.ConeGeometry(1, 1, s)),
    /* a plate with rounded corners and a thin wedge blade: cheap shapes for things that come in hundreds */
    plate: () => geo('plate', () => { const s = new T.Shape(), r = .16; s.moveTo(-.5 + r, -.5); s.lineTo(.5 - r, -.5); s.quadraticCurveTo(.5, -.5, .5, -.5 + r); s.lineTo(.5, .5 - r); s.quadraticCurveTo(.5, .5, .5 - r, .5); s.lineTo(-.5 + r, .5); s.quadraticCurveTo(-.5, .5, -.5, .5 - r); s.lineTo(-.5, -.5 + r); s.quadraticCurveTo(-.5, -.5, -.5 + r, -.5); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -.5); return g; }),
    blade: () => geo('blade', () => { const p = [], q = [[-.5, 0, -.3], [.5, 0, -.3], [0, 0, .6]], t = [0, 1, 0]; for (const [a, b] of [[1, 0], [2, 1], [0, 2]]) p.push(...q[a], ...q[b], ...t); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(18), 2)); g.computeVertexNormals(); return g; }),
    pris: () => geo('pris', () => { const s = new T.Shape(); s.moveTo(-.5, -.5); s.lineTo(.5, -.5); s.lineTo(.5, .5); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })
  };
  /* box with softened edges: toys have no razor corners */
  function roundBox(r, s) {
    const g = new T.BoxGeometry(1, 1, 1, s * 2, s * 2, s * 2), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(), k = .5 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.set(T.MathUtils.clamp(v.x, -k, k), T.MathUtils.clamp(v.y, -k, k), T.MathUtils.clamp(v.z, -k, k));
      v.sub(c); if (v.lengthSq() > 1e-9) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); p.setXYZ(i, c.x, c.y, c.z); }
    }
    return g;
  }
  /* lofted tube along a bent path: hair, petals, cables */
  P.leaf = (L, W, D, bend = [0, 0], seg = 9, rad = 8, tip = 0) => {
    const pos = [], idx = [], uv = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, w = Math.pow(Math.max(0, 1 - t), .72) * (.72 + .28 * Math.sin(Math.min(1, t * 3.2) * 1.57)) + tip * t, cx = bend[0] * t * t, cz = bend[1] * t * t;
      for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2; pos.push(cx + Math.cos(a) * W * w, t * L, cz + Math.sin(a) * D * w); uv.push(j / rad, t); }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  P.tube = (pts, r, seg = 40, rad = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), seg, r, rad, closed);
  P.lathe = (pts, s = 32) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), s);
  P.word = (depth = .16, bevel = .035) => geo('word' + depth, () => {
    const shapes = HB.WORD.map((w) => { const s = new T.Shape(w.o.map((p) => new T.Vector2(p[0], p[1]))); w.h.forEach((h) => s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], p[1]))))); return s; });
    const g = new T.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -depth / 2); return g;
  });

  const m4 = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), p3 = new T.Vector3(), col = new T.Color();
  const mtx = HB.mtx = (p, r, s) => { e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); q.setFromEuler(e); typeof s === 'number' ? s3.set(s, s, s) : s ? s3.set(s[0], s[1], s[2]) : s3.set(1, 1, 1); return new T.Matrix4().compose(p3.set(p[0], p[1], p[2]), q, s3); };

  /* A bucket collects geometry for one material */
  class Bucket {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.k = 0; }
    add(g, mat, color, o = {}) {
      const gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv, N = gp.count, b = this.k;
      nm.getNormalMatrix(mat); const flip = mat.determinant() < 0; col.set(color); const k = o.lit === undefined ? 1 : o.lit, R = col.r * k, G = col.g * k, B = col.b * k;
      let y0 = 1e9, y1 = -1e9; const ys = o.ao || o.top ? new Float32Array(N) : null; let tc; if (o.top) { tc = new T.Color(o.top); }
      for (let i = 0; i < N; i++) {
        v.fromBufferAttribute(gp, i).applyMatrix4(mat); const X = v.x, Y = v.y, Z = v.z; this.p.push(X, Y, Z); if (ys) { ys[i] = Y; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
        v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
        if (o.box) { const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z), f = o.box; if (ay > ax && ay > az) this.u.push(X * f, Z * f); else if (ax > az) this.u.push(Z * f, Y * f); else this.u.push(X * f, Y * f); }
        else gu ? this.u.push(gu.getX(i) * (o.uv || 1), gu.getY(i) * (o.uv || 1)) : this.u.push(0, 0);
      }
      for (let i = 0; i < N; i++) {
        let r = R, g2 = G, b2 = B; if (ys) { const t = (ys[i] - y0) / Math.max(1e-5, y1 - y0); if (tc) { r = R + (tc.r * k - R) * t; g2 = G + (tc.g * k - G) * t; b2 = B + (tc.b * k - B) * t; } if (o.ao) { const a = 1 - o.ao * Math.pow(1 - t, 2); r *= a; g2 *= a; b2 *= a; } }
        this.c.push(r, g2, b2);
      }
      /* cull: keep only the faces that look into the room, so walls vanish when the camera is behind them */
      const D = o.dir, L = D ? (a, c, d) => { const n = this.n; let t = 0; for (const q of [a, c, d]) { const j = (b + q) * 3; t += n[j] * D[0] + n[j + 1] * D[1] + n[j + 2] * D[2]; } return t > .45; } : null;
      if (L) { const I = g.index, C = I ? I.count : N, X = (i) => (I ? I.getX(i) : i); for (let i = 0; i < C; i += 3) { const a = X(i), c = X(i + 1), d = X(i + 2); if (L(a, c, d)) flip ? this.i.push(b + a, b + d, b + c) : this.i.push(b + a, b + c, b + d); } this.k += N; return; }
      const I = g.index; if (I) for (let i = 0; i < I.count; i += 3) flip ? this.i.push(b + I.getX(i), b + I.getX(i + 2), b + I.getX(i + 1)) : this.i.push(b + I.getX(i), b + I.getX(i + 1), b + I.getX(i + 2));
      else for (let i = 0; i < N; i += 3) flip ? this.i.push(b + i, b + i + 2, b + i + 1) : this.i.push(b + i, b + i + 1, b + i + 2);
      this.k += N;
    }
    geo() {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i.length > 65000 || this.k > 65000 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); return g;
    }
  }

  HB.solids = [];
  /* Kit: k.box('metal', [x,y,z], [w,h,d], color, {r:[..], solid:1}) in the place's own coordinates */
  HB.Kit = class {
    constructor(x = 0, y = 0, z = 0, ry = 0) { this.o = [x, y, z]; this.ry = ry; this.base = mtx([x, y, z], [0, ry, 0]); this.b = {}; this.stack = [this.base]; }
    get m() { return this.stack[this.stack.length - 1]; }
    push(p, r, s) { this.stack.push(new T.Matrix4().multiplyMatrices(this.m, mtx(p, r, s))); return this; }
    pop() { this.stack.pop(); return this; }
    add(mat, g, p, r, s, color, o = {}) {
      const b = this.b[mat] || (this.b[mat] = new Bucket());
      if ((mat === 'metal') && o.box === undefined) o.box = .16; if (o.cull) { const e = this.m.elements; o = Object.assign({}, o, { dir: [e[8], e[9], e[10]] }); }
      b.add(g, m4.multiplyMatrices(this.m, mtx(p, r, s)), color, o); return this;
    }
    box(mat, p, s, c, o = {}) { this.add(mat, o.sharp ? P.box() : P.rbox(o.round || .08, 2), p, o.r, s, c, o); if (o.solid) this.solid('box', p, s, o.r); return this; }
    cyl(mat, p, r, h, c, o = {}) { this.add(mat, P.cyl(o.seg || 24, o.taper === undefined ? 1 : o.taper, o.open), p, o.r, [r, h, o.rz || r], c, o); if (o.solid) this.solid('cyl', p, [r, h, r]); return this; }
    sph(mat, p, s, c, o = {}) { this.add(mat, P.sph(o.a || 20, o.b || 14), p, o.r, s, c, o); return this; }
    dome(mat, p, s, c, o = {}) { this.add(mat, P.dome(o.a || 24, o.b || 8), p, o.r, s, c, o); return this; }
    tor(mat, p, R, r, c, o = {}) { this.add(mat, P.tor(r / R, o.a || 8, o.b || 36, o.arc), p, o.r, R, c, o); return this; }
    cone(mat, p, r, h, c, o = {}) { this.add(mat, P.cone(o.seg || 16), p, o.r, [r, h, r], c, o); return this; }
    /* a ring of chrome bolts: the detail that makes it Sage's rocket */
    bolts(p, r, n, size, o = {}) { this.push(p, o.r); for (let i = 0; i < n; i++) { const a = (i + (o.off || 0)) / n * Math.PI * 2; this.add('chrome', P.dome(12, 5), [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.PI / 2, 0, 0], size, o.c || 0xd8d8e6); } this.pop(); return this; }
    boltLine(a, b, n, size, dir, c) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; this.add('chrome', P.sph(10, 7), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], null, size, c || 0xd8d8e6); } return this; }
    /* solids live in world space: y0..y1, rotated around y only */
    solid(t, p, s, r, x = {}) {
      const w = new T.Vector3(p[0], p[1], p[2]).applyMatrix4(this.m); const e1 = new T.Euler().setFromRotationMatrix(this.m, 'YXZ'); const yaw = e1.y + (r ? r[1] : 0);
      const o = Object.assign({ t, x: w.x, z: w.z, y0: w.y - s[1] / 2, y1: w.y + s[1] / 2, hx: s[0] / 2, hz: s[2] / 2, r: s[0], c: Math.cos(yaw), s: Math.sin(yaw) }, x);
      o.R = t === 'cyl' ? o.r : Math.hypot(o.hx, o.hz); HB.solids.push(o); return o;
    }
    build(parent, o = {}) {
      const out = {}; for (const k in this.b) { const m = new T.Mesh(this.b[k].geo(), HB.M[k]); m.castShadow = o.cast !== false && !k.startsWith('glow'); m.receiveShadow = !k.startsWith('glow'); m.matrixAutoUpdate = !!o.live; if (!o.live) m.updateMatrix(); parent.add(m); out[k] = m; }
      this.b = {}; return out;
    }
  };

  /* ---------- where the floor is, and what is in the way ---------- */
  /* solids are filed in 12 m squares; anything that moves carries dyn and is always checked */
  const none = [], CELL = 12; let filed = null, fileN = -1, grid = new Map(), moving = [];
  const file = () => { filed = HB.solids; fileN = filed.length; grid = new Map(); moving = []; for (const c of filed) { if (c.dyn) { moving.push(c); continue; } const R = c.R + 1.2, x0 = Math.floor((c.x - R) / CELL), x1 = Math.floor((c.x + R) / CELL), z0 = Math.floor((c.z - R) / CELL), z1 = Math.floor((c.z + R) / CELL); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 4096 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); } } for (const [k, a] of grid) if (moving.length) grid.set(k, a.concat(moving)); };
  HB.around = (x, z) => { if (filed !== HB.solids || fileN !== HB.solids.length) file(); return grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || (moving.length ? moving : none); };
  HB.refile = () => { fileN = -1; };
  HB.floor = function (x, z, y, step = .5) {
    let g = HB.terrain(x, z), hit = null;
    for (const c of HB.around(x, z)) {
      if (c.off || c.y1 > y + step || c.y1 <= g) continue; const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > (c.R + .2) * (c.R + .2)) continue;
      if (c.t === 'cyl') { if (dx * dx + dz * dz <= (c.r + .08) * (c.r + .08)) { g = c.y1; hit = c; } }
      else { const u = dx * c.c - dz * c.s, w = dx * c.s + dz * c.c; if (Math.abs(u) <= c.hx + .08 && Math.abs(w) <= c.hz + .08) { const top = c.ramp ? c.y0 + (c.y1 - c.y0) * T.MathUtils.clamp((c.ramp > 0 ? w + c.hz : c.hz - w) / (2 * c.hz), 0, 1) : c.y1; if (top > g && top <= y + step) { g = top; hit = c; } } }
    }
    return { y: g, on: hit };
  };
  HB.pushOut = function (p, rad, h, step = .5) {
    let hit = false;
    for (const c of HB.around(p.x, p.z)) {
      if (c.off || c.ramp || c.y1 <= p.y + step || c.y0 >= p.y + h) continue; const dx = p.x - c.x, dz = p.z - c.z, R = c.R + rad; if (dx * dx + dz * dz > R * R) continue;
      if (c.t === 'cyl') { const d = Math.hypot(dx, dz) || 1e-4, need = c.r + rad; if (d < need) { p.x = c.x + dx / d * need; p.z = c.z + dz / d * need; hit = true; } }
      else {
        const u = dx * c.c - dz * c.s, w = dx * c.s + dz * c.c, cu = T.MathUtils.clamp(u, -c.hx, c.hx), cw = T.MathUtils.clamp(w, -c.hz, c.hz); let nu = u - cu, nw = w - cw; const d = Math.hypot(nu, nw);
        if (d >= rad) continue; let ou = u, ow = w;
        if (d > 1e-5) { ou = cu + nu / d * rad; ow = cw + nw / d * rad; } else { const ex = c.hx - Math.abs(u), ez = c.hz - Math.abs(w); if (ex < ez) ou = Math.sign(u || 1) * (c.hx + rad); else ow = Math.sign(w || 1) * (c.hz + rad); }
        p.x = c.x + ou * c.c + ow * c.s; p.z = c.z - ou * c.s + ow * c.c; hit = true;
      }
    }
    return hit;
  };
})();
