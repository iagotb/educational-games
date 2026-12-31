// La forma de la colina en pantalla: la ladera, los carriles y las bolas que crecen arriba.
import * as T from "three";
import { st } from "./state.js";
import { add, bump, E, K, shape, at, slim } from "./clay.js";
import { HILL, HILL_PINES, rise, dug } from "./hill.js";
import { pine, swings, slide, seesaw } from "./props.js";
import { SNOW } from "./kids.js";
import { scene, marks } from "./stage.js";

const onHill = () => !!st.g?.L.hill;
// Altura del suelo en un punto de la calle; fuera de la colina, siempre 0.
export const lift = (x, z) => {
  if (!onHill()) return 0;
  const u = x - st.ox;
  return rise(u) - (z === undefined ? 0 : dug(u, z) * HILL.depth);
};

const FROM = -60;
const TO = 78;

function ground() {
  const xs = [];
  xs.push(FROM, -30);
  for (let x = -9; x < 36; x += HILL.lines.some((l) => Math.abs(l.x - x) < 1.4) ? 0.15 : 0.6) xs.push(x);
  xs.push(48, TO);
  const zs = [-46, -20];
  for (let z = -8; z <= 8; z += 0.4) zs.push(z);
  zs.push(20, 46);
  const pos = [];
  const color = [];
  const uv = [];
  const index = [];
  const snow = new T.Color("#eaf1fc");
  const shade = new T.Color("#9db2d6");
  const c = new T.Color();
  for (const x of xs)
    for (const z of zs) {
      const deep = dug(x, z);
      const steep = (rise(x + 0.3) - rise(x - 0.3)) / 0.6;
      pos.push(x, rise(x) - deep * HILL.depth + 0.02, z);
      uv.push(x / 7, z / 7);
      c.lerpColors(snow, shade, Math.min(1, deep + steep * 0.42)).toArray(color, color.length);
    }
  const n = zs.length;
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: bump, bumpScale: 3 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

// Bordes de nieve de las trincheras, pinos, columpios y la caseta de la cima.
const dressing = () =>
  shape(() =>
    slim(() => {
      for (const { x, parts } of HILL.lines)
        for (const [a, b] of parts) {
          for (let z = a; z <= b; z += 0.95)
            for (const s of [-1, 1])
              E(
                Math.round(z * 3) % 2 ? SNOW : "#e4edfb",
                [x + s * (HILL.half + 0.3), rise(x + s * (HILL.half + 0.3)), z],
                [0.3, s < 0 ? 0.24 : 0.32, 0.58],
              );
          for (let z = a + 0.5; z < b - 0.2; z += 0.75)
            K("#a9794d", [x + HILL.half - 0.05, rise(x) - 0.3, z], [0.05, 0.34, 0.33]);
        }
      const put = (x, z, f, s = 1) => at([x, rise(x), z], [0, x, 0], s, f);
      for (const [x, z, s] of HILL_PINES) put(x, z, () => pine(1), s);
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1;
        put(-7 + i * 1.75 + (i % 3) * 0.5, side * (10.5 + ((i * 7) % 5) * 1.4) + (side > 0 ? 1.5 : 0), () => pine(1), 1.1 + ((i * 5) % 4) * 0.2);
      }
      for (let i = 0; i < 9; i++) put(35.5 + (i % 3) * 1.6, -9 + i * 2.3, () => pine(1), 1.3 + (i % 3) * 0.25);
      at([-4.5, 0, -8.8], [0, 0, 0], 1, () => swings(0, 0));
      at([1.6, 0, -9], [0, 0, 0], 1, () => slide(0, 0));
      at([-1, 0, 9], [0, 0, 0], 1, () => seesaw(0, 0));
    }),
  );

// Tira que sigue la ladera, para pintar un carril.
function ribbon(half) {
  const pos = [];
  const index = [];
  let i = 0;
  for (let x = HILL.end; x <= HILL.start; x += 0.6, i++) {
    pos.push(x, rise(x) + 0.07, -half, x, rise(x) + 0.07, half);
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return geo;
}

let park = null;
function build() {
  const root = new T.Group();
  root.add(ground());
  // La calle llega hasta la entrada del parque.
  const road = new T.Mesh(new T.PlaneGeometry(51, 7.7), new T.MeshStandardMaterial({ color: "#b9c5d8", roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(-34.5, 0.04, 0);
  road.receiveShadow = true;
  root.add(road);
  add(dressing(), root);
  const strip = ribbon(HILL.roll.r);
  const lanes = [0, 1, 2, 3].map(() => {
    const m = new T.Mesh(
      strip,
      new T.MeshBasicMaterial({ color: "#ff6a3a", transparent: true, depthWrite: false, side: T.DoubleSide }),
    );
    m.visible = false;
    root.add(m);
    return m;
  });
  const seeds = [0, 1].map(() => add(marks.mega, root));
  scene.add(root);
  return { root, lanes, seeds };
}

// Enseña u oculta la colina según el nivel.
export function landscape() {
  if (onHill()) park ??= build();
  if (!park) return;
  park.root.visible = onHill();
  park.root.position.x = st.ox;
}

// Carriles marcados y bolas que crecen en la cima.
export function avalanche() {
  if (!onHill() || !park) return;
  const live = [...st.g.rolls, ...st.g.balls.filter((b) => b.hill)];
  park.lanes.forEach((m, i) => {
    const o = live[i];
    m.visible = !!o;
    if (!o) return;
    m.position.z = o.z;
    m.material.opacity = 0.2 + 0.14 * Math.abs(Math.sin(st.clock * 7));
  });
  park.seeds.forEach((m, i) => {
    const o = st.g.rolls[i];
    m.visible = !!o;
    if (!o) return;
    const size = HILL.roll.r * Math.max(0.15, 1 + o.t / o.grow);
    m.scale.setScalar(size);
    m.rotation.y = st.clock * 5;
    m.position.set(o.x, rise(o.x) + size * 0.95, o.z);
  });
}
