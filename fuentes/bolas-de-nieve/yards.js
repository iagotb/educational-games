// Los jardines de la calle: una sola tabla para dibujarlos (props.js) y para
// las reglas (game.js). La calle repite estas manzanas cada BLOCK metros.
import { BLOCK } from "./data.js";

// Zona de juego a lo ancho: de la fachada de arriba al fondo del jardín de abajo.
export const WIDE = { z0: -8.2, z1: 8 };
export const FRONT = -9; // fachada de las casas de arriba
export const FENCE = { north: -5.4, south: 5.3, step: 0.46 };

// Cosas que cortan el paso pero no las bolas: medio ancho y medio fondo.
const BARS = {
  mail: [0.22, 0.34],
  hydrant: [0.28, 0.28],
  lamp: [0.14, 0.14],
  hoop: [0.14, 0.14],
  sign: [0.14, 0.14],
  swings: [1.95, 0.8],
  slide: [1.5, 0.55],
  seesaw: [1.55, 0.6],
};

const SOUTH = [
  [-9, 7],
  [-4, 7],
  [1, 7],
  [6, 7],
];

// homes: [color, x, garaje] · fences: [x, tablas] · things: decorado con el que se choca
// solid: también para las bolas · hides: escondites que se rompen
export const YARDS = [
  {
    homes: [
      [0, -5.6, 1],
      [1, 4.6, 1],
    ],
    fences: [
      [-9.6, 7],
      [-4.2, 4],
      [-0.2, 9],
      [6.6, 3],
    ],
    things: [
      ["mail", -2.9, -4.9],
      ["mail", 7, -4.9],
      ["hydrant", -7, -4.7],
    ],
    solid: [["tree", 1.3, -7.3]],
    hides: [
      ["heap", -7.8, -6.9],
      ["snowman", -1.2, -7],
      ["heap", 3.4, -6.9],
      ["heap", -6.6, 6.9],
      ["snowman", -1.6, 6.9],
      ["heap", 3.2, 6.8],
      ["heap", 7.6, 6.9],
    ],
  },
  {
    homes: [],
    fences: [],
    things: [
      ["swings", -4.6, -7.4],
      ["slide", 0.4, -7.3],
      ["seesaw", 7, -6.6],
      ["lamp", -2.6, -5.2],
      ["lamp", 7.4, -5.2],
    ],
    solid: [],
    hides: [
      ["heap", -7.6, -6.4],
      ["snowman", -0.9, -5.5],
      ["heap", 3.5, -6.8],
      ["heap", -7, 7],
      ["bin", -2.6, 6.9],
      ["snowman", 2.6, 7],
      ["heap", 6.8, 6.9],
    ],
  },
  {
    homes: [
      [2, -4.9, 1],
      [3, 5.4, 1],
    ],
    fences: [
      [-9.4, 9],
      [-3.2, 3],
      [1.9, 8],
      [7.6, 3],
    ],
    things: [
      ["mail", 2.6, -4.9],
      ["hydrant", 8.4, -4.7],
      ["hoop", 9.2, -7],
    ],
    solid: [
      ["van", -0.4, -7, "#f2b632"],
      ["tree", -9.4, -7.4],
    ],
    hides: [
      ["heap", -7.4, -6.9],
      ["snowman", 2.6, -7.4],
      ["bin", 4.4, -7.4],
      ["heap", -7.4, 7],
      ["snowman", -2.4, 7],
      ["heap", 2, 6.9],
      ["heap", 7.2, 6.9],
    ],
  },
  {
    homes: [
      [4, -5.4, 0],
      [5, 5, 0],
    ],
    fences: [
      [-9.5, 8],
      [-3.6, 3],
      [1, 8],
      [7, 4],
    ],
    things: [
      ["mail", -3.3, -4.9],
      ["sign", -1.4, -4.8],
      ["hoop", -1.8, -6.6],
      ["lamp", 9, -4.9],
    ],
    solid: [["pine", 0, -7.6]],
    hides: [
      ["heap", -7.5, -6.9],
      ["snowman", 2.6, -7],
      ["bin", 4, -7.4],
      ["heap", -6.4, 7],
      ["heap", -2, 6.8],
      ["snowman", 3, 7],
      ["bin", 7.4, 6.9],
    ],
  },
  {
    homes: [
      [1, -5.8, 1],
      [2, 4.4, 1],
    ],
    fences: [
      [-9.6, 7],
      [-4.4, 3],
      [-0.1, 9],
      [6.4, 3],
    ],
    things: [
      ["mail", -3.6, -4.9],
      ["hydrant", 1.8, -4.7],
      ["lamp", -6.8, -4.9],
    ],
    solid: [["tree", 1.4, -7.3]],
    hides: [
      ["heap", -7.9, -6.9],
      ["snowman", -1.6, -6.9],
      ["heap", 3.2, -6.9],
      ["snowman", -6.8, 7],
      ["heap", -2.6, 6.9],
      ["bin", 1.8, 7],
      ["heap", 6.8, 6.8],
    ],
  },
];

const fenceBar = ([x, n], z) => {
  const half = (n * FENCE.step) / 2;
  return { x: x + half, z, hx: half + 0.1, hz: 0.08 };
};
const porch = ([, x]) => ({ x: x + 1.1, z: FRONT + 0.75, hx: 1.45, hz: 0.8 });

const BLOCKS = YARDS.map(({ homes, fences, things, solid, hides }) => ({
  bars: [
    ...homes.map(porch),
    ...fences.map((f) => fenceBar(f, FENCE.north)),
    ...SOUTH.map((f) => fenceBar(f, FENCE.south)),
    ...things.map(([kind, x, z]) => ({ x, z, hx: BARS[kind][0], hz: BARS[kind][1] })),
    { x: -1.6, z: 5.2, hx: 0.22, hz: 0.34 },
  ],
  solid,
  hides,
}));

export { SOUTH };

// Lo que hay en los jardines entre x0 y x1, en coordenadas de una batalla que empieza en `from`.
export function yards(from, x0, x1) {
  const out = { bars: [], solid: [], hides: [] };
  for (let i = Math.floor((from + x0) / BLOCK) - 1; i * BLOCK - from < x1 + BLOCK; i++) {
    const shift = i * BLOCK - from;
    const { bars, solid, hides } = BLOCKS[((i % 5) + 5) % 5];
    const inside = (x, margin) => x + shift > x0 - margin && x + shift < x1 + margin;
    for (const b of bars) if (inside(b.x, b.hx + 1)) out.bars.push({ ...b, x: b.x + shift });
    for (const [kind, x, z] of solid) if (inside(x, 1)) out.solid.push([kind, x + shift, z]);
    for (const [kind, x, z] of hides) if (inside(x, -0.4)) out.hides.push([kind, x + shift, z]);
  }
  return out;
}
