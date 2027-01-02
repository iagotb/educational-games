'use strict';
// La máquina loca: las quince máquinas.
// Medidas: la mesa está en y = 0 y la pared mide unas 14 unidades de ancho por 9 de alto.
// Dificultad (q.dif): 0 fácil, 1 media, 2 difícil. Cada parte() dice desde qué dificultad falta.

// ---------- Piezas que se pueden coger ----------
// forma() la dibuja centrada; pon(q, x, y, a) crea su física; caja es su tamaño en la bandeja; gira si se puede girar
const giro = (ang, hazla) => { const g = new T.Group(), o = hazla(); o.rotation.z = ang; g.add(o); return g; };
const cajaDe = (L, a, h = .6) => [Math.abs(L * Math.cos(a)) + .2, Math.abs(L * Math.sin(a)) + h];
const Pieza = {
  rampa: (id, L, ang, color, op = {}) => ({ id, clase: 'rampa', forma: () => giro(ang, () => { const g = Forma.rampa(L, M.pintura(color)); if (op.tope) caja(g, .22, 1.1, 1.1, M.nogal, .9, .6); return g; }), caja: cajaDe(L, ang, op.tope ? 1.4 : .6), sil: [L, .5, ang],
    pon(q, x, y, a = 0) { const t = ang + a; q.fijo(x, y, L / 2, .11, t); if (q.agua) q.agua.solido(x, y, L / 2, .11, t); if (op.tope) q.fijo(x + Math.cos(t) * .9 - Math.sin(t) * .6, y + Math.sin(t) * .9 + Math.cos(t) * .6, .11, .55, t); } }),
  tabla: (L = 3.4, color = ROJO) => ({ ...Pieza.rampa('tabla' + L, L, 0, color), gira: true, radio: L / 2 }),
  poste: (h = 1.5) => ({ id: 'poste', clase: 'poste', forma: () => { const g = new T.Group(); caja(g, .22, h, 1.1, M.nogal, 0, 0); return g; }, caja: [1, h], sil: [.45, h + .15, 0], pon(q, x, y) { q.fijo(x, y, .11, h / 2, 0, { restitution: .15 }); } }),
  ficha: (h, color) => ({ id: 'ficha', clase: 'ficha', forma: () => { const g = new T.Group(); caja(g, .26, h, .9, M.pintura(color), 0, 0, 0, .05); return g; }, caja: [.9, h], sil: [.5, h + .15, 0], r: .62,
    pon(q, x, y, a, o) { const b = q.w.createDynamicBody({ position: V(x, y) }); b.createFixture(new Box(.13, h / 2), { density: .6, friction: .35 }); q.cuerpo(b, o); } }),
  canal: (L, a, roto = 0) => ({ id: roto ? 'roto' : 'canal', clase: 'canal', forma: () => giro(a, () => roto ? Forma.canalRoto(L, roto) : Forma.canal(L)), caja: cajaDe(L, a, .7), sil: [L, .6, a],
    pon(q, x, y, e = 0) { const t = a + e, c = Math.cos(t), s = Math.sin(t), pon = (d, l) => { q.fijo(x + c * d, y + s * d, l / 2, .09, t); q.agua?.solido(x + c * d, y + s * d, l / 2, .09, t); }; if (roto) { const l = (L - roto) / 2, d = (roto + l) / 2; pon(-d, l); pon(d, l); } else pon(0, L); } }),
  canalLibre: (L = 3.2) => ({ ...Pieza.canal(L, 0), gira: true, radio: L / 2 }),
  corcho: (k = 1) => ({ id: k === 1 ? 'corcho' : 'corchito', clase: 'corcho', forma: () => { const g = new T.Group(), c = Forma.corcho(); c.scale.setScalar(k); g.add(c); return g; }, caja: [.9, .8], sil: [.95, .75, 0], r: .55, pon(q, x, y) { q.agua?.solido(x - .05, y, .1, .32 * (k === 1 ? 1 : .35)); } }),
  vela: (enc = true) => ({ id: enc ? 'vela' : 'apagada', clase: 'vela', forma: () => Forma.vela(enc), caja: [1.4, 2.4], sil: [1.15, 1.8, 0], r: .95, radio: .9 }),
  hielo: () => ({ id: 'hielo', clase: 'vela', forma: Forma.hielo, caja: [1.3, 2.4], sil: [1.15, 1.8, 0], r: .95 }),
  polea: () => ({ id: 'polea', clase: 'polea', forma: Forma.polea, caja: [1.1, .9], sil: [.8, .8, 0], r: .55 }),
  cubo: () => ({ id: 'cubo', clase: 'cubo', forma: () => { const g = new T.Group(), c = Forma.cubo(); c.position.y = -.75; c.scale.setScalar(1.12); g.add(c); return g; }, caja: [2, 1.6], sil: [2.1, 1.7, 0],
    pon(q, x, y) { const b = q.w.createBody({ position: V(x, y - .75) }); b.createFixture(new Box(.7, .1, V(0, -.05), 0), { friction: .8 }); b.createFixture(new Box(.05, .7, V(-.84, .76), .19), { friction: .2 }); b.createFixture(new Box(.05, .7, V(.84, .76), -.19), { friction: .2 }); } }),
  cuna: () => ({ id: 'cuna', clase: 'cuna', forma: () => { const g = new T.Group(), f = malla(g, new T.CylinderGeometry(.02, .75, 1.1, 4), M.pintura(AZUL)); f.rotation.y = Math.PI / 4; return g; }, caja: [1.2, 1.1], sil: [1.2, 1.2, 0], r: .7 }),
  mecha: (id, pts) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    return { id, clase: 'mecha', centro: [cx, cy], forma: () => { const g = new T.Group(); creaCuerda(g, 30, .065, M.mecha)(pts.map(p => [p[0] - cx, p[1] - cy])); return g; }, caja: [w + .3, h + .4], sil: [w + .3, h + .6, 0] }; },
  punta: () => ({ id: 'punta', clase: 'punta', forma: () => { const g = new T.Group(); torno(g, [[.345, -.38], [.24, .03], [.08, .33], [0, .38]], M.pintura(ROJO)); return g; }, caja: [1, .8], sil: [.95, .95, 0], r: .55 }),
  trampolin: () => ({ id: 'trampolin', clase: 'trampolin', gira: true, radio: .95, forma: () => { const g = new T.Group(); caja(g, 1.9, .16, 1.1, M.goma(VERDE), 0, .12, 0, .08); caja(g, 1.9, .1, 1.1, M.nogal, 0, -.28); for (const x of [-.65, 0, .65]) for (let i = 0; i < 4; i++) { const r = malla(g, new T.TorusGeometry(.13, .025, 6, 20), M.acero, x, -.19 + i * .075); r.rotation.x = Math.PI / 2; } return g; }, caja: [1.9, .8], sil: [1.9, .6, 0],
    pon(q, x, y, a = 0) { const c = Math.cos(a), s = Math.sin(a); q.fijo(x - s * .12, y + c * .12, .95, .08, a, { restitution: .98, friction: .2 }); q.fijo(x + s * .25, y - c * .25, .9, .07, a); } }),
  ventilador: () => ({ id: 'ventilador', clase: 'ventilador', gira: true, radio: .8, forma: () => { const g = new T.Group(), a = malla(g, new T.TorusGeometry(.72, .07, 10, 40), M.pintura(NARANJA), .1, 0); a.rotation.y = Math.PI / 2; malla(g, new T.CylinderGeometry(.2, .26, .5, 20), M.pintura(NARANJA), -.2, 0).rotation.z = -Math.PI / 2; const h = new T.Group(); h.position.x = .1; for (let i = 0; i < 4; i++) { const e = new T.Group(); e.rotation.x = i * Math.PI / 2; const p = caja(e, .05, .56, .3, M.pintura(0xe9e1d0), 0, .36, 0, .02); p.rotation.y = .5; h.add(e); } g.add(h); g.userData.aspas = h;
      const f = new T.Mesh(new T.BoxGeometry(1, .06, .02), M.viento); f.scale.x = .9; f.position.set(1.5, 0, .3); g.add(f); const k = new T.Mesh(new T.ConeGeometry(.16, .32, 3), M.viento); k.rotation.z = -Math.PI / 2; k.position.set(2.05, 0, .3); g.add(k); g.userData.flecha = [f, k]; return g; }, caja: [1.6, 1.6], sil: [1.6, 1.6, 0],
    pon(q, x, y, a = 0) { q.vientos.push({ x, y, c: Math.cos(a), s: Math.sin(a) }); q.fijo(x, y, .2, .45, a); } }),
};

