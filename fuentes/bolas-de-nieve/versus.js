import { st } from "./state.js";
import { WINS } from "./data.js";
import { snap, obey } from "./mirror.js";
import { openRoom, meet, inClaude, meetByCode } from "./link.js";
import { GANG } from "./kids.js";
import { choice } from "./choice.js";
import { $, FACE, confetti } from "./stage.js";
import { after, battle2, say, hud } from "./battle.js";
import { sfx } from "./sound.js";
import { arrows, held } from "./input.js";
import { dress, show, cover } from "./menu.js";

var round = (v) => Math.round(v * 100) / 100;

var points = () => {
  (($("road").innerHTML =
    `<span class="now"><img src="${FACE[st.us]}" alt=""></span><strong>${st.duel.score[0]}</strong><strong>${st.duel.score[1]}</strong><span class="now"><img src="${FACE[st.us === "fox" ? "bear" : "fox"]}" alt=""></span>`),
    ($("road").hidden = !1));
};

export async function versus() {
  if (st.link) return;
  if ((sound(), ($("msg").hidden = !0), ($("start").hidden = !0), !inClaude())) return ways("roles");
  ways("room");
  let mine = (st.link = { close() {} }),
    room = await openRoom();
  if (st.link === mine) {
    if (!room)
      return (
        cover(),
        sorry("Para jugar entre dos, abre esta página en Claude en los dos aparatos, con la sesión iniciada.")
      );
    st.link = meet(room, choice.squad + 1, hooks());
  }
}

var hooks = () => ({
  start: ({ host, theirs }) => {
    ((st.us = host ? "fox" : "bear"), dress());
    let code = st.duel?.code ?? st.shown;
    ((st.duel = {
      host,
      code,
      squads: [choice.squad + 1, theirs],
      score: [0, 0],
      r: 0,
      n: 0,
      seq: 0,
      log: [],
      acts: [],
      done: 0,
      heard: st.clock,
      sent: 0,
      stuck: !1,
    }),
      ($("wait").hidden = $("pause").hidden = !0),
      (st.demo = !1),
      (st.live = !1),
      (st.taught = {}),
      (st.timers = []),
      held.clear(),
      show(!0),
      awake(),
      host ? nextRound() : (battle2(1, { fresh: !0 }), say("¡Ya estáis!", GANG[st.us].ui)));
  },
  data: (d) => {
    st.duel && hear(d);
  },
  code: (c) => {
    ((st.shown = c), ways("code"), awake());
  },
  gone: (why) => {
    let pad = why === "codigo";
    (cover(), pad ? (($("start").hidden = !0), ways("pad", WHY.codigo)) : sorry(WHY[why] ?? WHY.fail));
  },
});

var WHY = {
  left: "El otro jugador ha salido.",
  fail: "Se ha perdido la conexión. Prueba otra vez.",
  red: "No se ha podido conectar. Los dos aparatos necesitan internet.",
  codigo: "No encuentro ese código. Míralo otra vez.",
  ver: "Los dos aparatos no consiguen conectarse. Prueba con los dos en la misma wifi.",
  navegador: "Este navegador no puede conectarse. Prueba con Chrome o Safari.",
};

var typed = "";

var awake = () =>
  navigator.wakeLock
    ?.request("screen")
    .then((l) => {
      st.link ? (st.lock = l) : l.release();
    })
    .catch(() => {});

var SAY = {
  room: ["Buscando al otro jugador…", "En el otro aparato, abre el juego y pulsa también «Contra otro»."],
  roles: ["Contra otro", "Uno crea la partida y el otro entra con su código."],
  code: ["Vuestro código", "En el otro aparato, pulsa «Contra otro», luego «Tengo un código» y ponlo."],
  pad: ["Pon el código", "Está en la pantalla del otro aparato."],
};

var slots = (t) => {
  [...$("slots").children].forEach((b, i) => {
    ((b.textContent = t[i] ?? ""), (b.className = t[i] ? "on" : ""));
  });
};

function ways(view, text) {
  let w = $("wait");
  ((w.hidden = !1),
    (w.dataset.view = view),
    ($("wait-title").textContent = SAY[view][0]),
    ($("wait-text").textContent = text ?? SAY[view][1]),
    view === "pad" && (typed = ""),
    slots(view === "code" ? st.shown : view === "pad" ? typed : ""));
}

var byCode = (code) => {
  (sound(), (st.link = meetByCode(code, choice.squad + 1, hooks())));
};

function key(k) {
  st.link ||
    $("wait").hidden ||
    $("wait").dataset.view !== "pad" ||
    (sfx.step(),
    (typed = k === "<" ? typed.slice(0, -1) : (typed + k).slice(0, 4)),
    slots(typed),
    ($("wait-text").textContent = SAY.pad[1]),
    typed.length === 4 && (($("wait-text").textContent = "Conectando…"), byCode(typed)));
}

$("slots").innerHTML = "<i></i>".repeat(4);

