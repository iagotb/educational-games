import { st } from "./state.js";
import { TEAMS, STREET, MODES } from "./data.js";
import { choice, save } from "./choice.js";
import { $, FACE, DUCKED } from "./stage.js";
import { battle2, announce } from "./battle.js";
import { arrows, held } from "./input.js";
import { sound } from "./versus.js";

var mark = () => {
  for (let k in choice) for (let b of $(k).children) b.setAttribute("aria-pressed", +b.value === choice[k]);
};

var option = (row, i, html, label) => {
  let b = document.createElement("button");
  ((b.value = i),
    (b.innerHTML = html),
    label && (b.ariaLabel = label),
    (b.onclick = () => {
      ((choice[row] = i), save(), mark());
    }),
    $(row).append(b));
};

TEAMS.forEach((t, i) =>
  option("team", i, `<img src="${FACE[t.id]}" alt=""><small>${i + 1}</small>`, `Nivel ${i + 1}, ${t.name}`),
);

for (let i of [0, 1, 2])
  option(
    "squad",
    i,
    `<img src="${FACE.fox}" alt="">`.repeat(i + 1),
    ["Un jugador", "Dos jugadores", "Tres jugadores"][i],
  );

MODES.forEach((m, i) => option("mode", i, m.name));
["Ratón", "Flechas"].forEach((t, i) => option("move", i, t));
$("moverow").hidden = !matchMedia("(any-hover:hover) and (any-pointer:fine)").matches;
["Día", "Tarde", "Noche"].forEach((t, i) => option("street", i, t));
export var dress = () => {
  $("duck").innerHTML = `<img src="${DUCKED[st.us]}" alt=""><kbd>Espacio</kbd>`;
};
dress();

export var show = (on) => {
  $("start").hidden = on;
  for (let id of ["mine", "rivals", "back", "duck"]) $(id).hidden = !on;
  if (!on) for (let id of ["banner", "gear", "keys", "onward", "wait", "pause"]) $(id).hidden = !0;
  (($("msg").hidden = !0), on || $("tap").setAttribute("hidden", ""), $("white").classList.remove("on"));
};

export function begin(n = choice.street * STREET + choice.team + 1) {
  (sound(),
    (st.demo = !1),
    (st.live = !1),
    (st.lost = 0),
    (st.mode = choice.mode),
    (st.taught = {}),
    (st.timers = []),
    held.clear(),
    show(!0),
    ($("keys").hidden = !arrows()),
    battle2(n, { fresh: !0 }),
    announce(),
    $("go").blur());
}

export function cover() {
  (st.link?.close(),
    (st.link = st.duel = null),
    (st.shown = ""),
    st.lock?.release().catch(() => {}),
    (st.lock = null),
    st.us !== "fox" && ((st.us = "fox"), dress()),
    (st.demo = !0),
    (st.live = !1),
    (st.timers = []),
    show(!1),
    mark(),
    battle2(1 + Math.floor(Math.random() * 5), { fresh: !0 }));
}

$("go").onclick = () => {
  st.link || begin();
};
$("back").onclick = cover;
