'use strict';
// La máquina loca: pantalla, dedo, cámara y bucle del juego.
const $ = id => document.getElementById(id);
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Chispas, estela del cohete y confeti (adorno, no se rebobina) ----------
const Chispas = {
  l: [], i: 0,
  crea() {
    const geo = new T.SphereGeometry(.05, 8, 6);
    for (let i = 0; i < 90; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffb040, transparent: true })); m.visible = false; Taller.S.add(m); this.l.push({ m, v: 0, x: 0, y: 0, vx: 0, vy: 0, t: 1 }); }
    const N = 130, g = this.conf = new T.InstancedMesh(new T.PlaneGeometry(.2, .32), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .6 }), N); g.frustumCulled = false; g.visible = false; g.castShadow = true; Taller.S.add(g);
    const c = new T.Color(); this.cp = []; for (let i = 0; i < N; i++) { g.setColorAt(i, c.setHex([ROJO, NARANJA, VERDE, AZUL, MORADO, 0xf2e6c8][i % 6])); this.cp.push({}); }
  },
  una(x, y, vx, vy, v, col, r = 1, z = .1) { const p = this.l[this.i = (this.i + 1) % this.l.length]; Object.assign(p, { x, y, vx, vy, v, t: v, z, r }); p.m.material.color.setHex(col); p.m.visible = true; },
  lanza(x, y, n, humo) { for (let i = 0; i < n; i++) humo ? this.una(x + (Math.random() - .5) * .3, y - .4, (Math.random() - .5) * 1.6, -2 - Math.random() * 3, .7, i ? 0xff9a3a : 0xffdf9a, 2.2) : this.una(x, y, (Math.random() - .5) * 3, Math.random() * 3.2, .35 + Math.random() * .5, 0xffb040, .8); },
  fuegos() { for (let k = 0; k < 3; k++) setTimeout(() => { const x = -3.5 + k * 3.2, y = 7 + (k % 2) * .9, col = [0xff6a5a, 0xffd25a, 0x7fd0ff][k]; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, v = 2.6 + (i % 2) * 1.3; this.una(x, y, Math.cos(a) * v, Math.sin(a) * v, 1.1, col, 1.5, 1); } }, k * 260); },
  confeti() { this.ct = 0; this.conf.visible = true; for (const p of this.cp) Object.assign(p, { x: (Math.random() - .5) * 13, y: 9.5 + Math.random() * 5, z: .5 + Math.random() * 3, v: 2.2 + Math.random() * 1.6, a: Math.random() * 6, b: Math.random() * 6, w: 2 + Math.random() * 5 }); },
  paso(dt) {
    for (const p of this.l) { if (!p.m.visible) continue; p.v -= dt; if (p.v <= 0) { p.m.visible = false; continue; } p.vy -= 5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.m.position.set(p.x, p.y, p.z); p.m.scale.setScalar(p.r * (.4 + .6 * p.v / p.t)); p.m.material.opacity = Math.min(1, p.v / p.t * 2); }
    if (!this.conf.visible) return; this.ct += dt; const o = this._o ||= new T.Object3D();
    this.cp.forEach((p, i) => { if (p.y > .06) { p.y -= p.v * dt; p.x += Math.sin(this.ct * 2 + p.a) * dt * .6; o.rotation.set(p.a + this.ct * p.w, p.b + this.ct * p.w * .7, p.a); } else { p.y = .05; o.rotation.set(-Math.PI / 2, 0, p.b); } o.position.set(p.x, p.y, p.z); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); });
    this.conf.instanceMatrix.needsUpdate = true;
  },
  limpia() { this.conf.visible = false; for (const p of this.l) p.m.visible = false; },
};

