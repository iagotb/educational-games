import * as T2 from "three";
import { st } from "./state.js";
import { bump, E, L, shape, add, at } from "./clay.js";
import { BLOCK } from "./data.js";
import { GANG, head, ballShape, star, bang } from "./kids.js";
import { block, ends, GEARS } from "./props.js";

export var $ = (id) => document.getElementById(id);
export var H2 = Math.PI / 2;
export var near3 = (a, b, k) => a + (b - a) * k;
export var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export var ran2 = (a, b) => a + Math.random() * (b - a);
export var renderer = new T2.WebGLRenderer({ antialias: !0, alpha: !0, powerPreference: "high-performance" });
renderer.shadowMap.enabled = !0;
renderer.shadowMap.type = T2.PCFShadowMap;
export var canvas = renderer.domElement;
export var scene = new T2.Scene();
export var camera = new T2.OrthographicCamera(-1, 1, 1, -1, 1, 160);
var hemi = new T2.HemisphereLight();
export var sun = new T2.DirectionalLight();
scene.add(hemi, sun, sun.target);
sun.castShadow = !0;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.bias = -8e-4;
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -12, near: 1, far: 70 });

var photo = (geo, size, ry = -0.25) => {
  let s = new T2.Scene(),
    c = new T2.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0.1, 20),
    d = new T2.DirectionalLight("#fff1dc", 2.35);
  (d.position.set(-3, 5, 6), s.add(new T2.HemisphereLight("#f1f6ff", "#b4c4e2", 2), d));
  let m = add(geo, s);
  m.rotation.y = ry;
  let q = new T2.Box3().setFromObject(m).getCenter(new T2.Vector3());
  (c.position.set(q.x, q.y, 8),
    renderer.setPixelRatio(1),
    renderer.setSize(160, 160, !1),
    renderer.setClearColor(0, 0),
    renderer.render(s, c));
  let url = canvas.toDataURL();
  return (geo.dispose(), url);
};

export var FACE = {};

for (let g2 in GANG)
  FACE[g2] = photo(
    shape(() => head(g2, 0)),
    g2 === "rabbit" ? 1.6 : 1.3,
  );

export var GEAR = {
  sling: photo(GEARS.sling(), 1.25, 0.3),
  cannon: photo(GEARS.cannon(), 1.3, -0.2),
  mega: photo(GEARS.mega(), 2.6, 0.2),
};

export var DUCKED = Object.fromEntries(
  ["fox", "bear"].map((gang) => [
    gang,
    photo(
      shape(() => {
        let c = GANG[gang];
        (at([0, 0.42, 0], [0.2, 0, 0], 1, () => {
          (E(c.coat, [0, 0, 0], [0.4, 0.36, 0.34]), E(c.trim, [0, 0.32, 0.02], [0.3, 0.1, 0.28]));
        }),
          at([0, 0.95, 0.1], [0.1, 0, 0], 1, () => head(gang, 0)));
        for (let s of [-1, 1])
          (E(c.coat, [0.4 * s, 0.45, 0.2], [0.14, 0.2, 0.16]), E("#4a3a35", [0.22 * s, 0.1, 0.28], [0.16, 0.11, 0.2]));
        (L(
          "#fffaf0",
          [
            [-0.8, 1.55, 0],
            [-0.8, 0.75, 0],
          ],
          [0.09, 0.09],
        ),
          L(
            "#fffaf0",
            [
              [0.8, 1.55, 0],
              [0.8, 0.75, 0],
            ],
            [0.09, 0.09],
          ));
        for (let s of [-1, 1])
          for (let q of [-1, 1])
            L(
              "#fffaf0",
              [
                [0.8 * s, 0.7, 0],
                [0.8 * s + 0.22 * q, 0.98, 0],
              ],
              [0.09, 0.09],
            );
      }),
      2.05,
      0,
    ),
  ]),
);

document.body.prepend(canvas);
renderer.setClearColor("#dbe8f8", 1);

var plane = (w, d, color, y, z, scale) => {
  let t = bump.clone();
  (t.repeat.set(w / scale, d / scale), (t.needsUpdate = !0));
  let m = new T2.Mesh(
    new T2.PlaneGeometry(w, d),
    new T2.MeshStandardMaterial({ color, roughness: 0.95, bumpMap: t, bumpScale: 3 }),
  );
  return ((m.rotation.x = -H2), m.position.set(0, y, z), (m.receiveShadow = !0), scene.add(m), m);
};

var floors = [plane(210, 90, "#eaf1fc", 0, 0, 7), plane(210, 7.7, "#b9c5d8", 0.008, 0, 5)];
var blocks = Array.from({ length: 5 }, (_, i) => add(block(i), scene, i * BLOCK, 0, 0));
export var edges = [add(ends(-1), scene, -31, 0, 0), add(ends(1), scene, 0, 0, 0)];
edges.forEach((m) => (m.castShadow = !1));

