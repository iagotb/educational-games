import { HILL_MAP } from "./hill.js";

export var TEAMS = [
  {
    id: "bear",
    name: "Osos",
    many: 2,
    rest: 3.6,
    wind: 1.6,
    err: 1.25,
    once: 1,
    move: 0.1,
    grab: 0,
    run: 3.2,
    mate: { rest: 4.4, err: 1 },
  },
  {
    id: "rabbit",
    name: "Conejos",
    many: 3,
    rest: 3.2,
    wind: 1.5,
    err: 1.25,
    once: 1,
    move: 0.9,
    grab: 0,
    run: 4.6,
    mate: { rest: 4, err: 0.95 },
  },
  {
    id: "frog",
    name: "Ranas",
    many: 3,
    rest: 3.3,
    wind: 1.45,
    err: 1.25,
    once: 1,
    move: 0.2,
    grab: 0.8,
    run: 3.9,
    mate: { rest: 3.8, err: 0.9 },
  },
  {
    id: "raccoon",
    name: "Mapaches",
    many: 4,
    rest: 4.2,
    wind: 1.45,
    err: 1.3,
    once: 2,
    move: 0.2,
    grab: 0.15,
    run: 3.4,
    mate: { rest: 3.4, err: 0.85 },
  },
  {
    id: "wolf",
    name: "Lobos",
    many: 5,
    rest: 5.6,
    wind: 1.45,
    err: 1.4,
    once: 2,
    move: 0.15,
    grab: 0.1,
    run: 3.4,
    chief: 4,
    mate: { rest: 2.6, err: 0.7 },
  },
  {
    id: "cat",
    name: "Gatos",
    many: 4,
    rest: 4,
    wind: 1.45,
    err: 1.3,
    once: 1,
    move: 0.5,
    grab: 0.1,
    run: 4.2,
    far: 20,
    posts: [15],
    mate: { rest: 3, err: 0.75 },
  },
  {
    id: "panda",
    name: "Pandas",
    many: 4,
    rest: 3.3,
    wind: 1.35,
    err: 1.15,
    once: 2,
    move: 0.1,
    grab: 0.1,
    run: 3.2,
    far: 26,
    posts: [11, 21],
    mate: { rest: 3, err: 0.75 },
  },
  {
    id: "owl",
    name: "Búhos",
    many: 5,
    rest: 3,
    wind: 1.3,
    err: 1.05,
    once: 2,
    move: 0.2,
    grab: 0.1,
    run: 3.6,
    far: 31,
    posts: [13, 26],
    mate: { rest: 2.8, err: 0.7 },
  },
  {
    id: "bull",
    name: "Toros",
    many: 6,
    rest: 3.3,
    wind: 1.35,
    err: 1.1,
    once: 2,
    move: 0.6,
    grab: 0.2,
    run: 4,
    far: 36,
    posts: [11, 21, 31],
    mate: { rest: 2.6, err: 0.7 },
  },
  {
    id: "dragon",
    name: "Dragones",
    many: 7,
    rest: 3.7,
    wind: 1.35,
    err: 1.15,
    once: 2,
    move: 0.2,
    grab: 0.2,
    run: 3.6,
    far: 43,
    posts: [12, 24, 37],
    chief: 5,
    mate: { rest: 2.6, err: 0.65 },
  },
  {
    id: "yeti",
    name: "Yetis",
    many: 4,
    rest: 4.2,
    wind: 1.4,
    err: 1.3,
    once: 1,
    move: 0.2,
    grab: 0.2,
    run: 3.6,
    far: 31,
    chief: 4,
    hill: !0,
    map: HILL_MAP,
    mate: { rest: 2.2, err: 0.6 },
  },
];

export var STREET = TEAMS.length;

var SQUAD = {
  1: { rivals: 0.45, once: 1, hits: 5 },
  2: { rivals: 0.7, once: 1, hits: 4 },
  3: { rivals: 1, once: 9, hits: 3 },
};

export var ARM = { cost: 0.2, rest: 0.09, duck: 0.4, tired: 3.2 };
export var REACH = 12.5;
// «Juntos»: lo más que se puede separar un jugador del otro a lo largo de la calle.
export var LEASH = 12;
export var STREETS = ["day", "dusk", "night"];