for (let k of [..."123456789", "", "0", "<"]) {
  let b = document.createElement(k ? "button" : "span");
  (k && ((b.textContent = k === "<" ? "⌫" : k), (b.ariaLabel = k === "<" ? "Borrar" : k), (b.onclick = () => key(k))),
    $("pad").append(b));
}

$("make").onclick = () => {
  (ways("code", "Preparando el código…"), slots("····"), byCode(""));
};
$("enter").onclick = () => ways("pad");
addEventListener("keydown", (e) => {
  /^\d$/.test(e.key) ? key(e.key) : e.key === "Backspace" && key("<");
});
var sorry = (text) => {
  (($("msg").textContent = text), ($("msg").hidden = !1));
};

function nextRound() {
  (Math.max(...st.duel.score) >= WINS && (st.duel.score = [0, 0]),
    st.duel.r++,
    (st.duel.n = (st.duel.n % 8) + 1),
    (st.duel.log = []),
    setRound(st.duel.n));
}

function setRound(n) {
  (battle2(n, { fresh: !0 }),
    (st.live = !1),
    ($("keys").hidden = !arrows()),
    say(`Ronda ${st.duel.score[0] + st.duel.score[1] + 1}`, GANG[st.us].ui),
    points(),
    $("white").classList.remove("on"));
}

export function duelOver(win) {
  st.duel.host && st.duel.score[win ? 0 : 1]++;
  let end = Math.max(...st.duel.score) >= WINS;
  $("keys").hidden = $("gear").hidden = !0;
  for (let p of win ? st.foxes : st.rivals) p.joy = end ? 5 : 2.2;
  if (
    (hud(),
    win ? (sfx.win(), confetti(), end && (after(1.6, confetti), after(3.2, confetti))) : sfx.lose(),
    after(0.7, () => {
      (say(end ? (win ? "¡Has ganado!" : "¡Buena pelea!") : win ? "¡Punto!" : "¡Casi!", win ? "#4fa85a" : "#2f5f9e"),
        points());
    }),
    st.duel.host)
  ) {
    let t = end ? 6.5 : 3.2;
    (after(t - 0.6, () => $("white").classList.add("on")), after(t, nextRound));
  }
}

export function talk() {
  st.clock - st.duel.sent < 0.048 ||
    ((st.duel.sent = st.clock),
    st.duel.host
      ? ((st.duel.log = st.duel.log.filter((q) => q[0] > st.clock - 1.2).slice(-40)),
        st.link.send({
          r: st.duel.r,
          n: st.duel.n,
          p: st.duel.score,
          s: snap(st.g),
          e: st.duel.log.map((q) => q[1]),
          t: Math.round(st.clock * 4),
        }))
      : st.link.send({
          r: st.duel.r,
          a: st.duel.acts,
          w: st.g.steer ? [round(-st.g.steer.x), round(-st.g.steer.z)] : 0,
          t: Math.round(st.clock * 4),
        }));
}

function hear(d) {
  if (((st.duel.heard = st.clock), !(!d || typeof d != "object"))) {
    if (st.duel.host) {
      if (d.r !== st.duel.r) return;
      let w = d.w;
      st.g.steers[1] =
        Array.isArray(w) && Number.isFinite(w[0]) && Number.isFinite(w[1])
          ? { x: Math.max(-1, Math.min(1, w[0])), z: Math.max(-1, Math.min(1, w[1])) }
          : null;
      for (let a of Array.isArray(d.a) ? d.a.slice(0, 12) : [])
        Array.isArray(a) && a[0] > st.duel.done && ((st.duel.done = a[0]), obey(st.g, a));
      return;
    }
    if (!(!d.s || !Number.isInteger(d.n) || d.n < 1 || d.n > 8)) {
      (Array.isArray(d.p) &&
        (st.duel.score = [d.p[1], d.p[0]].map((v) => Math.max(0, Math.min(WINS, Math.floor(v) || 0)))),
        d.r !== st.duel.r && ((st.duel.r = d.r), (st.duel.acts = []), (st.timers = []), setRound(d.n)),
        st.g.take(d.s));
      for (let e of Array.isArray(d.e) ? d.e.slice(0, 40) : [])
        Array.isArray(e) && e[0] > st.duel.done && ((st.duel.done = e[0]), st.g.hear(e));
    }
  }
}

export function waitOther() {
  let stuck = st.clock - st.duel.heard > 2.5;
  stuck !== st.duel.stuck &&
    ((st.duel.stuck = stuck),
    ($("pause").hidden = !stuck),
    ($("pause").textContent =
      "Esperando al otro jugador…" + (st.duel.host && st.duel.code ? ` Código ${st.duel.code}` : "")));
}

export var sound = () => {
  ((st.audio ??= new (self.AudioContext || self.webkitAudioContext)()), st.audio.resume?.());
};
$("versus").innerHTML = `<img src="${FACE.fox}" alt=""><span>Contra otro</span><img src="${FACE.bear}" alt="">`;
$("faceoff").innerHTML = `<img src="${FACE.fox}" alt=""><img src="${FACE.bear}" alt="">`;
$("versus").onclick = versus;
$("cancel").onclick = () => cover();
inClaude() && openRoom();
