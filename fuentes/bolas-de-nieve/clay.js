import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

var COLOR = {
  wall: "#f4b78c",
  wall2: "#e99f77",
  floor: "#e8d3b0",
  floor2: "#d9b98c",
  skin: "#3d5a8a",
  belly: "#fbf3e4",
  beak: "#f39a3d",
  tie: "#e0524d",
  tray: "#e6ecec",
  eye: "#1e2330",
  white: "#fffaf0",
  red: "#dd4a42",
  green: "#6fae5b",
  lime: "#a9c94f",
  lemon: "#fbe04e",
  grape: "#7d4f9e",
  coco: "#7b5136",
  kiwi: "#8d6b3f",
  pulp: "#a8cf55",
  cherry: "#b8232f",
  black: "#2c2f3a",
  ash: "#6d6a70",
  wood: "#c08a55",
  dgreen: "#4c8a48",
  yellow: "#f5c847",
  orange: "#f08a3a",
  brown: "#8a5a3a",
  frog: "#8fc6a0",
  pink: "#f3a0a0",
  purple: "#8b6bb0",
  sky: "#a9dbe6",
  inside: "#7a4a35",
  off: "#dcc3a4",
};

var seed = 7;
var rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

var canvasTexture = (n, draw) => {
  let c = document.createElement("canvas");
  ((c.width = c.height = n), draw(c.getContext("2d"), n));
  let t = new T.CanvasTexture(c);
  return ((t.wrapS = t.wrapT = T.RepeatWrapping), t);
};

export var bump = canvasTexture(512, (x, n) => {
  ((x.fillStyle = "#808080"), x.fillRect(0, 0, n, n));
  for (let i = 0; i < 420; i++) {
    let r = 8 + rnd() * 34,
      a = rnd() * n,
      b = rnd() * n,
      g2 = x.createRadialGradient(a, b, 0, a, b, r),
      d = rnd() > 0.5 ? 255 : 0;
    (g2.addColorStop(0, `rgba(${d},${d},${d},.16)`),
      g2.addColorStop(1, `rgba(${d},${d},${d},0)`),
      (x.fillStyle = g2),
      x.fillRect(a - r, b - r, 2 * r, 2 * r));
  }
  for (let k = 0; k < 16; k++) {
    let a = rnd() * n,
      b = rnd() * n;
    ((x.strokeStyle = "rgba(0,0,0,.13)"), (x.lineWidth = 1.6));
    for (let r = 4; r < 32; r += 5) (x.beginPath(), x.ellipse(a, b, r, r * 1.35, k, 0, 6.3), x.stroke());
  }
});

var clay = new T.MeshStandardMaterial({ vertexColors: !0, roughness: 0.76, bumpMap: bump, bumpScale: 2 });
var parts = [];
var base = new T.Matrix4();
var light = !1;

var M = (p, rot = [0, 0, 0], s = 1) =>
  new T.Matrix4().compose(
    new T.Vector3(...p),
    new T.Quaternion().setFromEuler(new T.Euler(...rot)),
    new T.Vector3(s, s, s),
  );

var piece = (geo, color, m, wobble = !0) => {
  let n = geo.attributes.position,
    v = new T.Vector3(),
    s = rnd() * 9;
  if (wobble) {
    for (let i = 0; i < n.count; i++) {
      v.fromBufferAttribute(n, i);
      let k = 1 + 0.012 * Math.sin(v.x * 9 + s) + 0.012 * Math.sin(v.y * 8 + s * 2) + 0.01 * Math.sin(v.z * 10 + s);
      n.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    geo.computeVertexNormals();
  }
  let c = new T.Color(COLOR[color] ?? color),
    a = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) c.toArray(a, i * 3);
  (geo.setAttribute("color", new T.BufferAttribute(a, 3)),
    geo.applyMatrix4(m).applyMatrix4(base),
    parts.push(geo.index ? geo : mergeVertices(geo)));
};

