'use strict';
// La máquina loca: poleas, cadenas, varias pelotas y saltos.
// Regla común: cada pelota de color va a su cubo del mismo color. Las de acero solo ayudan.

// ---------- Mecanismos ----------
// Una meta con su bombilla. Cuando están todas encendidas, la máquina ha funcionado
function meta(q, x, y) {
  const n = (q.metas ||= []).length, k = 'luz' + n, m = new T.MeshStandardMaterial({ color: 0x6b6455, roughness: .25, emissive: 0xffc040, emissiveIntensity: 0 });
  caja(q.g, .16, .3, .16, M.laton, x, y - .25, -.45, .03); malla(q.g, new T.SphereGeometry(.2, 20, 14), m, x, y, -.45); q.s[k] = 0; q.metas.push(k);
  q.dibujos.push(s => { m.emissiveIntensity = s[k] * 2.4; m.color.setHex(s[k] ? 0xffe9b0 : 0x6b6455); });
  return () => { if (q.s[k]) return; q.s[k] = 1; if (!q.muda) Sonido.encaja(); if (q.metas.every(j => q.s[j])) q.gana(); };
}
// Cubo pintado: solo cuenta la pelota de su color
function cuboColor(q, x, y, color, b) {
  const o = Pieza.cubo().forma(); o.position.set(x, y + .75, 0); q.g.add(o); const f = malla(q.g, new T.CylinderGeometry(.935, .82, .5, 48, 1, true), M.pintura(color), x, y + .87); f.scale.setScalar(1.06); f.material.side = T.DoubleSide;
  Pieza.cubo().pon(q, x, y + .75); if (y > .3) balda(q, x - 1.05, x + 1.05, y - .1); const ok = meta(q, x + 1.25, y + 1.2);
  const B = [].concat(b); q.pasos.push(() => { if (B.every(b => { const p = b.getPosition(); return Math.abs(p.x - x) < .8 && p.y > y && p.y < y + 1.1; })) ok(); });
}
// Varias bolas en fila; cada trampilla se abre en su segundo
function salidas(q, x, y, r, dir, tiempos, mats, op = {}) {
  const L = [], g = r * 2 + .14; tiempos.forEach((t, i) => {
    const bx = x - dir * i * g, by = y + i * g * .19, k = 'tr' + i, tx = bx + dir * (r + .07), b = q.bola(bx, by, r, mats[i], op), tope = q.fijo(tx, by, .035, .5), m = caja(q.g, .08, .7, .9, M.pintura(AZUL), tx, by - .1); q.s[k] = 0; L.push(b);
    q.pasos.push(dt => { if (q.t < t) q.quieta = 0; else q.s[k] = Math.min(1, q.s[k] + dt * 2.5); if (q.s[k] > .4 && tope.isActive()) { tope.setActive(false); b.setAwake(true); b.setLinearVelocity(V(dir * .9, 0)); } });
    q.dibujos.push(s => (m.position.y = by - .1 + suave(s[k]) * 1.05));
  }); return L;
}
// Dos cargas colgadas de la misma cuerda: lo que baja una lo sube la otra
function poleas(q, A, B, techo = 8.3) {
  const pon = (c) => { const b = q.w.createDynamicBody({ position: V(c.x, c.y), linearDamping: .9, fixedRotation: true }); c.fisica(b); q.cuerpo(b, c.forma()); q.g.add(q.cuerpos[q.cuerpos.length - 1].o); q.cuerpos[q.cuerpos.length - 1].roza = c.roza;
    q.w.createJoint(new PrismaticJoint({ enableLimit: true, lowerTranslation: c.min - c.y, upperTranslation: c.max - c.y }, q.suelo, b, V(c.x, c.y), V(0, 1))); return b; };
  const a = pon(A), b = pon(B); q.w.createJoint(new PulleyJoint({}, a, b, V(A.x, techo), V(B.x, techo), V(A.x, A.y + A.asa), V(B.x, B.y + B.asa), 1));
  const d = Math.sign(B.x - A.x), pa = A.x + d * .34, pb = B.x - d * .34; for (const x of [pa, pb]) { const p = Forma.polea(); p.position.set(x, techo, 0); q.g.add(p); }
  caja(q.g, Math.abs(B.x - A.x) + 1.2, .3, .7, M.nogal, (A.x + B.x) / 2, techo + .62, -.5); for (const x of [pa, pb]) caja(q.g, .14, .6, .14, M.hierro, x, techo + .3, -.45, .03);
  const c = creaCuerda(q.g, 5); q.dibujos.push(() => { const ya = q.ver(a).y + A.asa, yb = q.ver(b).y + B.asa; c([[A.x, ya], [A.x, techo], [pa, techo + .36], [pb, techo + .36], [B.x, techo], [B.x, yb]]); });
  return [a, b];
}
const tirante = (g, x1, y1, z1, x2, y2, z2) => creaCuerda(g, 1, .03)([[x1, y1, z1], [x2, y2, z2]]);
// Cubo colgado que recibe bolas
const cubeta = (x, y, min, max, masa) => ({ x, y, min, max, asa: 2.5, fisica(b) { const k = { friction: .6, restitution: 0 }; b.createFixture(new Box(.72, .1, V(0, .1), 0), { density: masa / .288, ...k }); b.createFixture(new Box(.05, .66, V(-.86, .78), .13), { density: .01, ...k }); b.createFixture(new Box(.05, .66, V(.86, .78), -.13), { density: .01, ...k }); },
  forma() { const g = new T.Group(), c = Forma.cubo(); c.scale.setScalar(1.12); g.add(c); for (const z of [-.9, .9]) tirante(g, 0, 1.4, z, 0, 2.5, 0); return g; } });