// ---------- Estado ----------
const Juego = { q: null, i: 0, dif: 0, modo: 'menu', cinta: [], t: 0, quieto: 0, arrastre: null, sel: null, vuelos: [], bandeja: null, puestas: null, hechas: new Set() };
// Progreso: "máquina-dificultad". Lo ganado en la primera versión cuenta como fácil
try {
  const v = JSON.parse(localStorage.getItem('maquina-loca-2') || 'null');
  if (v) { v.hechas.forEach(k => Juego.hechas.add(k)); Juego.dif = [0, 1, 2].includes(v.dif) ? v.dif : 0; }
  else for (const i of JSON.parse(localStorage.getItem('maquina-loca') || '[]')) Juego.hechas.add(i + '-0');
} catch { }
const guarda = () => { try { localStorage.setItem('maquina-loca-2', JSON.stringify({ dif: Juego.dif, hechas: [...Juego.hechas] })); } catch { } };
const aMano = () => Juego.dif > 0 || !!MAQUINAS[Juego.i].libre; // se pone en marcha con el botón

// ---------- Cámara: encuadra la máquina y la bandeja en cualquier pantalla ----------
const Cam = { y: 6, z: 23, ly: 3.4, bz: 4.2, bs: 1 };
function encuadra() {
  const w = innerWidth, h = innerHeight, A = w / h, tan = Math.tan(29 * Math.PI / 360), { R, C } = Taller;
  R.setPixelRatio(Calidad.pixeles()); R.setSize(w, h, false); C.aspect = A;
  const d = Math.max(13.3 / (2 * tan), 15 / (2 * tan * A)), alto = A < 1.05;
  Object.assign(Cam, alto ? { z: d, y: 6 + d * .2, ly: 2.7, bz: Math.min(11, 5.5 + (1.05 - A) * 10) } : { z: d, y: 8.6, ly: 3.2, bz: 5.3 });
  C.position.set(0, Cam.y, Cam.z); C.lookAt(0, Cam.ly, 0); C.updateProjectionMatrix(); C.updateMatrixWorld();
  if (Juego.q) { ponBandeja(); for (const p of Juego.q.piezas) if (!p.sitio && Juego.arrastre?.p !== p) enBandeja(p); ponGiros(); }
}
function ponBandeja() {
  const J = Juego; if (J.bandeja) Taller.S.remove(J.bandeja);
  const P = J.q.piezas, n = P.length, alto = innerWidth < innerHeight, g = J.bandeja = new T.Group(), ver = 2 * Math.tan(29 * Math.PI / 360) * innerWidth / innerHeight, hueco = alto ? 0 : aMano() ? 2.6 : 0;
  // Misma escala para piezas de la misma clase, para que se vea cuál es más larga
  const W = {}, H = {}, k = {}; for (const p of P) { W[p.clase] = Math.max(W[p.clase] || 0, p.caja[0]); H[p.clase] = Math.max(H[p.clase] || 0, p.caja[1]); } for (const c in W) k[c] = Math.min(1, 3.4 / W[c], 1.75 / H[c]);
  const an = p => Math.max(.75, p.caja[0] * k[p.clase]) + .5, total = P.reduce((t, p) => t + an(p), 0), filas = [[]]; let suma = 0;
  for (const p of P) { if (alto && n > 3 && filas.length === 1 && suma + an(p) / 2 > total / 2) { filas.push([]); } filas[filas.length - 1].push(p); suma += an(p); }
  const largo = Math.max(...filas.map(f => f.reduce((t, p) => t + an(p), 0))), sitio = Math.min(alto ? 99 : 19, ver * (Cam.z - Cam.bz - (filas.length - 1) * 2.7)) * .95 - .5 - hueco, e = Math.min(alto ? 1.5 : 1, sitio / largo), w = Math.max(4.5, largo * e + .4), d = filas.length * 2.7, x0 = -hueco / 2;
  caja(g, w, .16, d, M.nogal, 0, .1); for (const z of [-d / 2 + .05, d / 2 - .05]) caja(g, w, .36, .16, M.nogal, 0, .18, z); for (const x of [-w / 2, w / 2]) caja(g, .16, .36, d + .06, M.nogal, x, .18);
  g.position.set(x0, 0, Cam.bz + (filas.length - 1) * 1.35); Taller.S.add(g); g.visible = J.modo !== 'menu';
  filas.forEach((f, r) => { let x = x0 - f.reduce((t, p) => t + an(p), 0) * e / 2; for (const p of f) { const a = an(p) * e; p.k = Math.min(1, k[p.clase] * e); p.celda = a; p.casa = new T.Vector3(x + a / 2, .22 + p.caja[1] * p.k / 2, Cam.bz + r * 2.7); x += a; } });
}
function enBandeja(p) { p.o.position.copy(p.casa); p.o.rotation.z = 0; p.o.scale.setScalar(p.k); }

