import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../bolas-de-nieve/game.js";
import { HILL, HILL_PINES, dug, rise } from "../bolas-de-nieve/hill.js";
import { MODES, STREET, TEAMS } from "../bolas-de-nieve/data.js";
import { dice, measure } from "./jugador.js";

const ready = (options = {}) => {
  const g = createGame(STREET, { rnd: dice(3), ...options });
  while (g.march) g.step(1 / 30);
  g.events = [];
  for (const k of g.kids) if (k !== g.me) k.t = 1e9;
  return g;
};
// Coloca al jugador en el carril de la primera mega-bola y la deja pasar.
const meet = (x, duck) => {
  const g = ready();
  while (!g.rolls.length) g.step(1 / 30);
  const { z } = g.rolls[0];
  Object.assign(g.me, { x, z, hp: 5, full: 5, duck, state: "idle", path: [] });
  for (const k of g.kids) if (!k.team && k !== g.me) k.x = -7;
  g.nextRoll = 1e9;
  let warned = false;
  for (let i = 0; i < 30 * 12; i++) {
    g.step(1 / 30);
    warned ||= !!g.danger(g.me);
  }
  return { hp: g.me.hp, warned };
};

test("el último nivel es la colina, con el jefe arriba del todo", () => {
  assert.ok(TEAMS.at(-1).hill);
  const g = ready();
  const chief = g.kids.find((k) => k.chief);
  assert.equal(chief.x, HILL.lines.at(-1).x);
  assert.ok(rise(chief.x) > 6 && rise(g.me.x) === 0);
  for (const k of g.kids.filter((k) => k.team)) assert.ok(g.sunk(k), "los yetis empiezan en las trincheras");
});

test("la mega-bola pasa por encima de quien se agacha en la trinchera", () => {
  assert.deepEqual(meet(HILL.lines[0].x, true), { hp: 5, warned: true });
});

test("de pie en la trinchera, o agachado fuera de ella, quita dos corazones", () => {
  assert.equal(meet(HILL.lines[0].x, false).hp, 3);
  assert.equal(meet(2.5, true).hp, 3);
});

test("las mega-bolas avisan, respetan el ritmo de cada modo y dejan huecos", () => {
  MODES.forEach(({ rolls: [every, many] }, mode) => {
    const g = ready({ mode });
    for (const k of g.kids) if (!k.team) k.hp = 1e6;
    const at = [];
    for (let i = 0; i < 30 * 40; i++) {
      g.step(1 / 30);
      const fresh = g.events.filter((e) => e.type === "rumble");
      if (fresh.length) {
        at.push(g.time);
        assert.equal(fresh.length, many);
        assert.ok(fresh.every((e) => -e.roll.t >= 1.5), "se ve crecer antes de caer");
        if (many > 1) assert.ok(Math.abs(fresh[0].roll.z - fresh[1].roll.z) > 3);
      }
      g.events = [];
    }
    for (let i = 1; i < at.length; i++) assert.ok(Math.abs(at[i] - at[i - 1] - every) < 0.1);
  });
});

test("sin jefe no bajan más mega-bolas", () => {
  const g = ready();
  Object.assign(g.kids.find((k) => k.chief), { hp: 0, state: "out" });
  for (let i = 0; i < 30 * 20; i++) g.step(1 / 30);
  assert.equal(g.events.some((e) => e.type === "rumble"), false);
});

test("los pinos quedan fuera de los carriles y las trincheras se hunden", () => {
  for (const [, z] of HILL_PINES) for (const lane of HILL.lanes) assert.ok(Math.abs(z - lane) > HILL.roll.r + 0.4);
  for (const { x, parts } of HILL.lines) for (const [a, b] of parts) assert.equal(dug(x, (a + b) / 2), 1);
});

test("la colina se puede ganar en todos los modos", () => {
  const wins = MODES.map((_, mode) => measure(createGame, STREET, 30, { mode, skill: 0.75 }).win);
  assert.ok(wins[0] >= 18 && wins[2] >= 9 && wins[0] > wins[2], `victorias de 30: ${wins}`);
});
