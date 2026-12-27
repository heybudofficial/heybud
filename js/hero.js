/* HeyBud! himself, modelled from Sage's render: the face is the render, the rest is sculpted to match */
(function () {
  const HB = window.HB, T = THREE, P = HB.prim, PI = Math.PI;
  const lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp, damp = T.MathUtils.damp;
  const SKIN = 0xe9bf9f, SKIN2 = 0xc98e74, HAIR = 0x9c5240, HAIR2 = 0x5a261c, CAP = 0x6a0be8, CAP2 = 0x3c02a8, DENIM = 0x1f4d6e, DENIM2 = 0x143449, TEE = 0xf2f0f6, INK = 0x120a14;

  const curve = (pts) => { /* smooth y -> value table */
    const n = pts.length; return (y) => {
      if (y <= pts[0][0]) return pts[0][1]; if (y >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (y > pts[i + 1][0]) i++;
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], h = p2[0] - p1[0], t = (y - p1[0]) / h;
      const m1 = (p2[1] - p0[1]) / Math.max(1e-6, p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / Math.max(1e-6, p3[0] - p1[0]) * h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
    };
  };
  /* head units: ears near x = ±1, chin at -.97, eyes at 0, exactly as measured on the render */
  const W = curve([[-.97, .0], [-.95, .16], [-.885, .385], [-.77, .6], [-.577, .79], [-.27, .872], [0, .888], [.4, .885], [.8, .78], [1.1, .5], [1.25, .05]]);
  const DF = curve([[-.97, .0], [-.95, .2], [-.885, .43], [-.77, .64], [-.55, .815], [-.27, .875], [0, .88], [.4, .885], [.8, .78], [1.1, .5], [1.25, .05]]);
  const DB = curve([[-.97, .0], [-.95, .14], [-.885, .32], [-.77, .47], [-.5, .66], [-.2, .82], [.2, .93], [.6, .9], [.9, .72], [1.1, .48], [1.25, .05]]);
  const bump = (x, y, a, b, s) => Math.exp(-((x - a) * (x - a) + (y - b) * (y - b)) / (2 * s * s));

  function headShell(front) {
    const nu = 40, nv = 44, pos = [], uv = [], col = [], idx = [], c1 = new T.Color(SKIN), c2 = new T.Color(HAIR2), k = new T.Color();
    for (let j = 0; j <= nv; j++) {
      const s = j / nv, y = -.97 + 2.2 * (s < .5 ? s * s * (1.0) * 2 * .5 + s * .5 : s * .92 + .08 * s * s), w = W(y);
      for (let i = 0; i <= nu; i++) {
        const a = (front ? 0 : PI) + i / nu * PI, ca = Math.cos(a), sa = Math.sin(a), n = 2 / 2.25;
        const x = w * Math.sign(ca) * Math.pow(Math.abs(ca), n); let z = (front ? DF(y) : -DB(y)) * Math.pow(Math.abs(sa), n);
        if (front) z += .15 * bump(x, y, .02, -.285, .088) + .035 * bump(x, y, .02, -.36, .16) + .05 * bump(x, y, .01, -.52, .15) - .03 * bump(x, y, -.44, .02, .2) - .03 * bump(x, y, .5, .02, .2) + .03 * bump(x, y, -.55, -.42, .2) + .03 * bump(x, y, .58, -.42, .2);
        pos.push(x, y, z); uv.push((x + 1) / 2, (y + 1.05) / 2); k.copy(c1).lerp(c2, front ? T.MathUtils.smoothstep(y, -.02, .14) : T.MathUtils.smoothstep(y, -.62 + .5 * Math.pow(Math.abs(ca), 3), -.5 + .5 * Math.pow(Math.abs(ca), 3))); col.push(k.r, k.g, k.b);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  /* cap: ellipsoid dome whose rim rides high over the forehead and low at the back (worn backwards) */
  const CC = [0, .36, -.05], CR = [1.085, 1.1, 1.1];
  const rim = (a) => { const f = Math.max(0, Math.sin(a)), b = Math.max(0, -Math.sin(a)); return .085 + .62 * Math.pow(f, 1.7) - .13 * Math.pow(b, 1.4); };
  const onCap = (a, y, out = 1) => { const t = clamp((y - CC[1]) / CR[1], -1, 1), r = Math.sqrt(Math.max(0, 1 - t * t)); return [CC[0] + Math.cos(a) * CR[0] * r * out, y, CC[2] + Math.sin(a) * CR[2] * r * out]; };
  function capGeo() {
    const nu = 72, nv = 18, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * PI * 2, y0 = rim(a), y1 = CC[1] + CR[1], t = j / nv, y = y0 + (y1 - y0) * (1 - Math.pow(1 - t, 1.75)); const p = onCap(a, Math.min(y, y1 - .0005)); pos.push(...p); uv.push(1 - i / nu, (y + .1) / 1.6); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    /* weld the seam normals */
    const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  }
  function capTexture() {
    const w = 1024, h = 512, c = HB.canvas(w, h), g = c.getContext('2d'), Y = (y) => h - (y + .1) / 1.6 * h, X = (a) => (1 - a / (PI * 2)) * w;
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#7a14f4'); k.addColorStop(.7, '#6a0be8'); k.addColorStop(1, '#4a05b8'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    HB.seed(5); for (let i = 0; i < 5200; i++) { g.fillStyle = HB.rnd() > .5 ? 'rgba(255,255,255,.035)' : 'rgba(10,0,40,.05)'; g.fillRect(HB.rnd(0, w), HB.rnd(0, h), HB.rnd(1, 9), 1); }
    for (let i = 0; i < 6; i++) { const x = X(PI / 2 + PI / 6 + i * PI / 3) % w; g.strokeStyle = 'rgba(20,0,70,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.setLineDash([9, 6]); g.strokeStyle = 'rgba(190,140,255,.75)'; g.lineWidth = 1.6; for (const o of [-7, 7]) { g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + o, h); g.stroke(); } g.setLineDash([]); }
    for (let i = 0; i < 6; i++) { const x = X(i * PI / 3 + PI / 2 + PI / 3) % w; g.fillStyle = 'rgba(16,0,50,.85)'; g.beginPath(); g.ellipse(x, Y(1.12), 9, 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,150,255,.6)'; g.lineWidth = 2; g.stroke(); }
    /* the opening over the strap, with hair behind it */
    const cx = X(PI / 2); g.save(); g.beginPath(); g.ellipse(cx, Y(.84), 78, 118, 0, PI, 0); g.closePath(); g.fillStyle = '#2a0c0c'; g.fill(); g.strokeStyle = '#3d04a0'; g.lineWidth = 9; g.stroke(); g.setLineDash([8, 6]); g.strokeStyle = 'rgba(190,140,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, Y(.84), 90, 130, 0, PI, 0); g.stroke(); g.restore();
    /* wordmark on the front panel, which faces the player from behind */
    g.save(); const bx = X(PI * 1.5); g.translate(bx, Y(.62)); g.scale(.56, .74); const p = new Path2D(HB.WORD_PATH); g.lineJoin = 'round'; g.strokeStyle = '#12002e'; g.lineWidth = 26; g.stroke(p); g.fillStyle = '#ffffff'; g.fill(p, 'evenodd'); g.restore();
    return HB.tex(c, { repeat: 1, aniso: 8 });
  }
  function strapGeo() {
    const nu = 26, pos = [], uv = [], idx = [], A = .56;
    for (let j = 0; j <= 4; j++) for (let i = 0; i <= nu; i++) { const a = PI / 2 + (i / nu - .5) * 2 * A, y = rim(a) - .012 + (.215 + .02 * Math.cos((i / nu - .5) * PI)) * j / 4, o = 1.024 + .012 * Math.sin(j / 4 * PI); pos.push(...onCap(a, y, o)); uv.push(1 - i / nu, j / 4); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function strapTexture() {
    const c = HB.canvas(512, 96), g = c.getContext('2d'); g.fillStyle = '#eceaf2'; g.fillRect(0, 0, 512, 96); g.fillStyle = 'rgba(120,110,150,.28)'; g.fillRect(0, 86, 512, 10); g.fillRect(0, 0, 512, 5);
    g.strokeStyle = 'rgba(120,110,150,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(385, 14); g.lineTo(385, 82); g.stroke();
    for (let i = 0; i < 9; i++) { const x = 34 + i * 38; g.fillStyle = i < 2 ? '#15101c' : '#a29db2'; g.beginPath(); g.arc(x, 48, i < 2 ? 7 : 5, 0, 7); g.fill(); } for (const x of [414, 456]) { g.fillStyle = '#c9c5d6'; g.beginPath(); g.arc(x, 50, 11, 0, 7); g.fill(); g.fillStyle = '#8d88a0'; g.beginPath(); g.arc(x, 50, 5, 0, 7); g.fill(); }
    return HB.tex(c);
  }
  function brimGeo() {
    const nu = 28, nv = 7, pos = [], idx = [], col = [], a0 = PI * 1.5, A = .93, c1 = new T.Color(CAP), c2 = new T.Color(0x23006a);
    for (let s = 0; s < 2; s++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (i / nu - .5) * 2, a = a0 + u * A, y = rim(a) + .035, b = onCap(a, y, .995), t = j / nv, L = .64 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), .55);
      const x = b[0] * (1 + .03 * t), z = b[2] - L * t, yy = y - .17 * t * t - .16 * u * u * t - (s ? .035 : 0); pos.push(x, yy, z); const k = s ? c2 : c1; col.push(k.r, k.g, k.b);
    }
    const M = (nv + 1) * (nu + 1); for (let s = 0; s < 2; s++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s * M + j * (nu + 1) + i, b = a + nu + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let i = 0; i < nu; i++) { const a = nv * (nu + 1) + i, b = a + M; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  const rimPatch = (s) => { /* violet edge light, like the render's back light, and a warm fill so his skin never goes grey */
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 hbFill;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.2);
      outgoingLight += fr * mix(vec3(.10,.42,.9), vec3(.85,.12,.62), smoothstep(-.4,.6,normal.x)) * .85 + diffuseColor.rgb * hbFill * (.38 + .62 * clamp(dot(normalize(normal), vec3(.40,.50,.77)), 0., 1.));
      #include <opaque_fragment>`);
  };

  HB.makeHero = function (faceTex) {
    const root = new T.Group(), body = new T.Group(), head = new T.Group(), hs = .4; root.add(body);
    const std = (o, key) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: .56, metalness: 0, envMapIntensity: .55 }, o)); m.defines = Object.assign({}, m.defines, { HB_KEEP: 1 }); m.userData.patch = rimPatch; m.userData.key = 'hero' + key; return m; };
    const vc = std({ vertexColors: true }, 'v'), hairM = std({ vertexColors: true, roughness: .46 }, 'v'), faceM = std({ map: faceTex, emissiveMap: faceTex, emissive: 0xffffff, emissiveIntensity: .13, roughness: .62, envMapIntensity: .3 }, 'fe'), capM = std({ map: capTexture(), roughness: .72 }, 'f'), strapM = std({ map: strapTexture(), roughness: .5 }, 'f'); strapM.side = T.DoubleSide;
    const mesh = (g, m, par) => { const k = new T.Mesh(g, m); k.castShadow = true; k.receiveShadow = false; par.add(k); return k; };
    const kitTo = (par, m, f) => { const k = new HB.Kit(); f(k); for (const n in k.b) mesh(k.b[n].geo(), n === 'chrome' ? HB.M.chrome : m, par); };

    /* ---- head ---- */
    head.scale.setScalar(hs); const neck = new T.Group(); neck.position.y = .815; body.add(neck); neck.add(head); head.position.y = .97 * hs - .012;
    mesh(headShell(true), faceM, head); mesh(headShell(false), vc, head);
    kitTo(head, vc, (k) => {
      for (const s of [-1, 1]) { k.sph('t', [s * .9, -.27, -.02], [.13, .235, .17], SKIN, { a: 16, b: 12, ao: .25 }); k.sph('t', [s * .955, -.27, .055], [.07, .15, .1], SKIN2, { a: 12, b: 10 }); }
      k.cyl('t', [0, -1.0, -.05], .27, .42, SKIN2, { seg: 20, top: SKIN2 });
    });
    kitTo(head, hairM, (k) => {
      const leaf = (p, r, L, w, d, b, c = HAIR, c2 = 0xb56a52) => k.add('t', P.leaf(L, w, d, b, 8, 8), p, r, 1, c2, { top: c });
      /* spikes through the cap opening */
      leaf([-.41, .9, .74], [.22, 0, .42], .34, .11, .09, [-.05, .02]); leaf([-.25, .9, .86], [.10, 0, .2], .64, .175, .12, [-.07, .03]); leaf([-.06, .9, .84], [-.02, 0, .22], .80, .165, .12, [-.08, .02]);
      leaf([.13, .9, .9], [.12, 0, -.13], .76, .185, .12, [.10, .02]); leaf([.38, .9, .8], [.16, 0, -.16], .64, .17, .11, [.07, .02]); leaf([.02, .9, .72], [-.14, 0, .02], .74, .2, .12, [.03, -.03], HAIR2, HAIR);
      /* temples and nape */
      for (const s of [-1, 1]) { leaf([s * .84, .42, .3], [PI - .06, 0, s * .05], .74, .1, .15, [s * .02, -.05]); leaf([s * .9, .40, .05], [PI, 0, s * .03], .62, .1, .2, [s * .02, .02]); leaf([s * .87, .36, -.26], [PI + .04, 0, s * .06], .64, .12, .22, [-s * .06, .03]); }
      for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) { const a = PI + (i + .5 + r * .5) / 11.5 * PI, x = Math.cos(a) * (.83 + r * .03), z = Math.sin(a) * (.88 + r * .035); k.push([x, .34, z], [0, PI / 2 - a + PI, 0]); leaf([0, 0, 0], [PI - .05, 0, (i % 3 - 1) * .06], 1.0 - r * .17 + (i % 2) * .08, .2, .1, [(i % 2 - .5) * .1, -.02], r ? 0xa85a45 : 0x874130, r ? HAIR : HAIR2); k.pop(); }
    });
    mesh(capGeo(), capM, head); mesh(strapGeo(), strapM, head); const brimM = std({ vertexColors: true, roughness: .7 }, 'v'); brimM.side = T.DoubleSide; mesh(brimGeo(), brimM, head);
    kitTo(head, vc, (k) => { k.sph('t', [0, 1.455, -.05], [.1, .06, .1], CAP2, { a: 14, b: 8 }); k.cyl('t', [0, 1.53, -.05], .028, .16, 0xffffff, { seg: 10 }); k.sph('t', [0, 1.615, -.05], [.055, .045, .055], 0xff2a3c, { a: 12, b: 8 }); });
    const prop = new T.Group(); prop.position.set(0, 1.585, -.05); head.add(prop);
    const bladeM = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3, transparent: true, opacity: .92, side: T.DoubleSide, emissive: 0x8a6bff, emissiveIntensity: .25 }); bladeM.defines = Object.assign({}, bladeM.defines, { HB_KEEP: 1 }); bladeM.userData.key = 'keep';
    for (const s of [0, PI]) { const b = new T.Mesh(P.leaf(.86, .13, .02, [.05, .06], 8, 8), bladeM); b.rotation.set(0, 0, -PI / 2 + (s ? .0 : 0)); const h = new T.Group(); h.rotation.y = s; b.rotation.x = .35; h.add(b); prop.add(h); }

    /* eyelids and the open mouth sit just in front of the baked face */
    const lids = [], lidM = std({ color: 0xf0cdba, emissive: 0xf0cdba, emissiveIntensity: .13, roughness: .62, envMapIntensity: .3 }, 'f0');
    for (const [x, y] of [[-.442, .012], [.515, .012]]) { const g = new T.Group(); g.position.set(x, y, DF(0) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / W(0), 2.25)), 1 / 2.25) + .0); g.rotation.y = x * .72; const d = new T.Mesh(P.sph(18, 12), lidM); d.scale.set(.222, .205, .035); g.add(d); const l = new T.Mesh(P.tor(.035, 6, 18, PI), new T.MeshBasicMaterial({ color: 0x1a0c0a })); l.scale.set(.19, .1, .2); l.rotation.z = PI; l.position.set(0, -.05, .034); g.add(l); g.visible = false; head.add(g); lids.push(g); }
    const mouth = new T.Group(); mouth.position.set(.01, -.535, .845); head.add(mouth); { const a = new T.Mesh(P.sph(18, 12), new T.MeshBasicMaterial({ color: 0x3a0711 })); a.scale.set(.19, .15, .05); const b = new T.Mesh(P.sph(14, 10), new T.MeshBasicMaterial({ color: 0xd2455a })); b.scale.set(.12, .07, .04); b.position.set(0, -.07, .025); const c = new T.Mesh(P.rbox(.2, 2), new T.MeshBasicMaterial({ color: 0xfff6f0 })); c.scale.set(.22, .05, .04); c.position.set(0, .085, .028); mouth.add(a, b, c); } mouth.visible = false;

    /* ---- body: white tee, denim overalls, chunky purple shoes ---- */
    const torso = new T.Group(); body.add(torso);
    kitTo(torso, vc, (k) => {
      k.add('t', P.lathe([[0, .33], [.2, .33], [.225, .4], [.215, .52], [.205, .64], [.185, .73], [.13, .795], [.095, .82], [0, .82]], 24), [0, 0, 0], null, [1, 1, .84], TEE, { ao: .25 });
      k.tor('t', [0, .812, .004], .112, .014, INK, { r: [PI / 2 - .08, 0, 0], b: 24 });
      k.add('t', P.lathe([[0, .27], [.17, .27], [.232, .33], [.243, .42], [.235, .5], [.232, .5]], 24), [0, 0, 0], null, [1, 1, .87], DENIM, { ao: .35 });
      k.box('t', [0, .575, .168], [.27, .2, .05], DENIM, { r: [-.05, 0, 0], round: .2 }); k.box('t', [0, .585, .198], [.13, .09, .02], DENIM2, { r: [-.05, 0, 0], round: .25 }); k.box('t', [0, .53, -.17], [.2, .14, .04], DENIM, { round: .2 });
      for (const s of [-1, 1]) { k.add('t', P.tube([[s * .105, .66, .186], [s * .122, .75, .135], [s * .12, .8, .02], [s * .09, .74, -.12], [s * .05, .6, -.182]], .024, 18, 6), [0, 0, 0], null, 1, DENIM); k.cyl('chrome', [s * .105, .662, .204], .019, .012, 0xf5b942, { r: [PI / 2, 0, 0], seg: 12 }); k.add('t', P.tube([[s * .13, .49, .186], [s * .13, .66, .2]], .003, 4, 4), [0, 0, 0], null, 1, 0xe08a3a); }
    });
    const limb = (x, y, z, f) => { const g = new T.Group(); g.position.set(x, y, z); body.add(g); kitTo(g, vc, f); return g; };
    const legs = [-1, 1].map((s) => limb(s * .105, .34, 0, (k) => {
      k.cyl('t', [0, -.09, 0], .112, .24, DENIM, { taper: 1.06, seg: 16, ao: .3 }); k.tor('t', [0, -.205, 0], .1, .022, 0x5c8ca8, { r: [PI / 2, 0, 0], b: 18 });
      k.sph('t', [0, -.268, .045], [.1, .075, .155], 0x7a1cf2, { a: 16, b: 12 }); k.sph('t', [0, -.262, .125], [.082, .055, .08], 0xffffff, { a: 14, b: 10 }); k.box('t', [0, -.315, .045], [.2, .055, .33], 0xffffff, { round: .35 }); k.box('t', [0, -.21, .115], [.07, .02, .07], 0xffffff, { r: [.7, 0, 0], round: .3 });
    }));
    const arms = [-1, 1].map((s) => limb(s * .19, .72, -.005, (k) => {
      k.sph('t', [s * .02, -.045, 0], [.088, .115, .092], TEE, { a: 14, b: 10, ao: .2 }); k.cyl('t', [s * .028, -.165, 0], .047, .2, SKIN, { seg: 12, taper: 1.1 }); k.sph('t', [s * .03, -.292, .006], [.068, .075, .062], SKIN, { a: 14, b: 10 }); k.sph('t', [s * -.018, -.278, .045], [.026, .042, .026], SKIN, { a: 10, b: 8 });
    }));

    /* the GLOW STiCK, in his right hand */
    const stick = new T.Group(), stickM = new T.MeshBasicMaterial({ color: 0x3df0ff }); stickM.defines = { HB_KEEP: 1 }; stickM.userData.key = 'keep'; { const a = new T.Mesh(P.cyl(10), stickM); a.scale.set(.03, .5, .03); a.position.y = .34; const b = new T.Mesh(P.sph(10, 8), stickM); b.scale.setScalar(.032); b.position.y = .6; const c = new T.Mesh(P.cyl(8), new T.MeshStandardMaterial({ color: 0x1a1226, roughness: .5 })); c.scale.set(.036, .17, .036); c.position.y = .03; stick.add(a, b, c); } const stickH = HB.halo(0x3df0ff, .9, .35); stickH.position.y = .38; stick.add(stickH); stick.position.set(-.03, -.292, .02); stick.rotation.x = 2.2; stick.visible = false; arms[0].add(stick);
    root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    const S = { t: 0, blink: 2, shout: 0, land: 0, lean: 0, look: 0, spin: 0, phase: 0, pose: '', poseK: 0, mood: 0, talk: 0, stick: false, sn: 0, st: 9, sd: 1 }, hot = new T.Color(0xff5fb8), cold = new T.Color(0x3df0ff);
    return {
      root, body, head, neck, prop, S,
      stick, shout() { S.shout = .42; }, swing(n, d) { S.sn = n; S.st = 0; S.sd = d; }, landed(v) { S.land = Math.min(1, v / 14); },
      /* v: speed 0..1+, air: vertical speed when airborne, glide, dt */
      update(dt, o) {
        S.t += dt; const b = HB.U.hbBeat.value, ride = S.pose === 'ride', run = ride ? 0 : clamp(o.speed / 7, 0, 1.6), air = o.air && !ride;
        S.phase += dt * (6 + 7.5 * Math.min(1.35, run)) * (run > .04 ? 1 : 0); const sw = Math.sin(S.phase), k = Math.min(1, run * 1.4);
        S.shout = Math.max(0, S.shout - dt); S.land = damp(S.land, 0, 9, dt); S.talk = Math.max(0, S.talk - dt);
        const sh = S.shout > 0 ? Math.sin(Math.min(1, (.42 - S.shout) / .1) * PI / 2) * Math.min(1, S.shout / .12) : 0;
        const idle = 1 - k, dance = S.pose === 'dance' ? 1 : 0, dj = S.pose === 'dj' ? 1 : 0, hold = S.pose === 'hold' ? 1 : 0; S.poseK = damp(S.poseK, dance || dj || hold, 8, dt); S.st += dt; const su = S.st / S.sd, sw1 = su < 1 && S.stick, se = 1 - Math.pow(1 - Math.min(1, su), 3), tw = sw1 ? [lerp(-1.0, 1.1, se), lerp(1.1, -1.0, se), lerp(-1.7, 1.6, se), se * PI * 4][S.sn] : 0;
        const sq = -S.land * .22 + (air ? clamp(Math.abs(o.vy) * .008, 0, .1) : 0) + sh * .07 + idle * Math.sin(S.t * 2.1) * .012 + dance * b * -.1; body.scale.set(1 - sq * .55, 1 + sq, 1 - sq * .55);
        body.position.y = (air ? 0 : Math.abs(Math.cos(S.phase)) * .055 * k) + dance * (1 - b) * .12;
        S.lean = damp(S.lean, clamp(o.turn, -1, 1) * -.22 * k, 8, dt); body.rotation.set(ride ? -.05 - o.speed * .006 : air ? clamp(o.vy * -.012, -.18, .2) : run * .13 + (sw1 ? .16 : 0), tw, ride ? clamp(o.turn, -1, 1) * -.22 : S.lean + dance * Math.sin(S.t * 5.05) * .1);
        const L = legs, A = arms;
        if (air) { L[0].rotation.x = damp(L[0].rotation.x, o.vy > 0 ? -.9 : .35, 12, dt); L[1].rotation.x = damp(L[1].rotation.x, o.vy > 0 ? .5 : -.45, 12, dt); }
        else { L[0].rotation.x = sw * .95 * k; L[1].rotation.x = -sw * .95 * k; }
        let ax0 = -sw * 1.0 * k, ax1 = sw * 1.0 * k, az = .12 + .1 * k + idle * Math.sin(S.t * 2.1) * .03;
        if (air) { ax0 = ax1 = o.glide ? 0 : -.5; az = o.glide ? 2.5 + Math.sin(S.t * 9) * .05 : clamp(1.1 - o.vy * .05, .7, 2.0); }
        if (sh > 0) { ax0 = ax1 = lerp(ax0, -.5, sh); az = lerp(az, 2.35, sh); }
        if (dance) { ax0 = ax1 = -.35; az = 2.2 + Math.sin(S.t * 10.1) * .35; } if (hold) { ax0 = ax1 = -.15; az = 2.75; } if (dj) { ax0 = -1.15 + Math.sin(S.t * 10.1) * .16; ax1 = b > .4 ? -2.6 : -1.1; az = .28; }
        if (ride) { ax0 = ax1 = Math.sin(S.t * 3) * .06; az = 1.42 + Math.sin(S.t * 7) * .05; } if (o.charge) { ax0 = -1.0; } if (o.push) { ax0 = ax1 = -1.35 + Math.sin(S.t * 9) * .06; az = .1; } if (sw1) { ax0 = -1.5; } stick.visible = S.stick && !dj && !ride && !dance; { const up = S.poseK > .3 && hold ? 1 : 0; stick.rotation.x = damp(stick.rotation.x, up ? 2.95 : 2.2, 10, dt); stick.rotation.z = damp(stick.rotation.z, up ? .42 : 0, 10, dt); stick.scale.setScalar(damp(stick.scale.x, up ? 1.75 : 1, 10, dt)); } stickM.color.copy(o.charge && Math.sin(S.t * 34) > 0 ? hot : cold).multiplyScalar(1.5 + b * .5); stickH.material.color.copy(o.charge ? hot : cold); const r = 1 - Math.exp(-dt * (sw1 ? 60 : 16)); A[0].rotation.x += (ax0 - A[0].rotation.x) * r; A[1].rotation.x += (ax1 - A[1].rotation.x) * r; A[0].rotation.z += ((sw1 ? -.12 : -az) - A[0].rotation.z) * r; A[1].rotation.z += (az - A[1].rotation.z) * r;
        S.look = damp(S.look, o.look || 0, 5, dt); neck.rotation.set((air ? clamp(o.vy * .01, -.15, .2) : -.06 * k) - sh * .16 + idle * Math.sin(S.t * 1.05) * .02 + (dance || dj ? b * .16 : 0), S.look + (o.look === undefined ? idle * Math.sin(S.t * .55) * .22 : 0), idle * Math.sin(S.t * .8) * .035 - S.lean * .6);
        S.spin = damp(S.spin, o.glide ? 34 : 1.5 + run * 9 + (air ? 6 : 0), 5, dt); prop.rotation.y += S.spin * dt;
        S.blink -= dt; if (S.blink < 0) S.blink = 1.8 + Math.random() * 3.2; const shut = S.blink < .11 || S.mood === 1; lids[0].visible = lids[1].visible = shut; mouth.visible = sh > .15 || (S.talk > 0 && Math.sin(S.t * 24) > -.1) || dance === 1; if (mouth.visible) mouth.scale.setScalar(dance ? .85 : .7 + sh * .55);
      }
    };
  };
})();