// ---------- Cargar máquinas ----------
function carga(i, puestas) {
  const J = Juego; J.q?.tira(); J.i = i; const d = MAQUINAS[i]; J.q = new Maquina(d, J.dif, puestas || []); J.q.alGanar = alGanar; J.cinta = []; J.quieto = 0; J.vuelos = []; J.arrastre = null; selecciona(null);
  const f = d.mundo === 2; Taller.sol.intensity = f ? 1.25 : 3.3; Taller.S.environmentIntensity = f ? .22 : .5; Taller.relleno.intensity = f ? .3 : .5; Taller.llama.intensity = 0;
  ponBandeja(); for (const p of J.q.piezas) if (!p.sitio) enBandeja(p); Sonido.agua(0);
}
function abre(i) { Chispas.limpia(); carga(i); modo('pieza'); $('menu').hidden = true; $('mandos').hidden = false; $('final').hidden = true; $('aviso').textContent = `Máquina ${i + 1}: ${MAQUINAS[i].nombre}. ${DIF[Juego.dif]}.`; }
function menu() { modo('menu'); Sonido.agua(0); selecciona(null); $('menu').hidden = false; $('mandos').hidden = true; $('final').hidden = true; $('mano').hidden = true; pintaMenu(); }
function modo(m) { const J = Juego; J.modo = m; J.t = 0; if (J.bandeja) J.bandeja.visible = m !== 'menu'; const b = $('marcha'), para = m === 'marcha' && !J.q?.ganada; b.hidden = !(m === 'pieza' || para) || !aMano(); b.classList.toggle('para', para); b.setAttribute('aria-label', para ? 'Parar' : 'Poner en marcha'); }

function alGanar() {
  Sonido.campana(); Sonido.premio(); Chispas.confeti(); Juego.hechas.add(Juego.i + '-' + Juego.dif); guarda(); $('marcha').hidden = true; $('aviso').textContent = '¡Funciona!';
  const i = Juego.i; setTimeout(() => { if (Juego.i === i && Juego.q.ganada && Juego.modo === 'marcha') { $('final').hidden = false; $('sigue').hidden = false; $('sigue').focus({ preventScroll: true }); } }, 1900);
}
function comprueba() {
  const J = Juego; if (J.vuelos.length) return; J.q.aplica(J.q.captura());
  if (!aMano() && J.q.huecos.every(h => h.pieza)) modo('espera');
}
// Se monta otra vez la máquina, ya con la física de cada pieza, y se suelta
function arranca() { const J = Juego; J.puestas = J.q.puestas; carga(J.i, J.puestas.map(p => p && { ...p })); modo('marcha'); acum = muestra = 0; J.q.arranca(); }
function botonMarcha() { const J = Juego; if (J.modo === 'pieza' && !J.arrastre && !J.vuelos.length) { Sonido.abre(); Sonido.encaja(); arranca(); } else if (J.modo === 'marcha' && !J.q.ganada) rebobina(true); }
const J_rb = { v: 2 };
function rebobina(parada) { modo('atras'); if (!parada) Sonido.casi(); else Juego.t = .5; Sonido.agua(0); J_rb.v = Math.max(2, Juego.cinta.length / 75); setTimeout(() => Sonido.rebobina(1.1), parada ? 0 : 350); $('aviso').textContent = parada ? '' : 'Casi. Prueba otra vez.'; }
function finRebobina() {
  const J = Juego, P = J.puestas, Q = J.q;
  if (aMano()) { carga(J.i, P); modo('pieza'); return; } // las piezas se quedan: toca averiguar cuál falla
  const malas = Q.piezas.filter(p => p.sitio && Q.huecos[p.sitio.h].buena !== p.id).map(p => [p.n, p.o.position.clone()]);
  carga(J.i, P.map((d, n) => (malas.some(m => m[0] === n) ? null : d))); modo('pieza');
  for (const [n, de] of malas) { const p = J.q.piezas[n]; p.o.position.copy(de); p.o.scale.setScalar(1); vuela(p, p.casa, p.k, 0, null); } if (!malas.length) comprueba();
}