var glowMap = (() => {
  let c = document.createElement("canvas");
  c.width = c.height = 64;
  let x = c.getContext("2d"),
    g2 = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  return (
    g2.addColorStop(0, "rgba(255,176,70,1)"),
    g2.addColorStop(1, "rgba(255,176,70,0)"),
    (x.fillStyle = g2),
    x.fillRect(0, 0, 64, 64),
    new T2.CanvasTexture(c)
  );
})();

var glows = [];

for (let b of blocks)
  for (let [x, z] of [
    [-7, -4.4],
    [3, -4.4],
    [-2, 4.8],
    [8, 4.8],
  ]) {
    let m = new T2.Mesh(
      new T2.PlaneGeometry(9, 9),
      new T2.MeshBasicMaterial({
        map: glowMap,
        transparent: !0,
        opacity: 0.42,
        blending: T2.AdditiveBlending,
        depthWrite: !1,
      }),
    );
    ((m.rotation.x = -H2), m.position.set(x, 0.03, z), b.add(m), glows.push(m));
  }

var LIGHT = {
  day: ["#f1f6ff", "#b4c4e2", 2, "#fff1dc", 2.35, "#dbe8f8"],
  dusk: ["#dcd9ff", "#9c9fd6", 1.75, "#ffcfa0", 1.9, "#e3cfe6"],
  night: ["#8fa6e0", "#4a5590", 1.55, "#a9bcff", 1.35, "#39457a"],
};

export function weather(kind) {
  let [a, b, c, d, e, f] = LIGHT[kind];
  (hemi.color.set(a),
    hemi.groundColor.set(b),
    (hemi.intensity = c),
    sun.color.set(d),
    (sun.intensity = e),
    renderer.setClearColor(f, 1));
  for (let m of glows) m.visible = kind === "night";
}

export var street = () => {
  blocks.forEach((m, i) => {
    ((m.position.x = i * BLOCK + 5 * BLOCK * Math.round((st.focus - i * BLOCK) / (5 * BLOCK))),
      (m.visible = !st.g?.L.hill || m.position.x < st.ox - 5),
      (m.castShadow = Math.abs(m.position.x - st.focus) < 14));
  });
  for (let f of floors) f.visible = !st.g?.L.hill;
  for (let f of floors) f.position.x = Math.round(st.focus / 35) * 35;
};

var swarm = (n, geo, mat) => {
  let m = new T2.InstancedMesh(geo, mat, n);
  return ((m.frustumCulled = !1), (m.count = 0), scene.add(m), m);
};

export var dummy = new T2.Object3D();
var tint = new T2.Color();
export var v3 = new T2.Vector3();
var dot = new T2.SphereGeometry(1, 7, 5);
export var puffs = swarm(220, dot, new T2.MeshStandardMaterial({ roughness: 0.9 }));
export var trails = swarm(200, dot, new T2.MeshBasicMaterial());
export var pips = swarm(
  60,
  new T2.SphereGeometry(1, 10, 7),
  new T2.MeshBasicMaterial({ depthTest: !1, transparent: !0 }),
);
export var flakes = swarm(
  calm ? 0 : 130,
  new T2.SphereGeometry(1, 5, 4),
  new T2.MeshBasicMaterial({ color: "#ffffff" }),
);

export var paper = swarm(
  90,
  new T2.SphereGeometry(0.1, 7, 5).scale(1, 1, 0.3),
  new T2.MeshStandardMaterial({ roughness: 0.8 }),
);

export var stamp = (m, i, x, y, z, s, color) => {
  (dummy.position.set(x, y, z),
    dummy.scale.setScalar(s),
    dummy.updateMatrix(),
    m.setMatrixAt(i, dummy.matrix),
    color && m.setColorAt(i, tint.set(color)));
};

export var snowfall = Array.from({ length: 130 }, () => ({
  x: ran2(-16, 16),
  y: ran2(0, 12),
  z: ran2(-12, 14),
  v: ran2(0.8, 1.7),
  r: ran2(0.03, 0.06),
}));

export var burst = (x, y, z, n, force, color) => {
  for (let i = 0; i < n && st.bits.length < 220; i++) {
    let a = ran2(0, 6.28),
      f = ran2(0.3, 1) * force;
    st.bits.push({
      x,
      y,
      z,
      vx: Math.cos(a) * f,
      vy: ran2(1, 1.4 + force),
      vz: Math.sin(a) * f,
      r: ran2(0.05, 0.15),
      t: 0,
      color: color ?? "#ffffff",
    });
  }
};

export var confetti = () => {
  calm ||
    (st.party = Array.from({ length: 90 }, (_, i) => ({
      x: st.focus + ran2(-7, 7),
      y: ran2(6, 12),
      z: ran2(-4, 4),
      v: ran2(2, 4),
      r: ran2(0, 6),
      c: ["#e2542f", "#ffd23f", "#4fc36a", "#4aa8ff", "#b48ad0"][i % 5],
    })));
};

var kept = {};
export var once = (key2, make2) => (kept[key2] ??= make2());

export var marks = {
  star: star(),
  bang: bang(),
  ball: ballShape(),
  sling: GEARS.sling(),
  cannon: GEARS.cannon(),
  mega: GEARS.mega(),
};

export var SIZE = 1.16;
