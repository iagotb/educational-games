import { st } from "./state.js";
import { add } from "./clay.js";
import { ARM, ARMS, FIELD } from "./data.js";
import { note } from "./mirror.js";
import { GANG } from "./kids.js";
import {
  $,
  FACE,
  near3,
  ran2,
  renderer,
  scene,
  camera,
  sun,
  dummy,
  puffs,
  trails,
  pips,
  flakes,
  paper,
  stamp,
  snowfall,
  burst,
  marks,
  SIZE,
} from "./stage.js";
import { pose } from "./puppet.js";
import { tint2, auras, drivers, driving, standing, goalRing, crateRing, hitRings } from "./battle.js";
import { dial, ON } from "./events.js";
import { camAngle, resize, look, screen } from "./camera.js";
import { lift, avalanche } from "./slope.js";
import { arrows, pointer, steer } from "./input.js";
import { talk, waitOther } from "./versus.js";

export function tick(dt) {
  st.clock += dt;
  for (let t of st.timers) t.s -= dt;
  let due = st.timers.filter((t) => t.s <= 0);
  if (((st.timers = st.timers.filter((t) => t.s > 0)), due.forEach((t) => t.f()), !st.g)) return;
  (st.duel && waitOther(), st.duel?.stuck || st.g.step(dt));
  let list = st.g.events,
    up = lift(st.focus);
  if (((st.g.events = []), st.duel?.host))
    for (let e of list) {
      let q = note(e, st.duel.seq + 1);
      q && (st.duel.seq++, st.duel.log.push([st.clock, q]));
    }
  for (let e of list) ON[e.type]?.(e);
  st.duel && talk();
  let lead =
      st.g.L.far && st.g.me?.x !== void 0 && !st.g.march ? Math.max(0, Math.min(st.g.x1 - FIELD.x1, middle("x", 4))) : 0,
    gap = st.ox + lead - st.focus;
  ((st.focus += Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.min(9, 0.4 + Math.abs(gap) * 1.7))),
    followZ(dt),
    fit(dt),
    look(),
    avalanche(),
    steer());
  for (let p of st.foxes) pose(p, dt, st.clock, st.ox);
  for (let p of st.rivals) pose(p, dt, st.clock, st.ox);
  for (let p of st.leftovers)
    ((p.halo.rotation.y = st.clock * 2.4),
      (p.neck.rotation.z = Math.sin(st.clock * 2 + p.step) * 0.12),
      (p.mark.visible = !1));
  for (let b of st.g.balls)
    ((b.mesh ??= (() => {
      let m2 = add(b.arm === "mega" ? marks.mega : marks.ball, scene);
      return (m2.scale.setScalar(b.arm === "mega" ? ARMS.mega.r : b.arm === "sling" ? 0.3 : 0.22), m2);
    })()),
      b.arm === "mega" &&
        (b.mesh.rotation.set(0, Math.atan2(b.vx, b.vz), 0, "YXZ"),
        (b.mesh.rotation.x = b.turn = (b.turn ?? 0) + dt * 7.8),
        Math.random() < dt * 40 && burst(b.x + st.ox + ran2(-0.5, 0.5), 0.15, b.z + ran2(-0.5, 0.5), 2, 1.5)),
      b.mesh.position.set(b.x + st.ox, b.y + lift(b.x + st.ox), b.z),
      (b.puff = (b.puff ?? 0) - dt) <= 0 &&
        ((b.puff = 0.025),
        st.tail.push({ x: b.x + st.ox, y: b.y, z: b.z, t: 0, c: b.team ? GANG[st.g.L.id].ui : tint2(st.g.kids[b.by]) })),
      (b.seen = st.clock),
      flying.add(b));
  for (let b of flying) (b.gone || b.seen !== st.clock) && (b.mesh.removeFromParent(), flying.delete(b));
  ((st.shake = Math.max(0, st.shake - dt)),
    (st.debris = st.debris.filter((q) => {
      ((q.t += dt), (q.vy -= 14 * dt));
      let o = q.m;
      return (
        (o.position.x += q.vx * dt),
        (o.position.y += q.vy * dt),
        (o.position.z += q.vz * dt),
        (o.rotation.x += q.s * dt),
        (o.rotation.z += q.q * dt),
        o.scale.setScalar(Math.min(1, Math.max(0.01, (1.3 - q.t) * 2.2))),
        q.t < 1.3 ? !0 : (o.removeFromParent(), !1)
      );
    })),
    (st.tail = st.tail.filter((q) => (q.t += dt) < 0.32)),
    (trails.count = Math.min(200, st.tail.length)),
    st.tail.slice(-200).forEach((q, i) => stamp(trails, i, q.x, q.y + lift(q.x), q.z, 0.12 * (1 - q.t / 0.32), q.c)),
    (st.bits = st.bits.filter(
      (b) => (
        (b.t += dt),
        (b.vy -= 9 * dt),
        (b.x += b.vx * dt),
        (b.y += b.vy * dt),
        (b.z += b.vz * dt),
        b.t < 0.8 && b.y > 0
      ),
    )),
    (puffs.count = st.bits.length),
    st.bits.forEach((b, i) => stamp(puffs, i, b.x, b.y + lift(b.x), b.z, b.r * (1 - b.t * 0.7), b.color)),
    flakes.instanceMatrix.count &&
      ((flakes.count = 130),
      snowfall.forEach((f, i) => {
        ((f.y -= f.v * dt),
          f.y < 0 && (f.y += 12),
          stamp(flakes, i, st.focus + f.x + Math.sin(st.clock + i) * 0.3, f.y + up, f.z, f.r));
      })),
    (st.party = st.party.filter((b) => (b.y -= b.v * dt) > 0)),
    (paper.count = st.party.length),
    st.party.forEach((b, i) => {
      (dummy.rotation.set(st.clock * 3 + b.r, st.clock * 2, 0),
        stamp(paper, i, b.x + Math.sin(st.clock * 2 + b.r) * 0.3, b.y + up, b.z, 1.1, b.c));
    }),
    dummy.rotation.set(0, 0, 0));
  for (let m2 of [trails, puffs, flakes, paper])
    ((m2.instanceMatrix.needsUpdate = !0), m2.instanceColor && (m2.instanceColor.needsUpdate = !0));
  let n = 0,
    rx = Math.cos(camAngle),
    rz = -Math.sin(camAngle);
  if (st.live)
    for (let p of [...st.foxes, ...st.rivals]) {
      let k = p.k;
      if (k.hp <= 0 || (k.team && k.state === "aim")) continue;
      let q = st.g.where(k),
        y =
          (near3(2.55, 2.05, k.low) + (st.g.L.id === "rabbit" && k.team ? 0.4 : 0)) * SIZE * (k.chief ? 1.2 : 1) +
          (k.arm === "mega" ? 1.7 : 0);
      for (let i = 0; i < k.full && n < 60; i++) {
        let u = (i - (k.full - 1) / 2) * 0.3;
        stamp(
          pips,
          n++,
          q.x + st.ox + rx * u,
          y + lift(q.x + st.ox, q.z),
          q.z + rz * u,
          0.115,
          i < k.hp ? (k.team ? GANG[st.g.L.id].ui : st.pair ? (driving(k) ? tint2(k) : "#ffd23f") : st.us === "fox" ? "#ff6a2a" : GANG[st.us].ui) : "#ffffff",
        );
      }
    }
  ((pips.count = n),
    (pips.instanceMatrix.needsUpdate = !0),
    pips.instanceColor && (pips.instanceColor.needsUpdate = !0));
  auras.forEach(({ base: meRing, power, tag }, i) => {
    let m = drivers()[i];
    meRing.visible = power.visible = st.live && m?.hp > 0;
    tag.visible = st.pair && meRing.visible;
    if (!meRing.visible) return;
    let base = lift(m.x + st.ox, m.z),
      worn = m.tired > 0,
      u = worn ? 1 - m.tired / ARM.tired : m.power,
      sway = (power.shake = Math.max(0, (power.shake ?? 0) - dt)) > 0 ? Math.sin(st.clock * 60) * 0.1 : 0;
    // En «Juntos», el aro de color avisa en rojo a quien están apuntando.
    let warn = st.pair && !m.duck && threatened(m) && Math.sin(st.clock * 20) > 0;
    tag.material.color.set(warn ? "#ff3b30" : tint2(m));
    for (let r of [meRing, power, tag])
      (r.position.set(m.x + (m.slip ?? 0) + st.ox + sway, 0.06 + base, m.z + m.lean), r.scale.setScalar(1 + Math.sin(st.clock * 5) * 0.04));
    ((power.position.y = 0.08 + base),
      power.geometry.setDrawRange(0, 0),
      (power.arc = u),
      dial(power, u),
      power.material.color.set(worn ? "#8d97ab" : u < 0.35 ? "#ff3b30" : st.pair ? tint2(m) : "#ff8a1f"));
  });
  goalRing.t > 0 &&
    ((goalRing.t -= dt),
    goalRing.material.color.set(st.pair ? tint2(st.g.lead[1]) : "#ff8a1f"),
    (goalRing.material.opacity = Math.min(1, goalRing.t * 3)),
    goalRing.scale.setScalar(1.3 - goalRing.t * 0.5),
    (goalRing.visible = goalRing.t > 0));
  for (let hitRing of hitRings) {
    if (!(hitRing.t > 0)) continue;
    hitRing.t -= dt;
    let w = hitRing.who;
    (hitRing.position.set(w.x + (w.slip ?? 0) + st.ox, 0.07 + lift(w.x + st.ox, w.z), w.z + w.lean),
      (hitRing.material.opacity = Math.min(1, hitRing.t * 3)),
      hitRing.scale.setScalar(1 + hitRing.t * 0.5),
      (hitRing.visible = hitRing.t > 0));
  }
  if (
    ((crateRing.visible = !!st.crate),
    st.crate &&
      ((up = lift(st.crate.position.x, st.crate.position.z)),
      (st.crate.rotation.y = st.clock * 1.8),
      (st.crate.position.y = up + (st.g.pickup?.arm === "mega" ? 1.2 : 1.05) + Math.sin(st.clock * 3) * 0.12),
      crateRing.position.set(st.crate.position.x, 0.06 + up, st.crate.position.z)),
    !st.demo)
  ) {
    let m = drivers()[pointer()],
      aimed = st.live && m?.hp > 0 && !m.duck && threatened(m);
    ($("duck").classList.toggle("now", aimed), $("duck").setAttribute("aria-pressed", !!m?.duck), teach(aimed));
  }
  spy();
}