// ---------- Dedo y ratón ----------
const rayo = new T.Raycaster(), plano = new T.Plane(new T.Vector3(0, 0, 1), -2), _v = new T.Vector3(), _n = new T.Vector2();
const enPantalla = (x, y, z) => { _v.set(x, y, z).project(Taller.C); return [(_v.x + 1) / 2 * innerWidth, (1 - _v.y) / 2 * innerHeight]; };
const unidad = z => { const a = enPantalla(0, 2, z), b = enPantalla(1, 2, z); return b[0] - a[0]; };
function enPlano(x, y, z = 2) { _n.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rayo.setFromCamera(_n, Taller.C); plano.constant = -z; return rayo.ray.intersectPlane(plano, new T.Vector3()); }
function vuela(p, a, k, rot, fin, dur = .28) { Juego.vuelos.push({ p, de: p.o.position.clone(), a: a.clone(), k0: p.o.scale.x, k, r0: p.o.rotation.z, rot, t: 0, dur, fin }); }
function huecoCerca(p, x, y) {
  let mejor = null, d0 = Math.max(48, unidad(0) * (p.caja[0] > 3 ? 2 : 1.3));
  for (const h of Juego.q.huecos) { if (h.pieza || !Juego.q.acepta(h, p)) continue; const [a, b] = enPantalla(h.x, h.y, 0), d = Math.hypot(a - x, b - y); if (d < d0) { d0 = d; mejor = h; } } return mejor;
}
function coloca(p, h) { h.pieza = p; h.sil.visible = false; vuela(p, new T.Vector3(h.x, h.y, 0), 1, 0, () => { Juego.q.situa(p, { h: h.i }); Sonido.encaja(); comprueba(); }); }
// Máquinas libres: la pieza se queda donde la sueltas, en una cuadrícula fina
const aCuadros = v => Math.round(v * 4) / 4;
function choca(p, x, y, a) {
  for (const { b, roza } of Juego.q.cuerpos) { if (roza || !b.isDynamic()) continue; const c = b.getPosition(), r = b.getFixtureList().getShape().getRadius?.() > .1 ? b.getFixtureList().getShape().getRadius() : .7, dx = c.x - x, dy = c.y - y, l = dx * Math.cos(a) + dy * Math.sin(a), t = -dx * Math.sin(a) + dy * Math.cos(a), R = p.radio || .8, H = p.clase === 'vela' || p.clase === 'ventilador' ? .7 : .2; if (Math.hypot(Math.max(0, Math.abs(l) - R), Math.max(0, Math.abs(t) - H)) < r) return true; } return false;
}
function sueltaLibre(p, x, y, a) {
  x = aCuadros(Math.max(-6.75, Math.min(6.75, x))); y = p.clase === 'vela' ? .9 : aCuadros(Math.max(.5, Math.min(8.75, y)));
  if (choca(p, x, y, a)) { Sonido.suelta(); vuela(p, p.casa, p.k, 0, null); return; }
  vuela(p, new T.Vector3(x, y, 0), 1, a, () => { Juego.q.situa(p, { x, y, a }); Sonido.encaja(); selecciona(p); comprueba(); }, .14);
}
function selecciona(p) { Juego.sel = p && p.gira ? p : null; ponGiros(); }
function ponGiros() { const p = Juego.sel, g = $('giros'); if (g.hidden = !p || Juego.modo !== 'pieza' || !!Juego.arrastre) return; const [x, y] = enPantalla(p.sitio.x, p.sitio.y, 0), ab = y + 88 < enPantalla(0, .5, Cam.bz - 1.4)[1] ? 58 : -62; g.style.left = Math.max(70, Math.min(innerWidth - 70, x)) + 'px'; g.style.top = y + ab + 'px'; }
function gira(s) { const p = Juego.sel; if (!p?.sitio || Juego.modo !== 'pieza') return; const a = p.sitio.a + s * Math.PI / 18; if (choca(p, p.sitio.x, p.sitio.y, a)) return Sonido.suelta(); p.sitio.a = a; p.o.rotation.z = a; Sonido.coge(); }
function bajoDedo(ex, ey) {
  const J = Juego, u0 = unidad(0), ub = unidad(Cam.bz); let m = null, d0 = 1;
  for (const p of J.q.piezas) {
    let d; if (p.sitio) { const [x, y] = enPantalla(p.sitio.x, p.sitio.y, 0), a = p.sitio.a || 0, dx = ex - x, dy = y - ey, l = dx * Math.cos(a) + dy * Math.sin(a), t = -dx * Math.sin(a) + dy * Math.cos(a); d = Math.hypot(l / Math.max(26, u0 * p.caja[0] / 2 + 8), t / Math.max(24, u0 * p.caja[1] / 2 + 6)); }
    else { const [x, y] = enPantalla(p.casa.x, p.casa.y, p.casa.z); d = Math.max(Math.abs(ex - x) / Math.max(22, ub * p.celda / 2), Math.abs(ey - y) / Math.max(36, ub * 1.35)); }
    if (d < d0) { d0 = d; m = p; }
  } return m;
}
function abajo(e) {
  Sonido.abre(); const J = Juego; if (J.modo !== 'pieza' || J.arrastre || e.button) return; J.quieto = 0; $('mano').hidden = true;
  const m = bajoDedo(e.clientX, e.clientY); if (!m || J.vuelos.some(v => v.p === m && v.fin)) return selecciona(null);
  J.vuelos = J.vuelos.filter(v => v.p !== m); J.arrastre = { p: m, id: e.pointerId, tacto: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, de: m.sitio && { ...m.sitio }, a: m.sitio?.a || 0, movida: !m.sitio }; try { $('lienzo').setPointerCapture(e.pointerId); } catch { }
  if (!m.sitio) { Sonido.coge(); mueve(e); } ponGiros(); document.body.classList.add('cogida');
}
function mueve(e) {
  const J = Juego, a = J.arrastre; if (!a || e.pointerId !== a.id) return;
  if (!a.movida) { if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 9) return; a.movida = true; J.q.quita(a.p); J.q.aplica(J.q.captura()); Sonido.coge(); }
  const x = e.clientX, y = e.clientY - (a.tacto ? 34 : 0), q = enPlano(x, y, .5); if (!q) return;
  if (MAQUINAS[J.i].libre) { const w = enPlano(x, y, 0); a.w = w.y > .15 ? w : null; a.meta = a.w ? q : enPlano(x, y, Cam.bz - .5); } else { a.meta = enPlano(x, y); a.h = huecoCerca(a.p, x, y); }
}
function arriba(e) {
  const a = Juego.arrastre; if (!a || e.pointerId !== a.id) return; Juego.arrastre = null; document.body.classList.remove('cogida'); for (const h of Juego.q.huecos) h.sil.scale.setScalar(1);
  if (!a.movida) { selecciona(a.p); return; } // un toque: aparecen las flechas de girar
  if (e.type !== 'pointercancel') { if (a.h) return coloca(a.p, a.h); if (a.w) return sueltaLibre(a.p, a.w.x, a.w.y, a.a); }
  Sonido.suelta(); selecciona(null); vuela(a.p, a.p.casa, a.p.k, 0, null);
}

