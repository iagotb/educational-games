import { st } from "./state.js";
import { FIELD } from "./data.js";
import { choice } from "./choice.js";
import { $, canvas } from "./stage.js";
import { goalRing, hitRings } from "./battle.js";
import { sfx } from "./sound.js";
import { sight, screen, unit, ground, flash } from "./camera.js";

// Mando que va con el ratón o el dedo. El teclado siempre es el 0.
export var pointer = () => (st.pair ? 1 : 0);

function aim(side, who) {
  ((hitRings[side].who = who), (hitRings[side].t = 0.8));
}

export function touch(x, y) {
  let side = pointer(),
    me = st.g?.lead[side];
  if (!st.live || !(me?.hp > 0)) return;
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
    st.g.hurl(best, side) && aim(side, best);
    return;
  }
  let keys = !st.pair && arrows();
  if (!keys && st.g.pickup && far(...screen(st.g.pickup.x + st.ox, 0.9, st.g.pickup.z)) < reach)
    return (
      st.g.walk(st.g.pickup.x, st.g.pickup.z, side),
      (st.taught.crate = !0),
      sfx.step(),
      flash(goalRing, st.g.pickup.x + st.ox, st.g.pickup.z)
    );
  let m = st.g.where(me);
  if (far(...screen(m.x + st.ox, 0.8, m.z)) < unit() * 0.7) return duck(side);
  let p = ground(x, y, 0.55),
    c = st.g.behind(p.x - st.ox, p.z, side);
  if (c && (c.c.life !== 1 / 0 || me.arm === "mega") && guarded(c.c, me)) {
    st.g.wreck(c.c, side) && aim(side, { x: c.c.x, z: c.c.z, lean: 0 });
    return;
  }
  if (keys) return;
  let q = c && (st.g.wide || c.c.x < 2) ? c : (({ x: x2, z }) => ({ x: x2 - st.ox, z }))(ground(x, y, 0)),
    to = st.g.walk(Math.max(FIELD.x0, Math.min(st.g.x1, q.x)), Math.max(st.g.z0 ?? FIELD.z0, Math.min(st.g.z1 ?? FIELD.z1, q.z)), side);
  to && (sfx.step(), flash(goalRing, to.x + st.ox, to.z));
}

// Tocar un escondite: si lo usa un rival se le tira; si no, se va detrás.
function guarded(c, m) {
  if (!st.g.wide) return c.x > 1.3;
  return (
    Math.hypot(c.x - m.x, c.z - m.z) > 2 &&
    st.g.kids.some((k) => k.team && k.hp > 0 && Math.hypot(k.x - c.x, k.z - c.z) < 2.6 + (c.wall === void 0 ? 0 : 0.8))
  );
}

export function duck(side = pointer()) {
  if (!st.live || !(st.g.lead[side]?.hp > 0)) return;
  (st.g.duck(void 0, side), sfx.duck());
  side === pointer() && ((st.taught.duck = !0), $("duck").classList.remove("now"));
}
canvas.addEventListener("pointerdown", (e) => {
  (e.preventDefault(), st.pair && e.button === 2 ? duck() : touch(e.clientX, e.clientY));
});
$("duck").addEventListener("pointerdown", (e) => {
  (e.preventDefault(), e.stopPropagation(), duck());
});
$("duck").addEventListener("click", (e) => {
  // En «Juntos», el espacio es del teclado aunque el botón tenga el foco.
  e.detail || st.pair || duck();
});
export var arrows = () => st.pair || (choice.move === 1 && !$("moverow").hidden);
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
    if (e.code === "Space") (e.preventDefault(), e.repeat || duck(0));
    else if (arrows() && WAY[e.code]) (e.preventDefault(), held.add(e.code));
    else if (!arrows() && e.code === "ArrowDown" && !e.repeat) (e.preventDefault(), duck());
    else if ((e.code === "KeyX" || e.code === "Enter") && st.live && (e.preventDefault(), !e.repeat)) {
      let k = st.g.handy();
      k && st.g.hurl(k) && aim(0, k);
    }
  }
});

addEventListener("keyup", (e) => held.delete(e.code));
addEventListener("blur", () => held.clear());
addEventListener("contextmenu", (e) => e.preventDefault());