// ¿Le apuntan, o le va a caer algo encima?
function threatened(m) {
  return (
    st.g.kids.some((k) => k.team && k.state === "aim" && k.at === m) ||
    !!st.g.danger?.(m, 1.6) ||
    (!!st.duel && st.g.balls.some((b) => b.team && st.g.kids[b.by]?.at === m))
  );
}

// Punto medio de los jugadores en pie, algo por delante si van juntos.
function middle(axis, front = 0) {
  let all = standing().map((k) => k[axis]),
    a = Math.min(...all),
    b = Math.max(...all);
  return (a + b) / 2 + Math.max(0, front - (b - a) / 2);
}

// En «Juntos», la cámara se aleja lo justo para que se vea a los dos.
function fit(dt) {
  let to = 1;
  if (st.pair && st.live)
    for (let k of standing()) {
      let [x, y] = screen(k.x + st.ox, 1, k.z),
        off = Math.max(Math.abs((x / innerWidth) * 2 - 1) / 0.86, Math.abs((y / innerHeight) * 2 - 1) / 0.72);
      to = Math.min(to, st.zoom / off);
    }
  st.zoom += (Math.max(0.55, to) - st.zoom) * Math.min(1, dt * 3);
  Math.abs(st.zoom - 1) < 1e-3 && (st.zoom = 1);
}