// ---------- Bucle ----------
let antes = 0, acum = 0, muestra = 0;
function fotograma(ahora) {
  requestAnimationFrame(fotograma); const ms = ahora - antes; antes = ahora; if (document.hidden || Juego.modo === 'menu') return;
  if (Calidad.mide(ms)) encuadra();
  avanza(Math.min(.05, ms / 1000)); Taller.R.render(Taller.S, Taller.C);
}
function avanza(dt) {
  const J = Juego, q = J.q; J.t += dt; J.reloj = (J.reloj || 0) + dt; if (_mLlama) _mLlama.uniforms.t.value = J.reloj;
  for (const v of [...J.vuelos]) { v.t += dt / v.dur; const u = suave(v.t); v.p.o.position.lerpVectors(v.de, v.a, u); v.p.o.scale.setScalar(v.k0 + (v.k - v.k0) * u); v.p.o.rotation.z = v.r0 + (v.rot - v.r0) * u; if (v.t >= 1) { J.vuelos.splice(J.vuelos.indexOf(v), 1); v.fin?.(); } }
  const a = J.arrastre; if (a?.meta) { const o = a.p.o, f = 1 - Math.exp(-dt * 22), ir = a.h ? _v.set(a.h.x, a.h.y, 1.2).lerp(a.meta, .45) : _v.copy(a.meta); o.position.lerp(ir, f); const k = a.h || a.w ? 1 : MAQUINAS[J.i].libre ? a.p.k : .92; o.scale.setScalar(o.scale.x + (k - o.scale.x) * f); o.rotation.z += (a.a - o.rotation.z) * f; }
  for (const h of q.huecos) { if (h.pieza) continue; const im = a?.h === h; h.sil.userData.m.opacity = im ? 1 : .55 + .35 * Math.sin(J.reloj * 3.2); h.sil.scale.setScalar(im ? 1.06 : 1); }
  if (J.modo === 'espera' && J.t > .45) { arranca(); return; }
  if (J.modo === 'marcha') {
    acum += dt * q.ritmo; let n = 0; while (acum >= 1 && n < 14) { q.paso(); acum--; n++; } if (n === 14) acum = 0;
    const f = q.captura(); q.aplica(f); muestra += dt; if (muestra > 1 / 45 && !q.ganada) { J.cinta.push(f); muestra = 0; }
    if (q.agua) Sonido.agua(q.agua.flujo * .5);
    if (q.fallida) rebobina();
  } else if (J.modo === 'atras' && J.t > .5) {
    let k = Math.max(1, Math.round(J_rb.v * dt * 60)); while (k-- > 1) J.cinta.pop(); const f = J.cinta.pop(); if (f) q.aplica(f); if (!J.cinta.length) finRebobina();
  }
  // Luz de la vela
  let luz = null, velas = 0; for (const p of J.q.piezas) if (p.o.userData.luz) { if (p.sitio) velas++; if (!luz || p.sitio) luz = p.o; } const L = Taller.llama;
  if (luz) { const k = luz.scale.x; L.position.copy(luz.userData.luz).multiplyScalar(k).add(luz.position); L.intensity = (46 + 5 * Math.sin(J.reloj * 17) + 3 * Math.sin(J.reloj * 29)) * Math.min(1, k) * (1 + .3 * Math.max(0, velas - 1)); } else L.intensity = 0;
  Chispas.paso(dt);
  const C = Taller.C, am = calma ? 0 : J.modo === 'marcha' ? 1 : .45; Cam.am = (Cam.am || 0) + (am - (Cam.am || 0)) * dt; C.position.set(Math.sin(J.reloj * .3) * 1.1 * Cam.am, Cam.y + Math.sin(J.reloj * .23) * .25 * Cam.am, Cam.z); C.lookAt(0, Cam.ly, 0);
  for (const p of J.q.piezas) if (p.o.userData.aspas) p.o.userData.aspas.rotation.x += dt * (J.modo === 'marcha' && p.sitio ? 26 : p.sitio ? 3 : 0); for (const f of q.fijas || []) if (f.o.userData.aspas) f.o.userData.aspas.rotation.x += dt * (J.modo === 'marcha' ? 26 : 3);
  ayuda(dt);
}
// Una mano enseña el gesto si no toca nada
function ayuda(dt) {
  const J = Juego, m = $('mano'), libre = J.modo === 'pieza' && !J.arrastre && !J.vuelos.length; J.quieto = libre ? J.quieto + dt : 0;
  const libre1 = MAQUINAS[J.i].libre && !J.q.piezas.some(p => p.sitio);
  if (J.quieto < (J.i === 0 && !J.hechas.size ? 1.2 : 6) || J.dif && !libre1) { m.hidden = true; return; }
  const p = J.q.piezas.find(x => !x.sitio && x.sol), h = !p ? null : p.sol.i !== undefined ? J.q.huecos.find(x => !x.pieza && J.q.acepta(x, p)) : libre1 ? { x: 0, y: 4.5 } : null; if (!h) { m.hidden = true; return; }
  const u = (J.quieto % 2.6) / 2.6, k = suave(u / .7), [x0, y0] = enPantalla(p.casa.x, p.casa.y, p.casa.z), [x1, y1] = enPantalla(h.x, h.y, 0);
  m.hidden = false; m.style.transform = `translate(${x0 + (x1 - x0) * k}px,${y0 + (y1 - y0) * k}px)`; m.style.opacity = u > .85 ? (1 - u) / .15 : Math.min(1, u * 8);
}