// Plataforma: lado = hacia dónde cae la pelota al llegar arriba
const plataforma = (x, y, min, max, masa, lado) => ({ x, y, min, max, asa: 2.3, fisica(b) { b.createFixture(new Box(.72, .07, V(0, 0), -lado * .13), { density: masa / .2, friction: .5 }); b.createFixture(new Box(.05, .35, V(-lado * .7, .36), 0), { density: .01 }); },
  forma() { const g = new T.Group(), t = caja(g, 1.44, .14, 1.2, M.haya, 0, 0); t.rotation.z = -lado * .13; caja(g, .1, .75, 1.2, M.haya, -lado * .7, .36); for (const z of [-.56, .56]) for (const s of [-.6, .6]) tirante(g, s, 0, z, 0, 2.3, 0); return g; } });
// Compuerta colgada que sube como una guillotina
const compuerta = (x, y, min, max, masa, alto = 1.7) => ({ x, y, min, max, asa: alto / 2, fisica(b) { b.createFixture(new Box(.11, alto / 2), { density: masa / (.22 * alto), friction: .2, restitution: .1 }); }, forma() { const g = new T.Group(); caja(g, .22, alto, 1.1, M.pintura(ROJO), 0, 0); return g; } });

// Bola pesada colgada de una cadena tensa. (x, y) es el clavo y a el ángulo desde la vertical
function cadena(q, x, y, L, a, r, mat, dens, op = {}) {
  const bola = q.w.createDynamicBody({ position: V(x + Math.sin(a) * (L + r), y - Math.cos(a) * (L + r)), bullet: true, angle: a, angularDamping: .12 }); bola.createFixture(new Circle(r), { density: dens, friction: .3, restitution: .3, ...op });
  q.w.createJoint(new RevoluteJoint({}, q.suelo, bola, V(x, y)));
  const o = new T.Group(); malla(o, new T.SphereGeometry(r, 40, 28), mat); malla(o, new T.TorusGeometry(.13, .045, 8, 18), M.hierro, 0, r + .05); q.g.add(o); q.cuerpo(bola, o);
  const tira = cadenaTensa(q, Math.ceil(L / .25)); q.dibujos.push(() => { const p = q.ver(bola), b = Math.atan2(p.x - x, y - p.y); tira(x, y, p.x - Math.sin(b) * (r + .12), p.y + Math.cos(b) * (r + .12)); });
  const cl = malla(q.g, new T.CylinderGeometry(.13, .13, 1.3, 18), M.laton, x, y, -.6); cl.rotation.x = Math.PI / 2; return bola;
}
// Electroimán que sujeta la bola hasta que se aprieta el botón
function iman(q, c, k) { c.setActive(false); const p = c.getPosition(), r = c.getFixtureList().getShape().getRadius(), g = new T.Group(); g.position.set(p.x, p.y + r + .32, 0); caja(g, .9, .45, .9, M.pintura(ROJO), 0, 0); for (const s of [-.27, .27]) caja(g, .26, .24, .8, M.acero, s, -.3, 0, .02); caja(g, .2, .2, 1, M.hierro, 0, 0, -.8); q.g.add(g);
  q.alPulsar[k] = () => { c.setActive(true); c.setAwake(true); }; return [p.x, p.y + r + .32]; }
