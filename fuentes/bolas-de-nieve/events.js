import { st } from "./state.js";
import { add } from "./clay.js";
import { STREET, MODES, TEAMS } from "./data.js";
import { remember } from "./choice.js";
import { $, ran2, scene, burst, confetti, marks } from "./stage.js";
import { after, wipe, auras, drivers, driving, wallMesh, battle2, say, announce, hud } from "./battle.js";
import { sfx } from "./sound.js";
import { duelOver } from "./versus.js";
import { cover } from "./menu.js";
import { pointer } from "./input.js";

export var dial = (power, u) => power.geometry.setDrawRange(0, Math.round(u * 36) * 48);

// Se ha ganado el último nivel del modo más difícil: fiesta y vuelta al menú.
function champions() {
  remember(1, st.mode);
  for (let p of st.foxes) p.joy = 9;
  after(0.7, () => say("¡Sois los campeones de la nieve!", "#e2542f"));
  for (let s of [1.2, 2.8, 4.4, 6]) after(s, () => (confetti(), sfx.win()));
  after(8.2, () => $("white").classList.add("on"));
  after(9, cover);
}

export var ON = {
  fight() {
    st.demo ||
      ((st.live = !0),
      ($("banner").hidden = !0),
      (st.leftovers = wipe(st.leftovers)),
      (st.walls = st.walls.filter((w) => w.n === st.number || (w.mesh?.removeFromParent(), !1))),
      hud(),
      sfx.go());
  },
  throw({ k, arm }) {
    (sfx.throw(driving(k)),
      (arm ?? k.arm) === "mega" && sfx.mega(),
      driving(k) && (k === st.g.lead[pointer()] && (st.taught.throw = !0), hud()));
  },
  arm: hud,
  wind({ k }) {
    k.team && sfx.tick();
  },
  splat({ b, c }) {
    (burst(b.x + st.ox, Math.max(0.1, b.y), b.z, c ? 7 : 5, 1.6), sfx.splat(0.5));
  },
  crumble({ c }) {
    let w = st.walls.find((w2) => w2.c === c),
      by = !st.g.high(c) && st.g.balls.find((b) => b.arm === "mega" && Math.hypot(b.x - c.x, b.z - c.z) < 4);
    (by &&
      w.mesh &&
      (st.debris.push({
        m: w.mesh,
        vx: by.vx * ran2(0.5, 0.9),
        vy: ran2(5, 8),
        vz: by.vz * 0.7 + ran2(-2.5, 2.5),
        s: ran2(-7, 7),
        q: ran2(-5, 5),
        t: 0,
      }),
      (w.mesh = null),
      (st.shake = 0.25)),
      c.fixed || wallMesh(w),
      burst(c.x + st.ox, st.g.high(c) + 0.2, c.z, 12, 2.4, "#e4edfb"),
      sfx.crumble());
  },
  chip({ c }) {
    burst(c.x + st.ox, st.g.high(c), c.z, 5, 1.6, "#e4edfb");
  },
  hit({ k, by }) {
    let p = st.g.where(k);
    if ((burst(p.x + st.ox, 1.7, p.z, 16, 2.6), sfx.hit(k.team === 1), driving(k) && navigator.vibrate))
      try {
        navigator.vibrate(60);
      } catch {}
  },
  out({ k }) {
    (sfx.out(k.team === 1), hud());
  },
  swap() {
    hud();
  },
  // Crece una mega-bola en la cima.
  rumble() {
    sfx.rumble();
  },
  roll() {
    sfx.mega();
  },
  boom({ b }) {
    (burst(b.x + st.ox, 0.9, b.z, 46, 4.6),
      burst(b.x + st.ox, 0.4, b.z, 16, 3, "#e4edfb"),
      (st.shake = 0.45),
      sfx.boom());
  },
  tired({ k }) {
    driving(k) && sfx.tired();
  },
  ready({ k }) {
    driving(k) && sfx.ready();
  },
  worn({ k }) {
    driving(k) && (sfx.worn(), (auras[drivers().indexOf(k)].power.shake = 0.3));
  },
  arrive({ p }) {
    ((st.crate = add(marks[p.arm], scene, p.x + st.ox, 1, p.z)),
      st.crate.scale.setScalar(p.arm === "mega" ? 1 : 1.35),
      sfx.arrive());
  },
  grab({ k }) {
    (st.crate?.removeFromParent(), (st.crate = null), burst(k.x + st.ox, 1, k.z, 8, 2, "#ffd23f"), sfx.grab(), hud());
  },
  over({ win }) {
    if (((st.live = !1), $("duck").classList.remove("now"), st.duel)) return duelOver(win);
    if (st.demo) return after(3, () => battle2(1 + Math.floor(Math.random() * 5), { fresh: !0 }));
    $("keys").hidden = !0;
    for (let p of win ? st.foxes : st.rivals) p.joy = 2.2;
    if ((hud(), ($("gear").hidden = !0), win)) {
      ((st.lost = 0), sfx.win(), confetti());
      let last2 = st.number % STREET === 0;
      if (last2 && st.mode === MODES.length - 1) return champions();
      (remember(st.number + 1, last2 ? st.mode + 1 : st.mode),
        after(0.7, () => say(last2 ? `¡Modo ${MODES[st.mode].name} superado!` : "¡Bien!", "#4fa85a")),
        last2
          ? (after(1.6, confetti),
            after(3.2, confetti),
            after(3, () => say(`¡Ahora, modo ${MODES[st.mode + 1].name}!`, "#2f5f9e")),
            after(4.6, () => $("white").classList.add("on")),
            after(5.4, () => {
              (st.mode++, battle2(st.number + 1, { fresh: !0 }), announce(), $("white").classList.remove("on"));
            }))
          : TEAMS[st.number % STREET].hill
            ? (after(2.2, () => $("white").classList.add("on")),
              after(3, () => {
                (battle2(st.number + 1, { fresh: !0 }), announce(), $("white").classList.remove("on"));
              }))
          : after(2.3, () => {
              let crew = st.g.leave(),
                from = st.ox + st.g.next;
              (battle2(st.number + 1, { crew, from }), announce());
            }));
    } else
      (st.lost++,
        sfx.lose(),
        after(0.8, () => say("¡Otra vez!", "#e2542f")),
        after(2.4, () => $("white").classList.add("on")),
        after(3.1, () => {
          (battle2(st.number, { fresh: !0, from: st.ox }), announce(), $("white").classList.remove("on"));
        }));
  },
};