// Dificultad. `every`: tiros antes de cambiar de sitio (0 = solo a veces, según el equipo).
// `rolls`: en la colina, cada cuántos segundos bajan mega-bolas y cuántas a la vez.
// `plan`: «pairs», uno cubre y otro avanza; «group», unos cubren y otros rodean.
export var MODES = [
  { name: "Fácil", every: 0, plan: null, more: 0, rolls: [6, 1], rest: 1, wind: 1, err: 1, run: 1, mate: 1 },
  { name: "Medio", every: 2, plan: "pairs", more: 1, rolls: [5, 1], rest: 0.9, wind: 0.92, err: 0.9, run: 1.1, mate: 0.9 },
  { name: "Difícil", every: 1, plan: "group", more: 2, rolls: [5, 2], rest: 0.8, wind: 0.85, err: 0.8, run: 1.2, mate: 0.8 },
];
var WARN = 1; // segundos de aviso que se respetan siempre antes de un tiro
var EASE = { after: 2, rest: 1.35, wind: 1.3, err: 1.35 };

export var battle = (n, lost2 = 0, squad = 3, mode = 0) => {
  let t = TEAMS[(n - 1) % STREET],
    street2 = Math.floor((n - 1) / STREET),
    q = SQUAD[squad],
    m = MODES[mode],
    e = lost2 >= EASE.after ? EASE : { rest: 1, wind: 1, err: 1 };
  return {
    ...t,
    n,
    street: street2,
    squad,
    hits: q.hits,
    many: Math.max(1, Math.round(t.many * q.rivals)),
    once: Math.min(t.once, q.once) + m.more,
    mode,
    every: m.every,
    rolls: m.rolls,
    plan: m.plan,
    block: (n - 1) % STREET,
    light: STREETS[street2 % 3],
    rest: t.rest * m.rest * e.rest,
    wind: Math.max(Math.min(t.wind, WARN), t.wind * m.wind) * e.wind,
    err: t.err * m.err * e.err,
    run: t.run * m.run,
    mate: { rest: t.mate.rest * m.mate, err: t.mate.err * m.mate },
  };
};

export var ARMS = {
  ball: { far: 1, speed: 9.5, hurt: 1, burst: 1, ammo: 1 / 0, again: 0.7 },
  sling: { far: 1.5, speed: 17, hurt: 2, burst: 1, ammo: 4, again: 0.7 },
  cannon: { far: 1.2, speed: 12.5, hurt: 1, burst: 3, ammo: 3, again: 1.1 },
  mega: { far: 3, speed: 9, hurt: 3, burst: 1, ammo: 1, again: 1.2, r: 1.15 },
};

export var PICKUP = { first: 7, every: 13, mega: 0.14 };
export var LEAD = 0.8;
export var RUN = 4;
export var MARCH = 6;
export var GRAVITY = 9;

export var KINDS = {
  block: { hx: 0.34, hz: 0.32, h: [1.6, 1.08, 0.56], life: 1 },
  snowman: { hx: 0.5, hz: 0.5, h: [2.45, 1.65, 1], life: 2 },
  car: { hx: 1.85, hz: 0.8, h: [1.7], life: 1 / 0 },
  bus: { hx: 2.7, hz: 0.9, h: [2.3], life: 1 / 0 },
  heap: { hx: 0.8, hz: 0.8, h: [1.4, 0.8], life: 3 },
  bin: { hx: 0.42, hz: 0.42, h: [1.35], life: 1 / 0 },
  tree: { hx: 0.35, hz: 0.35, h: [3.4], life: 1 / 0 },
  pine: { hx: 0.4, hz: 0.4, h: [3.4], life: 1 / 0 },
  van: { hx: 0.86, hz: 1.86, h: [1.75], life: 1 / 0 },
};

export var WALLS = { fort: 5, castle: 8 };
export var BLOCK = 20;
export var FIELD = { x0: -7.4, x1: 7.4, z0: -3.7, z1: 3.7 };