// La cámara solo se mueve a lo ancho cuando el jugador se mete en un jardín.
function followZ(dt) {
  let z = 0,
    m = st.g.me;
  if (st.g.wide && !st.demo && !st.g.march && m?.z !== void 0) {
    let at = middle("z");
    z = at - Math.max(-2.4, Math.min(2.4, at));
    z = Math.max(st.g.z0 - FIELD.z0, Math.min(st.g.z1 - FIELD.z1, z * 1.4));
  }
  let gap = z - st.focusZ;
  st.focusZ += Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.min(7, 0.2 + Math.abs(gap) * 2.2));
}

// Caritas en el borde para los rivales a tiro que no se ven.
function spy() {
  let box = $("spies"),
    n = 0;
  if (st.live && st.g.wide)
    for (let p of st.rivals) {
      if (p.k.hp <= 0 || !standing().some((k) => st.g.near(p.k, k))) continue;
      let [x, y] = screen(p.k.x + st.ox, 1, p.k.z);
      if (x > -10 && x < innerWidth + 10 && y > -10 && y < innerHeight + 10) continue;
      let img = box.children[n] ?? box.appendChild(new Image());
      n++;
      if (img.src !== FACE[p.gang]) img.src = FACE[p.gang];
      img.alt = "";
      img.hidden = !1;
      img.classList.toggle("aim", p.k.state === "aim");
      img.style.left = Math.max(34, Math.min(innerWidth - 34, x)) + "px";
      img.style.top = Math.max(110, Math.min(innerHeight - 150, y)) + "px";
    }
  for (let i = n; i < box.children.length; i++) box.children[i].hidden = !0;
}

