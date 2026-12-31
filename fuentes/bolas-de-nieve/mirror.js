import { ARMS, FIELD } from "./data.js";
import { createGame } from "./game.js";

var STATES = ["idle", "run", "aim", "throw", "out"];
var GUNS = ["ball", "sling", "cannon", "mega"];
var TOLD = ["throw", "wind", "splat", "chip", "hit", "out", "tired", "ready", "grab", "swap", "boom"];
var r2 = (v) => Math.round(v * 100) / 100 || 0;
var num = (v, a = -99, b = 99) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0);
var arr = (v) => (Array.isArray(v) ? v : []);
var near2 = (a, b, k) => a + (b - a) * k;

export var snap = (g2) => ({
  m: +g2.march,
  o: g2.over === "win" ? 1 : g2.over ? 2 : 0,
  l: g2.lead.map((k) => k.id),
  c: g2.covers.map((c) => c.stage).join(""),
  p: g2.pickup ? [r2(g2.pickup.x), r2(g2.pickup.z), GUNS.indexOf(g2.pickup.arm)] : 0,
  k: g2.kids.map((k) => [
    r2(k.x),
    r2(k.z),
    r2(k.lean),
    r2(k.ry),
    STATES.indexOf(k.state),
    r2(k.low),
    +k.duck,
    r2(k.hp),
    GUNS.indexOf(k.arm),
    k.ammo === 1 / 0 ? -1 : k.ammo,
    r2(k.power),
    r2(k.tired),
    r2(k.cool),
    k.shots.length,
    k.at?.id ?? -1,
  ]),
  b: g2.balls.map((b) => [
    b.id,
    r2(b.x),
    r2(b.y),
    r2(b.z),
    r2(b.vx),
    r2(b.vy),
    r2(b.vz),
    b.team,
    GUNS.indexOf(b.arm),
    b.by,
  ]),
});

export var note = (e, seq) =>
  TOLD.includes(e.type)
    ? [seq, TOLD.indexOf(e.type), e.k?.id ?? -1, e.c ? e.c.id : -1, ...(e.b ? [r2(e.b.x), r2(e.b.y), r2(e.b.z)] : [])]
    : null;

export function obey(g2, [, what, a, b]) {
  if (
    (what === "w" && g2.walk(num(a, FIELD.x0, FIELD.x1), num(b, FIELD.z0, FIELD.z1), 1),
    what === "d" && g2.duck(!!a, 1),
    what === "h")
  ) {
    let k = g2.kids[a];
    k && !k.team && g2.hurl(k, 1);
  }
  what === "c" && g2.covers[a] && g2.wreck(g2.covers[a], 1);
}

