import * as T2 from "three";
import { st } from "./state.js";
import { FIELD } from "./data.js";
import { lift } from "./slope.js";
import { calm, renderer, camera, sun, street, v3 } from "./stage.js";

export var camAngle = 0;
export var sight = new T2.Vector3();

export function resize() {
  let w = innerWidth,
    h = innerHeight,
    a = w / h;
  renderer.setSize(w, h, !1);
  let tall = a < 0.95,
    f = tall ? 0.27 : 0.785,
    e = tall ? 0.84 : 0.665;
  (sight.set(-Math.cos(f) * Math.cos(e), Math.sin(e), Math.sin(f) * Math.cos(e)),
    (camAngle = Math.atan2(sight.x, sight.z)));
  let wide = Math.sin(f) * FIELD.x1 + Math.cos(f) * FIELD.z1 + (tall ? 0.7 : 0.9),
    high = (Math.cos(f) * FIELD.x1 + Math.sin(f) * FIELD.z1) * Math.sin(e) + (tall ? 1.6 : 1.1),
    half = Math.max(high, wide / a);
  (Object.assign(camera, { left: -half * a, right: half * a, top: half, bottom: -half }),
    camera.updateProjectionMatrix(),
    look());
}

export function look() {
  let up = lift(st.focus);
  camera.zoom !== st.zoom && ((camera.zoom = st.zoom), camera.updateProjectionMatrix());
  (camera.position.set(st.focus, 0.7 + up, st.focusZ).addScaledVector(sight, 60),
    camera.lookAt(st.focus, 0.7 + up, st.focusZ),
    st.shake > 0 && !calm && (camera.position.y += Math.sin(st.clock * 70) * st.shake * 0.35),
    camera.updateMatrixWorld(),
    street(),
    sun.position.set(st.focus - 12, 24 + up, 5 + st.focusZ),
    sun.target.position.set(st.focus, up, st.focusZ));
}

export var screen = (x, y, z) => {
  let p = v3.set(x, y + lift(x, z), z).project(camera);
  return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
};

export var unit = () => (innerHeight * camera.zoom) / (camera.top - camera.bottom);
var ray = new T2.Raycaster();
var floor = new T2.Plane(new T2.Vector3(0, 1, 0), 0);
var spot = new T2.Vector3();

export var ground = (x, y, h) => {
  ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
  // En la ladera la altura depende del punto: se busca por mitades entre la cima y el pie.
  let low = 0,
    top = lift(1e6);
  for (let i = 0; i < (top ? 14 : 1); i++) {
    let mid = top ? (low + top) / 2 : 0;
    floor.constant = -h - mid;
    ray.ray.intersectPlane(floor, spot);
    lift(spot.x) > mid ? (low = mid) : (top = mid);
  }
  return spot;
};

export var flash = (m, x, z) => {
  (m.position.set(x, 0.06 + lift(x, z), z), (m.visible = !0), (m.t = 0.7));
};
