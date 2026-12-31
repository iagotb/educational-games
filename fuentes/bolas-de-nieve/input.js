import { st } from "./state.js";
import { FIELD } from "./data.js";
import { choice } from "./choice.js";
import { $, canvas } from "./stage.js";
import { goalRing, hitRing } from "./battle.js";
import { sfx } from "./sound.js";
import { sight, screen, unit, ground, flash } from "./camera.js";

export function touch(x, y) {
  if (!st.live) return;
  let reach = Math.max(46, unit() * 1.15),
    far = (a, b) => Math.hypot(a - x, b - y),
    best = null,
    d = reach;
  for (let p2 of st.rivals)
    if (p2.k.hp > 0) {
      let q2 = st.g.where(p2.k),
        e = far(...screen(q2.x + st.ox, st.g.tall(p2.k) * 0.65, q2.z));
      e < d && ((d = e), (best = p2.k));
    }
  if (best) {
    st.g.hurl(best) && ((hitRing.who = best), (hitRing.t = 0.8));
    return;
  }
  if (!arrows() && st.g.pickup && far(...screen(st.g.pickup.x + st.ox, 0.9, st.g.pickup.z)) < reach)
    return (
      st.g.walk(st.g.pickup.x, st.g.pickup.z),
      (st.taught.crate = !0),
      sfx.step(),
      flash(goalRing, st.g.pickup.x + st.ox, st.g.pickup.z)
    );
  let m = st.g.where(st.g.me),
    keys = arrows();
  if (far(...screen(m.x + st.ox, 0.8, m.z)) < unit() * 0.7) return duck();
  let p = ground(x, y, 0.55),
    c = st.g.behind(p.x - st.ox, p.z);
  if (
    c &&
    c.c.x > (st.g.L.far ? st.g.me.x + 2.2 : 1.3) &&
    (c.c.life !== 1 / 0 || st.g.me.arm === "mega") &&
    !(st.g.L.far && !st.g.kids.some((k) => k.team && k.hp > 0 && Math.abs(k.x - c.c.x) < 3.5))
  ) {
    st.g.wreck(c.c) && ((hitRing.who = { x: c.c.x, z: c.c.z, lean: 0 }), (hitRing.t = 0.8));
    return;
  }
  if (keys) return;
  let q = c && c.c.x < (st.g.L.far ? 99 : 2) ? c : (({ x: x2, z }) => ({ x: x2 - st.ox, z }))(ground(x, y, 0)),
    to = st.g.walk(Math.max(FIELD.x0, Math.min(st.g.x1, q.x)), Math.max(FIELD.z0, Math.min(FIELD.z1, q.z)));
  to && (sfx.step(), flash(goalRing, to.x + st.ox, to.z));
}

export function duck() {
  st.live && (st.g.duck(), (st.taught.duck = !0), sfx.duck(), $("duck").classList.remove("now"));
}
canvas.addEventListener("pointerdown", (e) => {
  (e.preventDefault(), touch(e.clientX, e.clientY));
});
$("duck").addEventListener("pointerdown", (e) => {
  (e.preventDefault(), e.stopPropagation(), duck());
});
$("duck").addEventListener("click", (e) => {
  e.detail || duck();
});
export var arrows = () => choice.move === 1 && !$("moverow").hidden;
export var held = new Set();

var WAY = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
};

export function steer() {
  if (!st.live || !arrows()) {
    st.g.steer = null;
    return;
  }
  let r = 0,
    u = 0;
  for (let k of held) ((r += WAY[k][0]), (u += WAY[k][1]));
  if (!r && !u) {
    st.g.steer = null;
    return;
  }
  innerWidth > innerHeight && !u && (u = r * 0.45);
  let f = Math.hypot(sight.x, sight.z),
    dx = -sight.x / f,
    dz = -sight.z / f,
    x = -dz * r + dx * u,
    z = dx * r + dz * u,
    d = Math.hypot(x, z);
  ((st.g.steer = { x: x / d, z: z / d }), (st.taught.run = !0));
}

addEventListener("keydown", (e) => {
  if (!st.demo) {
    if (e.code === "Space") (e.preventDefault(), e.repeat || duck());
    else if (arrows() && WAY[e.code]) (e.preventDefault(), held.add(e.code));
    else if (!arrows() && e.code === "ArrowDown" && !e.repeat) (e.preventDefault(), duck());
    else if ((e.code === "KeyX" || e.code === "Enter") && st.live && (e.preventDefault(), !e.repeat)) {
      let k = st.g.handy();
      k && st.g.hurl(k) && ((hitRing.who = k), (hitRing.t = 0.8));
    }
  }
});

addEventListener("keyup", (e) => held.delete(e.code));
addEventListener("blur", () => held.clear());
addEventListener("contextmenu", (e) => e.preventDefault());