export var E = (c, p, r, rot) => {
  r = Array.isArray(r) ? r : [r, r, r];
  let m = Math.max(...r);
  piece(
    new T.SphereGeometry(
      1,
      ...(light ? (m > 0.5 ? [10, 6] : m > 0.15 ? [8, 5] : [6, 4]) : m > 0.3 ? [18, 12] : m > 0.15 ? [12, 8] : [8, 6]),
    ).scale(...r),
    c,
    M(p, rot),
    m > 0.1,
  );
};

export var B = (c, p, h, rot) =>
  piece(
    new RoundedBoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2, 1, Math.min(Math.min(...h) * 0.7, 0.16)),
    c,
    M(p, rot),
    !1,
  );

export var C = (c, p, top, bottom, h, rot) => {
  let b = Math.min(h * 0.45, 0.09),
    pts = [
      [0, -h / 2],
      [bottom - b, -h / 2],
      [bottom, -h / 2 + b],
      [top, h / 2 - b],
      [top - b, h / 2],
      [0, h / 2],
    ].map((q) => new T.Vector2(...q));
  piece(
    new T.LatheGeometry(
      new T.SplineCurve(pts).getPoints(light ? 5 : 8).map((v) => new T.Vector2(Math.max(0, v.x), v.y)),
      light ? 9 : 16,
    ),
    c,
    M(p, rot),
    top < 0.4,
  );
};

export var L = (c, pts, r) => {
  let curve =
      pts.length > 2
        ? new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)))
        : new T.LineCurve3(...pts.map((q) => new T.Vector3(...q))),
    rad = (u) => {
      let k = u * (r.length - 1),
        i = Math.min(r.length - 2, k | 0);
      return r[i] + (r[i + 1] - r[i]) * (k - i);
    },
    N2 = light ? (pts.length > 2 ? 5 : 1) : pts.length > 2 ? 8 : 2,
    K2 = light ? 5 : 8,
    g2 = new T.TubeGeometry(curve, N2, 1, K2),
    a = g2.attributes.position;
  for (let i = 0; i <= N2; i++) {
    let q = curve.getPointAt(i / N2),
      s = rad(i / N2);
    for (let j = 0; j <= K2; j++) {
      let n = i * (K2 + 1) + j;
      a.setXYZ(n, q.x + (a.getX(n) - q.x) * s, q.y + (a.getY(n) - q.y) * s, q.z + (a.getZ(n) - q.z) * s);
    }
  }
  (g2.computeVertexNormals(), piece(g2, c, M([0, 0, 0]), !1));
  for (let u of [0, 1])
    piece(new T.SphereGeometry(rad(u), ...(light ? [5, 4] : [8, 6])), c, M(curve.getPointAt(u).toArray()), !1);
};

export var shape = (draw) => {
  ((parts = []), draw());
  for (let g2 of parts)
    for (let k in g2.attributes) ["position", "normal", "uv", "color"].includes(k) || g2.deleteAttribute(k);
  return mergeGeometries(parts);
};

export var add = (geo, parent, x = 0, y = 0, z = 0) => {
  let m = new T.Mesh(geo, clay);
  return (m.position.set(x, y, z), (m.castShadow = m.receiveShadow = !0), parent.add(m), m);
};

export var at = (p, rot, s, draw) => {
  let was = base;
  ((base = was.clone().multiply(M(p, rot, s))), draw(), (base = was));
};

export var slim = (draw) => {
  ((light = !0), draw(), (light = !1));
};

export var slab = (c, pts, h, p = [0, 0, 0], rot, r = 0.07) => {
  let s = new T.Shape(pts.map((q) => new T.Vector2(...q))),
    g2 = new T.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: !0,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 1,
      curveSegments: 6,
    }).translate(0, 0, -h / 2);
  (g2.clearGroups(), piece(g2, c, M(p, rot), !1));
};

export var spike = (c, p, r, h, dir, sides = 6) => {
  let g2 = new T.ConeGeometry(r, h, sides).translate(0, h / 2, 0).toNonIndexed();
  (g2.computeVertexNormals(),
    g2.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...dir).normalize()),
    ),
    piece(g2, c, M(p), !1));
};

export var K = (c, p, h, rot) => piece(new T.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), c, M(p, rot), !1);
