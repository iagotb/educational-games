import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../bolas-de-nieve/game.js";
import { WIDE, FENCE, yards } from "../bolas-de-nieve/yards.js";
import { FIELD, STREET } from "../bolas-de-nieve/data.js";
import { dice } from "./jugador.js";

const ready = (n, options = {}) => {
  const g = createGame(n, { rnd: dice(n), at: (n - 1) * 20, ...options });
  while (g.march) g.step(1 / 30);
  for (const k of g.kids) if (k !== g.me) k.t = 1e9;
  return g;
};
const walk = (g, x, z) => {
  const to = g.walk(x, z);
  for (let i = 0; i < 900 && g.me.state === "run"; i++) g.step(1 / 30);
  return to;
};

test("la zona de juego dobla el ancho de la calle", () => {
  assert.ok((WIDE.z1 - WIDE.z0) / (FIELD.z1 - FIELD.z0) >= 2);
});

test("se llega a pie a todos los escondites de los jardines", () => {
  for (let n = 1; n <= STREET; n++) {
    const g = ready(n);
    for (const [kind, x, z] of yards((n - 1) * 20, FIELD.x0, g.x1).hides) {
      const spot = g.behind(x, z);
      assert.ok(spot, `nivel ${n}: ${kind} en ${x},${z} sin sitio detrás`);
      walk(g, spot.x, spot.z);
      const left = Math.hypot(g.me.x - spot.x, g.me.z - spot.z);
      assert.ok(left < 0.1, `nivel ${n}: no se llega a ${kind} en ${x},${z}`);
    }
  }
});

test("la valla corta el paso pero no las bolas", () => {
  const g = ready(1);
  walk(g, -5.2, -4.2);
  g.steer = { x: -1, z: 0 };
  for (let i = 0; i < 40; i++) g.step(1 / 30);
  g.steer = null;
  const fences = yards(0, FIELD.x0, FIELD.x1).bars.filter((b) => b.z === FENCE.north);
  assert.ok(fences.length);
  const over = fences.some((b) => Math.abs(g.me.x - b.x) < b.hx && Math.abs(g.me.z - b.z) < 0.3);
  assert.equal(over, false);
  const rival = g.kids.find((k) => k.team);
  Object.assign(g.me, { x: -7.2, z: -4.4 });
  Object.assign(rival, { x: -7.2, z: -7.9, low: 0 });
  assert.equal(g.preview(g.me, { x: rival.x + 1.2, y: 1.75, z: -6 }).stop, null);
});

test("un coche aparcado en un jardín para las bolas", () => {
  const g = ready(3);
  const { stop } = g.preview(Object.assign(g.me, { x: -3, z: -7 }), { x: 2, y: 0.8, z: -7 });
  assert.ok(stop);
});

test("un rival se cubre del lado por el que viene el jugador", () => {
  const g = ready(1);
  const rival = g.kids.find((k) => k.team);
  const heap = g.covers.find((c) => c.kind === "heap");
  Object.assign(rival, { x: heap.x + heap.hx + 0.56, z: heap.z });
  g.kids.filter((k) => !k.team).forEach((k) => Object.assign(k, { x: heap.x - 4, z: heap.z }));
  assert.equal(g.shield(rival), heap);
  g.kids.filter((k) => !k.team).forEach((k) => Object.assign(k, { x: heap.x + 5, z: heap.z }));
  assert.notEqual(g.shield(rival), heap);
});

test("«Contra otro» conserva la calle estrecha", () => {
  const g = createGame(1, { duel: true, rnd: dice(1) });
  assert.equal(g.z0, FIELD.z0);
  assert.equal(g.z1, FIELD.z1);
  assert.equal(g.covers.some((c) => Math.abs(c.z) > 4), false);
});