export var MAPS = [
  [
    ["fort", -4.4, 0],
    ["fort", 4.4, 0],
    ["snowman", -1.5, -2.3],
    ["heap", 1.6, 2.4],
    ["bin", -5.6, 2.9],
    ["heap", 2.6, -2.5],
    ["heap", -2.4, 2.7],
  ],
  [
    ["fort", -4.6, -1.2],
    ["heap", 4.6, 0],
    ["tree", 1.2, -2.6],
    ["tree", -1.4, 2.4],
    ["heap", -4, 2.6],
    ["snowman", 4.2, -2.7],
    ["snowman", 2.4, 2.6],
    ["heap", 1.4, 0],
  ],
  [
    ["fort", -4.8, 0],
    ["car", 3.6, -2.6],
    ["car", 3.2, 2.6],
    ["car", -1.6, -2.7],
    ["bin", 5.6, 0],
    ["heap", -3, 2.6],
    ["heap", 2.2, 0],
  ],
  [
    ["fort", -4.8, 1.2],
    ["bus", 1.2, -2.7],
    ["bin", 5.4, -1.2],
    ["bin", 5.4, 1],
    ["heap", 3.6, 2.6],
    ["heap", -4.2, -2.4],
    ["snowman", -1.2, 2.5],
    ["heap", 2.6, 0.6],
  ],
  [
    ["fort", -4.8, 0],
    ["castle", 4, 0],
    ["heap", -3.6, 2.8],
    ["snowman", -2.6, -2.7],
    ["heap", 1, -2.6],
    ["tree", 0.6, 2.8],
    ["bin", 6.2, 3.2],
  ],
];

var STEPS = [
  ["heap", "car"],
  ["snowman", "heap"],
  ["bin", "heap"],
  ["heap", "tree"],
  ["car", "snowman"],
  ["heap", "bin"],
];

export var longMap = (t, i) => {
  let out = [
      ["fort", -4.8, 0],
      ["heap", -3.4, 2.7],
    ],
    k = i;
  for (let x = -0.8; x < t.far - 6; x += 3.7) {
    if (t.posts.find((p) => x > p - 5.2 && x < p + 4.4)) continue;
    let [a, b] = STEPS[k++ % STEPS.length],
      s = k % 2 ? 1 : -1;
    (out.push([a, x, 2.2 * s]), k % 3 && out.push([b, x + 1.3, -2.3 * s]));
  }
  return (
    t.posts.forEach((p, j) => {
      let last2 = j === t.posts.length - 1;
      (out.push([last2 && t.chief ? "castle" : "fort", p, 0]),
        out.push(["snowman", p - 2.7, j % 2 ? 2.4 : -2.4]),
        out.push(["heap", p + 2.4, j % 2 ? -2.3 : 2.3]),
        last2 && out.push(["bin", p + 3, -1.4]));
    }),
    out
  );
};

export var WINS = 3;

var HALF = [
  [
    ["fort", -4.6, 0],
    ["heap", -2.4, 2.5],
    ["bin", -5.7, -2.9],
    ["snowman", -1.4, -2.2],
  ],
  [
    ["fort", -4.8, -1.2],
    ["car", -1.2, -2.7],
    ["heap", -2.4, 1.3],
    ["snowman", -4.2, 2.9],
  ],
  [
    ["fort", -4.7, 1.2],
    ["tree", -1.1, -0.9],
    ["heap", -2.9, -2.6],
    ["bin", -6, -1.8],
    ["snowman", -0.9, 2.8],
  ],
  [
    ["fort", -4.6, 0],
    ["heap", -1.2, 0.9],
    ["tree", -2.2, -2.7],
    ["snowman", -2.2, 2.9],
    ["bin", -5.8, 2.8],
  ],
];

export var duel = (n, squad, foe) => {
  let half = HALF[(n - 1) % HALF.length];
  return {
    id: "bear",
    name: "Osos",
    duel: !0,
    n,
    squad,
    hits: SQUAD[squad].hits,
    theirs: SQUAD[foe].hits,
    many: foe,
    block: (n - 1) % 5,
    light: STREETS[Math.floor((n - 1) / 2) % 3],
    rest: 3.6,
    mate: { rest: 3.6, err: 0.95 },
    map: [...half, ...half.map(([k, x, z]) => [k, -x, -z || 0])],
  };
};
