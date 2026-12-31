// La colina del parque (nivel 11). Las reglas la tratan como un plano con trincheras
// y carriles; `rise` y `dug` dan la forma que se dibuja.
export const HILL = {
  z0: -7,
  z1: 7,
  // Cuestas entre terrazas: de x a x, y lo que sube cada una.
  ramps: [
    [2.2, 6.7],
    [10.6, 15.6],
    [19.6, 24.6],
  ],
  step: 2.6,
  // Líneas de trincheras, de abajo arriba: x y tramos en z.
  lines: [
    { x: 0, parts: [[-5.8, 5.8]] },
    { x: 8.5, parts: [[-6.9, -1.1], [1.1, 6.9]] },
    { x: 17.5, parts: [[-5.9, 5.9]] },
    { x: 26.5, parts: [[-6.9, -1.1], [1.1, 6.9]] },
  ],
  half: 0.75, // medio ancho de una trinchera
  depth: 0.7,
  lanes: [-5.2, -2.6, 0, 2.6, 5.2],
  start: 31.5, // donde crecen las mega-bolas
  end: -3.6, // donde se deshacen
  safe: 4.5, // a menos distancia, una bola sí alcanza a quien se agacha en la trinchera
  roll: { r: 1.15, hurt: 2, grow: 1.7, first: 4, v0: 3, pull: 1.9, most: 9 },
};

const smooth = (t) => t * t * (3 - 2 * t);
const unit = (t) => Math.max(0, Math.min(1, t));

// Altura del suelo, sin contar las trincheras.
export const rise = (x) => {
  let y = 0;
  for (const [a, b] of HILL.ramps) {
    const t = unit((x - a) / (b - a));
    y += HILL.step * (0.5 * t + 0.5 * smooth(t));
  }
  return y;
};

// Cuánto se hunde el suelo en un punto, de 0 a 1.
export const dug = (x, z) => {
  let deep = 0;
  for (const line of HILL.lines) {
    const across = unit((HILL.half + 0.2 - Math.abs(x - line.x)) / 0.3);
    if (across) for (const [a, b] of line.parts) deep = Math.max(deep, across * unit(Math.min(z - a, b - z) / 0.4 + 0.5));
  }
  return deep;
};

// Escondites de nieve entre líneas: las mega-bolas los rompen.
export const HILL_MAP = [
  ["fort", -4.8, 0],
  ["heap", -3.4, 4.2],
  ["snowman", -3.2, -4.4],
  ["heap", 3.9, -2.7],
  ["snowman", 4.6, 2.5],
  ["heap", 5.2, 5.4],
  ["snowman", 12.6, -2.4],
  ["heap", 13, 2.7],
  ["heap", 12.4, -5.6],
  ["snowman", 13.6, 5.6],
  ["heap", 21.6, 0],
  ["snowman", 22, 4.6],
  ["heap", 22.2, -4.8],
];

// Pinos y juegos del parque, fuera de los carriles.
export const HILL_PINES = [
  [5.6, -7.4, 1.2],
  [11, 7.6, 1.1],
  [14.8, -7.5, 1.3],
  [20, 7.6, 1.2],
  [24, -7.5, 1.1],
  [30.5, 7.7, 1.3],
];
