/* Who's waiting at the end of each one. Every boss is beaten with the thing you found on the way in. */
(function () {
  const HB = window.HB, T = THREE, P = HB.prim, PI = Math.PI, X = HB.things, A = HB.audio, UI = HB.ui, D = HB.deep, U = HB.U, damp = T.MathUtils.damp, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
  const INK = 0x140826, WHITE = 0xffffff, STEEL = 0xb9b6cc, GUN = 0x4a4660, RED = 0xe60000, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const eyes = (k, y, z, s, gap, brow) => { for (const e of [-1, 1]) { k.sph('toyKeep', [e * gap, y, z], [s, s * 1.15, s * .5], WHITE, { a: 14, b: 10 }); k.sph('toyKeep', [e * gap * .92, y - s * .05, z + s * .32], [s * .52, s * .62, s * .32], INK, { a: 10, b: 8 }); if (brow) k.box('toyKeep', [e * gap, y + s * 1.05, z + s * .3], [s * 2.2, s * .5, s * .6], brow, { r: [0, 0, e * -.42], sharp: 1 }); } };
  const part = (parent, fn, x = 0, y = 0, z = 0) => { const g = new T.Group(), k = new HB.Kit(); fn(k); k.build(g, { live: 1 }); g.position.set(x, y, z); parent.add(g); return g; };
  const shadow = (g) => { const m = new T.Mesh(new T.CircleGeometry(1, 30).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x05010f, transparent: true, opacity: .55, depthWrite: false })); m.position.y = .08; g.add(m); return m; };

  /* what they all share: a name, a bar, a flash when hit, and a big finish */
  function base(R, G, o) {
    const g = new T.Group(); D.g.add(g); const b = Object.assign({ x: R.boss[0], y: 0, z: R.boss[1], g, R, G, t: 0, st: '', yaw: 0, flash: 0, round: 0, K: { y: 0, r: o.rad, h: 3 } }, o); b.max = b.hp; g.position.set(b.x, 0, b.z);
    b.to = (st, t = 0) => { b.st = st; b.t = 0; b.len = t; }; b.dist = () => Math.hypot(G.P.p.x - b.x, G.P.p.z - b.z); b.face = (dt, k = 4) => { b.yaw = wrap(b.yaw + wrap(Math.atan2(G.P.p.x - b.x, G.P.p.z - b.z) - b.yaw) * Math.min(1, dt * k)); };
    b.keep = (m = 1.6) => { b.x = clamp(b.x, R.x0 + m, R.x1 - m); b.z = clamp(b.z, R.z0 + m, R.z1 - m); };
    b.hurt = (d, x = b.x, y = b.y + 1.5, z = b.z) => { if (b.dead) return; b.hp = Math.max(0, b.hp - d); b.flash = .22; A.whack(b.hp <= 0); G.hit(.35); G.fx.burst(x, y, z, 0xffffff, 16, 7, .5, .2, 6); G.fx.burst(x, y, z, D.th.c, 16, 6, .6, .2, 6); UI.boss(b.n, b.hp / b.max); if (b.hp <= 0) die(); };
    b.clink = () => { A.clink(); G.fx.burst(b.x + (G.P.p.x - b.x) * .4, 1.2, b.z + (G.P.p.z - b.z) * .4, 0xffe08a, 8, 5, .3, .13, 5); };
    b.touch = (r, dmg = 1, h = 2.6) => { if (b.dist() < r && G.P.p.y < b.y + h && G.P.p.y > b.y - 1.6) G.hurt(b.x, b.z, dmg); };
    b.in = () => { G.bossIn(b); }; b.gone = () => { UI.boss(null); D.waves.forEach((w) => { w.on = false; }); if (g.parent) g.parent.remove(g); if (b.off) b.off(); };
    const die = () => { b.dead = true; b.end = 0; b.boomT = 0; D.waves.forEach((w) => { w.on = false; }); X.clear(); X.foes.forEach((f) => { if (f.room === R.i && !f.dead) X.kill(f, G); }); if (b.off) b.off(); G.bossOut(b); };
    b.tick = (dt, G2, play) => {
      if (b.dead) { b.end += dt; b.boomT -= dt; if (b.boomT < 0 && b.end < 1.7) { b.boomT = .16; const a = Math.random() * 7, r = Math.random() * 1.6; G.fx.burst(b.x + Math.cos(a) * r, b.y + .5 + Math.random() * 2.4, b.z + Math.sin(a) * r, [0xffffff, D.th.c, 0xff5fb8, 0xffc04a][Math.random() * 4 | 0], 22, 7, .7, .28, 6); A.pop(); G.hit(.3); } g.position.x = b.x + Math.sin(b.end * 70) * .08; if (b.end > 1.7 && g.visible) { g.visible = false; A.boom(); G.hit(1); G.fx.party(b.x, b.y + 1.6, b.z, 130); G.ring(b.x, b.z, 20, D.th.c, 1.8, 1.2); D.prize(b); } return; }
      b.t += dt; b.flash = Math.max(0, b.flash - dt); if (play) b.act(dt); g.position.set(b.x, b.y, b.z); g.rotation.y = b.yaw; const f = b.flash > 0 ? 1 + Math.sin(b.flash * 40) * .07 : 1; g.scale.set(f, 2 - f, f); if (b.anim) b.anim(dt);
    };
    return b;
  }

  HB.BOSSES = {
    /* THE CLiPPER is always in the red. He'll swallow anything when he breathes in. */
    clipper(R, G) {
      const b = base(R, G, { n: 'THE CLiPPER', sub: 'Always in the red.', hp: 17, rad: 2.0 }), g = b.g, C = 0x2a1a4a; b.yaw = 0;
      part(g, (k) => { k.box('toyKeep', [0, .85, 0], [3.4, 1.1, 2.7], C, { round: .1, ao: .3 }); k.box('metal', [0, .5, 0], [3.5, .24, 2.8], GUN, { round: .05 }); for (const [x, z] of [[-1.2, -.9], [1.2, -.9], [-1.2, .9], [1.2, .9]]) { k.cyl('metal', [x, .2, z], .42, .4, STEEL, { seg: 18 }); k.box('toyKeep', [x, .2, z + .42], [.08, .34, .04], RED, { sharp: 1 }); } for (let i = 0; i < 6; i++) k.box('toyKeep', [-1.3 + i * .52, 1.52, 1.24], [.40, .30, .2], WHITE, { sharp: 1 }); k.box('glowKeep', [0, 1.42, 0], [3.0, .05, 2.2], 0xb00018, { sharp: 1, lit: 1.3 }); });
      const jaw = part(g, (k) => { k.box('toyKeep', [0, .74, 1.15], [3.4, 1.34, 2.7], C, { round: .1 }); for (let i = 0; i < 6; i++) k.box('toyKeep', [-1.3 + i * .52, -.02, 2.38], [.40, .34, .2], WHITE, { sharp: 1 }); for (const e of [-1, 1]) { k.cyl('toyKeep', [e * .82, .86, 2.52], .52, .1, 0xf4ead8, { r: [PI / 2, 0, 0], seg: 26 }); k.tor('metal', [e * .82, .86, 2.56], .54, .07, STEEL, { b: 26 }); k.box('toyKeep', [e * .82 + .1, .82, 2.6], [.06, .5, .03], INK, { r: [0, 0, -.6], sharp: 1 }); k.box('toyKeep', [e * .82, 1.36, 2.56], [1.1, .2, .2], RED, { r: [0, 0, e * -.3], sharp: 1 }); } for (let i = 0; i < 9; i++) k.box('glowKeep', [-1.2 + i * .3, 1.46, 1.6], [.2, .12, .5], i > 5 ? RED : i > 3 ? 0xf2c21a : 0x3df0c0, { sharp: 1, lit: 1.5 }); }, 0, 1.55, -1.15);
      const cone = part(g, (k) => { k.tor('toyKeep', [0, 0, 0], .72, .16, 0xff5fb8, { b: 26 }); k.add('toyKeep', P.lathe([[.7, 0], [.2, -.3], [0, -.32]], 24), [0, 0, 0], [PI / 2, 0, 0], 1, 0x5a0a2a); k.sph('glowKeep', [0, 0, .02], .24, 0xff8ad0, { a: 14, b: 10, lit: 1.8 }); }, 0, 1.75, .8);
      let mouth = 0, gulps = 0; b.to('walk', 1.6);
      b.act = (dt) => {
        const p = G.P.p, rage = 1 + (1 - b.hp / b.max) * .6;
        if (b.st === 'walk') { b.face(dt, 3); mouth = damp(mouth, .06 + Math.abs(Math.sin(b.t * 5)) * .10, 10, dt); b.x += Math.sin(b.yaw) * 2.3 * rage * dt; b.z += Math.cos(b.yaw) * 2.3 * rage * dt; b.touch(2.0); if (b.t > b.len) { if (b.round++ % 2) b.to('squat', .5); else { b.to('inhale', 3.2); A.inhale(); G.tipOnce('clip', S0(G).bomb ? 'He\u2019ll swallow anything. Drop an 808.' : 'He\u2019ll swallow anything when he breathes in.'); } } }
        else if (b.st === 'squat') { b.face(dt, 5); mouth = damp(mouth, 0, 14, dt); if (b.t > b.len) { const d = Math.min(7.5, b.dist()), a = b.yaw; b.vx = Math.sin(a) * d / .72; b.vz = Math.cos(a) * d / .72; b.to('leap', .72); A.boing(); } }
        else if (b.st === 'leap') { const u = Math.min(1, b.t / b.len); b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.sin(u * PI) * 3.4; if (u >= 1) { b.y = 0; A.thump(); G.hit(.9); D.shock(b.x, b.z, 9.5 * rage); b.touch(2.8, 2); b.again = b.hp < b.max * .5 && !b.again; b.to(b.again ? 'squat' : 'walk', b.again ? .3 : 1.5); } }
        else if (b.st === 'inhale') { b.face(dt, 1.6); mouth = damp(mouth, .78, 7, dt); const mx = b.x + Math.sin(b.yaw) * 1.4, mz = b.z + Math.cos(b.yaw) * 1.4, pull = (o, k) => { const dx = mx - o.x, dz = mz - o.z, d = Math.hypot(dx, dz) || 1, f = Math.cos(wrap(Math.atan2(-dx, -dz) - b.yaw)); if (d > 11 || f < .1) return 99; o.x += dx / d * k * dt; o.z += dz / d * k * dt; return d; }; if (Math.random() < .5) { const a = b.yaw + (Math.random() - .5) * 1.4, r = 4 + Math.random() * 5; G.fx.burst(b.x + Math.sin(a) * r, .6 + Math.random() * 1.6, b.z + Math.cos(a) * r, 0xffffff, 1, .5, .4, .14, 0); }
          for (const q of X.bombs) { const d = pull(q, 8.5); q.vx = q.vz = 0; if (d < 1.3) { X.eat(q); gulps++; b.to('gulp', .75); A.gulp(); return; } } const d = pull(p, 4.4 * rage); if (d < 1.0 && p.y < 1.8) { G.hurt(b.x, b.z, 2); b.to('walk', 1.8); } if (b.t > b.len) b.to('walk', 1.7); }
        else if (b.st === 'gulp') { mouth = damp(mouth, 0, 20, dt); if (b.t > b.len) { A.boom(); G.hit(1); G.fx.burst(b.x, 2.2, b.z, 0xff8a3a, 60, 9, .8, .3, 6); G.fx.burst(b.x, 2.2, b.z, D.th.c, 40, 7, .8, .3, 6); G.ring(b.x, b.z, 9, 0xff8a3a, 1.4, .6); b.took = 0; b.hurt(1); b.to('stun', 4.4); if (gulps === 1) UI.toast('He\u2019s stunned. Swing!', 2400); } }
        else if (b.st === 'stun') { mouth = damp(mouth, .95, 9, dt); if (b.t > b.len || b.took >= 6) { b.to('squat', .35); } }
        b.keep(2.1); D.S && HB.pushOut(b, 1.6, 2, .5);
      };
      b.swing = (d) => { if (b.st === 'stun') { b.took += d; b.hurt(d); } else b.clink(); };
      b.anim = (dt) => { jaw.rotation.x = -mouth; const s = b.st === 'stun' ? 1 : 0; cone.position.z = damp(cone.position.z, s ? 1.5 : .2, 8, dt); cone.scale.setScalar(1 + (s ? U.hbBeat.value * .2 : 0)); g.rotation.z = b.st === 'stun' ? Math.sin(b.t * 9) * .04 : 0; if (b.st === 'gulp') g.scale.set(1.12 + Math.sin(b.t * 30) * .05, .94, 1.12); if (b.st === 'squat') g.scale.y *= .84; };
      return b;
    },

    /* OFF BEAT never lands on the one. There's a pad on top of his head, if you can get up there. */
    offbeat(R, G) {
      const b = base(R, G, { n: 'OFF BEAT', sub: 'Never on the one.', hp: 5, rad: 1.9 }), g = b.g, S = 0xb48a78; b.y = 7; b.yaw = 0;
      part(g, (k) => { k.box('toyKeep', [0, 1.5, 0], [2.9, 3.0, 2.7], S, { round: .1, ao: .35 }); k.box('toyKeep', [0, 2.3, 1.3], [2.7, .42, .5], 0xa07564, { round: .14 }); k.box('toyKeep', [0, 1.45, 1.5], [.7, 1.5, .7], 0xc49a86, { round: .12 }); for (const e of [-1, 1]) { k.box('glowKeep', [e * .78, 1.92, 1.36], [.6, .26, .06], 0xff3a2a, { sharp: 1, lit: 1.8 }); k.cyl('toyKeep', [e * 1.6, 1.7, 0], .78, .5, INK, { r: [0, 0, PI / 2], seg: 24 }); k.cyl('toyKeep', [e * 1.88, 1.7, 0], .5, .12, RED, { r: [0, 0, PI / 2], seg: 20 }); } k.box('toyKeep', [0, .5, 1.36], [1.5, .3, .2], 0x4a1a14, { round: .2 }); k.cyl('toyKeep', [0, 3.04, 0], 1.12, .12, INK, { seg: 28 }); });
      const pad = part(g, (k) => { k.cyl('glowKeep', [0, 0, 0], .95, .1, 0xff2436, { seg: 28, lit: 1.6 }); k.tor('glowKeep', [0, .06, 0], .6, .05, WHITE, { r: [PI / 2, 0, 0], b: 24, lit: 1.4 }); }, 0, 3.12, 0), sh = shadow(D.g); sh.visible = false; b.off = () => { sh.visible = false; sol.off = true; };
      const sol = { t: 'box', x: b.x, z: b.z, hx: 1.45, hz: 1.35, R: 2.0, y0: 0, y1: 3.1, c: 1, s: 0, dyn: 1, off: true }; HB.solids.push(sol); HB.refile(); let combo = 0; b.to('hover', 2.2);
      b.act = (dt) => {
        const p = G.P.p, low = b.hp <= 3; b.yaw = damp(b.yaw, 0, 4, dt);
        if (b.st === 'rise') { b.y = damp(b.y, 7.2, 5, dt); if (b.t > .55) b.to('hover', combo > 0 ? .55 : low ? 1.25 : 1.7); }
        else if (b.st === 'hover') { b.y = damp(b.y, 7.2 + Math.sin(b.t * 6) * .15, 8, dt); const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), sp = Math.min(d * 5, low ? 11 : 9); if (d > .05) { b.x += dx / d * sp * dt; b.z += dz / d * sp * dt; } if (b.t > b.len) { b.to('drop'); A.swish(3); } }
        else if (b.st === 'drop') { b.vy = (b.vy || 0) - 90 * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; A.thump(); A.crack(); G.hit(1); D.shock(b.x, b.z, low ? 11 : 9.5); G.fx.burst(b.x, .3, b.z, 0xffb070, 40, 9, .6, .24, 9, .3); if (b.dist() < 2.1 && p.y < 2.2) G.hurt(b.x, b.z, 2); HB.pushOut(p, .5, 1.5, .3); if (combo > 0) { combo--; b.to('rise'); } else { b.to('stuck', low ? 2.5 : 3.0); if (!b.told) { b.told = 1; G.tipOnce('offb', 'He\u2019s stuck. Jump twice and land on his head.'); } } } }
        else if (b.st === 'stuck') { if (G.P.ground && G.P.on === sol && p.y > 2.8) { G.P.ground = false; G.P.v.y = 12.5; G.P.jumps = 1; G.P.cut = false; b.hurt(1, b.x, 3.4, b.z); G.ring(b.x, b.z, 8, 0xff2436, 1.4, .6); combo = b.hp <= 3 ? 2 : 1; b.to('rise'); if (b.hp === 2) for (const s of [-1, 1]) X.spawn('skipper', R.cx + s * 8, R.z0 + 3, { y: 0, room: R.i, parent: D.g }); } else if (b.t > b.len) { combo = low ? 2 : 0; b.to('rise'); } }
        b.keep(1.7); sol.x = b.x; sol.z = b.z; sol.off = b.y > .4;
      };
      b.swing = () => { if (b.y < 1) b.clink(); };
      b.anim = (dt) => { pad.position.y = 3.12 + (b.st === 'stuck' ? U.hbBeat.value * .08 : 0); pad.scale.setScalar(b.st === 'stuck' ? 1 + U.hbBeat.value * .1 : .9); g.rotation.z = b.st === 'stuck' ? Math.sin(b.t * 26) * .02 : 0; sh.visible = b.y > .5 && g.visible; sh.position.set(b.x, .09, b.z); sh.scale.setScalar(lerp(2.3, 1.1, clamp(b.y / 7, 0, 1))); };
      return b;
    },

    /* FEEDBACK gives back whatever you send. Win the rally, then pull his plug. */
    feedback(R, G) {
      const b = base(R, G, { n: 'FEEDBACK', sub: 'You send it, he sends it back.', hp: 17, rad: 1.7 }), g = b.g; b.y = 2.3;
      const rings = [0, 1, 2].map((i) => part(g, (k) => { k.tor('metal', [0, 0, 0], 1.6 - i * .26, .16, i === 1 ? 0xc98a5a : STEEL, { b: 40, a: 8 }); for (let j = 0; j < 4; j++) k.box('glowKeep', [Math.cos(j * PI / 2) * (1.6 - i * .26), Math.sin(j * PI / 2) * (1.6 - i * .26), 0], [.3, .3, .4], 0x19d8ff, { r: [0, 0, j * PI / 2], sharp: 1, lit: 1.6 }); })), core = part(g, (k) => { k.sph('toyKeep', [0, 0, 0], .62, 0x0e2a4a, { a: 22, b: 16 }); eyes(k, .08, .5, .19, .24, 0x19d8ff); k.tor('glowKeep', [0, -.26, .46], .2, .05, 0xff2f9a, { b: 18, lit: 1.8 }); }), h = HB.halo(0x3adfff, 5, .4); g.add(h);
      let ang = 0, need = 0, orb = null, cx = 0, cz = 0; b.to('drift', 1.6); b.orbs = 0;
      const tex = (() => { const c = HB.canvas(96), q = c.getContext('2d'), z = q.createRadialGradient(48, 48, 4, 48, 48, 46); z.addColorStop(0, '#fff'); z.addColorStop(.35, '#8af4ff'); z.addColorStop(.7, 'rgba(25,120,255,.55)'); z.addColorStop(1, 'rgba(25,120,255,0)'); q.fillStyle = z; q.fillRect(0, 0, 96, 96); return HB.tex(c); })();
      const fire = (sp) => { const p = G.P.p; orb = X.shoot(b.x, b.y - .2, b.z, p.x, p.y + .85, p.z, sp, { from: b, map: tex, s: 1.7, r: .62, kind: 'orb', dmg: 1 }); orb.t = 6; A.zap(); orb.onHit = (s) => { if (Math.hypot(s.x - b.x, s.z - b.z) > 1.8 || b.dead) return false; if (need > 0) { need--; const q = G.P.p, d = V(q.x - s.x, q.y + .85 - s.y, q.z - s.z).normalize(); s.mine = false; s.t = 6; s.sp *= .86; s.vx = d.x * s.sp; s.vy = d.y * s.sp; s.vz = d.z * s.sp; A.clink(); b.flash = .15; return false; } orb = null; b.took = 0; b.hurt(1); A.boom(); G.ring(b.x, b.z, 9, 0x19d8ff, 1.5, .7); b.to('down', 6); G.tipOnce('feed', 'His plug\u2019s out. Hit it with the AUX CORD.'); return true; }; };
      b.act = (dt) => {
        if (b.st === 'drift') { b.face(dt, 6); b.y = damp(b.y, 2.3 + Math.sin(b.t * 2) * .2, 4, dt); ang += dt * (.4 + (1 - b.hp / b.max) * .5); const r = 6.5, tx = R.cx + Math.cos(ang) * r, tz = R.cz + Math.sin(ang) * r * .7; b.x = damp(b.x, tx, 1.6, dt); b.z = damp(b.z, tz, 1.6, dt); b.touch(1.8); if (b.t > b.len && !X.shots.some((s) => s.kind === 'orb')) { need = Math.min(3, b.round); fire(9 + b.round * 1.2); b.to('drift', 2.0); if (++b.orbs % 4 === 0 && X.foes.filter((f) => f.room === R.i && !f.dead).length < 2) X.spawn('static', R.cx, R.z0 + 3, { y: 0, room: R.i, parent: D.g }); } }
        else if (b.st === 'down') { b.y = damp(b.y, .95, 6, dt); b.face(dt, 1); b.hook = { x: b.x, y: b.y, z: b.z }; if (b.t > b.len) { b.hook = null; b.to('drift', 1.2); } }
        else if (b.st === 'bare') { const p = G.P.p; b.y = damp(b.y, .8, 8, dt); if (b.t > b.len || b.took >= 6) { b.round++; b.to('drift', 1.4); } }
        b.keep(1.8);
      };
      b.hooked = () => { if (b.st !== 'down') return; b.hook = null; const p = G.P.p, d = b.dist() || 1; cx = b.x; cz = b.z; b.x = p.x + (b.x - p.x) / d * Math.min(d, 2.3); b.z = p.z + (b.z - p.z) / d * Math.min(d, 2.3); G.fx.burst(b.x, 1, b.z, 0x19d8ff, 50, 8, .7, .24, 4); A.zap(); b.to('bare', 4.2); };
      b.swing = (d) => { if (b.st === 'bare') { b.took += d; b.hurt(d, b.x, b.y, b.z); } else if (b.st !== 'drift') b.clink(); };
      b.anim = (dt) => { const o = b.st === 'bare' ? 1 : b.st === 'down' ? .35 : 0; rings.forEach((r, i) => { r.rotation.x += dt * (b.st === 'drift' ? 1.6 + i * .7 : .2); r.rotation.y += dt * (b.st === 'drift' ? 1.1 + i : .1); r.scale.setScalar(damp(r.scale.x, 1 + o * (i + 1) * .5, 6, dt)); r.visible = b.st !== 'bare'; }); core.scale.setScalar(damp(core.scale.x, b.st === 'bare' ? 1.5 : 1, 8, dt)); core.rotation.z = b.st === 'bare' || b.st === 'down' ? Math.sin(b.t * 12) * .25 : 0; h.material.opacity = b.st === 'drift' ? .3 + U.hbBeat.value * .25 : .15; };
      return b;
    },

    /* THE SKiP won't sit still for a whole song. Ride a fan up and drop in on him. */
    skip(R, G) {
      const b = base(R, G, { n: 'THE SKiP', sub: 'Four seconds in and already bored.', hp: 15, rad: 1.4 }), g = b.g, tops = R.cells.filter((q) => q.ch === '3').map((q) => [q.x, q.z]); tops.push([R.cx, R.cz]);
      const legs = part(g, (k) => { for (const s of [-1, 1]) { k.add('metal', P.tube([[s * .5, .9, 0], [s * .72, .7, .14], [s * .5, .5, 0], [s * .28, .36, -.14], [s * .5, .16, 0]], .07, 20, 6), [0, 0, 0], null, 1, 0xd8d2ec); k.sph('toyKeep', [s * .5, .1, .14], [.3, .15, .42], INK, { a: 12, b: 8 }); } }), body = part(g, (k) => { k.box('toyKeep', [0, .9, 0], [2.1, 1.7, 1.2], 0xff7a14, { round: .16, top: 0xffb45a, ao: .2 }); for (const s of [-1, 1]) { k.push([0, 0, s * .62], [0, s < 0 ? PI : 0, 0]); for (const x of [-.5, .06]) k.add('toyKeep', P.pris(), [x, .5, 0], [0, 0, -PI / 4], [.46, .46, .08], WHITE); k.box('toyKeep', [.56, .5, 0], [.14, .62, .08], WHITE, { sharp: 1 }); k.pop(); } eyes(k, 1.32, .62, .24, .4, 0xb03a00); k.cyl('toyKeep', [0, 1.78, 0], .7, .1, INK, { seg: 24 }); k.cyl('glowKeep', [0, 1.84, 0], .56, .08, 0x8be02a, { seg: 24, lit: 1.5 }); }, 0, .85, 0), sh = shadow(D.g); sh.visible = false; b.off = () => { sh.visible = false; };
      let at = tops.length - 1, from = null, dest = null, shots = 0; b.y = 0; b.to('stand', .6);
      const hop = () => { let n = at; while (n === at || (tops[n][0] === R.cx && tops[n][1] === R.cz)) n = Math.random() * (tops.length - 1) | 0; at = n; from = [b.x, b.y, b.z]; dest = [tops[n][0], 4.5, tops[n][1]]; b.to('hop', .8); A.boing(); };
      const tex = (() => { const c = HB.canvas(96), q = c.getContext('2d'); q.fillStyle = '#ff7a14'; q.beginPath(); q.arc(48, 48, 44, 0, 7); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 6; q.stroke(); q.fillStyle = '#fff'; for (const x of [24, 46]) { q.beginPath(); q.moveTo(x, 28); q.lineTo(x + 22, 48); q.lineTo(x, 68); q.fill(); } q.fillRect(70, 28, 7, 40); return HB.tex(c); })();
      b.act = (dt) => {
        const p = G.P.p, low = b.hp <= 8; b.face(dt, 5);
        if (b.st === 'stand') { if (b.t > b.len) hop(); }
        else if (b.st === 'hop') { const u = Math.min(1, b.t / b.len), e = u; b.x = lerp(from[0], dest[0], e); b.z = lerp(from[2], dest[2], e); b.y = lerp(from[1], dest[1], e) + Math.sin(u * PI) * 3; if (u >= 1) { b.y = 4.5; shots = low ? 4 : 3; b.to('perch', low ? 4.6 : 5.6); A.land(1); G.tipOnce('skip', 'Too high to hit. Float up on a fan and land on him.'); } }
        else if (b.st === 'perch') { if (shots > 0 && b.t > (low ? .55 : .8) * ((low ? 5 : 4) - shots)) { shots--; const s = X.shoot(b.x, b.y + 1.4, b.z, p.x + G.P.v.x * .3, p.y + .6, p.z + G.P.v.z * .3, low ? 13 : 11, { from: b, map: tex, s: 1.2, r: .5, kind: 'skip' }); s.m.scale.set(1.2, 1.2, 1); A.swish(1); }
          if (Math.hypot(p.x - b.x, p.z - b.z) < 1.55 && p.y > b.y + 1.5 && p.y < b.y + 3.3 && G.P.v.y < .5) { G.P.v.y = 10; G.P.jumps = 1; G.P.cut = false; b.took = 0; b.hurt(2, b.x, b.y + 2.6, b.z); G.ring(b.x, b.z, 8, 0x8be02a, 1.4, .6); const a = Math.atan2(R.cx - b.x, R.cz - b.z); from = [b.x, b.y, b.z]; dest = [b.x + Math.sin(a) * 3.4, 0, b.z + Math.cos(a) * 3.4]; b.to('fall', .6); } else if (b.t > b.len) hop(); }
        else if (b.st === 'fall') { const u = Math.min(1, b.t / b.len); b.x = lerp(from[0], dest[0], u); b.z = lerp(from[2], dest[2], u); b.y = lerp(from[1], 0, u * u); if (u >= 1) { b.y = 0; A.thump(); G.hit(.7); b.to('dizzy', 3.8); } }
        else if (b.st === 'dizzy') { b.yaw += dt * 5; if (b.t > b.len || b.took >= 4) hop(); }
      };
      b.swing = (d) => { if (b.st === 'dizzy') { b.took += d; b.hurt(d); } else if (b.y < 1) b.clink(); };
      b.anim = (dt) => { body.position.y = .85 + (b.st === 'perch' ? U.hbBeat.value * .12 : b.st === 'dizzy' ? -.4 : 0); body.rotation.z = b.st === 'dizzy' ? Math.sin(b.t * 8) * .3 : 0; legs.scale.y = b.st === 'dizzy' ? .5 : 1; sh.visible = b.y > .3 && g.visible; sh.position.set(b.x, b.st === 'hop' || b.st === 'fall' ? .09 : 4.6, b.z); sh.scale.setScalar(1.0); };
      return b;
    },

    /* THE EDiTOR crosses out whatever's in front of him. While he's reading, a big HEY! will lose his page. */
    editor(R, G) {
      const b = base(R, G, { n: 'THE EDiTOR', sub: 'He has some notes.', hp: 17, rad: 1.3 }), g = b.g; b.yaw = 0;
      const pen = part(g, (k) => { k.cone('toyKeep', [0, .55, 0], .78, 1.1, 0xf0d0a8, { seg: 6, r: [PI, 0, 0] }); k.cone('toyKeep', [0, .22, 0], .3, .44, 0xd0101c, { seg: 6, r: [PI, 0, 0] }); k.cyl('toyKeep', [0, 2.3, 0], .8, 2.4, 0xe0182a, { seg: 6, top: 0xff4a5a }); k.cyl('metal', [0, 3.62, 0], .84, .3, 0xd8b060, { seg: 18 }); k.cyl('toyKeep', [0, 3.98, 0], .78, .46, 0xff9ab8, { seg: 18, taper: .92 }); eyes(k, 2.7, .72, .25, .34, 0x6a0a14); for (const e of [-1, 1]) k.tor('toyKeep', [e * .34, 2.7, .84], .33, .05, INK, { b: 22, a: 6 }); k.box('toyKeep', [0, 2.7, .88], [.14, .06, .06], INK, { sharp: 1 }); k.box('toyKeep', [0, 1.98, .72], [.5, .08, .08], INK, { r: [0, 0, .12], sharp: 1 }); });
      const pages = [0, 1, 2, 3, 4, 5].map((i) => part(g, (k) => { k.box('toyKeep', [0, 0, 0], [.95, 1.3, .05], 0xfffaf0, { sharp: 1 }); for (let j = 0; j < 5; j++) k.box('toyKeep', [0, .42 - j * .2, .03], [.7 - (j * 37 % 3) * .12, .05, .01], j === 2 ? 0xd0101c : 0x6a6478, { sharp: 1 }); }));
      const strip = [0, 1].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.hbT, k: { value: 0 }, L: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t,k,L; void main(){ float e=abs(u.x-.5)*2.; float d=step(.45,fract(u.y*L*.5-t*2.)); float a=mix(.16+.4*d*step(e,.5),.85,k)*smoothstep(1.,.86,e)+smoothstep(.80,.9,e)*smoothstep(1.,.95,e); gl_FragColor=vec4(vec3(1.4,.05,.10)*(1.+k),a); }' })); m.visible = false; m.position.y = .1; D.g.add(m); return m; }); b.off = () => strip.forEach((m) => { m.visible = false; });
      let shield = 0, left = 0, line = null, spin = 0; b.to('walk', 1.2);
      const aim = () => { const p = G.P.p, a = Math.atan2(p.x - b.x, p.z - b.z), far = (() => { let d = 2; while (d < 30) { const x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; if (x < R.x0 + 1.2 || x > R.x1 - 1.2 || z < R.z0 + 1.2 || z > R.z1 - 1.2) break; d += .25; } return d; })(); line = { a, L: Math.max(4, far), x: b.x, z: b.z }; b.yaw = a; const m = strip[0]; m.visible = true; m.scale.set(2.2, 1, line.L + 1.6); m.position.set(b.x + Math.sin(a) * line.L / 2, .1, b.z + Math.cos(a) * line.L / 2); m.rotation.y = a; m.material.uniforms.L.value = line.L; m.material.uniforms.k.value = 0; A.scribble(); };
      b.act = (dt) => {
        const p = G.P.p, low = b.hp <= 9;
        if (b.st === 'walk') { shield = damp(shield, 0, 4, dt); b.face(dt, 5); b.x += Math.sin(b.yaw) * 1.6 * dt; b.z += Math.cos(b.yaw) * 1.6 * dt; b.touch(1.5); if (b.t > b.len) { left = low ? 5 : 3 + Math.min(1, b.round); aim(); b.to('aim', low ? .62 : .85); } }
        else if (b.st === 'aim') { if (b.t > b.len) { b.to('dash', line.L / 27); strip[0].material.uniforms.k.value = 1; A.swish(2); } }
        else if (b.st === 'dash') { const u = Math.min(1, b.t / b.len), ox = b.x, oz = b.z; b.x = line.x + Math.sin(line.a) * line.L * u; b.z = line.z + Math.cos(line.a) * line.L * u; const dx = p.x - b.x, dz = p.z - b.z, al = dx * Math.sin(line.a) + dz * Math.cos(line.a), si = Math.abs(dx * Math.cos(line.a) - dz * Math.sin(line.a)); if (Math.abs(al) < 1.7 && si < 1.25 && p.y < 2.4) G.hurt(b.x - Math.sin(line.a) * 2, b.z - Math.cos(line.a) * 2, 2); G.fx.burst(b.x, .2, b.z, 0xff2436, 4, 4, .5, .2, 6); if (u >= 1) { strip[0].visible = false; G.hit(.4); A.crack(); if (--left > 0) { b.to('turn', .22); } else { b.to('read', 5); G.tipOnce('edit', 'He\u2019s reading. Give him your biggest HEY!'); } } }
        else if (b.st === 'turn') { b.face(dt, 12); if (b.t > b.len) { aim(); b.to('aim', low ? .55 : .75); } }
        else if (b.st === 'read') { shield = damp(shield, 1, 6, dt); b.face(dt, 1.5); if (b.t > b.len) b.to('walk', .8); }
        else if (b.st === 'bare') { shield = 0; if (b.t > b.len || b.took >= 6) { b.round++; b.to('walk', .7); } }
        b.keep(1.3);
      };
      b.hey = (r) => { if (b.st === 'read' && b.dist() < r) { if (r < 9) { UI.toast('He barely looked up. That needs THE MiC.', 2400); return; } b.took = 0; b.to('bare', 4); b.hurt(1); A.crack(); G.fx.burst(b.x, 2.4, b.z, 0xfffaf0, 90, 9, 1.2, .34, 3); G.ring(b.x, b.z, 10, 0xff4fc4, 1.6, .7); } };
      b.swing = (d) => { if (b.st === 'bare') { b.took += d; b.hurt(d); } else if (b.st === 'read') b.clink(); };
      b.anim = (dt) => { spin += dt * (1.4 + shield * 2.2); pages.forEach((q, i) => { const a = spin + i * PI / 3, r = lerp(.2, 1.75, shield); q.visible = shield > .08; q.position.set(Math.sin(a) * r, 1.8 + Math.sin(spin * 1.3 + i) * .3, Math.cos(a) * r); q.rotation.y = a; q.scale.setScalar(Math.max(.01, shield)); }); pen.rotation.x = b.st === 'dash' ? .55 : b.st === 'aim' ? -.25 : 0; pen.rotation.z = b.st === 'bare' ? Math.sin(b.t * 11) * .2 : 0; pen.position.y = b.st === 'walk' ? Math.abs(Math.sin(b.t * 7)) * .35 : 0; };
      return b;
    }
  };
  const S0 = (G) => G.S.items;
})();