// Botón: lo aprieta cualquier bola que caiga encima. cable = puntos por la pared hasta lo que enciende
function boton(q, x, y, cable, nombre = 'b0') {
  const k = 'bt' + nombre, m = new T.MeshPhysicalMaterial({ color: 0xc8281c, roughness: .3, clearcoat: .8, emissive: 0xff3018, emissiveIntensity: 0 }), z = -1.1; (q.alPulsar ||= {}); q.s[k] = 0;
  caja(q.g, 1.3, .2, 1.1, M.hierro, x, y + .1); const t = malla(q.g, new T.CylinderGeometry(.42, .46, .24, 36), m, x, y + .3), b = q.fijo(x, y + .2, .5, .2); q.w.on('begin-contact', c => { const u = c.getFixtureA().getBody(), v = c.getFixtureB().getBody(); if (q.enMarcha && !q.s[k] && (u === b && v.isDynamic() || v === b && u.isDynamic())) { q.s[k] = 1e-6; if (!q.muda) Sonido.encaja(); } });
  const mc = new T.MeshStandardMaterial({ color: 0x1c1c1c, roughness: .6, emissive: 0xffb020, emissiveIntensity: 0 }); creaCuerda(q.g, cable.length, .045, mc)([[x, y + .1], ...cable].map(p => [p[0], p[1], z]));
  q.pasos.push(dt => { if (q.s[k] > 0) { const a = q.s[k]; q.s[k] = Math.min(1, a + dt * 5); q.quieta = a < 1 ? 0 : q.quieta; if (a < 1 && q.s[k] === 1) q.alPulsar[nombre]?.(); } });
  q.dibujos.push(s => { t.position.y = y + .3 - .14 * suave(s[k]); m.emissiveIntensity = s[k] * .9; mc.emissiveIntensity = s[k] * 1.3; });
}
// Cadena dibujada y tensa entre dos puntos
function cadenaTensa(q, n) { const geo = new T.TorusGeometry(.12, .038, 8, 16), L = []; for (let i = 0; i < n; i++) { const o = new T.Group(), e = malla(o, geo, M.hierro); e.rotation.y = i % 2 ? Math.PI / 2 : .25; q.g.add(o); L.push([o, e]); }
  return (x1, y1, x2, y2, z = 0) => { const D = Math.hypot(x2 - x1, y2 - y1), k = Math.min(n, Math.max(1, Math.round(D / .25))), d = D / k, a = Math.atan2(x2 - x1, y1 - y2); L.forEach(([o, e], i) => { if (!(o.visible = i < k)) return; const u = (i + .5) / k; o.position.set(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, z); o.rotation.z = a; e.scale.y = d / .24 * .85; }); }; }
const goma = { density: .9, restitution: .35, friction: .5 };
const quieta = (q, x, y, r, mat, op) => q.bola(x, y + r, r, mat, op); // pelota apoyada en y
const acero = (L = 2.2, c = AZUL) => Pieza.tabla(L, c);