// ---------- Menú y botones ----------
const DIF = ['Fácil', 'Medio', 'Difícil'];
function pintaMenu() {
  const J = Juego; document.querySelectorAll('.foto').forEach((b, i) => { const ok = [0, 1, 2].map(d => J.hechas.has(i + '-' + d)); b.lastElementChild.innerHTML = ok.map(x => `<i class="${x ? 'si' : ''}"></i>`).join(''); b.setAttribute('aria-label', `Máquina ${i + 1}: ${MAQUINAS[i].nombre}. Conseguida en: ${DIF.filter((_, d) => ok[d]).join(', ') || 'ninguna dificultad'}`); });
  document.querySelectorAll('#dif button').forEach((b, d) => b.setAttribute('aria-pressed', String(d === J.dif)));
}
function inicia() {
  document.querySelectorAll('.foto').forEach((b, i) => { b.append(document.createElement('span')); b.onclick = () => { Sonido.abre(); Sonido.encaja(); abre(i); }; });
  document.querySelectorAll('#dif button').forEach((b, d) => (b.onclick = () => { Sonido.abre(); Sonido.coge(); Juego.dif = d; guarda(); pintaMenu(); }));
  $('casa').onclick = menu; $('casa2').onclick = menu; $('marcha').onclick = botonMarcha; $('gizq').onclick = () => gira(1); $('gder').onclick = () => gira(-1);
  $('otra').onclick = () => abre(Juego.i); $('repite').onclick = () => abre(Juego.i);
  $('sigue').onclick = () => { const J = Juego; if (J.i + 1 < MAQUINAS.length) return abre(J.i + 1); if (J.dif < 2) { J.dif++; guarda(); } menu(); };
  $('sonido').onclick = () => { Sonido.abre(); Sonido.calla(!Sonido.mudo); $('sonido').classList.toggle('mudo', Sonido.mudo); $('sonido').setAttribute('aria-pressed', String(Sonido.mudo)); };
  const L = $('lienzo'); L.addEventListener('pointerdown', abajo); L.addEventListener('pointermove', mueve); L.addEventListener('pointerup', arriba); L.addEventListener('pointercancel', arriba);
  // Con teclado: 1 a 9 colocan cada pieza, flechas la giran, Espacio pone en marcha y Escape vuelve al menú
  addEventListener('keydown', e => {
    const J = Juego; if (J.modo === 'menu') return; if (e.key === 'Escape') return menu(); if (e.key === ' ' && aMano() && e.target.tagName !== 'BUTTON') { e.preventDefault(); return botonMarcha(); }
    if (J.modo !== 'pieza' || J.arrastre) return; if (e.key === 'ArrowLeft') return gira(1); if (e.key === 'ArrowRight') return gira(-1);
    const p = J.q.piezas[+e.key - 1]; if (!p || p.sitio) return; const h = J.q.huecos.find(x => !x.pieza && J.q.acepta(x, p)); if (h) { Sonido.abre(); coloca(p, h); }
  });
  let r; addEventListener('resize', () => { clearTimeout(r); r = setTimeout(encuadra, 60); }); document.addEventListener('visibilitychange', () => { if (document.hidden) Sonido.agua(0); });
  try { creaTaller($('lienzo')); } catch (e) { $('carga').textContent = 'Este aparato no puede mostrar gráficos 3D.'; return; }
  Chispas.crea(); encuadra(); menu(); $('carga').hidden = true; if (!window.GRABA) requestAnimationFrame(fotograma);
  window.listo = true;
}
inicia();
