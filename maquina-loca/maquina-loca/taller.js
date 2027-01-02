'use strict';
// La máquina loca: taller. Materiales, luces, piezas 3D, sonido y agua.
const { T, PL, RoomEnvironment, RoundedBoxGeometry } = LIB;
const { World, Vec2, Box, Circle, Edge, Polygon, RevoluteJoint, PrismaticJoint, PulleyJoint, RopeJoint } = PL;
const V = (x, y) => new Vec2(x, y);
const suave = u => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));

// ---------- Texturas dibujadas por código (no se descarga ninguna imagen) ----------
const Textura = (() => {
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const P = new Uint8Array(512);
  for (let i = 0; i < 256; i++) P[i] = i;
  for (let i = 255; i > 0; i--) { const j = (azar() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (x, y) => P[P[x & 255] + (y & 255)] / 255;
  const ruido = (x, y) => {
    const a = Math.floor(x), b = Math.floor(y);
    let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v;
  };
  const nubes = (x, y) => ruido(x, y) * .55 + ruido(x * 2.1, y * 2.1) * .28 + ruido(x * 4.3, y * 4.3) * .17;
  function lienzo(w, hh, fn, color = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = hh;
    const g = c.getContext('2d'), im = g.createImageData(w, hh), d = im.data, px = [0, 0, 0];
    for (let y = 0, i = 0; y < hh; y++) for (let x = 0; x < w; x++, i += 4) {
      fn(x / w, y / hh, px); d[i] = px[0]; d[i + 1] = px[1]; d[i + 2] = px[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 8;
    if (color) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function madera(clara, oscura, { s = 1, off = 0, rough = .42, barniz = .35 } = {}) {
    const W = 512, H = 256, tono = new Float32Array(W * H), fibra = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const u = x / W, v = y / H, a = u * 2.2 + off, b = v * 9 * s + off * 3;
      const veta = .5 + .5 * Math.sin((b + nubes(a * .9, b * .35) * 2.6) * 7.5);
      const f = ruido(u * 14 + off, v * 200) * .6 + ruido(u * 40, v * 250) * .4;
      fibra[i] = f; tono[i] = Math.min(1, Math.max(0, veta * .5 + nubes(a * 2, b) * .35 + (f - .5) * .35));
    }
    const en = (u, v) => ((v * H + .5) | 0) * W + ((u * W + .5) | 0);
    const map = lienzo(W, H, (u, v, p) => { const k = tono[en(u, v)]; for (let c = 0; c < 3; c++) p[c] = clara[c] + (oscura[c] - clara[c]) * k; });
    const bumpMap = lienzo(W, H, (u, v, p) => { const k = en(u, v); p[0] = p[1] = p[2] = 120 + fibra[k] * 110 - tono[k] * 30; }, false);
    return new T.MeshPhysicalMaterial({ map, bumpMap, bumpScale: .6, roughness: rough, clearcoat: barniz, clearcoatRoughness: .25 });
  }
  return { ruido, nubes, lienzo, madera };
})();

const M = {};
function creaMateriales() {
  const F = o => new T.MeshPhysicalMaterial(o);
  M.haya = Textura.madera([226, 184, 132], [186, 132, 80]);
  M.nogal = Textura.madera([142, 94, 60], [84, 50, 30], { off: 5 });
  M.mesa = Textura.madera([132, 84, 50], [78, 44, 24], { off: 9, s: 1.6, rough: .5, barniz: .15 });
  M.acero = F({ color: 0xdfe3e8, metalness: 1, roughness: .09 });
  M.hierro = F({ color: 0x4b4f55, metalness: .9, roughness: .42 });
  M.laton = F({ color: 0xe0a63c, metalness: 1, roughness: .2, side: T.DoubleSide });
  M.cobre = F({ color: 0xc4713f, metalness: 1, roughness: .28 });
  M.zinc = F({ color: 0xb9c0c6, metalness: 1, roughness: .3, side: T.DoubleSide });
  M.cristal = F({ color: 0xffffff, roughness: .03, transparent: true, opacity: .07, clearcoat: 1, envMapIntensity: 1.6, side: T.DoubleSide, depthWrite: false });
  M.hielo = F({ color: 0xcfeaf5, roughness: .12, transparent: true, opacity: .72, clearcoat: 1, envMapIntensity: 1.5 });
  M.cuerda = new T.MeshStandardMaterial({ color: 0xc9a878, roughness: 1 });
  M.viento = new T.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: .55 });
  M.negro = F({ color: 0x0c0c0c, roughness: .08 });
  M.corcho = F({ color: 0xb98a58, roughness: .95, bumpMap: M.nogal.bumpMap, bumpScale: 2 });
  const pared = Textura.lienzo(256, 256, (u, v, p) => { const s = .9 + (Textura.nubes(u * 6, v * 6) * .6 + Textura.ruido(u * 90, v * 90) * .4) * .16; p[0] = 104 * s; p[1] = 128 * s; p[2] = 126 * s; });
  const grano = Textura.lienzo(256, 256, (u, v, p) => { p[0] = p[1] = p[2] = (Textura.nubes(u * 24, v * 24) * .7 + Textura.ruido(u * 110, v * 110) * .3) * 255; }, false);
  pared.repeat.set(9, 7); grano.repeat.set(9, 7);
  M.pared = new T.MeshStandardMaterial({ map: pared, bumpMap: grano, bumpScale: 1.4, roughness: .95 });
  const hechas = {};
  M.pintura = c => hechas['p' + c] ||= F({ color: c, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, bumpMap: M.haya.bumpMap, bumpScale: .25 });
  M.playa = () => hechas.playa ||= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d'); ['#c23a2b', '#f3ead6', '#22648f', '#f3ead6', '#e0a02a', '#f3ead6'].forEach((k, i) => { x.fillStyle = k; x.fillRect(i * 256 / 6, 0, 44, 8); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return F({ map: t, roughness: .3, clearcoat: .6 }); })();
  M.goma = c => hechas['g' + c] ||= F({ color: c, roughness: .38, clearcoat: .25 });
}
const ROJO = 0xb8352a, AZUL = 0x22648f, VERDE = 0x3c7d45, NARANJA = 0xd98a1c, MORADO = 0x6a4489;

// ---------- Escenario ----------
const Taller = {};
function creaTaller(lienzo) {
  const R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.GRABA });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .95;
  const S = new T.Scene(); S.background = new T.Color(0x2c1a10); const C = new T.PerspectiveCamera(29, 1, 1, 220);
  const pm = new T.PMREMGenerator(R);
  S.environment = pm.fromScene(new RoomEnvironment(), .03).texture; S.environmentIntensity = .5;
  creaMateriales();
  const sol = new T.DirectionalLight(0xffdcae, 3.4); sol.position.set(-7, 13, 11); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -5, near: 1, far: 44 });
  sol.shadow.radius = 5; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; S.add(sol);
  const relleno = new T.DirectionalLight(0xbcd4ff, .5); relleno.position.set(9, 6, 8); S.add(relleno);
  const llama = new T.PointLight(0xff9a45, 0, 26, 1.8); S.add(llama); // luz de la vela; siempre existe para no recompilar
  const pared = new T.Mesh(new T.PlaneGeometry(120, 90), M.pared); pared.position.set(0, 30, -1.3); pared.receiveShadow = true; S.add(pared);
  for (let i = 0; i < 24; i++) {
    const m = M.mesa.clone(); m.map = M.mesa.map.clone(); m.map.repeat.set(2, 1); m.map.offset.set(i * .37, i * .31);
    const t = new T.Mesh(new RoundedBoxGeometry(70, .6, 1.96, 1, .05), m); t.position.set(0, -.3, -.3 + i * 2); t.receiveShadow = true; S.add(t);
  }
  Object.assign(Taller, { R, S, C, sol, relleno, llama });
}