export function createMirror(n, mine, theirs, ask2) {
  let g2 = createGame(n, { duel: !0, squad: mine, foe: theirs }),
    flip = (id) => (id < theirs ? mine + id : id - theirs),
    back = (id) => (id < mine ? theirs + id : id - mine),
    pair = g2.covers.map((c) => {
      let best = c,
        d = 1e9;
      for (let o of g2.covers)
        if (o.kind === c.kind) {
          let q = Math.hypot(o.x + c.x, o.z + c.z);
          q < d && ((d = q), (best = o));
        }
      return best;
    }),
    ready = !1,
    held2 = 0;
  g2.events = [];
  let tell = (type, o = {}) => g2.events.push({ type, ...o });
  ((g2.take = (s) => {
    arr(s.k)
      .slice(0, g2.kids.length)
      .forEach((v, i) => {
        let k = g2.kids[flip(i)],
          to = (k.to = {
            x: -num(v[0]),
            z: -num(v[1]),
            lean: -num(v[2]),
            ry: num(v[3]) + Math.PI,
            low: num(v[5], 0, 1),
          }),
          was = k.arm + k.ammo;
        ((k.state = STATES[v[4]] ?? "idle"),
          (k === g2.me && held2 > 0) || (k.duck = !!v[6]),
          (k.hp = num(v[7], 0, k.full)),
          (k.arm = GUNS[v[8]] ?? "ball"),
          (k.ammo = v[9] < 0 ? 1 / 0 : num(v[9])),
          (k.power = num(v[10], 0, 1)),
          (k.tired = num(v[11], 0, 9)),
          (k.cool = num(v[12], 0, 9)),
          (k.shots = Array(num(v[13], 0, 5)).fill(0)),
          (k.at = g2.kids[flip(v[14])] ?? null),
          v[14] < 0 && (k.at = null),
          (!ready || Math.hypot(to.x - k.x, to.z - k.z) > 2.5) && Object.assign(k, to),
          k === g2.me && was !== k.arm + k.ammo && tell("arm", { k }));
      });
    let me = g2.kids[flip(arr(s.l)[1])];
    (me && !me.team && (g2.me = me),
      [...String(s.c)].slice(0, pair.length).forEach((v, i) => {
        let c = pair[i],
          q = num(+v, 0, c.h.length);
        q !== c.stage && (g2.setStage(c, q), tell("crumble", { c }));
      }));
    let p = arr(s.p);
    p.length
      ? g2.pickup ||
        ((g2.pickup = { x: -num(p[0]), z: -num(p[1]), arm: GUNS[p[2]] ?? "sling" }), tell("arrive", { p: g2.pickup }))
      : (g2.pickup = null);
    let seen = new Set();
    for (let v of arr(s.b).slice(0, 40)) {
      seen.add(v[0]);
      let q = { x: -num(v[1]), y: num(v[2]), z: -num(v[3]) },
        u = { vx: -num(v[4]), vy: num(v[5]), vz: -num(v[6]) },
        b = g2.balls.find((b2) => b2.id === v[0]);
      if (b) {
        Object.assign(b, u);
        for (let a of "xyz") b[a] = near2(b[a], q[a], 0.4);
      } else g2.balls.push({ id: v[0], ...q, ...u, team: v[7] ? 0 : 1, arm: GUNS[v[8]] ?? "ball", by: flip(v[9]) });
    }
    for (let b of g2.balls) seen.has(b.id) || (b.gone = !0);
    ((g2.balls = g2.balls.filter((b) => !b.gone)),
      g2.march && !s.m && ((g2.march = !1), tell("fight")),
      !g2.over && s.o && ((g2.over = s.o === 2 ? "win" : "lose"), tell("over", { win: s.o === 2 })),
      (ready = !0));
  }),
    (g2.hear = ([, type, k, c, x, y, z]) => {
      let e = { k: k < 0 ? void 0 : g2.kids[flip(k)], c: c < 0 ? void 0 : pair[c] };
      ((type = TOLD[type]),
        !(!type || (!["splat", "chip", "boom"].includes(type) && !e.k) || (type === "chip" && !e.c)) &&
          ((type === "splat" || type === "boom") && (e.b = { x: -num(x), y: num(y), z: -num(z) }),
          type === "hit" && (e.k.hurt = 0.55),
          tell(type, e)));
    }),
    (g2.step = (dt) => {
      ((g2.time += dt), (held2 -= dt));
      let f = Math.min(1, dt * 15);
      for (let k of g2.kids) {
        k.hurt = Math.max(0, k.hurt - dt);
        let t = k.to;
        if (!t) continue;
        for (let a of ["x", "z", "lean", "low"]) k[a] = near2(k[a], t[a], f);
        let turn = t.ry - k.ry;
        ((turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI), (k.ry += turn * f));
      }
      for (let b of g2.balls)
        ((b.x += b.vx * dt),
          (b.y = Math.max(b.arm === "mega" ? ARMS.mega.r : 0.05, b.y + b.vy * dt)),
          (b.z += b.vz * dt));
    }));
  let can = () => !g2.over && !g2.march && g2.me.hp > 0,
    worn = () => (g2.me.tired > 0 ? (tell("worn", { k: g2.me }), !0) : !1);
  return (
    (g2.walk = (x, z) => (can() ? ((g2.me.duck = !1), (held2 = 0.3), ask2("w", r2(-x), r2(-z)), { x, z }) : null)),
    (g2.duck = (on) => {
      can() && ((g2.me.duck = on ?? !g2.me.duck), (held2 = 0.3), ask2("d", +g2.me.duck));
    }),
    (g2.hurl = (o) =>
      !can() || !o || o.hp <= 0 || worn() ? !1 : ((g2.me.duck = !1), (held2 = 0.3), ask2("h", back(o.id)), !0)),
    (g2.wreck = (c) =>
      !can() || !g2.high(c) || (c.life === 1 / 0 && g2.me.arm !== "mega") || worn()
        ? !1
        : ((g2.me.duck = !1), (held2 = 0.3), ask2("c", pair[c.id].id), !0)),
    g2
  );
}
