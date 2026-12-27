/* Renderer, shared shader patch (hushed districts, shout rings, sky-tinted fog), day-to-night sky, bloom, materials */
(function () {
  const HB = window.HB, T = THREE;
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); }; // older phones
  const V4 = (n) => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0));
  const V3 = (n) => Array.from({ length: n }, () => new T.Vector3(1, 1, 1));

  /* Uniforms every material in the world shares */
  const U = HB.U = {
    hbT: { value: 0 }, hbBeat: { value: 0 }, hbLow: { value: 0 },
    hbDay: { value: 1 },                 // 1 is noon, 0 is the night of the festival
    hbIn: { value: new T.Vector4(0, 0, 0, 0) },  // indoors: colour of the dark, and how much of it
    hbMoon: { value: 0 },                // standing on the moon, so the sky shows home instead
    hbSun: { value: new T.Vector3(.5, .7, .4) },
    hbZone: { value: V4(6) },            // hushed districts: x, z, radius still grey, glow of the edge
    hbRing: { value: V4(4) },            // x, z, radius, strength
    hbRingC: { value: V3(4) },
    hbSpec: { value: null },
    hbFill: { value: new T.Vector3(.30, .22, .25) }   // a soft light that rides on the camera, for faces
  };
  HB.ALL = false;

  const SKY = /* glsl */`
    vec3 hbSky(vec3 d, float day){
      float side = smoothstep(-.9, .9, d.x*.8 + d.z*.25), y = max(d.y, 0.);
      vec3 n = mix(mix(vec3(.008,.075,.27), vec3(.30,.014,.16), side), mix(vec3(.022,.012,.24), vec3(.075,.004,.25), side), smoothstep(0., .22, y));
      n = mix(n, vec3(.006,.002,.045), smoothstep(.12, .85, y));
      vec3 b = mix(vec3(.62,.86,1.0), vec3(.22,.55,.98), smoothstep(-.02, .24, y)); b = mix(b, vec3(.04,.18,.66), smoothstep(.14, .9, y));
      float dk = 4.*day*(1.-day);
      vec3 k = mix(mix(vec3(1.10,.42,.13), vec3(.86,.16,.40), side), vec3(.20,.09,.46), smoothstep(.02, .55, y));
      return mix(mix(n, b, smoothstep(.0, 1., day)), k, dk*.82);
    }`;

  const SC = T.ShaderChunk;
  SC.fog_pars_vertex = `#ifdef USE_FOG
    varying float vFogDepth; varying vec3 vHB;
  #endif`;
  SC.fog_vertex = `#ifdef USE_FOG
    vFogDepth = -mvPosition.z; vHB = transpose(mat3(viewMatrix)) * mvPosition.xyz + cameraPosition;
  #endif`;
  SC.fog_pars_fragment = `#ifdef USE_FOG
    varying float vFogDepth; varying vec3 vHB;
    uniform vec4 hbZone[6]; uniform vec4 hbRing[4]; uniform vec3 hbRingC[4]; uniform vec4 hbIn;
    uniform float hbT, hbBeat, hbLow, hbDay;
    ${SKY}
    float hbLive(vec2 p, out float rim){
      float a = 0.; rim = 0.;
      for (int i=0;i<6;i++){ vec4 z = hbZone[i]; if (z.z <= 0.) continue;
        float d = distance(p, z.xy) + sin(p.x*.55+p.y*.31)*.9 + sin(p.y*.8-p.x*.2)*.6;
        a = max(a, 1. - smoothstep(z.z-5., z.z, d));
        float e = (d - z.z + 1.)/1.4; rim += z.w * exp(-e*e); }
      return 1. - a;
    }
  #endif`;
  SC.fog_fragment = `#ifdef USE_FOG
    { float rim; float live = hbLive(vHB.xz, rim);
      #ifdef HB_KEEP
        live = 1.;
      #endif
      vec3 c = gl_FragColor.rgb;
      float l = dot(c, vec3(.32,.5,.18));
      vec3 dull = mix(vec3(.46,.42,.72)*l*.62, vec3(.60,.60,.68)*(l*.72 + .03), hbDay) + vec3(.004,.002,.012);
      c = mix(mix(dull, c, .10), c, live);
      #ifndef HB_KEEP
      for (int i=0;i<4;i++){ vec4 r = hbRing[i]; if (r.w <= 0.) continue;
        float d = distance(vHB.xz, r.xy) - r.z;
        c += hbRingC[i] * r.w * (exp(-d*d*4.) + .10*smoothstep(-5.,0.,d)*step(d,0.)); }
      #endif
      c += rim * vec3(1.6,.5,1.9);
      vec3 vd = normalize(vHB - cameraPosition);
      float f = 1. - exp(-pow(vFogDepth*mix(.0098, .0046, hbDay), 1.7));
      vec3 fd = vec3(vd.x, max(vd.y,0.)*.6+.015, vd.z);
      c = mix(c, mix(hbSky(normalize(fd), hbDay), hbIn.rgb, hbIn.a), f*mix(.94, .74, hbDay));
      gl_FragColor.rgb = clamp(c, 0., 50.); }
  #endif`;

  T.Material.prototype.onBeforeCompile = function (s) {
    for (const k in U) s.uniforms[k] = U[k];
    if (this.userData.patch) this.userData.patch(s);
  };
  T.Material.prototype.customProgramCacheKey = function () { return this.userData.key || ''; };

  /* ---------- canvas helpers ---------- */
  HB.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  HB.tex = (c, o = {}) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace;
    if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = o.aniso || 4; return t;
  };
  let seed = 7; HB.seed = (s) => { seed = s; };
  HB.rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

  /* ---------- soft glow sprite ---------- */
  function glowTexture() {
    const c = HB.canvas(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)');
    r.addColorStop(.6, 'rgba(255,255,255,.09)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return HB.tex(c);
  }

  /* ---------- brushed, scuffed metal like the rocket hull in the render ---------- */
  function metalTextures() {
    const N = 512, c = HB.canvas(N), g = c.getContext('2d'), r = HB.canvas(N), q = r.getContext('2d');
    HB.seed(11);
    g.fillStyle = '#c9c9cf'; g.fillRect(0, 0, N, N); q.fillStyle = '#7c7c7c'; q.fillRect(0, 0, N, N);
    for (let i = 0; i < 2600; i++) {
      const x = HB.rnd(0, N), y = HB.rnd(-60, N), h = HB.rnd(30, 260), a = HB.rnd(.02, .1), v = HB.rnd() > .5 ? 255 : 60;
      g.fillStyle = `rgba(${v},${v},${v + 6},${a})`; g.fillRect(x, y, HB.rnd(.5, 1.6), h);
      q.fillStyle = `rgba(${255 - v},${255 - v},${255 - v},${a * 1.4})`; q.fillRect(x, y, HB.rnd(.5, 1.6), h);
    }
    for (let i = 0; i < 46; i++) {
      const x = HB.rnd(0, N), y = HB.rnd(0, N), R = HB.rnd(20, 110), k = g.createRadialGradient(x, y, 0, x, y, R);
      k.addColorStop(0, `rgba(52,40,60,${HB.rnd(.05, .2)})`); k.addColorStop(1, 'rgba(52,40,60,0)');
      g.fillStyle = k; g.fillRect(0, 0, N, N);
      const k2 = q.createRadialGradient(x, y, 0, x, y, R); k2.addColorStop(0, `rgba(235,235,235,${HB.rnd(.08, .3)})`); k2.addColorStop(1, 'rgba(235,235,235,0)');
      q.fillStyle = k2; q.fillRect(0, 0, N, N);
    }
    for (let i = 0; i < 70; i++) {
      const x = HB.rnd(0, N), y = HB.rnd(0, N), a = HB.rnd(-.5, .5), L = HB.rnd(8, 60);
      for (const [k, col] of [[g, 'rgba(30,22,36,.4)'], [q, 'rgba(240,240,240,.5)']]) {
        k.strokeStyle = col; k.lineWidth = HB.rnd(.5, 1.3); k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); k.stroke();
      }
    }
    return { map: HB.tex(c, { repeat: 1 }), rough: HB.tex(r, { repeat: 1, data: 1 }) };
  }

  /* ---------- environment: cyan softbox left, red-pink softbox right, one white strip ---------- */
  function environment(renderer, f = 1) { // f = -1 swaps the cyan and red sides, for the title shot
    const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
    const lit = (r, g, b) => { const m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setRGB(r, g, b); return m; };
    const wall = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({
      side: T.BackSide, vertexShader: `varying vec3 p; void main(){ p=normalize(position); p.x*=${f}.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: 'varying vec3 p; void main(){ vec3 c=mix(vec3(.03,.01,.09),vec3(.10,.03,.34),smoothstep(-.3,1.,p.y)); c+=vec3(.0,.10,.16)*smoothstep(.1,-1.,p.x)+vec3(.20,.0,.07)*smoothstep(-.1,1.,p.x); gl_FragColor=vec4(c,1.); }'
    }));
    s.add(wall);
    const put = (m, x, y, z, w, h, d) => { const k = new T.Mesh(box, m); k.position.set(x * f, y, z); k.scale.set(w, h, d); k.lookAt(0, 0, 0); s.add(k); };
    put(lit(.4, 4.2, 6.5), -12, 4, 3, 6, 11, .2); put(lit(.2, 1.6, 3.2), -9, 1, -9, 5, 7, .2);
    put(lit(7, .5, 1.6), 12, 3, 2, 6, 11, .2); put(lit(5, .4, 3.4), 8, 2, -10, 6, 7, .2);
    put(lit(9, 8.5, 9.5), 5.5, 11, 8, 1.6, 9, .2); put(lit(3, 2.6, 4), -3, 13, -4, 7, 3, .2);
    const p = new T.PMREMGenerator(renderer), rt = p.fromScene(s, .035); p.dispose(); return rt.texture;
  }

  /* daylight: blue above, grass below, one big soft sun */
  function daylight(renderer) {
    const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
    s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 c=mix(vec3(.07,.13,.04),vec3(.44,.54,.62),smoothstep(-.12,.06,p.y)); c=mix(c,vec3(.10,.24,.60),smoothstep(.05,.9,p.y)); gl_FragColor=vec4(c,1.); }' })));
    const put = (r, g, b, x, y, z, w, h) => { const m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setRGB(r, g, b); const k = new T.Mesh(box, m); k.position.set(x, y, z); k.scale.set(w, h, .2); k.lookAt(0, 0, 0); s.add(k); };
    put(8, 7.4, 6.4, 9, 12, 6, 6, 6); put(.9, 1.2, 1.5, -11, 6, -4, 9, 7); const p = new T.PMREMGenerator(renderer), rt = p.fromScene(s, .04); p.dispose(); return rt.texture;
  }

  /* ---------- sky ---------- */
  function sky() {
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform float hbT,hbBeat,hbLow,hbDay,hbMoon; uniform vec4 hbIn; uniform vec3 hbSun; uniform sampler2D hbSpec; ${SKY}
        float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
        float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*8.7)*.08; }
        void main(){ vec3 n=normalize(d); float day=hbDay, ngt=1.-smoothstep(.0,.55,day), dk=4.*day*(1.-day); vec3 c=hbSky(n,day);
          float az=atan(n.z,n.x)/6.28318+.5; vec2 q=vec2(az*26.,n.y*9.);
          float neb=vn(q*.5+hbT*.004)*.6+vn(q*1.3)*.3+vn(q*3.1)*.1; neb=smoothstep(.48,.95,neb);
          c+=ngt*neb*mix(vec3(.02,.1,.26),vec3(.30,.02,.28),smoothstep(-.6,.8,n.x))*smoothstep(-.02,.25,n.y);
          vec3 an=abs(n); vec2 g=an.y>max(an.x,an.z)?n.xz/an.y:an.x>an.z?vec2(n.z,n.y)/an.x+7.:n.xy/an.z+17.; g*=44.; vec2 id=floor(g); float s=h21(id); vec2 o=fract(g)-.5-(vec2(h21(id+3.1),h21(id+7.7))-.5)*.7;
          float st=step(.93,s)*smoothstep(.05+.07*h21(id+1.3),.0,length(o))*smoothstep(.03,.3,n.y); c+=ngt*st*(.5+.5*sin(hbT*2.+s*90.))*vec3(1.3,1.2,1.8);
          /* sun */
          float sd=max(dot(n,normalize(hbSun)),0.); c+=(1.-ngt)*(vec3(1.,.86,.62)*pow(sd,900.)*5.+mix(vec3(.30,.28,.22),vec3(1.0,.42,.14),dk)*pow(sd,9.)*.55);
          /* toy clouds, flat underneath and round on top */
          { vec2 u=n.xz/(max(n.y,0.)+.16)*.9+vec2(hbT*.006,0.); float f=fb(u*1.9), e=smoothstep(.53,.60,f), top=fb(u*1.9+vec2(.0,.16)); vec3 cc=mix(vec3(.72,.84,1.0),vec3(1.12,1.12,1.10),smoothstep(-.08,.10,f-top)); cc=mix(cc,vec3(1.05,.46,.40),dk*.75); cc=mix(cc,vec3(.05,.03,.16),ngt); c=mix(c,cc,e*smoothstep(.015,.16,n.y)*mix(.18,.90,1.-ngt)); }
          /* a far skyline that is also the equaliser of whatever is playing */
          float N=150., b=az*N, bi=floor(b), fx=abs(fract(b)-.5); float k=abs(fract(bi/N*3.)*2.-1.), wd=.30+.18*h21(vec2(bi,9.));
          float v=texture2D(hbSpec,vec2(.02+k*.8,.5)).r; float top=.018+.050*pow(h21(vec2(bi,4.)),1.6)+v*v*.13;
          float bar=step(fx,wd)*smoothstep(top+.0015,top-.0015,n.y)*step(-.08,n.y), eg=step(wd-.055,fx), cap=smoothstep(top-.010,top-.004,n.y);
          vec3 dayc=mix(vec3(.10,.36,.50),vec3(.44,.86,.98),max(eg,cap)); dayc=mix(dayc,hbSky(vec3(n.x,.02,n.z),day),.42); vec3 bc=mix(vec3(.10,.03,.55),vec3(1.5,.10,.75),clamp(n.y/.16,0.,1.)); float seg=step(.28,fract(n.y*95.));
          vec3 nc=bc*(.55+v*.7)*(.55+.45*seg); c=mix(c, mix(dayc,nc,smoothstep(.75,.15,day)), bar*.86*(1.-hbMoon)*smoothstep(-.03,.02,n.y));
          /* the ring from the HeyBud! logo, up as a moon. From the moon itself, it is home. */
          vec3 mo=normalize(vec3(-.30,.44,-.84)); float a=acos(clamp(dot(n,mo),-1.,1.))/.205;
          float e=fwidth(a)*1.2; float disc=1.-smoothstep(1.-e,1.,a);
          float w=smoothstep(.66-e,.66,a)*(1.-smoothstep(.80-e,.80,a))+smoothstep(.93-e,.93,a);
          vec3 mc=mix(vec3(.20,.02,1.25),vec3(1.5,1.45,1.7),w)*(.95+.25*hbBeat);
          vec3 lx=normalize(cross(mo,vec3(0.,1.,0.))), ly=cross(lx,mo); vec2 hp=vec2(dot(n,lx),dot(n,ly))/.205; float land=smoothstep(.48,.56,fb(hp*2.2+4.)); vec3 hc=mix(vec3(.04,.22,.75),vec3(.10,.55,.22),land)+smoothstep(.55,.75,fb(hp*3.+hbT*.01))*vec3(.7,.75,.8); hc+=step(.90,h21(floor(hp*26.)))*land*vec3(.4,1.2,1.5); hc*=smoothstep(1.15,.1,length(hp-vec2(-.35,.35)));
          mc=mix(mc,hc,hbMoon); c=mix(c,mix(mc,c+vec3(.10,.10,.16)*w+vec3(.0,.0,.05),smoothstep(.1,.95,day)*.80),disc*.95); c+=vec3(.20,.05,.62)*exp(-max(a-1.,0.)*3.2)*(1.-disc)*(ngt*.9+.05);
          gl_FragColor=vec4(mix(c,hbIn.rgb,hbIn.a),1.); }`
    });
    const s = new T.Mesh(new T.SphereGeometry(10, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
  }

  /* ---------- bloom and grade ---------- */
  class Post {
    constructor(r) {
      this.r = r; this.q = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      this.tri = new T.Mesh(g, null); this.tri.frustumCulled = false; this.q.add(this.tri);
      const vs = 'varying vec2 uv0; void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
      const mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 uv0;' + fs, depthTest: false, depthWrite: false, fog: false });
      this.bright = mk({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t; uniform vec2 px;
        vec3 s(vec2 o){ vec3 c=texture2D(t,uv0+o*px).rgb; c=vec3(c.r==c.r?c.r:0.,c.g==c.g?c.g:0.,c.b==c.b?c.b:0.); c=clamp(c,0.,12.); float b=max(c.r,max(c.g,c.b)); return c*smoothstep(1.0,2.2,b)/(1.+b*.10); }
        void main(){ gl_FragColor=vec4((s(vec2(-.5,-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5,.5)))*.25,1.); }`);
      this.down = mk({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,uv0).rgb*4.;
        c+=texture2D(t,uv0+px*vec2(-1,-1)).rgb+texture2D(t,uv0+px*vec2(1,-1)).rgb+texture2D(t,uv0+px*vec2(-1,1)).rgb+texture2D(t,uv0+px*vec2(1,1)).rgb; gl_FragColor=vec4(c/8.,1.); }`);
      this.up = mk({ t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.);
        c+=texture2D(t,uv0+px*vec2(-1,0)).rgb+texture2D(t,uv0+px*vec2(1,0)).rgb+texture2D(t,uv0+px*vec2(0,-1)).rgb+texture2D(t,uv0+px*vec2(0,1)).rgb;
        c+=.5*(texture2D(t,uv0+px*vec2(-.7,-.7)).rgb+texture2D(t,uv0+px*vec2(.7,-.7)).rgb+texture2D(t,uv0+px*vec2(-.7,.7)).rgb+texture2D(t,uv0+px*vec2(.7,.7)).rgb); gl_FragColor=vec4(c/6.*k,1.); }`);
      this.up.blending = T.AdditiveBlending; this.up.transparent = true;
      this.out = mk({ t: { value: null }, b: { value: null }, time: { value: 0 }, bloom: { value: .62 }, hit: { value: 0 }, fade: { value: new T.Vector4(0, 0, 0, 0) }, asp: { value: 1 }, warm: { value: 0 }, sat: { value: 1.12 } },
        `uniform sampler2D t,b; uniform float time,bloom,hit,asp,warm,sat; uniform vec4 fade;
        vec3 tone(vec3 x){ x*=.92; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec2 p=uv0-.5; float r=dot(p,p); vec2 k=p*(.0022+hit*.012)*(.4+r*3.); vec2 u=uv0-p*hit*.03*(1.-r);
          vec3 c; c.r=texture2D(t,u+k).r; c.g=texture2D(t,u).g; c.b=texture2D(t,u-k).b;
          c+=texture2D(b,u).rgb*bloom; c=tone(c); float l=dot(c,vec3(.3,.55,.15)); c=max(vec3(0.),mix(vec3(l),c,sat));
          c*=1.-smoothstep(.22,.95,r*2.)*.42; c=mix(c,fade.rgb,fade.a);
          c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
          float n=fract(sin(dot(gl_FragCoord.xy+time*7.,vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*.028; gl_FragColor=vec4(c,1.); }`);
    }
    size(w, h, samples) {
      const o = { type: T.HalfFloatType, depthBuffer: false }; this.free();
      this.main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples });
      this.lv = []; let a = Math.max(2, w >> 1), b = Math.max(2, h >> 1);
      for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.lv.push(new T.WebGLRenderTarget(a, b, o)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
      this.out.uniforms.asp.value = w / h;
    }
    free() { if (this.main) { this.main.dispose(); this.lv.forEach((l) => l.dispose()); } }
    pass(mat, target, clear) { this.tri.material = mat; this.r.setRenderTarget(target); this.r.autoClear = clear !== false; this.r.render(this.q, this.cam); this.r.autoClear = true; }
    render(scene, cam) {
      const r = this.r, lv = this.lv, U1 = this.bright.uniforms, U2 = this.down.uniforms, U3 = this.up.uniforms;
      r.setRenderTarget(this.main); r.render(scene, cam);
      const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      U1.t.value = this.main.texture; U1.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.bright, lv[0]);
      for (let i = 1; i < lv.length; i++) { U2.t.value = lv[i - 1].texture; U2.px.value.set(1 / lv[i - 1].width, 1 / lv[i - 1].height); this.pass(this.down, lv[i]); }
      for (let i = lv.length - 1; i > 0; i--) { U3.t.value = lv[i].texture; U3.px.value.set(1 / lv[i].width, 1 / lv[i].height); U3.k.value = .82; this.pass(this.up, lv[i - 1], false); }
      const o = this.out.uniforms; o.t.value = this.main.texture; o.b.value = lv[0].texture; o.time.value = U.hbT.value % 10; this.pass(this.out, null);
      r.shadowMap.autoUpdate = sh;
    }
  }

  HB.gfx = {
    init(canvas) {
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
      this.scene = new T.Scene(); this.scene.fog = new T.Fog(0x20106a, 1, 100);
      this.cam = new T.PerspectiveCamera(55, 1, .12, 420);
      const spec = this.spec = new Uint8Array(64 * 4), st = new T.DataTexture(spec, 64, 1); st.magFilter = st.minFilter = T.LinearFilter; st.needsUpdate = true; U.hbSpec.value = this.specTex = st;
      this.glow = glowTexture(); this.metal = metalTextures(); this.env = environment(r); this.env2 = environment(r, -1); this.envDay = daylight(r); this.scene.environment = this.envDay;
      this.post = new Post(r); this.sky = sky(); this.scene.add(this.sky);
      const hemi = this.hemi = new T.HemisphereLight(0x6a55ff, 0x2a0a30, .62); this.scene.add(hemi);
      const key = this.key = new T.DirectionalLight(0xffdfe2, 2.15); key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 }); key.shadow.bias = -.0006; key.shadow.normalBias = .035;
      this.keyDir = new T.Vector3(.62, .72, .34).normalize(); this.scene.add(key, key.target);
      const rim = this.rim = new T.DirectionalLight(0x27b4ff, .7); rim.position.set(-.8, .45, -.5); this.scene.add(rim);
      this.pl = [0, 1, 2].map(() => { const p = new T.PointLight(0xffffff, 0, 34, 1.4); this.scene.add(p); return p; });
      this.q = this.q0 || 1; this.resize();
    },
    resize() {
      const c = this.r.domElement, w = Math.max(2, c.clientWidth || innerWidth), h = Math.max(2, c.clientHeight || innerHeight);
      const small = Math.min(w, h) < 620, base = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5), px = Math.max(.6, base * this.q);
      this.r.setPixelRatio(1); this.w = w; this.h = h; const W = Math.round(w * px), H = Math.round(h * px);
      this.r.setSize(W, H, false); this.post.size(W, H, px > 1.6 ? 2 : 4); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    },
    shadowAt(p) {
      const k = this.key, s = 1024 / 44, x = Math.round(p.x * s) / s, z = Math.round(p.z * s) / s;
      k.target.position.set(x, p.y, z); k.position.copy(k.target.position).addScaledVector(this.keyDir, 45); k.target.updateMatrixWorld();
    },
    draw() { this.post.render(this.scene, this.cam); },
    /* d: 1 noon, .5 sunset, 0 night. Moves the sun, the lamps and the colour of everything. */
    time(d) {
      U.hbDay.value = d; const dk = 4 * d * (1 - d), n = 1 - d, L = (o, a, b, c) => { ca.set(a).lerp(cb.set(b), n); if (c) ca.lerp(cb.set(c), dk * .85); o.color.copy(ca); };
      L(this.key, 0xfff0d6, 0xffdfe2, 0xff9a52); this.key.intensity = 2.15 + .75 * d + dk * .3; ca.set(0xa9d2ff).lerp(cb.set(0x6a55ff), n); this.hemi.color.copy(ca); ca.set(0x6f8a4a).lerp(cb.set(0x2a0a30), n); this.hemi.groundColor.copy(ca); this.hemi.intensity = .62 + .20 * d; this.rim.intensity = .7 - .35 * d;
      const a = Math.min(1, d * 2), sx = d > .5 ? .50 - (1 - d) * 2.2 : -.60 + (.5 - d) * 2.4, sy = d > .5 ? .30 + (d - .5) * 1.0 : .30 + (.5 - d) * .84; U.hbSun.value.set(sx, sy, .42).normalize(); this.sun = U.hbSun.value;
      this.scene.environment = d > .4 ? this.envDay : this.env; this.post.out.uniforms.bloom.value = .5 - .37 * d; this.post.out.uniforms.sat.value = 1.12 + .16 * d; this.lampK = a; this.night = n; if (HB.M && HB.M.win) { HB.M.win.emissiveIntensity = Math.max(0, n - .25) * .95; HB.M.win.color.setScalar(1 - .72 * Math.max(0, n - .25)); HB.M.tower.emissiveIntensity = .10 + Math.max(0, n - .2) * 1.5; }
    }
  }; const ca = new T.Color(), cb = new T.Color();

  /* ---------- leaves in scalloped layers, and tower windows ---------- */
  function scallops() {
    const N = 512, c = HB.canvas(N), g = c.getContext('2d'), R = 8, n = 12, w = N / n, h = N / R; g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, N, N); HB.seed(19);
    for (let r = R; r >= -1; r--) { /* top rows lie over the ones below */
      const y = r * h, o = (r & 1) * w / 2, wob = Array.from({ length: n + 3 }, () => [HB.rnd(-6, 6), HB.rnd(-4, 9)]); wob[n] = wob[0]; wob[n + 1] = wob[1]; const line = (k) => { g.beginPath(); g.moveTo(-w * 2, y - h * 2); g.lineTo(-w * 2, y); for (let i = -1; i <= n + 1; i++) { const q = wob[(i + n) % n]; g.quadraticCurveTo((i + .5) * w + o + q[0], y + h * .92 + q[1] + k, (i + 1) * w + o, y + h * .18 + k); } g.lineTo(N + w * 2, y - h * 2); g.closePath(); };
      line(9); g.fillStyle = 'rgba(0,0,0,.20)'; g.fill(); line(4); g.fillStyle = 'rgba(0,0,0,.34)'; g.fill(); const v = 236 + HB.rnd(-10, 10), z = g.createLinearGradient(0, y - h * .4, 0, y + h * .7); z.addColorStop(0, `rgb(${v - 46},${v - 46},${v - 46})`); z.addColorStop(1, `rgb(${v},${v},${v})`); line(0); g.fillStyle = z; g.fill(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = HB.rnd() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; g.fillRect(HB.rnd(0, N), HB.rnd(0, N), 1.5, HB.rnd(3, 9)); }
    return HB.tex(c, { repeat: 1, aniso: 8 });
  }
  function facade() { /* 6 m of tower per tile */
    const N = 256, c = HB.canvas(N), g = c.getContext('2d'), e = HB.canvas(N), q = e.getContext('2d'); HB.seed(33); g.fillStyle = '#5d87a0'; g.fillRect(0, 0, N, N); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = i * 42.7 + 6, y = j * 64 + 12, v = HB.rnd(.75, 1.25), z = g.createLinearGradient(0, y, 0, y + 42); z.addColorStop(0, `rgb(${150 * v | 0},${226 * v > 255 ? 255 : 226 * v | 0},255)`); z.addColorStop(1, `rgb(${70 * v | 0},${150 * v | 0},${205 * v | 0})`); g.fillStyle = z; g.fillRect(x, y, 31, 42); if (HB.rnd() < .42) { q.fillStyle = ['#ffd98a', '#8ff2ff', '#ff8fe0', '#fff1c8'][HB.rnd(0, 4) | 0]; q.fillRect(x, y, 31, 42); } }
    for (const y of [60, 188]) { g.fillStyle = '#4a3cff'; g.fillRect(0, y, N, 5); q.fillStyle = '#5a48ff'; q.fillRect(0, y, N, 5); } return [HB.tex(c, { repeat: 1, aniso: 8 }), HB.tex(e, { repeat: 1, aniso: 8 })];
  }

  /* ---------- the few materials the whole world is made of ---------- */
  HB.mats = function () {
    const g = HB.gfx, m = HB.M = {};
    m.toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, envMapIntensity: .75 });
    m.leaf = new T.MeshStandardMaterial({ vertexColors: true, map: scallops(), roughness: .72, envMapIntensity: .45 });
    m.win = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, envMapIntensity: 1.15, emissive: 0xffa53a, emissiveIntensity: 0 });
    { const [a, b] = facade(); m.tower = new T.MeshStandardMaterial({ vertexColors: true, map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 0, roughness: .22, metalness: .1, envMapIntensity: 1.1 }); }
    m.metal = new T.MeshStandardMaterial({ vertexColors: true, map: g.metal.map, roughnessMap: g.metal.rough, roughness: .62, metalness: .94, envMapIntensity: 1.25 });
    m.chrome = new T.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: 1, envMapIntensity: 1.5 });
    m.glow = new T.MeshBasicMaterial({ vertexColors: true });
    m.glowKeep = new T.MeshBasicMaterial({ vertexColors: true }); m.glowKeep.defines = { HB_KEEP: 1 }; m.glowKeep.userData.key = 'keep';
    m.toyKeep = new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, envMapIntensity: .8 }); m.toyKeep.defines = Object.assign({}, m.toyKeep.defines, { HB_KEEP: 1 }); m.toyKeep.userData.key = 'keep';
  };
  /* additive glow card */
  HB.halo = (color, size, op = .6) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: HB.gfx.glow, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.setScalar(size); return s;
  };
})();