class Maquina {
  constructor(def, dif = 0, puestas = []) {
    this.def = def; this.dif = dif; this.g = new T.Group(); Taller.S.add(this.g);
    this.w = new World({ gravity: V(0, -9.8) });
    this.suelo = this.w.createBody(); this.suelo.createFixture(new Edge(V(-30, 0), V(30, 0)), { friction: .5 });
    this.cuerpos = []; this.s = { rt: -1 }; this.pasos = []; this.dibujos = []; this.huecos = []; this.piezas = []; this.sitios = {}; this.final = []; this.vientos = [];
    this.agua = null; this.t = 0; this.ganada = false; this.enMarcha = false; this.timbre = null; this.quieta = 0;
    this.dt = def.dt || 1 / 60; this.ritmo = def.ritmo || 120; this.porPiezas = [];
    def.monta(this);
    // El orden en la bandeja se baraja siempre igual para cada máquina y dificultad
    let r = def.nombre.length * 7 + dif * 13 + 5; const L = this.porPiezas; if (dif || def.libre) for (let i = L.length - 1; i > 0; i--) { r = (r * 16807 + 11) % 2147483647; const j = r % (i + 1); [L[i], L[j]] = [L[j], L[i]]; }
    L.forEach((e, n) => { const o = e.forma(); this.g.add(o); this.piezas.push({ ...e, n, o, sitio: null }); });
    this.w.on('begin-contact', c => {
      const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody();
      if (this.enMarcha && this.timbre && (a === this.timbre && b.isDynamic() || b === this.timbre && a.isDynamic())) this.gana();
    });
    this.w.on('post-solve', (c, imp) => { if (this.enMarcha && !this.muda) { const f = Math.max(...imp.normalImpulses); if (f > .5) Sonido.golpe(f * .05); } });
    puestas.forEach((d, n) => { if (d) { const p = this.piezas[n]; this.situa(p, d); p.pon?.(this, d.x, d.y, d.a || 0, p.o); } });
    for (const f of this.final) f();
    if (this.vientos.length) this.pasos.push(() => this.sopla());
    if (this.agua) for (let i = 0; i < 90; i++) this.agua.paso(1 / 120);
    this.aplica(this.captura());
  }
  // --- construcción ---
  cuerpo(b, o) { this.cuerpos.push({ b, o }); return b; }
  fijo(x, y, hw, hh, a = 0, op = {}) { const b = this.w.createBody({ position: V(x, y), angle: a }); b.createFixture(new Box(hw, hh), { friction: .6, ...op }); return b; }
  rampa(x1, y1, x2, y2, mat = M.haya) {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), g = Forma.rampa(L, mat);
    g.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); g.rotation.z = a; this.g.add(g); this.fijo((x1 + x2) / 2, (y1 + y2) / 2, L / 2, .11, a);
  }
  poste(x, y, h) { caja(this.g, .22, h, 1.1, M.nogal, x, y); this.fijo(x, y, .11, h / 2, 0, { restitution: .15 }); }
  bola(x, y, r, mat, op = {}) {
    const k = window.TIEMBLA || 0, b = this.w.createDynamicBody({ position: V(x + (Math.random() - .5) * k, y + Math.random() * k * .5), bullet: true });
    b.createFixture(new Circle(r), { density: 5, friction: .6, restitution: .12, ...op }); return this.cuerpo(b, malla(this.g, new T.SphereGeometry(r, 40, 28), mat));
  }
  ficha(x, base, color, h = 1.7) {
    const b = this.w.createDynamicBody({ position: V(x + (Math.random() - .5) * (window.TIEMBLA || 0), base + h / 2) }); b.createFixture(new Box(.13, h / 2), { density: .6, friction: .35 });
    return this.cuerpo(b, caja(this.g, .26, h, .9, M.pintura(color), x, base + h / 2, 0, .05));
  }
  // Campana de mesa: suena cuando algo la toca de verdad
  campanaMesa(x, y, s, base = y) {
    if (base > 0 && !this.sinBase) { caja(this.g, 1.55 * s, base, 1.5, M.nogal, x, base / 2); this.fijo(x, base / 2, .775 * s, base / 2); }
    const g = Forma.campana(s); g.position.set(x, y, 0); this.g.add(g); this.campana = g;
    const b = this.timbre = this.w.createBody({ position: V(x, y) }); b.createFixture(new Polygon([V(-.74 * s, 0), V(.74 * s, 0), V(.45 * s, .8 * s), V(.15 * s, 1.25 * s), V(-.15 * s, 1.25 * s), V(-.45 * s, .8 * s)]), { friction: .3 });
  }
  // Campana colgada del techo o de la pared: (x, y) es la boca
  campanaColgada(x, y, s, z = 0, cuerda = true) {
    const g = Forma.campana(s); g.children.forEach(o => (o.position.y -= 1.3 * s)); g.position.set(x, y + 1.3 * s, z); this.g.add(g); this.campana = g;
    if (cuerda) creaCuerda(this.g, 1, .035)([[x, y + 1.3 * s, z], [x, 30, z]]);
    else { const e = malla(this.g, new T.CylinderGeometry(.08, .08, 1.3 + z, 14), M.laton, x, y + 1.38 * s, (z - 1.3) / 2); e.rotation.x = Math.PI / 2; }
  }
  // Una parte de la máquina: montada de fábrica, o un hueco y una pieza suelta a partir de cierta dificultad
  parte(desde, e, x, y, { nombre, redonda } = {}) {
    if (this.dif < desde) { const o = e.forma(); o.position.set(x, y, 0); this.g.add(o); e.pon?.(this, x, y, 0, o); if (nombre) this.sitios[nombre] = true; return o; }
    const marca = redonda || this.dif > 0, r = e.r || (this.dif === 2 ? .85 : 1.05), [w, h, a] = e.sil;
    const q = marca ? { x, y, w: r * 2, h: r * 2, redonda: true } : { x, y, w, h, a };
    Object.assign(q, { clase: e.clase, buena: e.id, pieza: null, i: this.huecos.length }); q.sil = creaSilueta(this.g, q); this.huecos.push(q); if (nombre) this.sitios[nombre] = q; this.porPiezas.push({ ...e, sol: q }); return null;
  }
  sobra(desde, e) { if (this.dif >= desde) this.porPiezas.push(e); }
  hay(nombre) { const h = this.sitios[nombre]; return h === true || !!h && h.pieza?.id === h.buena; }
  // En las máquinas libres no hay huecos: cada pieza va donde quieras
  suelta(desde, e, x, y, grados = 0) { const a = grados * Math.PI / 180; if (this.dif < desde) { const o = e.forma(); o.position.set(x, y, 0); o.rotation.z = a; this.g.add(o); e.pon?.(this, x, y, a, o); (this.fijas ||= []).push({ id: e.id, x, y, o }); return o; } this.porPiezas.push({ ...e, sol: { x, y, a } }); return null; }
  // Dónde hay piezas de un tipo, fijas o puestas por el jugador
  donde(id) { return [...(this.fijas || []).filter(f => f.id === id), ...this.piezas.filter(p => p.id === id && p.sitio).map(p => p.sitio)]; }
  acepta(h, p) { return h.clase === p.clase || this.dif === 2 && h.clase !== 'ficha' && p.clase !== 'ficha'; }
  situa(p, d) { this.quita(p); p.sitio = d; if (d.h !== undefined) { const h = this.huecos[d.h]; h.pieza = p; h.sil.visible = false; d.x = h.x; d.y = h.y; } p.o.position.set(d.x, d.y, 0); p.o.rotation.z = d.a || 0; p.o.scale.setScalar(1); }
  quita(p) { if (p.sitio?.h !== undefined) { const h = this.huecos[p.sitio.h]; h.pieza = null; h.sil.visible = true; } p.sitio = null; }
  get puestas() { return this.piezas.map(p => p.sitio && { ...p.sitio }); }
  get solucion() { return this.piezas.map(p => !p.sol ? null : p.sol.i !== undefined ? { h: p.sol.i, x: p.sol.x, y: p.sol.y } : { ...p.sol }); }
  sopla() {
    for (const { b } of this.cuerpos) { if (!b.isDynamic() || !b.isActive()) continue; const p = b.getPosition(), u = b.getLinearVelocity();
      for (const v of this.vientos) { const dx = p.x - v.x, dy = p.y - v.y, l = dx * v.c + dy * v.s, t = -dx * v.s + dy * v.c; if (l < 0 || l > 5.4 || Math.abs(t) > 1) continue; const w = 7.5 * (1 - l / 7) - (u.x * v.c + u.y * v.s), e = -t * .5 - (-u.x * v.s + u.y * v.c) * .25; b.applyForceToCenter(V((v.c * w - v.s * e) * .4, (v.s * w + v.c * e) * .4), true); } }
  }
  // Urna de cristal. huecoDer: [y, alto] deja un agujero en la pared derecha
  urna(x0, y0, x1, y1, { puertaDer = 0, tapon = null } = {}) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0, A = this.agua, S = (x, y, hx, hy) => { A.solido(x, y, hx, hy); this.fijo(x, y, hx, hy, 0, { friction: .1 }); };
    S(x0 - .1, cy, .1, h / 2); S(cx, y0 - .1, w / 2 + .2, .1);
    if (puertaDer) S(x1 + .1, (y0 + puertaDer + y1) / 2, .1, (h - puertaDer) / 2);
    else if (tapon) { const a = tapon[0] - tapon[1] / 2, b = tapon[0] + tapon[1] / 2; S(x1 + .1, (y0 + a) / 2, .1, (a - y0) / 2); S(x1 + .1, (b + y1) / 2, .1, (y1 - b) / 2); }
    else S(x1 + .1, cy, .1, h / 2);
    const v = (a, b, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), M.cristal); m.position.set(x, y, z); m.renderOrder = 5; this.g.add(m); };
    v(w + .12, h, .05, cx, cy, .66); v(.06, h, 1.3, x0 - .03, cy, 0); v(.06, h, 1.3, x1 + .03, cy, 0);
    for (const [a, b, c, x, y, z] of [[w + .24, .09, .12, cx, y1, .66], [w + .24, .09, .12, cx, y1, -.66], [.1, .09, 1.3, x0 - .06, y1, 0], [.1, .09, 1.3, x1 + .06, y1, 0], [.1, h, .1, x0 - .06, cy, .66], [.1, h, .1, x1 + .06, cy, .66]]) caja(this.g, a, b, c, M.laton, x, y, z, .03);
    caja(this.g, w + .5, .16, 1.6, M.nogal, cx, y0 - .1);
  }
  // Depósito alto con compuerta, común a las tres máquinas de agua
  deposito(x0, x1, y0) {
    this.agua = new Agua(this.g, { x0, y0, x1, y1: y0 + 2.35 }); this.urna(x0, y0, x1, y0 + 2.7, { puertaDer: .75 });
    for (const x of [x0 + .4, x1 - .4]) caja(this.g, .3, y0 - .2, 1, M.nogal, x, (y0 - .2) / 2, -.5);
    const c = this.agua.solido(x1 + .1, y0 + .36, .1, .4), m = caja(this.g, .16, .95, 1.25, M.pintura(ROJO), x1 + .05, y0 + .4); malla(m, new T.SphereGeometry(.16, 20, 14), M.laton, 0, .62);
    this.s.puerta = 0; this.pasos.push(dt => { this.s.puerta = Math.min(1, this.s.puerta + dt * 2); c.y = y0 + .36 + suave(this.s.puerta) * .95; });
    this.dibujos.push(s => (m.position.y = y0 + .4 + suave(s.puerta) * .95));
  }
  // Patito que flota: la altura del agua lo empuja hacia arriba
  pato(x, xMeta, x0, x1, y0, y1) {
    const b = this.w.createDynamicBody({ position: V(x, y0 + .37), angularDamping: 2.5, linearDamping: .3 }); b.createFixture(new Box(.62, .36), { density: .2, friction: .1 }); b.createFixture(new Circle(V(.3, .6), .36), { density: .05, friction: .1 });
    this.cuerpo(b, null); const o = Forma.pato(); this.g.add(o); this.cuerpos[this.cuerpos.length - 1].o = o;
    this.agua.solidos.push({ x: 0, y: 0, a: 0, hx: .66, hy: .42, cuerpo: b });
    this.pasos.push(() => {
      const p = b.getPosition(), v = b.getLinearVelocity(), m = b.getMass(), sub = Math.max(0, Math.min(.95, this.agua.nivel(x0, x1, y0, y1, p.x, .7) - .12 - (p.y - .42))); if (!sub) return;
      b.applyForceToCenter(V(-v.x * m * 3 + (xMeta - p.x) * m * 3, sub / .42 * m * 9.8 - v.y * m * 5), true); b.applyTorque(-b.getAngle() * 1.2 - b.getAngularVelocity() * .12 + Math.sin(this.t * 3.1) * .05, true);
    }); return b;
  }
  // Dónde se ve ahora un cuerpo, también mientras se rebobina
  ver(b) { return this.cuerpos.find(c => c.b === b).o.position; }
  // --- marcha ---
  arranca() { this.enMarcha = true; this.t = 0; }
  paso() {
    const dt = this.dt; this.t += dt;
    for (const f of this.pasos) f(dt);
    if (this.agua) this.agua.paso(dt);
    this.w.step(dt, 8, 4);
    if (this.s.rt >= 0) this.s.rt += dt;
    // Si ya no se mueve nada, no hace falta esperar más
    if (this.def.sueno) { let viva = this.t < 1.5; for (const { b } of this.cuerpos) { const p = b.getPosition(); if (b.isDynamic() && b.isActive() && b.isAwake() && Math.abs(p.x) < 9 && p.y > -2) { const v = b.getLinearVelocity(); if (v.lengthSquared() > .004) { viva = true; break; } } } this.quieta = viva ? 0 : this.quieta + dt; }
  }
  gana() { if (this.ganada) return; this.ganada = true; this.s.rt = 0; if (!this.muda) this.alGanar?.(); }
  get fallida() { return !this.ganada && (this.t > this.def.max || this.quieta > 1.1); }
  captura() {
    const c = new Float32Array(this.cuerpos.length * 3); this.cuerpos.forEach(({ b }, i) => { const p = b.getPosition(); c[i * 3] = p.x; c[i * 3 + 1] = p.y; c[i * 3 + 2] = b.getAngle(); });
    return { c, s: { ...this.s }, a: this.agua && [this.agua.px.slice(), this.agua.py.slice()] };
  }
  aplica(f) {
    this.cuerpos.forEach(({ o }, i) => { o.position.set(f.c[i * 3], f.c[i * 3 + 1], o.position.z); o.rotation.z = f.c[i * 3 + 2]; });
    for (const d of this.dibujos) d(f.s);
    if (this.campana) this.campana.rotation.z = f.s.rt < 0 ? 0 : -Math.sin(f.s.rt * 17) * .22 * Math.exp(-f.s.rt * 1.1);
    if (this.agua) { const A = this.agua, px = A.px, py = A.py; [A.px, A.py] = f.a; A.dibuja(); A.px = px; A.py = py; }
  }
  tira() { Taller.S.remove(this.g); this.g.traverse(o => { if (o.isMesh && o.geometry !== Forma._geoLlama) o.geometry.dispose(); }); }
}


