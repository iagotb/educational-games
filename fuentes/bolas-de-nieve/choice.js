import { TEAMS, STREET, STREETS } from "./data.js";

var KEY = "bolas-de-nieve";
export var choice = { team: 0, squad: 2, move: 0, street: 0 };

export var save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {}
};

export var remember = (n) => {
  ((choice.team = (n - 1) % STREET), (choice.street = Math.floor((n - 1) / STREET) % 3), save());
};

try {
  let o = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  (TEAMS[o.team] && (choice.team = o.team),
    STREETS[o.street] && (choice.street = o.street),
    [0, 1, 2].includes(o.squad) && (choice.squad = o.squad),
    [0, 1].includes(o.move) && (choice.move = o.move));
} catch {}
