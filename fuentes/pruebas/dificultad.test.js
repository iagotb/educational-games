import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../bolas-de-nieve/game.js";
import { battle, MODES, STREET, TEAMS } from "../bolas-de-nieve/data.js";
import { dice, measure } from "./jugador.js";

// Deja jugar solos a los rivales y mira cómo se mueven.
function watch(mode, n = 5, seeds = 6) {
  let shifts = 0, throws = 0, garden = 0, together = 0, most = 0, warn = Infinity;
  for (let s = 1; s <= seeds; s++) {
    const g = createGame(n, { mode, rnd: dice(s * 101), at: (n - 1) * 20 });
    for (const k of g.kids) if (!k.team) k.hp = k.full = 1e6;
    const aim = new Map();
    const was = new Map();
    for (let i = 0; i < 30 * 60; i++) {
      g.step(1 / 30);
      const rivals = g.kids.filter((k) => k.team && k.hp > 0);
      for (const k of rivals) {
        if (k.shift && !was.get(k)) shifts++;
        was.set(k, k.shift);
        if (Math.abs(k.z) > 5.4) garden++;
      }
      if (rivals.some((k) => k.shift) && rivals.some((k) => k.state === "aim" || k.state === "throw")) together++;
      most = Math.max(most, rivals.filter((k) => k.state === "aim").length);
      for (const e of g.events) {
        if (e.type === "wind" && e.k.team) aim.set(e.k, g.time);
        if (e.type === "throw" && e.k.team && aim.has(e.k)) (throws++, (warn = Math.min(warn, g.time - aim.get(e.k))), aim.delete(e.k));
      }
      g.events = [];
    }
  }
  return { rate: shifts / throws, garden, together, most, warn };
}

test("Fácil conserva los valores de siempre", () => {
  TEAMS.forEach((t, i) => {
    const l = battle(i + 1, 0, 3, 0);
    assert.deepEqual([l.rest, l.wind, l.err, l.once, l.run], [t.rest, t.wind, t.err, t.once, t.run]);
  });
});

test("la calle solo cambia la luz, no lo que cuesta", () => {
  const { light: a, street: b, n: c, ...day } = battle(4, 0, 3, 1);
  const { light: d, street: e, n: f, ...night } = battle(4 + 2 * STREET, 0, 3, 1);
  assert.deepEqual(day, night);
  assert.notEqual(a, d);
});

test("cuanto más difícil, más se mueven y más se coordinan", () => {
  const [easy, medium, hard] = MODES.map((_, i) => watch(i));
  assert.equal(easy.rate, 0);
  assert.ok(medium.rate > 0.25, `Medio: ${medium.rate}`);
  assert.ok(hard.rate > medium.rate * 1.3, `Difícil ${hard.rate}, Medio ${medium.rate}`);
  assert.ok(hard.garden > medium.garden, "en Difícil se rodea por los jardines");
  assert.ok(medium.together > 0 && hard.together > 0, "unos cubren mientras otros avanzan");
  for (const m of [easy, medium, hard]) assert.ok(m.warn >= 1, `aviso de ${m.warn} s`);
});

test("cada modo cuesta más que el anterior y todos se pueden ganar", () => {
  const wins = MODES.map((_, mode) =>
    [2, 5, 6].reduce((sum, n) => sum + measure(createGame, n, 20, { mode, skill: 0.5, at: (n - 1) * 20 }).win, 0),
  );
  assert.ok(wins[0] > wins[1] && wins[1] > wins[2], `victorias de 60: ${wins}`);
  assert.ok(wins[2] >= 20, `victorias en Difícil: ${wins[2]} de 60`);
});