var flying = new Set();
var idle = 0;

function teach(aimed) {
  let t = $("tap"),
    at2 = null,
    me = st.g.lead[pointer()],
    alone = () => !st.g.kids.some((k) => k.team && k.hp > 0 && standing().some((o) => st.g.near(o, k)));
  // Quien ya ha caído no necesita pistas.
  if (st.pair && !(me?.hp > 0)) at2 = null;
  else if (st.live && st.number === 1)
    if (aimed && !st.taught.duck) {
      let r = $("duck").getBoundingClientRect();
      at2 = [r.left + r.width * 0.55, r.top + r.height * 0.5];
    } else if (st.taught.throw)
      st.g.pickup &&
        !st.taught.crate &&
        me.arm === "ball" &&
        (at2 = screen(st.g.pickup.x + st.ox, 0.8, st.g.pickup.z));
    else {
      let k = st.rivals.find((p) => p.k.hp > 0)?.k;
      k && (at2 = screen(k.x + st.ox, 1, k.z));
    }
  else if (
    st.live &&
    st.g.L.far &&
    me.state === "idle" &&
    alone()
  ) {
    if ((idle += 0.016) > 1.6) {
      let c = st.g.covers
        .filter((c2) => st.g.high(c2) > 0.95 && c2.x > me.x + 2.5 && c2.x < me.x + 9 && Math.abs(c2.z) < 4)
        .sort((a, b) => a.x - b.x)[0];
      ((at2 = screen((c ? c.x - c.hx - 0.5 : me.x + 5) + st.ox, 0.4, c ? c.z : me.z)),
        arrows() && !st.pair && (at2 = null));
    }
  } else idle = 0;
  (($("onward").hidden = !(
    st.live &&
    st.g.L.far &&
    alone()
  )),
    t.toggleAttribute("hidden", !at2),
    at2 && ((t.style.left = at2[0] + "px"), (t.style.top = at2[1] + "px")));
}

var frames = 0;
var slow = 0;

export function frame(now) {
  let raw = (now - st.last) / 1e3,
    dt = Math.min(0.05, raw);
  ((st.last = now),
    document.hidden || tick(dt),
    renderer.render(scene, camera),
    ++frames > 40 &&
      frames < 400 &&
      (raw > 0.026 && slow++,
      frames === 180 &&
        slow > 75 &&
        (renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)),
        sun.shadow.mapSize.set(768, 768),
        sun.shadow.map?.dispose(),
        (sun.shadow.map = null),
        resize()),
      frames === 399 && slow > 200 && (sun.castShadow = !1)));
}
