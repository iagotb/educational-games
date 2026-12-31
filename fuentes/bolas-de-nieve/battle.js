import * as T2 from "three";
import { st } from "./state.js";
import { add } from "./clay.js";
import { TEAMS, STREET, BLOCK } from "./data.js";
import { createGame } from "./game.js";
import { createMirror } from "./mirror.js";
import { GANG } from "./kids.js";
import { defence, flagpole } from "./props.js";
import { choice } from "./choice.js";
import { $, H2, scene, FACE, GEAR, edges, weather, once } from "./stage.js";
import { lift, landscape } from "./slope.js";
import { puppet } from "./puppet.js";

export var myColor = () => (st.us === "fox" ? "#ff8a1f" : GANG[st.us].ui);
export var after = (s, f) => st.timers.push({ s, f });

export var wipe = (list) => {
  for (let p of list) p.root.removeFromParent();
  return [];
};

var ring = (r, w, color) => {
  let m = new T2.Mesh(new T2.TorusGeometry(r, w, 8, 36), new T2.MeshBasicMaterial({ color, transparent: !0 }));
  return ((m.rotation.x = H2), (m.position.y = 0.06), (m.visible = !1), scene.add(m), m);
};

export var meRing = ring(0.66, 0.085, "#ffffff");
export var power = ring(0.66, 0.1, "#ff8a1f");
export var goalRing = ring(0.45, 0.07, "#ff8a1f");
export var crateRing = ring(0.7, 0.08, "#ffb52e");
export var hitRing = ring(0.75, 0.09, "#ff3b30");
var poles = [];

export var wallMesh = (w) => {
  (w.mesh?.removeFromParent(),
    (w.mesh =
      w.c.stage < w.c.h.length
        ? add(
            once("d" + w.c.kind + w.c.stage + (w.c.id % 6), () => defence(w.c.kind, w.c.stage, w.c.id)),
            scene,
            w.c.x + w.ox,
            lift(w.c.x + w.ox - w.c.hx * 0.7),
            w.c.z,
          )
        : null));
};

export function battle2(n, { crew, fresh, from } = {}) {
  st.number = n;
  let i = (n - 1) % (st.duel ? 5 : STREET);
  if (
    ((st.ox = from ?? i * BLOCK),
    (st.g = st.duel
      ? st.duel.host
        ? createGame(n, { duel: !0, squad: st.duel.squads[0], foe: st.duel.squads[1] })
        : createMirror(n, ...st.duel.squads, ask)
      : createGame(n, { at: st.ox, mode: st.demo ? 0 : st.mode, crew, lost: st.demo ? 0 : st.lost, squad: st.demo ? 3 : choice.squad + 1 })),
    st.duel && !st.duel.host && (st.g.L.id = "fox"),
    landscape(),
    (edges[0].visible = !i),
    // Detrás del último nivel de calle, pinos; en la colina ya los pone la ladera.
    (edges[1].visible = !st.duel && i === STREET - 2),
    (edges[1].position.x = st.ox + st.g.x1 + 23),
    st.demo && (st.g.me = {}),
    fresh)
  ) {
    ((st.foxes = wipe(st.foxes)), (st.leftovers = wipe(st.leftovers)));
    for (let w of st.walls) w.mesh?.removeFromParent();
    ((st.walls = []), (st.focus = st.ox), (st.focusZ = 0));
  }
  (st.leftovers.push(...st.rivals),
    fresh && (st.leftovers = wipe(st.leftovers)),
    (st.rivals = st.g.kids.filter((k) => k.team).map((k) => puppet(k, st.g.L.id))));
  let mine = st.g.kids.filter((k) => !k.team);
  st.foxes.length
    ? st.foxes.forEach((p, j) => {
        p.k = mine[j];
      })
    : (st.foxes = mine.map((k) => puppet(k, st.us)));
  for (let c of st.g.covers) {
    let w = { c, ox: st.ox, n };
    (c.fixed || wallMesh(w), st.walls.push(w));
  }
  poles.splice(0).forEach((m) => m.removeFromParent());
  for (let [t, gang, x] of [
    [0, st.us, -6.6],
    [1, st.g.L.id, st.g.x1 - 1],
  ])
    poles.push(
      add(
        once("f" + gang, () => flagpole(gang)),
        scene,
        st.ox + x,
        lift(st.ox + x),
        -4.1,
      ),
    );
  (weather(st.g.L.light), st.crate?.removeFromParent(), (st.crate = null), hud());
}

var strip = (n) => {
  let all = (n - 1) % STREET,
    i = all % 5;
  $("road").innerHTML = TEAMS.slice(all - i, all - i + 5)
    .map(
      (t, j) =>
        `<span class="${j < i ? "won" : j === i ? "now" : ""}"><img src="${FACE[t.id]}" alt="${t.name}"></span>`,
    )
    .join("");
};

export var say = (text, color, road) => {
  let b = $("banner").firstElementChild;
  ((b.textContent = text),
    (b.style.background = color),
    (b.style.animation = "none"),
    b.offsetWidth,
    (b.style.animation = ""),
    ($("road").hidden = !road),
    road && strip(road),
    ($("banner").hidden = !1));
};

export var announce = () => {
  (say(st.g.L.hill ? "¡La colina de los Yetis!" : `¡Vienen los ${st.g.L.name}!`, GANG[st.g.L.id].ui, st.number),
    st.g.L.id === "frog" && say("¡Vienen las Ranas!", GANG.frog.ui, st.number));
};

export function hud() {
  let faces = (list, gang, i) =>
    list.map((p) => `<img src="${FACE[gang]}" class="${p.k.hp > 0 ? "" : "out"}" alt="">`).join("") +
    (st.duel ? `<b>${st.duel.score[i]}</b>` : "");
  (($("mine").innerHTML = faces(st.foxes, st.us, 0)),
    ($("mine").style.borderColor = GANG[st.us].ui),
    ($("rivals").innerHTML = faces(st.rivals, st.g.L.id, 1)),
    ($("rivals").style.borderColor = GANG[st.g.L.id].ui),
    $("rivals").classList.toggle("many", st.rivals.length > 3),
    $("rivals").classList.toggle("lots", st.rivals.length > 5));
  let m = st.g.me;
  (($("gear").hidden = !st.live || !m?.arm || m.arm === "ball"),
    $("gear").hidden || ($("gear").innerHTML = `<img src="${GEAR[m.arm]}" alt="">${m.ammo}`));
}

{
  let G = power.geometry,
    a = 8,
    b = 36,
    idx = G.index.array,
    out = [];
  for (let i = 0; i < b; i++)
    for (let j = 0; j < a; j++) {
      let q = (j * b + i) * 6;
      for (let k = 0; k < 6; k++) out.push(idx[q + k]);
    }
  G.setIndex(out);
}

function ask(...a) {
  (st.duel.acts.push([++st.duel.seq, ...a]), (st.duel.acts = st.duel.acts.slice(-12)), (st.duel.sent = 0));
}
