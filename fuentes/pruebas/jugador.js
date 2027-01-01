// Un jugador simulado, con reflejos de niño, para medir lo que cuesta cada nivel.
export const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// skill 0..1: con qué frecuencia se agacha a tiempo y cuánto tarda en decidir.
export function play(createGame, n, { seed = 1, skill = 0.6, limit = 400, ...options } = {}) {
  const rnd = dice(seed * 7919 + n * 104729 + 1);
  const g = createGame(n, { rnd, ...options });
  const mine = dice(seed * 48271 + 7);
  // En «Juntos» hay dos jugadores, cada uno con sus reflejos.
  const players = (options.pair ? [0, 1] : [0]).map((side) => ({ side, wait: 0, saw: null, stuck: 0 }));
  const act = (p) => {
    const me = g.lead[p.side];
    if (me.hp <= 0 || (p.wait -= 1 / 30) > 0) return;
    p.wait = 0.75 - skill * 0.35 + mine() * 0.3;
    if (me.state === "throw" || me.state === "run") return;
    const rivals = g.kids.filter((k) => k.team && k.hp > 0);
    const aimed = rivals.find((k) => k.state === "aim" && k.at === me);
    const roll = g.danger?.(me, 2);
    const danger = roll || aimed;
    if (roll && !g.sunk(me)) {
      if (p.saw !== roll && mine() < 0.4 + skill * 0.6) g.walk(me.x, roll.z + (roll.z > 4 || (roll.z > -4 && me.z < roll.z) ? -2.4 : 2.4), p.side);
      p.saw = roll;
      return;
    }
    if (danger) {
      if (p.saw !== danger) {
        p.saw = danger;
        if (mine() < skill && !me.duck) g.duck(true, p.side);
      }
      return;
    }
    p.saw = null;
    if (me.power < 0.25 || me.tired > 0) {
      if (!me.duck) g.duck(true, p.side);
      return;
    }
    if (g.pickup && mine() < 0.25 && Math.hypot(g.pickup.x - me.x, g.pickup.z - me.z) < 6) {
      g.walk(g.pickup.x, g.pickup.z, p.side);
      return;
    }
    const near = rivals.filter((k) => g.near(me, k)).sort((a, b) => a.low - b.low || Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    if (near.length && ++p.stuck % 9) g.hurl(near[0], p.side);
    else {
      // Avanza hasta el siguiente escondite; de vez en cuando también si nada se mueve.
      const ahead = g.covers
        .filter((c) => g.high(c) > 0.95 && c.x > me.x + 1.5 && c.x < me.x + (near.length ? 5 : 8))
        .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
      const spot = ahead
        .map((c) => (g.hill ? null : g.behind(c.x, c.z, p.side)))
        .find((s) => s && Math.hypot(s.x - me.x, s.z - me.z) > 1);
      const ditch = g.hill?.lines.find((l) => l.x > me.x + 1);
      if (ditch && !near.length) g.walk(ditch.x, me.z > 0 ? 2.5 : -2.5, p.side);
      else if (spot) g.walk(spot.x, spot.z, p.side);
      else g.walk(Math.min(g.x1, me.x + 3), 0, p.side);
    }
  };
  const seen = {};
  while (!g.over && g.time < limit) {
    g.step(1 / 30);
    for (const e of g.events) seen[e.type] = (seen[e.type] ?? 0) + 1;
    g.events = [];
    if (g.march || g.over) continue;
    for (const p of players) act(p);
  }
  return { over: g.over ?? "tie", time: g.time, me: g.kids[0].hp, seen, g };
}

export function measure(createGame, n, games, options) {
  const out = { win: 0, lose: 0, tie: 0, time: 0 };
  for (let i = 0; i < games; i++) {
    const r = play(createGame, n, { ...options, seed: i + 1 });
    out[r.over]++;
    out.time += r.time / games;
  }
  return out;
}
