import { st } from "./state.js";
import { TEAMS, STREET, MODES } from "./data.js";
import { choice, save } from "./choice.js";
import { $, FACE, DUCKED } from "./stage.js";
import { battle2, announce, PAIR } from "./battle.js";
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
// Sin ratón no hay flechas ni modo «Juntos».
$("moverow").hidden = $("together").hidden = !matchMedia("(any-hover:hover) and (any-pointer:fine)").matches;
["Día", "Tarde", "Noche"].forEach((t, i) => option("street", i, t));
export var dress = () => {
  $("duck").innerHTML = `<img src="${DUCKED[st.us]}" alt=""><kbd>${st.pair ? "Botón derecho" : "Espacio"}</kbd>`;
};
dress();

export var show = (on) => {
  $("start").hidden = on;
  for (let id of ["mine", "rivals", "back", "duck"]) $(id).hidden = !on;
  if (!on) for (let id of ["banner", "gear", "keys", "onward", "wait", "pause"]) $(id).hidden = !0;
  (($("msg").hidden = !0), on || $("tap").setAttribute("hidden", ""), $("white").classList.remove("on"));
};

var KEYS = $("keys").innerHTML;
var PAIRKEYS = `<span><i style="background:${PAIR[0]}"></i><kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> correr, <kbd>X</kbd> tirar, <kbd>Espacio</kbd> agacharse</span><span><i style="background:${PAIR[1]}"></i>Ratón: clic para correr o tirar, botón derecho para agacharse</span>`;

export function begin(n = choice.street * STREET + choice.team + 1, pair = !1) {
  (sound(),
    (st.pair = pair),
    dress(),
    ($("keys").innerHTML = pair ? PAIRKEYS : KEYS),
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
    $("go").blur(),
    $("together").blur());
}

export function cover() {
  (st.link?.close(),
    (st.link = st.duel = null),
    (st.pair = !1),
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
$("together").innerHTML = `<img src="${FACE.fox}" alt=""><span>Juntos</span><img src="${FACE.fox}" alt="">`;
$("together").onclick = () => {
  st.link || begin(void 0, !0);
};
$("back").onclick = cover;