const MAQUINAS = [
  // ===== GRAVEDAD =====
  { mundo: 0, max: 16, sueno: true, nombre: 'Rampas y fichas',
    monta(q) {
      q.rampa(-6.6, 7.55, -.6, 6.5); q.poste(-6.75, 8.1, 1.2); salida(q, -6.05, 8.1, .42, -5.56); q.campanaMesa(6.1, .45, 1.25);
      q.parte(0, entre('roja', -3, 4, 3.4, 5.1, ROJO), .2, 4.55); q.parte(1, entre('haya', -6.3, 3, -1.6, 1.55, NARANJA), -3.95, 2.275);
      q.parte(2, Pieza.poste(), 3.6, 5.75); q.parte(2, Pieza.poste(), -6.5, 3.65);
      [ROJO, NARANJA, VERDE, AZUL, MORADO, ROJO].forEach((c, i) => q.parte(i === 2 ? 1 : i === 4 ? 2 : 9, Pieza.ficha(1.7, c), .3 + i * .85, .85));
      // Un tejadillo y una valla: la bola solo llega a las fichas por el camino bueno
      tejado(q, -.15, 5.1, 2.55); tablon(q, 5.04, 4.9, .06, 2.3); caja(q.g, .16, .95, 1.1, M.nogal, -.75, .475); q.fijo(-.75, .475, .08, .475);
      q.sobra(1, entre('corta', 0, 0, 2.4, .3, MORADO)); q.sobra(2, entre('otra', 0, 1.1, 6.4, 0, AZUL));
    } },
  { mundo: 0, max: 15, sueno: true, nombre: 'El molinete',
    monta(q) {
      q.rampa(.9, 6.75, 6.4, 7.7); q.poste(6.6, 8.2, 1.2); salida(q, 5.95, 8.15, .42, 5.45);
      const cx = -.9, cy = 1.62, b = q.w.createDynamicBody({ position: V(cx, cy), angularDamping: .35 }); for (const a of [0, Math.PI / 2]) b.createFixture(new Box(1.0, .05, V(0, 0), a), { density: .12, friction: .2 });
      q.w.createJoint(new RevoluteJoint({}, q.suelo, b, V(cx, cy))); const g = new T.Group(); for (let i = 0; i < 4; i++) { const h = new T.Group(); h.rotation.z = i * Math.PI / 2; caja(h, .8, .1, .9, M.pintura([ROJO, NARANJA, VERDE, AZUL][i]), .6, 0); g.add(h); } const e = malla(g, new T.CylinderGeometry(.14, .14, 2.6, 18), M.laton, 0, 0, -.6); e.rotation.x = Math.PI / 2; q.g.add(g); q.cuerpo(b, g);
      q.campanaMesa(-5.6, 0, 1.35, 0); tejado(q, -6.95, -2.5, 2.5); const a = Math.atan2(.95, 6), L = 6.08;
      q.parte(0, Pieza.rampa('baja', L, -a, ROJO), -.55, 4.85, { redonda: true }); q.parte(1, entre('lenta', 1.5, 2.45, 5.9, 3.35, VERDE), 3.7, 2.9);
      q.parte(1, Pieza.poste(1.6), -3.75, 5.95); q.parte(2, Pieza.poste(1.6), 6.1, 4.0);
      q.sobra(0, Pieza.rampa('sube', L, a, AZUL)); q.sobra(0, Pieza.rampa('tope', L, -a, NARANJA, { tope: true }));
    } },
  { mundo: 0, max: 20, sueno: true, nombre: 'La gran carrera',
    monta(q) {
      q.rampa(-6.6, 8.25, -2.1, 7.45); q.poste(-6.75, 8.75, 1.1); salida(q, -6.1, 8.8, .38, -5.66);
      caja(q.g, 6.8, .22, 1.2, M.nogal, -.5, 2.3); q.fijo(-.5, 2.3, 3.4, .11); for (const x of [-3.2, 2.3]) caja(q.g, .26, 2.2, .9, M.nogal, x, 1.1, -.15);
      q.bola(2.45, 2.96, .55, M.goma(ROJO), { density: .2, friction: .15, restitution: .35 }); caja(q.g, .08, .1, .9, M.laton, 2.02, 2.44, 0, .03); q.fijo(2.02, 2.42, .04, .04); q.campanaMesa(5.5, 0, 1.3);
      q.parte(0, entre('roja', -2.7, 5.275, 2.6, 6.225, ROJO), -.05, 5.75); q.parte(1, entre('haya', -6.5, 4.55, -3.9, 3.75, NARANJA), -5.2, 4.15);
      q.parte(2, Pieza.poste(1.5), 2.75, 6.75); q.parte(2, Pieza.poste(1.5), -6.7, 5.2);
      [[-1.7, ROJO, 2], [-1, NARANJA, 9], [-.3, VERDE, 0], [.4, AZUL, 9], [1.1, MORADO, 1]].forEach(([x, c, d]) => q.parte(d, Pieza.ficha(1.45, c), x, 3.135));
      tejado(q, -1.95, 3.4, 4.45); tablon(q, 3.34, 6.5, .06, 2.0); q.sobra(1, entre('otra', 0, 1, 5.3, 0, AZUL)); q.sobra(2, entre('corta', 0, 0, 2.2, .7, MORADO));
    } },
  // ===== AGUA =====
  { mundo: 1, max: 15, dt: 1 / 120, ritmo: 150, nombre: 'El patito',
    monta(q) {
      const t = q.dif > 0; q.deposito(-6.6, -3.2, 5.6); q.urna(1.3, .35, 4.7, 3.75, t ? { tapon: [1, .62] } : {}); q.campanaColgada(3.98, 3.4, .85, -.35);
      const b = q.pato(3.3, 3.15, 1.3, 4.7, .35, 3.7); q.pasos.push(() => { if (b.getPosition().y > 1.9) q.gana(); });
      canales(q, -.72, 4.86, 5, -.24); if (t) { aro(q, 4.77); q.parte(1, Pieza.corcho(), 4.85, 1); } q.sobra(1, Pieza.corcho(.6)); q.sobra(1, Pieza.canal(5 / (q.dif + 1), -.24, .7));
    } },
  { mundo: 1, max: 13, dt: 1 / 120, ritmo: 150, nombre: 'La noria',
    monta(q) {
      q.deposito(-6.8, -3.4, 5.6); q.urna(-.2, .35, 6.2, 1.95);
      const X = 2.95, Y = 3.0, R = 1.4, n = 10, g = Forma.noria(R, n); g.position.set(X, Y, 0); q.g.add(g); q.s.giro = 0; q.vg = 0;
      for (const s of [-1, 1]) { const p = caja(q.g, .16, 2.9, .16, M.nogal, X + s * .7, 1.4, -.9); p.rotation.z = s * .5; }
      const palas = []; for (let i = 0; i < n; i++) palas.push(Object.assign(q.agua.solido(0, 0, R * .26, .06), { cuenta: true, toca: 0 }));
      const sube = () => q.hay('p1') && q.hay('p2'), altura = gi => sube() ? Math.min(6.35, 2.6 - gi * .44) : 2.6;
      q.pasos.push(dt => {
        let n2 = 0; for (const p of palas) if (p.y > Y - .2) n2 += p.toca; q.vg += (-3.4 * Math.min(1, n2 / 7) - q.vg) * dt * (n2 ? 2.2 : .5); if (altura(q.s.giro) >= 6.3) q.vg *= .9;
        q.s.giro += q.vg * dt; palas.forEach((p, i) => { const a = q.s.giro + i * Math.PI * 2 / n; p.x = X + Math.cos(a) * R * .74; p.y = Y + Math.sin(a) * R * .74; p.a = a; });
        if (altura(q.s.giro) > 6.05) q.gana();
      });
      q.parte(1, Pieza.polea(), 5.35, 8.3, { nombre: 'p1' }); q.parte(2, Pieza.polea(), 3, 8.3, { nombre: 'p2' }); caja(q.g, 3.6, .3, .6, M.nogal, 4.2, 8.8, -.7);
      const c = creaCuerda(q.g, 5, .045), disco = new T.Group(); malla(disco, new T.SphereGeometry(.48, 36, 24), M.pintura(ROJO)); malla(disco, new T.TorusGeometry(.14, .04, 8, 24), M.laton, 0, .56); q.g.add(disco);
      q.campanaColgada(6.3, 6.25, .75, -.1, false);
      q.dibujos.push(s => { g.rotation.z = s.giro; const y = altura(s.giro); disco.position.set(5.69, y, -.4); disco.rotation.z = Math.sin(s.giro * 2) * .08 * sube(); c(sube() ? [[X + .15, Y, -.85], [2.66, 8.3, 0], [3, 8.64, 0], [5.35, 8.64, 0], [5.69, 8.3, 0], [5.69, y + .6, -.4]] : []); });
      canales(q, -.95, 4.86, 5, -.24, true); const L = 5 / (q.dif + 1); if (!q.dif) q.sobra(0, { ...Pieza.canal(1.5, 0), id: 'corto' }); q.sobra(0, Pieza.canal(L, -.24, q.dif ? .7 : 1.5)); q.sobra(2, Pieza.canal(L, .24, 0.001));
    } },
  { mundo: 1, max: 15, dt: 1 / 120, ritmo: 160, nombre: 'El tapón',
    monta(q) {
      q.deposito(-7, -3.6, 5.7); q.urna(.2, .35, 3.4, 3.75, { tapon: [1, .62] }); aro(q, 3.47);
      const b = q.pato(2, 2.0, .2, 3.4, .35, 3.7); q.s.varilla = 0;
      const va = new T.Group(); malla(va, new T.CylinderGeometry(.05, .05, 3.1, 14), M.laton, 0, 1.55); malla(va, new T.CylinderGeometry(.42, .42, .1, 32), M.pintura(AZUL)); caja(va, .14, .9, 1, M.pintura(ROJO), 0, 3.3); q.g.add(va); va.position.x = 2.75;
      const guia = malla(q.g, new T.TorusGeometry(.12, .04, 8, 24), M.laton, 2.75, 4.35); guia.rotation.x = Math.PI / 2; caja(q.g, .1, .1, 1.2, M.laton, 2.75, 4.35, -.7, .03);
      const tope = q.fijo(2.75, 5.95, .07, .5); q.rampa(.9, 5.75, 2.9, 5.3); q.parte(1, entre('sigue', 2.9, 5.3, 4.9, 4.85, NARANJA), 3.9, 5.075); q.poste(.75, 6.25, 1.2);
      q.bola(2.2, 5.95, .42, M.acero); q.campanaMesa(6.0, .5, 1.2); q.parte(2, Pieza.poste(2.6), 7.0, 3.7);
      q.pasos.push(() => { const o = b.getPosition(), y = o.y + Math.cos(b.getAngle()) * .98; q.s.varilla = Math.max(q.s.varilla, Math.min(.95, y - 2.72)); if (q.s.varilla > .25 && tope.isActive()) { tope.setActive(false); for (const c of q.cuerpos) c.b.setAwake(true); } });
      q.dibujos.push(s => (va.position.y = 2.72 + s.varilla + (s.varilla > .25 ? .55 * suave((s.varilla - .25) * 4) : 0)));
      canales(q, -1.45, 4.9, 4.4, -.26, false, q.dif ? 2 : 1); q.parte(0, Pieza.corcho(), 3.55, 1); q.sobra(1, Pieza.corcho(.6)); q.sobra(2, Pieza.canal(2.2, -.26, .8));
    } },
  // ===== FUEGO =====
  { mundo: 2, max: 9, dt: 1 / 120, ritmo: 170, nombre: 'La vela y la pelota',
    monta(q) {
      const PX = 2.6, WY = 5.9; caja(q.g, 10.6, .45, .9, M.nogal, 1.2, 8.35, -.3); q.parte(2, Pieza.polea(), -3.4, 7.75, { nombre: 'p1' }); q.parte(1, Pieza.polea(), 5, 7.75, { nombre: 'p2' });
      malla(q.g, new T.TorusGeometry(.17, .055, 10, 26), M.laton, -3.74, .45); caja(q.g, .9, .3, .9, M.nogal, -3.74, .15);
      const c = creaCuerda(q.g, 6), resto = creaCuerda(q.g, 1), atada = () => q.hay('p1') && q.hay('p2');
      const wb = q.w.createDynamicBody({ position: V(5.34, WY), active: false, angularDamping: 3 }); wb.createFixture(new Box(.62, .45), { density: 9, friction: .7, restitution: .02 }); const pesa = Forma.pesa(); q.g.add(pesa); q.cuerpo(wb, pesa);
      const sb = q.w.createDynamicBody({ position: V(PX, 1.2), angle: .33 }); sb.createFixture(new Box(3.3, .11), { density: .8, friction: .8 }); for (const x of [-3.25, -2.45]) sb.createFixture(new Box(.05, .12, V(x, .2), 0), { density: .1 });
      const tabla = new T.Group(); caja(tabla, 6.6, .22, 1.1, M.haya, 0, 0); const an = malla(tabla, new T.TorusGeometry(.36, .07, 12, 36), M.laton, -2.85, .17); an.rotation.x = Math.PI / 2; q.g.add(tabla); q.cuerpo(sb, tabla);
      q.parte(2, Pieza.cuna(), PX, .55, { nombre: 'cuna' }); q.final.push(() => { if (q.hay('cuna')) q.w.createJoint(new RevoluteJoint({ enableLimit: true, lowerAngle: -.33, upperAngle: .33 }, q.w.createBody(), sb, V(PX, 1.2))); });
      const pel = q.bola(PX - 2.85 * Math.cos(.33) - .47 * Math.sin(.33), 1.2 - 2.85 * Math.sin(.33) + .47 * Math.cos(.33) + .01, .36, M.goma(ROJO), { density: .9, friction: .9, restitution: .1 });
      const KX = 2.3, KY = 3.25; q.parte(1, Pieza.cubo(), KX, KY + .75, { nombre: 'cubo' }); caja(q.g, 2.4, .2, 1.3, M.nogal, KX, KY - .1, -.1); q.fijo(KX, KY - .1, 1.2, .1); q.campanaColgada(4.05, 4.2, .6, -.2, false); q.s.quema = 0; q.s.corte = 0;
      const br = malla(q.g, new T.SphereGeometry(.1, 14, 10), new T.MeshBasicMaterial({ color: 0xff6a1a }), -3.74, 2.05); br.castShadow = false;
      q.pasos.push(dt => {
        const s = q.s; if (s.quema < 1 && q.hay('vela') && atada()) { if (s.quema === 0 && !q.muda) Sonido.chispa(); s.quema = Math.min(1, s.quema + dt / 1.9); if (s.quema >= 1) { s.corte = 1; wb.setActive(true); wb.setAwake(true); if (!q.muda) { Sonido.chispa(); Chispas.lanza(-3.74, 2.05, 24); } } }
        const p = pel.getPosition(); if (q.hay('cubo') && Math.abs(p.x - KX) < .75 && p.y > KY && p.y < KY + .85 && pel.getLinearVelocity().y <= .5 && s.corte) q.gana();
      });
      q.dibujos.push(s => {
        br.visible = s.quema > .02 && !s.corte; br.scale.setScalar(.6 + s.quema * .9); const P = pesa.position, arriba = [P.x - Math.sin(pesa.rotation.z) * .7, P.y + Math.cos(pesa.rotation.z) * .7];
        if (!atada()) { c([[5.34, 8.2], arriba]); return resto([]); }
        const fin = s.corte ? 2.05 + (WY - P.y) : .55, pts = fin < 7.75 ? [[-3.74, fin], [-3.74, 7.75], [-3.4, 8.09], [5, 8.09]] : [[Math.min(5, -3.4 + fin - 7.75), 8.09], [5, 8.09]]; c([...pts, [5.34, 7.75], arriba]); resto(s.corte ? [[-3.74, .55], [-3.74, 1.95]] : []);
      });
      q.parte(0, Pieza.vela(), -4, .9, { nombre: 'vela' }); q.sobra(1, Pieza.vela(false)); q.sobra(1, Pieza.hielo());
    } },
  { mundo: 2, max: 9, dt: 1 / 60, ritmo: 66, nombre: 'El globo',
    monta(q) {
      const g = Forma.globo(), X = -.6, K = [1, 1.2, 1.35][q.dif], W = [1.15, 1.75, 2.35][q.dif]; g.scale.setScalar(K); q.g.add(g); Object.assign(q.s, { calor: 0, y: 3.1, v: 0, t: 0 });
      for (const s of [-1, 1]) { caja(q.g, .22, 3.1, .3, M.nogal, X + s * W, 1.55, -.25); caja(q.g, W - .33, .14, .3, M.nogal, X + s * (W + .33) / 2, 3.04, -.25); }
      const BX = 3.6; caja(q.g, 1.9, .9, 1.3, M.pintura(AZUL), BX, .45); caja(q.g, 1.5, .1, .9, M.negro, BX, .88); const c = creaCuerda(q.g, 1, .035), ban = [], tri = new T.ExtrudeGeometry(new T.Shape([[-.3, 0], [.3, 0], [0, -.62]].map(p => new T.Vector2(...p))), { depth: .03, bevelEnabled: false });
      for (let i = 0; i < 8; i++) ban.push(malla(q.g, tri, M.pintura([ROJO, NARANJA, VERDE, AZUL, MORADO][i % 5])));
      const TOPE = 8.05 - 2.45 * K; q.campanaColgada(X + .55 * K, 8.05, .8, -.1); const n = q.dif + 1;
      q.pasos.push(dt => { const s = q.s, hay = q.huecos.reduce((t, h) => t + (h.pieza?.id === 'vela' ? 1 : h.pieza?.id === 'hielo' ? -1 : 0), 0) / n; s.t += dt; s.calor += (Math.max(0, hay) - s.calor) * dt * .8; s.v += ((s.calor > .72 ? (s.calor - .72) * 5 : (s.calor - .72) * 3) - s.v * .8) * dt; s.y += s.v * dt; if (s.y < 3.1) { s.y = 3.1; s.v = 0; } if (s.y > TOPE) { s.y = TOPE; s.v *= -.25; q.gana(); } });
      q.dibujos.push(s => {
        const d = s.y - 3.1, x = X + Math.sin(s.t * 1.3) * .12 * Math.min(1, d); g.position.set(x, s.y, 0); g.rotation.z = Math.sin(s.t * 1.7) * .05 * Math.min(1, d * 2) + Math.sin(s.t * 23) * .006 * s.calor * (d < .05 ? 1 : 0); g.userData.tela.emissiveIntensity = s.calor * .55;
        const ax = x + .3, ay = s.y + .05, bx = BX, by = .9, L = Math.hypot(bx - ax, by - ay); c([[ax, ay], [bx, by]]);
        ban.forEach((b, i) => { const u = (.45 + i * .62) / L; b.visible = u < .97; b.position.set(ax + (bx - ax) * u, ay + (by - ay) * u, .02); b.rotation.z = Math.sin(s.t * 4 + i) * .12 * Math.min(1, d); });
      });
      for (const x of [[0], [-.75, .75], [-1.45, 0, 1.45]][q.dif]) q.parte(0, Pieza.vela(), X + x, .9, { redonda: true }); q.sobra(0, Pieza.hielo()); q.sobra(0, Pieza.vela(false)); q.sobra(2, Pieza.vela(false));
    } },
  { mundo: 2, max: 13, dt: 1 / 60, ritmo: 72, nombre: 'El cohete',
    monta(q) {
      M.mecha ||= new T.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 1 }); M.ceniza ||= new T.MeshStandardMaterial({ color: 0x2a2420, roughness: 1 });
      const TR = [[[-4.95, 2.1], [-4.75, 3.2], [-4.1, 4.1], [-3.3, 4.5]], curva(-3.3, 4.5, .5, 4.5), [[.5, 4.5], [1.5, 4.3], [2.1, 3.5], [2.3, 2.5], [2.9, 1.7], [3.9, 1.35], [4.6, 1.3]]], cam = [...TR[0], ...TR[1].slice(1), ...TR[2].slice(1)], corte = [0, TR[0].length - 1, TR[0].length + TR[1].length - 2, cam.length - 1];
      const acu = [0]; for (let i = 1; i < cam.length; i++) acu.push(acu[i - 1] + Math.hypot(cam[i][0] - cam[i - 1][0], cam[i][1] - cam[i - 1][1])); const LT = acu[acu.length - 1];
      for (const [x, y] of [[-4.1, 4.1], [1.5, 4.3], [2.3, 2.5], [-3.3, 4.5], [.5, 4.5]]) { const c = malla(q.g, new T.CylinderGeometry(.08, .08, 1.3, 12), M.laton, x, y, -.65); c.rotation.x = Math.PI / 2; }
      const obj = TR.map((t, i) => { const e = Pieza.mecha('mecha' + i, t), o = q.parte([2, 0, 1][i], e, ...e.centro, { nombre: 'm' + i }); return o; }), c1 = creaCuerda(q.g, cam.length, .066, M.mecha), c2 = creaCuerda(q.g, cam.length, .03, M.ceniza);
      const llega = () => { if (!q.hay('vela')) return 0; for (let i = 0; i < 3; i++) if (!q.hay('m' + i)) return acu[corte[i]]; return LT; };
      const roc = Forma.cohete(true), RX = 4.75; q.g.add(roc); caja(q.g, 2.6, .5, 1.5, M.nogal, RX, .25); for (const s of [-1, 1]) caja(q.g, .14, .9, .14, M.hierro, RX + s * .55, .9, 0, .03); malla(q.g, new T.TorusGeometry(.55, .05, 8, 36), M.hierro, RX, 1.35).rotation.x = Math.PI / 2;
      const punta = q.parte(2, Pieza.punta(), RX, 3.22, { nombre: 'punta' });
      q.campanaColgada(RX + .95, 7.0, .9, -.5, false); Object.assign(q.s, { m: 0, y: 1.3, v: 0, f: 0, e: 0, tuerto: 0 });
      const ch = new T.Sprite(matHalo()); ch.scale.set(1.6, 1.6, 1); q.g.add(ch); const pu = malla(q.g, new T.SphereGeometry(.09, 12, 8), new T.MeshBasicMaterial({ color: 0xffe6a0 })); pu.castShadow = false;
      const fuego = new T.Mesh(Forma._geoLlama ||= new T.PlaneGeometry(.95, 1.35).translate(0, .52, 0), matLlama()); q.g.add(fuego); const en = d => { let i = 1; while (i < acu.length - 1 && acu[i] < d) i++; const u = (d - acu[i - 1]) / (acu[i] - acu[i - 1]); return [cam[i - 1][0] + (cam[i][0] - cam[i - 1][0]) * u, cam[i - 1][1] + (cam[i][1] - cam[i - 1][1]) * u, i]; };
      q.pasos.push(dt => {
        const s = q.s, hasta = llega(); if (s.m < LT) { if (s.m >= hasta) { q.quieta += dt * .8; return; } if (s.m === 0 && !q.muda) Sonido.chispa(); s.m = Math.min(hasta, s.m + dt * 2.5); if (!q.muda) { const p = en(s.m); Chispas.lanza(p[0], p[1], 1); } if (s.m >= LT && !q.muda) Sonido.cohete(); return; }
        const bien = q.hay('punta'); s.f = Math.min(1, s.f + dt * 2.5); if (s.f > .8) s.v += dt * 7; if (!bien) s.tuerto += s.v * dt * .35; s.y += s.v * dt * Math.cos(Math.min(2.6, s.tuerto)); if (!q.muda && s.y < 12 && s.y > 1) Chispas.lanza(RX - s.tuerto * 1.6, s.y, 3, true); if (bien && s.y > 5.1) q.gana(); if (!bien && s.tuerto > 3) q.quieta = 2;
        if (s.y > 12 && !s.e) { s.e = 1; if (!q.muda) { Sonido.estalla(); Chispas.fuegos(); } } if (s.y > 30) { s.y = 30; s.v = 0; }
      });
      const pz = i => q.sitios['m' + i] === true ? obj[i] : q.hay('m' + i) ? q.sitios['m' + i].pieza.o : null, pp = () => q.sitios.punta === true ? punta : q.hay('punta') ? q.sitios.punta.pieza.o : null;
      q.dibujos.push(s => {
        const p = en(Math.max(.001, s.m)), arde = s.m > 0; ch.visible = pu.visible = arde && s.m < LT; ch.position.set(p[0], p[1], .3); pu.position.set(p[0], p[1], .05);
        let fin = 0; for (let i = 0; i < 3; i++) { const o = pz(i); if (!o) break; fin = i + 1; } for (let i = 0; i < 3; i++) { const o = pz(i); if (o) o.visible = !arde || i >= fin; }
        c1(arde && p[2] <= corte[fin] && s.m < LT ? [[p[0], p[1]], ...cam.slice(p[2], corte[fin] + 1)] : []); c2(arde ? [...cam.slice(0, p[2]), [p[0], p[1]]] : []);
        const gi = Math.min(2.6, s.tuerto), x = RX + Math.sin(s.y * 9) * .015 * s.f - s.tuerto * 1.6; roc.position.set(x, s.y, 0); roc.rotation.set(0, s.y * .8, gi, 'ZYX'); const o = pp(); if (o && s.f > 0) o.position.set(x, s.y + 1.92, 0); else if (o) o.position.set(RX, 3.22, 0);
        fuego.visible = s.f > 0; fuego.position.set(x, s.y + .05, .05); fuego.rotation.z = Math.PI + gi; fuego.scale.setScalar(1.3 + s.f);
      });
      q.parte(0, Pieza.vela(), -5.2, .9, { nombre: 'vela' }); q.sobra(1, Pieza.vela(false)); q.sobra(2, Pieza.mecha('corta', [[0, 0], [.6, .5], [1.2, .1], [1.9, .6]]));
    } },
  // ===== INVENTA: cada pieza donde quieras y como quieras =====
  { mundo: 3, libre: true, max: 22, sueno: true, nombre: 'De ida y vuelta',
    monta(q) {
      q.rampa(-6.7, 8.35, -4.9, 8.0); q.poste(-6.85, 8.8, 1); salida(q, -6.3, 8.75, .36, -5.8); balda(q, -6.9, 2.3, 4.9); bloque(q, -1.6, 5.4, 1, .78); q.poste(6.95, 3.4, 6.6);
      caja(q.g, .26, 1.6, 1.2, M.nogal, -2.2, .8); q.fijo(-2.2, .8, .13, .8); q.campanaMesa(-5.4, 0, 1.3);
      q.suelta(1, Pieza.tabla(3.4, ROJO), -2.75, 6.5, -10); q.suelta(0, Pieza.tabla(3.4, NARANJA), 4.75, 3.5, 20); q.suelta(0, Pieza.tabla(3.4, AZUL), 1.5, 2.5, 10); q.suelta(2, Pieza.tabla(2.2, VERDE), -1, 2, 10); q.suelta(2, Pieza.tabla(2.2, MORADO), .75, 5.5, -10);
    } },
  { mundo: 3, libre: true, max: 18, sueno: true, nombre: 'A botes',
    monta(q) {
      q.rampa(-6.7, 7.95, -4.9, 7.6); q.poste(-6.85, 8.4, 1); salida(q, -6.3, 8.35, .36, -5.8, M.goma(ROJO), { density: 1, restitution: .5 }); for (const [x, h] of [[-2.9, 3], [.7, 3.4]]) { caja(q.g, .26, h, 1.2, M.nogal, x, h / 2); q.fijo(x, h / 2, .13, h / 2); }
      cuboMeta(q, 5.2, 2.6);
      q.suelta(1, Pieza.trampolin(), -5.5, 2.75, -10); q.suelta(0, Pieza.trampolin(), -3.5, 3.25, 0); q.suelta(0, Pieza.trampolin(), 2.25, 1.75, 0); q.suelta(2, Pieza.tabla(2.2, AZUL), -1.25, 5.5, 70);
    } },
  { mundo: 3, libre: true, max: 20, sueno: true, nombre: 'Viento en popa',
    monta(q) {
      const b = q.bola(-6, 1.05, .5, M.playa(), { density: .12, friction: .4, restitution: .4 }); caja(q.g, 1.6, .5, 1.3, M.nogal, -6, .25); q.fijo(-6, .25, .8, .25); for (const x of [-6.7, -5.3]) { caja(q.g, .12, .16, 1.2, M.laton, x, .56, 0, .03); q.fijo(x, .56, .06, .08); }
      caja(q.g, .26, 4.2, 1.2, M.nogal, -2, 2.1); q.fijo(-2, 2.1, .13, 2.1); caja(q.g, .26, 4, 1.2, M.nogal, 2, 7); q.fijo(2, 7, .13, 2); q.poste(6.95, 5.6, 4); balda(q, 4.6, 6.9, 5); q.campanaMesa(5.95, 5.1, 1, 0);
      q.suelta(0, Pieza.ventilador(), -5.5, .5, 90); q.suelta(1, Pieza.ventilador(), -6, 6, 20); q.suelta(0, Pieza.ventilador(), 3, 2.75, 60); q.suelta(1, Pieza.ventilador(), 2.75, 8.25, 10); q.suelta(2, Pieza.tabla(3.4, AZUL), .5, 3.25, -10);
    } },
  { mundo: 3, libre: true, max: 16, dt: 1 / 120, ritmo: 160, nombre: 'El acueducto',
    monta(q) {
      q.deposito(-6.9, -3.5, 5.6); q.urna(3.6, .35, 6.6, 3.1); q.campanaColgada(6.05, 3.1, .8, -.35); const b = q.pato(5, 5, 3.6, 6.6, .35, 3.05); q.pasos.push(() => { if (b.getPosition().y > 1.75) q.gana(); });
      caja(q.g, .5, 4.3, 1.3, M.nogal, .3, 2.15); q.fijo(.3, 2.15, .25, 2.15); q.agua.solido(.3, 2.15, .25, 2.15);
      q.suelta(1, Pieza.canalLibre(1.8), -2.5, 5.25, -10); q.suelta(0, Pieza.canalLibre(1.8), -.75, 5, -10); q.suelta(0, Pieza.canalLibre(1.8), 1, 4.75, -10); q.suelta(1, Pieza.canalLibre(1.8), 2.75, 4.5, -10); q.sobra(2, { ...Pieza.canal(1.8, 0, .7), gira: true, radio: .9 });
    } },
  { mundo: 3, libre: true, max: 18, dt: 1 / 120, ritmo: 165, nombre: 'Agua de vuelta',
    monta(q) {
      q.deposito(-6.9, -3.5, 5.6); q.urna(-2.6, .35, .6, 3.2); q.campanaColgada(-2.1, 3.1, .8, -.35, false); const b = q.pato(-1, -1.2, -2.6, .6, .35, 3.15); q.pasos.push(() => { if (b.getPosition().y > 1.75) q.gana(); });
      caja(q.g, 4.4, .2, 1.3, M.nogal, -.9, 4.3); q.fijo(-.9, 4.3, 2.2, .1); q.agua.solido(-.9, 4.3, 2.2, .1);
      q.suelta(2, Pieza.canalLibre(1.8), -2.5, 5.25, -10); q.suelta(1, Pieza.canalLibre(1.8), -.75, 5, -10); q.suelta(1, Pieza.canalLibre(1.8), 1, 4.75, -10); q.suelta(0, Pieza.canalLibre(1.8), 3, 4.5, 90); q.suelta(0, Pieza.canalLibre(1.8), 2.5, 3.5, 10); q.suelta(0, Pieza.canalLibre(1.8), .5, 3, 20);
    } },
  { mundo: 3, libre: true, max: 20, sueno: true, nombre: 'La cadena',
    monta(q) {
      M.mecha ||= new T.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 1 }); caja(q.g, 5.4, .35, .8, M.nogal, -4.2, 8.75, -.3); for (const x of [-6, -2.6]) { const o = Forma.polea(); o.position.set(x, 8.2, 0); q.g.add(o); }
      const RX = -2.26, b = q.bola(-6.34, 6.6, .42, M.acero, { restitution: .2 }); b.setActive(false); caja(q.g, .9, .3, .9, M.nogal, RX, .15); malla(q.g, new T.TorusGeometry(.17, .055, 10, 26), M.laton, RX, .45);
      const c = creaCuerda(q.g, 6), resto = creaCuerda(q.g, 1); q.s.quema = 0; q.s.corte = 0; const br = malla(q.g, new T.SphereGeometry(.1, 14, 10), new T.MeshBasicMaterial({ color: 0xff6a1a }), RX, 2.05); br.castShadow = false;
      q.pasos.push(dt => { const s = q.s, cerca = q.donde('vela').some(v => Math.abs(v.x - RX) < .8); if (cerca && !s.corte) { if (!s.quema && !q.muda) Sonido.chispa(); s.quema += dt / 1.6; q.quieta = 0; if (s.quema >= 1) { s.corte = 1; b.setActive(true); b.setAwake(true); if (!q.muda) { Sonido.chispa(); Chispas.lanza(RX, 2.05, 24); } } } if (s.corte && s.corte < 9) s.corte += dt * 9; });
      q.dibujos.push(s => { br.visible = s.quema > .02 && !s.corte; br.scale.setScalar(.6 + Math.min(1, s.quema) * .9); const f = s.corte ? 1.95 + s.corte : .5; c(s.corte ? (f < 8.2 ? [[RX, f], [RX, 8.2], [-2.6, 8.54], [-6, 8.54]] : []) : [[RX, .5], [RX, 8.2], [-2.6, 8.54], [-6, 8.54], [-6.34, 8.2], [-6.34, 7]]); resto(s.corte ? [[RX, .5], [RX, 1.95]] : []); });
      caja(q.g, .26, 3.6, 1.2, M.nogal, 1.4, 1.8); q.fijo(1.4, 1.8, .13, 1.8); q.campanaMesa(5.7, 1.2, 1.25); q.poste(-6.95, 5.2, 2.4);
      q.suelta(0, Pieza.vela(), -2.75, .9, 0); q.suelta(1, Pieza.tabla(3.4, ROJO), -5, 5.5, -10); q.suelta(0, Pieza.tabla(3.4, NARANJA), 0, .75, -30); q.suelta(0, Pieza.trampolin(), -.75, 2, -30); q.suelta(2, Pieza.tabla(2.2, AZUL), 5.5, 2.5, 20); q.sobra(1, Pieza.vela(false)); q.sobra(2, Pieza.hielo());
    } },
];
function curva(x0, y0, x1, y1) { const r = []; for (let i = 0; i <= 24; i++) { const u = i / 24; r.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI * 4) * .48 * Math.sin(u * Math.PI)]); } return r; }
// Bola de acero con una trampilla azul que se levanta al empezar
function salida(q, x, y, r, tx, mat = M.acero, op = {}) {
  const b = q.bola(x, y, r, mat, op), tope = q.fijo(tx, y, .06, .6), m = caja(q.g, .12, .75, .9, M.pintura(AZUL), tx, y - .2); q.s.trampa = 0;
  q.pasos.push(dt => { q.s.trampa = Math.min(1, q.s.trampa + dt * 2.5); if (q.s.trampa > .4 && tope.isActive()) { tope.setActive(false); b.setAwake(true); b.setLinearVelocity(V(Math.sign(tx - x) * .9, 0)); } });
  q.dibujos.push(s => (m.position.y = y - .2 + suave(s.trampa) * 1.0));
  return b;
}
// Rampa que va de un punto a otro; la pieza guarda su inclinación
function entre(id, x1, y1, x2, y2, color) { return Pieza.rampa(id, Math.hypot(x2 - x1, y2 - y1), Math.atan2(y2 - y1, x2 - x1), color); }
// Canal partido en tantos trozos como pida la dificultad
function canales(q, x, y, L, a, redonda = false, n = q.dif + 1) { const l = L / n; for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * l; q.parte(0, Pieza.canal(l, a), x + Math.cos(a) * d, y + Math.sin(a) * d, { redonda }); } }
function aro(q, x) { malla(q.g, new T.TorusGeometry(.34, .06, 12, 36), M.laton, x, 1.0).rotation.y = Math.PI / 2; }
const tablon = (q, x, y, hx, hy) => { caja(q.g, hx * 2, hy * 2, 1.2, M.nogal, x, y); q.fijo(x, y, hx, hy); };
const balda = (q, x0, x1, y) => tablon(q, (x0 + x1) / 2, y, (x1 - x0) / 2, .1);
const bloque = (q, x, y, w, h) => tablon(q, x, y, w / 2, h / 2);
const tejado = (q, x0, x1, y) => { balda(q, x0, x1, y); for (const x of [x0 + .06, x1 - .06]) tablon(q, x, y + .4, .06, .32); };
// Cubo que hace sonar su campana cuando la pelota cae dentro
function cuboMeta(q, x, y) { const o = Pieza.cubo().forma(); o.position.set(x, y + .75, 0); q.g.add(o); Pieza.cubo().pon(q, x, y + .75); balda(q, x - 1.2, x + 1.2, y - .1); q.campanaColgada(x + 1.65, y + 1.1, .6, -.2, false); q.pasos.push(() => { for (const { b } of q.cuerpos) { const p = b.getPosition(); if (b.isDynamic() && Math.abs(p.x - x) < .75 && p.y > y && p.y < y + .85) q.gana(); } }); }