MAQUINAS.push(
  // ===== POLEAS =====
  { mundo: 4, libre: true, max: 30, sueno: true, nombre: 'El ascensor',
    monta(q) {
      q.rampa(-6.7, 8.35, -4.9, 8.0); q.poste(-6.85, 8.8, 1); salida(q, -6.3, 8.75, .36, -5.8);
      const pel = quieta(q, 2.15, .6, .36, M.goma(ROJO), goma); [q.A, q.B] = poleas(q, cubeta(0, 4.1, .9, 4.1, 1.2), plataforma(2.2, .5, .5, 3.7, 1.7, 1));
      tablon(q, 3.1, 1.72, .08, 1.72); q.rampa(3.2, 2.45, 5, 2.9, M.nogal); tablon(q, -1.8, 6.55, .1, .7); q.poste(6.95, 3, 6); cuboColor(q, 4.2, 0, ROJO, pel);
      q.suelta(1, Pieza.tabla(2.2, AZUL), -3.5, 7.5, 0); q.suelta(0, Pieza.tabla(2.2, VERDE), -2.25, 7.25, 0); q.suelta(0, Pieza.tabla(2.2, ROJO), 4.25, 3.25, -10); q.suelta(1, Pieza.tabla(2.2, NARANJA), 6.25, 2, 20); q.sobra(1, Pieza.trampolin()); q.sobra(2, Pieza.tabla(3.4, MORADO));
    } },
  { mundo: 4, libre: true, max: 34, sueno: true, nombre: 'El contrapeso',
    monta(q) {
      q.rampa(-6.9, 8.3, -4.1, 7.75); q.poste(-7, 8.7, 1); const [a, b, c] = salidas(q, -4.6, 8.35, .36, 1, [0, 3, 7.5], [M.acero, M.acero, M.goma(ROJO)], { density: 5, restitution: .15 });
      [q.A, q.B] = poleas(q, cubeta(.95, 3, 1.5, 3, .8), compuerta(2.3, 5.5, 5.5, 7, 3.6)); balda(q, 2.1, 4.9, 4.55); balda(q, 2.5, 4.9, 6.5); q.poste(6.95, 3.5, 7); cuboColor(q, 1.9, 0, ROJO, c); balda(q, 2.1, 4.9, 2.95); tablon(q, -.2, 1.4, .1, 1.4); if (q.dif === 2) { tablon(q, 4.3, .55, .1, .55); tablon(q, -1.6, 6.7, .1, .6); }
      const D = q.dif === 2; q.suelta(1, Pieza.tabla(3.4, AZUL), D ? -2 : -1.75, 5.25, D ? -10 : -20); q.suelta(0, Pieza.tabla(2.2, VERDE), 0, 5, -10);
      if (D) { q.suelta(2, Pieza.tabla(3.4, NARANJA), 5.5, 2, 20); q.suelta(2, Pieza.tabla(2.2, MORADO), 4, 1.5, 0); q.sobra(2, Pieza.trampolin()); } else q.suelta(0, Pieza.trampolin(), 6.75, 1, 40); q.sobra(1, Pieza.tabla(2.2, ROJO));
    } },
  { mundo: 4, libre: true, max: 36, sueno: true, nombre: 'Doble ascensor',
    monta(q) {
      q.rampa(-6.9, 8.0, -5.6, 7.75); q.poste(-7, 8.5, 1); salida(q, -6.4, 8.4, .45, -5.84);
      const b2 = quieta(q, -2.05, .6, .36, M.acero, { restitution: .1 }), pel = quieta(q, 2.85, 1.1, .36, M.goma(ROJO), goma);
      [q.A, q.B] = poleas(q, cubeta(-3.9, 4, .9, 4, 1.2), plataforma(-2, .5, .5, 3.6, 1.4, 1)); [q.C, q.D] = poleas(q, cubeta(1.1, 1.2, .25, 1.2, .8), plataforma(2.9, 1, 1, 1.95, 1.5, 1), 7.2);
      tablon(q, -1.1, 1.68, .08, 1.68); if (q.dif === 2) { tablon(q, -4.95, 6.3, .08, .5); balda(q, 4.95, 6.84, 2.75); } tablon(q, 3.8, .84, .08, .84); tablon(q, -.95, 6.3, .1, 1.7); q.poste(6.95, 3.5, 7); cuboColor(q, 5.85, 0, ROJO, pel);
      const D = q.dif === 2; q.suelta(1, Pieza.tabla(2.2, AZUL), D ? -5 : -5.5, D ? 7 : 6.5, 0); q.suelta(0, Pieza.tabla(2.2, VERDE), 0, 2.75, -10); q.suelta(0, Pieza.tabla(2.2, NARANJA), 4.75, 1.25, -30); q.sobra(1, Pieza.trampolin()); if (D) q.suelta(2, Pieza.tabla(3.4, MORADO), -2.75, 7, 90); q.sobra(2, Pieza.tabla(2.2, ROJO));
    } },
  // ===== CADENAS =====
  { mundo: 5, libre: true, max: 30, sueno: true, nombre: 'La bola de derribo',
    monta(q) {
      const c = cadena(q, -.3, 8.6, 4.6, -1.13, .6, M.hierro, 6), pel = quieta(q, 1.02, 3.35, .36, M.goma(ROJO), goma); caja(q.g, .44, .2, 1.1, M.nogal, 1.06, 3.25); q.fijo(1.06, 3.25, .22, .1); caja(q.g, .2, .2, 1.2, M.laton, 1.06, 3.08, -.6);
      boton(q, -3.6, 0, [[-3.6, 1], [-5.6, 1.6], [-5.6, 6.9]], 'b0'); iman(q, c, 'b0');
      q.rampa(6.7, 8.35, 4.9, 8.0); q.poste(6.85, 8.8, 1); salida(q, 6.3, 8.75, .36, 5.8); cuboColor(q, 5.6, 2.9, ROJO, pel); tablon(q, -2.7, .85, .1, .85); if (q.dif === 2) { tablon(q, 1.7, 7.6, .1, 1.1); balda(q, -4.5, -3.4, 2.1); }
      const D = q.dif === 2; q.suelta(1, Pieza.tabla(3.4, AZUL), 3, D ? 5.75 : 7, D ? 10 : 0); q.suelta(0, Pieza.tabla(3.4, NARANJA), -1.25, D ? 2.5 : 2.25, 0); q.suelta(0, Pieza.tabla(2.2, VERDE), 3.25, 3.5, 40); q.sobra(1, Pieza.trampolin()); if (D) q.suelta(2, Pieza.tabla(2.2, MORADO), -5.5, 1.5, 110);
    } },
  { mundo: 5, libre: true, max: 26, sueno: true, dt: 1 / 120, ritmo: 210, nombre: 'Las bolas colgadas',
    monta(q) {
      const r = .42, Y = 3.4, H = 8.3, cad = []; caja(q.g, 4.4, .35, .8, M.nogal, 0, H + .3, 0);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (r * 2 + .012), b = q.w.createDynamicBody({ position: V(x, Y), bullet: true, angularDamping: .03 }); b.createFixture(new Circle(r), { density: 5, friction: .05, restitution: .96 }); q.w.createJoint(new RevoluteJoint({}, q.suelo, b, V(x, H))); const o = new T.Group(); malla(o, new T.SphereGeometry(r, 40, 28), M.acero); malla(o, new T.TorusGeometry(.11, .04, 8, 18), M.hierro, 0, r + .06); q.g.add(o); q.cuerpo(b, o); cad.push([b, x, cadenaTensa(q, 20)]); }
      q.dibujos.push(() => { for (const [b, x, f] of cad) { const p = q.ver(b), a = Math.atan2(p.x - x, H - p.y); f(x, H, p.x - Math.sin(a) * (r + .14), p.y + Math.cos(a) * (r + .14)); } });
      q.rampa(-6.7, 8.35, -4.9, 8.0); q.poste(-6.85, 8.8, 1); salida(q, -6.3, 8.8, r, -5.74, M.acero, { restitution: .05 }); const pel = quieta(q, 3.05, 3.3, .36, M.goma(ROJO), goma); const D = q.dif === 2; if (D) tablon(q, 3.1, 3.2, .3, .1); else tablon(q, 3.1, 1.65, .3, 1.65); tablon(q, 2.35, 6.3, .1, 1.9);
      q.poste(6.95, 3.5, 7); if (D) tablon(q, 4.7, 4.05, .1, 4.05); else tablon(q, 4.7, 5.6, .1, 2.5); cuboColor(q, D ? -1.5 : 5.95, 0, ROJO, pel); q.fases = () => [[q.ac, V(-2.1, 3.4)], [q.cu[3], V(2.3, 3.6)], [pel, V(D ? -1.5 : 5.95, 1)]];
      q.suelta(0, Pieza.tabla(3.4, ROJO), -3.5, 2.75, 0); q.suelta(0, Pieza.tabla(2.2, VERDE), D ? .25 : 4.5, D ? 1.5 : 2, D ? 0 : -30); if (D) q.suelta(2, Pieza.tabla(3.4, AZUL), 2.75, 2, 10); else q.sobra(1, Pieza.tabla(3.4, AZUL)); q.sobra(1, Pieza.trampolin()); q.sobra(2, Pieza.tabla(3.4, MORADO)); q.sobra(2, Pieza.tabla(2.2, NARANJA));
    } },
  { mundo: 5, libre: true, max: 30, sueno: true, nombre: 'El puente levadizo',
    monta(q) {
      const HX = -1.5, HY = 4.35, L = 3, b = q.w.createDynamicBody({ position: V(HX + Math.cos(1.36) * L / 2, HY + Math.sin(1.36) * L / 2), angle: 1.36, angularDamping: 2.2 }); b.createFixture(new Box(L / 2, .1), { density: 1.5, friction: .6, restitution: .02 }); const pes = q.w.createJoint(new RevoluteJoint({ enableMotor: true, motorSpeed: 0, maxMotorTorque: 1e5 }, q.suelo, b, V(HX, HY)));
      const o = new T.Group(); caja(o, L, .2, 1.2, M.haya, 0, 0); for (const x of [-1, 0, 1]) caja(o, .12, .26, 1.24, M.hierro, x, 0, 0, .02); q.g.add(o); q.cuerpo(b, o); q.cuerpos[q.cuerpos.length - 1].roza = true;
      caja(q.g, .3, 8.9, .5, M.nogal, HX - .1, 4.45, -1); const cs = [cadenaTensa(q, 24), cadenaTensa(q, 24)]; q.dibujos.push(() => { const p = q.ver(b), a = o.rotation.z, x = p.x + Math.cos(a) * 1.35, y = p.y + Math.sin(a) * 1.35; cs[0](HX, 8.4, x, y, -.68); cs[1](HX, 8.4, x, y, .68); });
      q.rampa(-5.9, 4.95, -1.6, 4.4); q.poste(-6.05, 5.5, 1.3); const pel = quieta(q, -2.05, 4.6, .36, M.goma(ROJO), goma); balda(q, 1.35, 2.1, 4.08);
      boton(q, -4.6, 0, [[-4.6, 1.2], [-1.6, 1.2], [-1.6, 4.2]], 'b0'); q.alPulsar.b0 = () => { pes.enableMotor(false); for (const c of q.cuerpos) c.b.setAwake(true); };
      q.rampa(6.7, 8.35, 4.9, 8.0); q.poste(6.85, 8.8, 1); salida(q, 6.3, 8.75, .36, 5.8); tablon(q, -3.6, .8, .1, .8); tablon(q, 4.1, 1.85, .1, 1.85); cuboColor(q, 5.5, 2, ROJO, pel);
      q.suelta(1, Pieza.tabla(3.4, AZUL), 3, 5.75, 0); q.suelta(0, Pieza.tabla(3.4, NARANJA), -1.75, 2.5, 0); q.suelta(0, Pieza.trampolin(), 3, 2, 0); q.sobra(1, Pieza.tabla(2.2, VERDE)); q.sobra(2, Pieza.tabla(3.4, ROJO));
    } },
  // ===== PELOTAS Y SALTOS =====
  { mundo: 6, libre: true, max: 30, sueno: true, nombre: 'El cruce',
    monta(q) {
      q.rampa(-6.7, 8.35, -4.9, 8.0); q.poste(-6.85, 8.8, 1); q.rampa(6.7, 8.35, 4.9, 8.0); q.poste(6.85, 8.8, 1);
      const [a] = salidas(q, -6.2, 8.75, .36, 1, [0], [M.goma(ROJO)], goma), n = q.dibujos.length; const kk = q.s.tr0; const [b] = salidas2(q, 6.2, 8.75, .36, -1, 3, M.goma(AZUL), goma);
      tablon(q, 0, 2, .13, 2); tablon(q, 0, 7.5, .13, 1.5); balda(q, 3.1, 4.8, 3); balda(q, -4.8, -3.1, 3); cuboColor(q, 5.2, 0, ROJO, a); cuboColor(q, -5.2, 0, AZUL, b);
      q.suelta(1, Pieza.tabla(3.4, ROJO), -3, 6, -10); q.suelta(0, Pieza.tabla(3.4, AZUL), 3, 6, 10); q.suelta(0, Pieza.tabla(3.4, NARANJA), 2.5, 2, -10); q.suelta(1, Pieza.tabla(3.4, VERDE), -2.5, 2, 10); q.sobra(1, Pieza.trampolin()); q.sobra(2, Pieza.tabla(2.2, MORADO)); q.sobra(2, Pieza.trampolin());
    } },
  { mundo: 6, libre: true, max: 34, sueno: true, nombre: 'Grandes y pequeñas',
    monta(q) {
      q.rampa(-6.9, 8.4, -3.9, 7.8); q.poste(-7, 8.9, 1); const L = salidas(q, -4.4, 8.35, .28, 1, [0], [M.goma(AZUL)], goma); const g = salidas2(q, -5.4, 8.75, .5, 1, 2.5, M.goma(ROJO), { ...goma, density: .6 })[0], p = salidas2(q, -6.4, 8.75, .28, 1, 5, M.goma(AZUL), goma)[0];
      cuboColor(q, -4.7, 0, AZUL, [L[0], p]); cuboColor(q, 5.4, 0, ROJO, g); q.poste(6.95, 3, 6); if (q.dif === 2) balda(q, 4.5, 6.84, 2.9);
      q.suelta(1, Pieza.tabla(2.2, ROJO), -2.5, 6.5, -10); q.suelta(0, Pieza.tabla(3.4, NARANJA), .75, 5.5, -30); q.suelta(0, Pieza.tabla(3.4, VERDE), -1.75, 2.75, 20); q.sobra(1, Pieza.trampolin()); if (q.dif === 2) q.suelta(2, Pieza.tabla(3.4, AZUL), 3, 1.75, -10); q.sobra(2, Pieza.tabla(2.2, MORADO));
    } },
  { mundo: 6, libre: true, max: 26, sueno: true, nombre: 'La catapulta',
    monta(q) {
      q.rampa(-6.7, 8.35, -4.9, 8.0); q.poste(-6.85, 8.8, 1); salida(q, -6.2, 8.85, .45, -5.65, M.acero, { restitution: .05 });
      const PX = -.6, PY = .95, a = -.3, b = q.w.createDynamicBody({ position: V(PX, PY), angle: a }); b.createFixture(new Box(2.5, .1), { density: .7, friction: .8 }); b.createFixture(new Box(.05, .16, V(2.45, .24), 0), { density: .1 }); b.createFixture(new Box(.05, .16, V(1.5, .24), 0), { density: .1 }); q.w.createJoint(new RevoluteJoint({ enableLimit: true, lowerAngle: -.02, upperAngle: .62 }, q.w.createBody(), b, V(PX, PY)));
      const o = new T.Group(); caja(o, 5, .2, 1.1, M.haya, 0, 0); for (const x of [1.5, 2.45]) caja(o, .1, .32, 1.1, M.nogal, x, .24); q.g.add(o); q.cuerpo(b, o); const cu = Pieza.cuna().forma(); cu.position.set(PX, .4, 0); q.g.add(cu);
      const pel = q.bola(PX + Math.cos(a) * 1.97 - Math.sin(a) * .5, PY + Math.sin(a) * 1.97 + Math.cos(a) * .47, .34, M.goma(ROJO), goma); cuboColor(q, 5.5, 2.2, ROJO, pel); tablon(q, -4.3, 2.3, .1, 2.3); balda(q, -4.2, -2.8, 5.2); q.poste(6.95, 6.2, 5.4);
      q.suelta(1, Pieza.tabla(2.2, VERDE), -1.75, 5.75, 100); q.suelta(0, Pieza.tabla(3.4, AZUL), -.5, 5.5, 80); q.suelta(0, Pieza.trampolin(), 3.25, 1.25, -10); q.sobra(1, Pieza.tabla(2.2, ROJO)); q.sobra(2, Pieza.trampolin()); q.sobra(2, Pieza.tabla(3.4, NARANJA));
    } },
);
// Una sola bola con su trampilla y su segundo de salida
function salidas2(q, x, y, r, dir, t, mat, op) { const n = 'tz' + (q.nz = (q.nz || 0) + 1), tx = x + dir * (r + .07), b = q.bola(x, y, r, mat, op), tope = q.fijo(tx, y, .035, .5), m = caja(q.g, .08, .7, .9, M.pintura(AZUL), tx, y - .1); q.s[n] = 0;
  q.pasos.push(dt => { if (q.t < t) q.quieta = 0; else q.s[n] = Math.min(1, q.s[n] + dt * 2.5); if (q.s[n] > .4 && tope.isActive()) { tope.setActive(false); b.setAwake(true); b.setLinearVelocity(V(dir * .9, 0)); } });
  q.dibujos.push(s => (m.position.y = y - .1 + suave(s[n]) * 1.05)); return [b]; }
