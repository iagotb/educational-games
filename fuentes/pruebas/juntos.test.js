import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../bolas-de-nieve/game.js";
import { LEASH } from "../bolas-de-nieve/data.js";
import { dice, measure } from "./jugador.js";

// Una batalla de dos ya empezada, con los rivales quietos.
function start(n = 1, options = {}) {
  const g = createGame(n, { pair: true, squad: 2, rnd: dice(77), at: ((n - 1) % 11) * 20, ...options });
  for (let i = 0; i < 900 && g.march; i++) g.step(1 / 30);
  assert.equal(g.march, false);
  for (const k of g.kids) if (k.team) k.t = 1e9;
  g.nextRoll = 1e9;
  g.events = [];
  return g;
}
const run = (g, s) => {
  for (let i = 0; i < s * 30; i++) g.step(1 / 30);
};
// Deja a un niño sin corazones con una bola encima.
function fell(g, k) {
  k.hp = 1;
  g.balls.push({ id: 999, team: 1, by: g.kids.find((o) => o.team).id, arm: "ball", hurt: 1, x: k.x, y: 0.9, z: k.z, vx: 0, vy: 0, vz: 0, t: 0 });
  g.step(1 / 30);
  assert.equal(k.hp, 0);
}

test("cada mando mueve, agacha y hace tirar solo a su niño", () => {
  const g = start();
  const [a, b] = g.lead;
  assert.deepEqual([a.team, b.team], [0, 0]);
  assert.notEqual(a, b);

  let was = [b.x, b.z];
  const ax = a.x;
  g.steers[0] = { x: -1, z: 0 };
  run(g, 0.3);
  g.steers[0] = null;
  assert.ok(a.x < ax);
  assert.deepEqual([b.x, b.z], was);

  run(g, 0.1);
  was = [a.x, a.z];
  assert.ok(g.walk(-6, 3, 1));
  run(g, 0.5);
  assert.deepEqual([a.x, a.z], was);
  assert.equal(b.state, "run");

  a.duck = b.duck = false;
  g.duck(true, 1);
  assert.deepEqual([a.duck, b.duck], [false, true]);

  const rival = g.kids.find((k) => k.team);
  g.hurl(rival, 1);
  g.step(1 / 30);
  assert.equal(a.power, 1);
  assert.ok(b.power < 1);
});

test("quien cae sigue con el tercer niño", () => {
  const g = start(1, { squad: 3 });
  const [a, b] = g.lead;
  const third = g.kids[2];
  fell(g, b);
  assert.deepEqual(g.lead, [a, third]);
  assert.ok(g.events.some((e) => e.type === "swap" && e.k === third));
});

test("sin relevo, quien cae espera y solo se pierde cuando caen los dos", () => {
  for (const first of [0, 1]) {
    const g = start();
    const out = g.lead[first];
    const other = g.lead[1 - first];
    fell(g, out);
    assert.equal(g.over, null);
    g.walk(0, 0, first);
    g.duck(true, first);
    assert.equal(g.hurl(g.kids.find((k) => k.team), first), false);
    g.steers[first] = { x: 1, z: 0 };
    run(g, 0.5);
    assert.equal(out.state, "out");
    assert.ok(g.walk(other.x - 1, other.z, 1 - first));
    fell(g, other);
    assert.equal(g.over, "lose");
  }
});

test("nadie se aleja del otro más de la cuenta", () => {
  for (const side of [0, 1]) {
    const g = start(10);
    for (const k of g.kids) k.hp = k.full = 1e6;
    const [k, other] = [g.lead[side], g.lead[1 - side]];
    for (let i = 0; i < 20; i++) {
      if (side) g.walk(g.x1, 0, side);
      else g.steers[0] = { x: 1, z: 0 };
      run(g, 1);
    }
    assert.ok(k.x - other.x > LEASH - 1, `se queda a ${k.x - other.x}`);
    assert.ok(k.x - other.x <= LEASH + 0.01, `llega a ${k.x - other.x}`);
    // Si el otro cae, ya no hay a quién esperar.
    fell(g, other);
    const x = k.x;
    if (side) g.walk(g.x1, 0, side);
    run(g, 2);
    assert.ok(k.x > x + 2);
  }
});

test("solo y «Contra otro» siguen con un niño por mando", () => {
  const solo = createGame(1, { squad: 2 });
  assert.deepEqual([solo.lead[0], solo.lead[1]], [solo.kids[0], null]);
  const duel = createGame(1, { squad: 2, duel: true });
  assert.deepEqual(duel.lead, [duel.kids[0], duel.kids[2]]);
});

test("entre dos se pueden ganar todos los niveles", () => {
  const wins = Array.from(
    { length: 11 },
    (_, i) => measure(createGame, i + 1, 12, { pair: true, squad: 2, skill: 0.6, at: i * 20 }).win,
  );
  assert.ok(wins.every((w) => w >= 4), `victorias de 12 por nivel: ${wins}`);
});