// ---------- Ayudas para construir ----------
function malla(padre, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o;
}
const caja = (p, w, h, d, m, x, y, z = 0, r = .06) => malla(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z);
const torno = (p, pts, mat, n = 40) => malla(p, new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), n), mat);

const Forma = {
  rampa(L, mat, tacos = true) {
    const g = new T.Group();
    caja(g, L, .22, 1.1, mat, 0, 0); caja(g, L, .2, .12, mat, 0, .16, .5); caja(g, L, .2, .12, mat, 0, .16, -.5);
    if (tacos) for (const s of [-.38, .38]) { const c = malla(g, new T.CylinderGeometry(.09, .09, .9, 16), M.laton, L * s, 0, -.9); c.rotation.x = Math.PI / 2; }
    return g;
  },
  canal(L, mat = M.cobre) {
    const g = new T.Group();
    caja(g, L, .16, 1.3, mat, 0, 0); caja(g, L, .3, .06, mat, 0, .1, .62); caja(g, L, .55, .06, mat, 0, .25, -.62);
    return g;
  },
  canalRoto(L, hueco) {
    const g = new T.Group(), l = (L - hueco) / 2;
    for (const s of [-1, 1]) { const c = Forma.canal(l); c.position.x = s * (hueco + l) / 2; g.add(c); }
    return g;
  },
  campana(s = 1) {
    const g = new T.Group();
    torno(g, [[0, 1.1], [.12, 1.1], [.16, 1.02], [.3, .98], [.42, .8], [.48, .5], [.56, .25], [.74, .05], [.74, 0], [.66, 0], [.5, .22]].map(p => [p[0] * s, p[1] * s]), M.laton, 48);
    malla(g, new T.SphereGeometry(.13 * s, 20, 14), M.laton, 0, 1.2 * s); malla(g, new T.SphereGeometry(.14 * s, 18, 12), M.hierro, 0, .05 * s);
    return g;
  },
  cubo() {
    const g = new T.Group();
    torno(g, [[0, 0], [.62, 0], [.86, 1.25], [.92, 1.27], [.92, 1.33], [.82, 1.33], [.58, .06], [0, .06]], M.zinc, 48); return g;
  },
  pato() {
    const g = new T.Group(), a = M.goma(0xf2b41a), bola = (r, m, x, y, z, e) => { const o = malla(g, new T.SphereGeometry(r, 32, 22), m, x, y, z); if (e) o.scale.set(...e); return o; };
    bola(.62, a, 0, 0, 0, [1.15, .72, .85]); bola(.4, a, .36, .62, 0); bola(.19, M.goma(0xe06a1b), .76, .56, 0, [1.25, .45, 1.1]);
    const c = malla(g, new T.ConeGeometry(.26, .5, 20), a, -.66, .22, 0); c.rotation.z = .9;
    for (const z of [.24, -.24]) bola(.065, M.negro, .6, .74, z);
    for (const z of [.5, -.5]) bola(.34, a, -.1, .08, z, [1.2, .6, .35]);
    return g;
  },
  pesa() {
    const g = new T.Group();
    torno(g, [[0, 0], [.62, 0], [.66, .05], [.66, .62], [.58, .74], [.24, .8], [.2, .95], [0, .95]], M.hierro).position.y = -.45;
    malla(g, new T.TorusGeometry(.15, .05, 10, 24), M.hierro, 0, .6); return g;
  },
  polea() {
    const g = new T.Group(), a = malla(g, new T.CylinderGeometry(.34, .34, .16, 32), M.laton), b = malla(g, new T.CylinderGeometry(.1, .1, .7, 14), M.hierro, 0, 0, -.2);
    a.rotation.x = b.rotation.x = Math.PI / 2; return g;
  },
  // La vela tiene el origen en su centro para encajar en el hueco
  vela(encendida = true) {
    const g = new T.Group(), d = new T.Group(); d.position.y = -.9; g.add(d);
    const cera = new T.MeshPhysicalMaterial({ color: encendida ? 0xf3e6c8 : 0xc9d3d6, roughness: .45, clearcoat: .2, emissive: 0xff8a2a, emissiveIntensity: encendida ? .12 : 0 });
    torno(d, [[0, 0], [.3, 0], [.31, .05], [.3, 1.15], [.27, 1.22], [.2, 1.17], [0, 1.15]], cera).position.y = .14;
    torno(d, [[0, 0], [.5, 0], [.66, .16], [.62, .17], [.48, .06], [0, .06]], M.laton);
    malla(d, new T.CylinderGeometry(.022, .022, .2, 8), M.negro, 0, 1.38);
    if (encendida) {
      const f = new T.Mesh(Forma._geoLlama ||= new T.PlaneGeometry(.95, 1.35).translate(0, .52, 0), matLlama()); f.position.y = 1.42; d.add(f);
      const h = new T.Sprite(matHalo()); h.scale.set(5, 5, 1); h.position.y = 1.9; d.add(h);
      g.userData.luz = new T.Vector3(0, 1.2, .9);
    }
    return g;
  },
  hielo() {
    const g = new T.Group(); caja(g, 1.1, 1, 1, M.hielo, 0, -.35, 0, .16);
    for (const [x, y, z, r] of [[.1, -.3, .1, .09], [-.2, -.5, -.1, .07], [.25, -.1, 0, .05], [-.1, -.1, .2, .06]]) malla(g, new T.SphereGeometry(r, 10, 8), M.cristal, x, y, z);
    return g;
  },
  corcho() { const g = new T.Group(), c = malla(g, new T.CylinderGeometry(.29, .23, .8, 28), M.corcho); c.rotation.z = -Math.PI / 2; return g; },
  globo() {
    const g = new T.Group(), pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI, y = Math.cos(a); pts.push([Math.sin(a) * (1 + (y < 0 ? y * .28 : 0)) + (i === 24 ? .28 : 0), 1.35 + y * 1.1 + (y < 0 ? y * .15 : 0)]); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 8; const x = c.getContext('2d');
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#f3ead6' : ['#b8352a', '#d98a1c', '#22648f'][(i / 2) % 3]; x.fillRect(i * 512 / 12, 0, 512 / 12 + 1, 8); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshPhysicalMaterial({ map: t, roughness: .7, side: T.DoubleSide, emissive: 0xff8a3a, emissiveMap: t, emissiveIntensity: 0 });
    torno(g, pts, m, 48); const r = malla(g, new T.TorusGeometry(.3, .05, 10, 32), M.laton, 0, .1); r.rotation.x = Math.PI / 2;
    g.userData.tela = m; return g;
  },
  cohete(sinPunta) {
    const g = new T.Group();
    torno(g, [[0, 0], [.3, 0], [.38, .25], [.4, 1.2], [.34, 1.55], [.34, 1.56]], M.pintura(0xe9e1d0));
    if (!sinPunta) torno(g, [[.345, 1.54], [.24, 1.95], [.08, 2.25], [0, 2.3]], M.pintura(ROJO));
    for (const y of [.35, 1.25]) { const a = malla(g, new T.TorusGeometry(.385, .035, 8, 36), M.laton, 0, y); a.rotation.x = Math.PI / 2; }
    const v = malla(g, new T.TorusGeometry(.15, .045, 10, 28), M.laton, 0, .95, .4); malla(g, new T.SphereGeometry(.14, 18, 12), M.negro, 0, .95, .34);
    const s = new T.Shape([[0, 0], [.42, -.32], [.42, .1], [0, .62]].map(p => new T.Vector2(...p)));
    const geo = new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false });
    for (let i = 0; i < 3; i++) { const e = new T.Group(); e.rotation.y = i * Math.PI * 2 / 3 + .5; malla(e, geo, M.pintura(ROJO), .34, .18, -.035); g.add(e); }
    return g;
  },
  noria(R, n) {
    const g = new T.Group();
    for (const z of [-.6, .6]) { malla(g, new T.TorusGeometry(R * .72, .06, 10, 48), M.nogal, 0, 0, z); for (let i = 0; i < n / 2; i++) { const b = caja(g, R * 1.44, .1, .08, M.nogal, 0, 0, z); b.rotation.z = i * Math.PI * 2 / n; } }
    for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, p = caja(g, R * .52, .1, 1.2, M.pintura(i % 2 ? NARANJA : ROJO), Math.cos(a) * R * .74, Math.sin(a) * R * .74); p.rotation.z = a; }
    const e = malla(g, new T.CylinderGeometry(.16, .16, 1.7, 20), M.laton); e.rotation.x = Math.PI / 2; return g;
  },
};

