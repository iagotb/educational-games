import * as T2 from "three";
import { st } from "./state.js";
import { add } from "./clay.js";
import { kidParts } from "./kids.js";
import { H2, near3, ran2, scene, once, marks, SIZE } from "./stage.js";
import { camAngle } from "./camera.js";
import { lift } from "./slope.js";

export function puppet(k, gang) {
  let p = once(gang + (k.look % 5) + k.chief, () => kidParts(gang, k.look, k.chief)),
    root = new T2.Group(),
    legs = [-1, 1].map((s) => add(p.leg, root, 0.15 * s, 0.6, 0)),
    body = new T2.Group();
  (root.add(body), add(p.body, body));
  let neck = new T2.Group();
  (neck.position.set(0, 0.66, 0.02), neck.scale.setScalar(1.08), body.add(neck));
  let well = add(p.head, neck),
    dizzy = add(p.dizzy, neck),
    arms = [-1, 1].map((s) => add(p.arm, body, 0.31 * s, 0.17, 0)),
    ball = add(marks.ball, arms[0], 0, -0.68, 0.14),
    sling2 = add(marks.sling, arms[1], 0, -0.62, 0.2),
    cannon2 = add(marks.cannon, body, 0, -0.02, 0.52),
    mega2 = add(marks.mega, body, 0, 2.28, 0.05),
    mark2 = add(marks.bang, root, 0, 2.25, 0),
    halo = new T2.Group();
  (root.add(halo),
    ball.scale.setScalar(0.2),
    (cannon2.rotation.y = -H2),
    (sling2.rotation.x = 0.3),
    cannon2.scale.setScalar(0.95),
    mega2.scale.setScalar(0.8));
  for (let i = 0; i < 3; i++) {
    let m = add(marks.star, halo, Math.cos(i * 2.1) * 0.5, 0, Math.sin(i * 2.1) * 0.5);
    (m.scale.setScalar(0.42), (m.castShadow = !1));
  }
  return (
    (mark2.castShadow = !1),
    mark2.scale.setScalar(1.15),
    root.scale.setScalar(SIZE * (k.chief ? 1.2 : 1)),
    scene.add(root),
    {
      k,
      gang,
      root,
      body,
      legs,
      arms,
      neck,
      well,
      dizzy,
      ball,
      sling: sling2,
      cannon: cannon2,
      mega: mega2,
      mark: mark2,
      halo,
      swing: 0,
      joy: 0,
      step: Math.random() * 6,
      sit: 0,
    }
  );
}

export function pose(p, dt, clock2, ox2) {
  let { k, root, body, legs, arms } = p,
    out = k.state === "out",
    run = k.state === "run",
    low = out ? 0 : k.low,
    aim = k.state === "aim" || (k.state === "throw" && k.shots.length),
    a = Math.min(1, dt * 16),
    glad = p.joy > 0 && !out;
  ((p.sit = near3(p.sit, out ? 1 : 0, Math.min(1, dt * 9))),
    (p.joy = Math.max(0, p.joy - dt)),
    root.position.set(
      k.x + (k.slip ?? 0) + ox2,
      lift(k.x + ox2, k.z) + (glad
        ? Math.abs(Math.sin(clock2 * 8 + p.step)) * 0.45
        : run
          ? Math.abs(Math.sin(p.step)) * (p.gang === "rabbit" ? 0.42 : 0.09)
          : 0),
      k.z + k.lean,
    ),
    (root.rotation.y = k.ry + (glad ? Math.sin(clock2 * 4 + p.step) * 0.5 : 0)),
    run && (p.step += dt * 13));
  let hip = near3(near3(0.6, 0.3, low), 0.22, p.sit);
  ((body.position.y =
    near3(near3(0.84, 0.42, low), 0.48, p.sit) + (low || out ? 0 : Math.sin(clock2 * 3 + p.step) * 0.012)),
    (body.rotation.x = near3(low * 0.28 + (run ? 0.16 : 0) + (k.hurt ? -0.35 * k.hurt : 0), -0.22, p.sit)),
    (body.rotation.z = k.hurt ? Math.sin(clock2 * 40) * 0.12 : 0),
    (p.neck.position.y = 0.66 - low * 0.14),
    (p.neck.position.z = 0.02 + low * 0.08),
    legs.forEach((m, i) => {
      let s = i ? 1 : -1;
      ((m.position.y = hip),
        (m.rotation.x = near3(
          low ? -1.15 * low : run ? Math.sin(p.step + i * Math.PI) * 0.85 : aim ? 0.25 * s : 0,
          -1.42,
          p.sit,
        )),
        (m.rotation.z = (low * 0.28 + p.sit * 0.25) * s));
    }),
    (p.swing = k.state === "throw" && !k.shots.length ? Math.min(1, p.swing + dt * 7) : 0));
  let big = k.arm === "cannon",
    huge = k.arm === "mega" && !(k.state === "throw" && !k.shots.length),
    right = out
      ? -0.7 + Math.sin(clock2 * 3) * 0.2
      : glad || huge
        ? -2.9
        : big
          ? -1.15
          : aim
            ? -3.7
            : p.swing
              ? near3(-3.7, -0.9, p.swing)
              : low > 0.5
                ? -1.05
                : run
                  ? Math.sin(p.step) * 0.9
                  : -0.12,
    left = out
      ? -0.7 - Math.sin(clock2 * 3) * 0.2
      : glad || huge
        ? -2.9
        : big
          ? -1.15
          : aim
            ? -1.5
            : low > 0.5
              ? -1.05
              : run
                ? -Math.sin(p.step) * 0.9
                : k.arm === "sling"
                  ? -1
                  : -0.12;
  ((arms[0].rotation.x = near3(arms[0].rotation.x, right, a)),
    (arms[1].rotation.x = near3(arms[1].rotation.x, left, a)),
    (arms[0].rotation.z = -(out ? 0.9 : 0.16)),
    (arms[1].rotation.z = out ? 0.9 : 0.16),
    k.tired > 0 &&
      !out &&
      ((arms[0].rotation.x = Math.sin(clock2 * 14) * 0.12),
      (body.rotation.z += 0.1),
      (body.rotation.x += 0.12),
      Math.random() < dt * 7 &&
        st.bits.push({
          x: k.x + ox2 + ran2(-0.2, 0.2),
          y: 2.3,
          z: k.z + k.lean + ran2(-0.2, 0.2),
          vx: ran2(-1, 1),
          vy: 2.4,
          vz: ran2(-1, 1),
          r: 0.075,
          t: 0,
          color: "#4aa8ff",
        })),
    (p.ball.visible =
      !out && !(k.tired > 0) && !big && !huge && !glad && (aim || (k.state === "idle" && k.cool <= 0.25))),
    (p.sling.visible = !out && k.arm === "sling"),
    (p.cannon.visible = !out && big),
    (p.mega.visible = !out && huge));
  let seesStars = out || k.hurt > 0.1;
  ((p.well.visible = !seesStars),
    (p.dizzy.visible = seesStars),
    (p.halo.visible = out),
    (p.halo.position.y = 1.75),
    (p.halo.rotation.y = clock2 * 2.4),
    (p.neck.rotation.z = out ? Math.sin(clock2 * 2 + p.step) * 0.12 : 0),
    (p.neck.rotation.x = low * -0.25),
    (p.mark.visible = k.state === "aim" && k.team === 1 && st.live),
    p.mark.visible &&
      ((p.mark.position.y = 2.2 + Math.abs(Math.sin(clock2 * 9)) * 0.15), (p.mark.rotation.y = camAngle - k.ry)));
}