let _mLlama, _mHalo;
function matLlama() {
  return _mLlama ||= new T.ShaderMaterial({
    uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 u;void main(){u=uv;float s=length(modelMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 u;uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float y=u.y,x=(u.x-.5)*2.;x+=(n(vec2(y*2.2-t*3.2,t*.9))-.5)*.75*y*y+sin(t*2.3)*.07*y;
      float yy=y/(.9+.08*n(vec2(t*4.,2.)));float w=.42*pow(max(0.,yy+.02),.38)*pow(max(0.,1.-yy),.72);float d=abs(x)/max(w,.001);float a=smoothstep(1.,.35,d);
      vec3 c=mix(vec3(1.,.36,.05),vec3(1.,.72,.25),smoothstep(1.,.5,d));c=mix(c,vec3(1.,.93,.7),smoothstep(.75,.1,d)*smoothstep(1.,.25,yy));
      float b=smoothstep(.2,.0,yy);c=mix(c,vec3(.12,.25,1.),b*.85);a*=mix(1.,.45,b)*smoothstep(1.02,.75,yy);gl_FragColor=vec4(c*1.35,1.)*a;}`,
  });
}
function texHalo(a, b, c) { const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, a); g.addColorStop(.35, b); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(k); }
function matHalo() { return _mHalo ||= new T.SpriteMaterial({ map: texHalo('rgba(255,170,70,.55)', 'rgba(255,130,40,.16)', 'rgba(255,110,20,0)'), blending: T.AdditiveBlending, depthWrite: false }); }

// Cuerda: segmentos que se recolocan, sin crear geometría en cada fotograma
function creaCuerda(padre, max, r = .05, mat = M.cuerda) {
  const g = new T.Group(), geo = new T.CylinderGeometry(r, r, 1, 8), segs = [], a = new T.Vector3(), b = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  for (let i = 0; i < max; i++) { const m = new T.Mesh(geo, mat); m.castShadow = true; m.visible = false; g.add(m); segs.push(m); }
  padre.add(g);
  g.userData.pon = pts => segs.forEach((m, i) => {
    if (!(m.visible = i + 1 < pts.length)) return;
    a.set(pts[i][0], pts[i][1], pts[i][2] || 0); b.set(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2] || 0).sub(a);
    const L = b.length(); if (L < .005) { m.visible = false; return; }
    m.position.copy(a).addScaledVector(b, .5); m.scale.set(1, L + r, 1); m.quaternion.setFromUnitVectors(Y, b.divideScalar(L));
  });
  return g.userData.pon;
}

// Silueta a rayas: con la forma de la pieza, o redonda cuando hay que pensar cuál va
function creaSilueta(padre, { x, y, a = 0, w, h, redonda }) {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xfff3d0, transparent: true }), geo = new T.BoxGeometry(1, .07, .02), pts = [];
  if (redonda) { const n = 40; for (let i = 0; i <= n; i++) pts.push([Math.cos(i / n * 6.2832) * w / 2, Math.sin(i / n * 6.2832) * h / 2]); } else pts.push([-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = redonda ? 1 : Math.max(2, Math.round(L / .34));
    if (redonda && i % 2) continue;
    for (let k = 0; k < n; k++) { const u = (k + .5) / n, b = new T.Mesh(geo, m); b.scale.x = L / n * (redonda ? 1 : .55); b.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, .62); b.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(b); }
  }
  g.position.set(x, y, 0); g.rotation.z = a; g.userData.m = m; padre.add(g); return g;
}

// ---------- Sonido, todo sintetizado ----------
const Sonido = (() => {
  let A, sal, ruido, agua, mudo = false, ult = 0;
  const abre = () => {
    if (!A) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return null;
      A = new K(); sal = A.createGain(); sal.gain.value = mudo ? 0 : .8; sal.connect(A.destination);
      ruido = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = A.createBufferSource(); s.buffer = ruido; s.loop = true; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; agua = A.createGain(); agua.gain.value = 0; s.connect(f).connect(agua).connect(sal); s.start();
    }
    if (A.state === 'suspended') A.resume(); return A;
  };
  const tono = (f, t, v, tipo = 'sine', d = 0, f2) => { if (!A || mudo) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + d; o.type = tipo; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .004); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(sal); o.start(n); o.stop(n + t + .05); };
  const soplo = (f, t, v, q = 1, d = 0, f2) => { if (!A || mudo) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime + d; s.buffer = ruido; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, n); if (f2) b.frequency.exponentialRampToValueAtTime(f2, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(b).connect(g).connect(sal); s.start(n, Math.random()); s.stop(n + t + .05); };
  return {
    abre, get mudo() { return mudo; },
    calla(m) { mudo = m; if (sal) sal.gain.value = m ? 0 : .8; },
    golpe(v) { const n = performance.now(); if (n - ult < 45) return; ult = n; const k = Math.min(.5, v); soplo(1500 + Math.random() * 500, .05, k, 1.5); tono(330 + Math.random() * 120, .09, k * .7, 'triangle'); },
    encaja() { soplo(2200, .04, .5, 2); tono(520, .1, .3, 'triangle'); tono(780, .14, .25, 'triangle', .06); },
    coge() { tono(420, .08, .15, 'triangle', 0, 560); },
    suelta() { tono(360, .12, .15, 'triangle', 0, 240); },
    campana() { [[1, 2.6, .34], [2, 2, .2], [2.42, 1.5, .16], [3, 1.2, .1], [4.2, .8, .08], [5.4, .5, .05]].forEach(([k, t, v]) => tono(620 * k, t, v)); },
    premio() { [523, 659, 784, 1047].forEach((f, i) => tono(f, .32, .16, 'triangle', .5 + i * .11)); },
    casi() { tono(330, .22, .18, 'triangle', 0, 280); tono(262, .3, .18, 'triangle', .2, 200); },
    rebobina(t) { tono(260, t, .07, 'sawtooth', 0, 900); soplo(700, t, .12, 3, 0, 2600); },
    chispa() { soplo(4200, .35, .2, 1, 0, 1500); },
    cohete(sinPunta) { soplo(300, 1.6, .7, .6, 0, 1400); },
    estalla() { soplo(500, .7, .6, .5, 0, 120); for (let i = 0; i < 10; i++) soplo(3000 + Math.random() * 3000, .06, .18, 3, .15 + Math.random() * .7); },
    agua(v) { if (agua) agua.gain.setTargetAtTime(Math.min(.3, v), A.currentTime, .12); },
  };
})();

// ---------- Agua: partículas que se empujan entre sí y una piel lisa por encima ----------
class Agua {
  constructor(padre, { x0, y0, x1, y1 }) {
    const px = [], py = [], s = .135;
    for (let y = y0 + .08; y < y1; y += s) for (let x = x0 + .08; x < x1 - .06; x += s) { px.push(x + ((y * 97 | 0) % 2) * .03 + (window.TIEMBLA || 0) * (Math.random() - .5)); py.push(y); }
    const N = this.N = px.length; this.px = new Float32Array(px); this.py = new Float32Array(py);
    this.ox = new Float32Array(N); this.oy = new Float32Array(N); this.vx = new Float32Array(N); this.vy = new Float32Array(N);
    this.h = .28; this.X0 = -8; this.Y0 = -1; this.gw = Math.ceil(18 / this.h) + 2; this.gh = Math.ceil(12 / this.h) + 2;
    this.cab = new Int32Array(this.gw * this.gh); this.sig = new Int32Array(N);
    this.nb = new Int32Array(80); this.nq = new Float32Array(80); this.nd = new Float32Array(80);
    this.solidos = []; this.flujo = 0;
    this._piel(padre);
  }
  solido(x, y, hx, hy, a = 0) { const o = { x, y, hx, hy, a }; this.solidos.push(o); return o; }
  paso(dt) {
    const { N, px, py, ox, oy, vx, vy, h, X0, Y0, gw, gh, cab, sig, nb, nq, nd } = this;
    for (let i = 0; i < N; i++) { vy[i] -= 9.8 * dt; ox[i] = px[i]; oy[i] = py[i]; px[i] += vx[i] * dt; py[i] += vy[i] * dt; if (py[i] < .07 && py[i] > -2) py[i] = .07; }
    cab.fill(-1);
    for (let i = 0; i < N; i++) { const a = (px[i] - X0) / h | 0, b = (py[i] - Y0) / h | 0; if (a < 1 || b < 1 || a > gw - 2 || b > gh - 2) { px[i] = ox[i] = 50; py[i] = oy[i] = 50; vx[i] = 0; vy[i] = 9.8 * dt; sig[i] = -2; continue; } const c = b * gw + a; sig[i] = cab[c]; cab[c] = i; }
    for (let i = 0; i < N; i++) {
      if (sig[i] === -2) continue;
      let r = 0, rn = 0, n = 0; const cx = Math.min(gw - 2, Math.max(1, (px[i] - X0) / h | 0)), cy = Math.min(gh - 2, Math.max(1, (py[i] - Y0) / h | 0));
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (let j = cab[(cy + b) * gw + cx + a]; j >= 0; j = sig[j]) {
        if (j === i) continue; const dx = px[j] - px[i], dy = py[j] - py[i], d2 = dx * dx + dy * dy;
        if (d2 < h * h && n < 80) { const d = Math.sqrt(d2) || 1e-4, u = 1 - d / h; r += u * u; rn += u * u * u; nb[n] = j; nq[n] = u; nd[n] = d; n++; }
      }
      const P = Math.max(-2, 55 * (r - 2.9)), PN = 110 * rn; let mx = 0, my = 0;
      for (let k = 0; k < n; k++) {
        const j = nb[k], u = nq[k], D = Math.max(-.02, Math.min(.03, dt * dt * (P * u + PN * u * u) * 1.1)), ux = (px[j] - px[i]) / nd[k], uy = (py[j] - py[i]) / nd[k];
        px[j] += ux * D; py[j] += uy * D; mx -= ux * D; my -= uy * D;
        const dv = (vx[i] - vx[j]) * ux + (vy[i] - vy[j]) * uy; if (dv > 0) { const I = dt * u * .6 * dv; vx[i] -= I * ux; vy[i] -= I * uy; vx[j] += I * ux; vy[j] += I * uy; }
      }
      px[i] += mx; py[i] += my;
    }
    for (const o of this.solidos) {
      if (o.cuerpo) { const p = o.cuerpo.getPosition(); o.x = p.x; o.y = p.y; o.a = o.cuerpo.getAngle(); }
      const c = Math.cos(o.a), s = Math.sin(o.a), hx = o.hx + .06, hy = o.hy + .06; let toca = 0;
      for (let i = 0; i < N; i++) {
        const dx = px[i] - o.x, dy = py[i] - o.y, lx = c * dx + s * dy; if (lx >= hx || lx <= -hx) continue;
        const ly = -s * dx + c * dy; if (ly >= hy || ly <= -hy) continue;
        const ex = hx - Math.abs(lx), ey = hy - Math.abs(ly); let qx = 0, qy = 0; if (ex < ey) qx = Math.sign(lx) * ex; else qy = Math.sign(ly) * ey;
        const wx = c * qx - s * qy, wy = s * qx + c * qy; px[i] += wx; py[i] += wy;
        toca++;
      }
      if (o.cuenta) o.toca = toca;
    }
    let f = 0;
    for (let i = 0; i < N; i++) { vx[i] = (px[i] - ox[i]) / dt * .9995; vy[i] = (py[i] - oy[i]) / dt * .9995; const q = Math.hypot(vx[i], vy[i]); if (q > 11) { vx[i] *= 11 / q; vy[i] *= 11 / q; } if (q > 1.5) f++; }
    this.flujo += (f / N - this.flujo) * .1;
  }
  // Altura del agua en un tanque, contando partículas
  nivel(x0, x1, y0, y1, evitaX, evitaR) {
    const ys = [], { px, py, N } = this; let n = 0;
    for (let i = 0; i < N; i++) if (px[i] > x0 && px[i] < x1 && py[i] > y0 - .1 && py[i] < y1) { n++; if (Math.abs(px[i] - evitaX) > evitaR) ys.push(py[i]); }
    if (ys.length < 8) return y0; ys.sort((a, b) => a - b);
    return Math.min(y0 - .2 + n * .0209 / (x1 - x0 - evitaR), ys[ys.length * .93 | 0]);
  }
  _piel(padre) {
    const g = this.gs = .08; this.fx = -7.3; this.fy = -.1; this.nx = Math.ceil(15 / g); this.ny = Math.ceil(9.3 / g); this.F = new Float32Array((this.nx + 1) * (this.ny + 1)); this.F2 = new Float32Array(this.F.length);
    this.MAX = 90000; this.pos = new Float32Array(this.MAX * 3); this.nor = new Float32Array(this.MAX * 3);
    const geo = this.geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage));
    M.agua ||= new T.MeshPhysicalMaterial({ color: 0x3f9fc4, roughness: .05, transparent: true, opacity: .62, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 });
    this.malla = new T.Mesh(geo, M.agua); this.malla.frustumCulled = false; this.malla.renderOrder = 2; padre.add(this.malla);
  }
  dibuja() {
    const { px, py, N, gs, fx, fy, nx, ny, F, F2, pos, nor, MAX } = this, W = nx + 1, kr = .235, iso = .62, Z = .58, rr = 3, ikr = gs * gs / (kr * kr);
    let ax = nx, bx = 0, ay = ny, by = 0;
    for (let i = 0; i < N; i++) { if (px[i] > 8.2) continue; const a = (px[i] - fx) / gs, b = (py[i] - fy) / gs; if (a < ax) ax = a; if (a > bx) bx = a; if (b < ay) ay = b; if (b > by) by = b; }
    ax = Math.max(1, (ax | 0) - 5); bx = Math.min(nx - 1, (bx | 0) + 6); ay = Math.max(1, (ay | 0) - 5); by = Math.min(ny - 1, (by | 0) + 6);
    F.fill(0);
    for (let i = 0; i < N; i++) { const gx = (px[i] - fx) / gs, gy = (py[i] - fy) / gs, a = Math.round(gx), b = Math.round(gy); for (let y = Math.max(0, b - rr); y <= Math.min(ny, b + rr); y++) for (let x = Math.max(0, a - rr); x <= Math.min(nx, a + rr); x++) { const d = ((x - gx) ** 2 + (y - gy) ** 2) * ikr; if (d < 1) F[y * W + x] += (1 - d) * (1 - d); } }
    let A = F, B = F2; for (let k = 0; k < 2; k++) { B.fill(0); for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) { const i = y * W + x; B[i] = A[i] * .5 + .125 * (A[i - 1] + A[i + 1] + A[i - W] + A[i + W]); } [A, B] = [B, A]; }
    let n = 0;
    const v = (x, y, z, a, b, c) => { if (n >= MAX) return; const l = 1 / (Math.hypot(a, b, c) || 1), k = n * 3; pos[k] = fx + x * gs; pos[k + 1] = fy + y * gs; pos[k + 2] = z; nor[k] = a * l; nor[k + 1] = b * l; nor[k + 2] = c * l; n++; };
    const gr = (x, y) => { const i = Math.min(ny - 1, Math.max(1, Math.round(y))) * W + Math.min(nx - 1, Math.max(1, Math.round(x))); return [A[i - 1] - A[i + 1], A[i - W] - A[i + W], A[i]]; };
    const cara = p => { const g = gr(p[0], p[1]), w = 1 - Math.max(0, Math.min(1, (g[2] - iso) / .9)); v(p[0], p[1], Z - w * w * .1, g[0] * w * 1.1, g[1] * w * 1.1, .8); };
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      const i = y * W + x, a = A[i], b = A[i + 1], c = A[i + W + 1], d = A[i + W]; if (a <= iso && b <= iso && c <= iso && d <= iso) continue;
      if (a > iso && b > iso && c > iso && d > iso) { const p = [x, y], q = [x + 1, y], r = [x + 1, y + 1], s = [x, y + 1]; cara(p); cara(q); cara(r); cara(p); cara(r); cara(s); continue; }
      const e = [[x, y, a], [x + 1, y, b], [x + 1, y + 1, c], [x, y + 1, d]], P = [], E = [];
      for (let k = 0; k < 4; k++) { const p = e[k], r = e[(k + 1) % 4]; if (p[2] > iso) P.push(p); if (p[2] > iso !== r[2] > iso) { const u = (iso - p[2]) / (r[2] - p[2]), m = [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u]; P.push(m); E.push(m); } }
      for (let k = 1; k + 1 < P.length; k++) { cara(P[0]); cara(P[k]); cara(P[k + 1]); }
      for (let k = 0; k + 1 < E.length; k += 2) { const p = E[k], q = E[k + 1], g = gr(p[0], p[1]), f = gr(q[0], q[1]), z = Z - .1; v(p[0], p[1], z, g[0], g[1], .05); v(p[0], p[1], -Z, g[0], g[1], 0); v(q[0], q[1], -Z, f[0], f[1], 0); v(p[0], p[1], z, g[0], g[1], .05); v(q[0], q[1], -Z, f[0], f[1], 0); v(q[0], q[1], z, f[0], f[1], .05); }
    }
    this.geo.setDrawRange(0, n); for (const k of ['position', 'normal']) { const at = this.geo.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, n * 3); at.needsUpdate = true; }
    return n;
  }
}

// ---------- Calidad: baja sola si el aparato va justo ----------
const Calidad = {
  n: 0, suma: 0, cuenta: 0,
  pixeles() { return Math.min(window.devicePixelRatio || 1, [2, 1.5, 1][this.n]); },
  mide(ms) {
    if (ms > 200 || this.n > 1) return false; this.suma += ms; if (++this.cuenta < 50) return false;
    const m = this.suma / this.cuenta; this.suma = this.cuenta = 0; if (m < 27) return false;
    this.n++; return true;
  },
};
