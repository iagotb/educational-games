import { TEAMS, STREET, STREETS, MODES } from "./data.js";

var KEY = "bolas-de-nieve";
export var choice = { team: 0, squad: 2, move: 0, mode: 0, street: 0 };

export var save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {}
};

export var remember = (n, mode = choice.mode) => {
  ((choice.mode = mode),
    (choice.team = (n - 1) % STREET), (choice.street = Math.floor((n - 1) / STREET) % 3), save());
};

try {
  let o = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  (TEAMS[o.team] && (choice.team = o.team),
    MODES[o.mode] && (choice.mode = o.mode),
    STREETS[o.street] && (choice.street = o.street),
    [0, 1, 2].includes(o.squad) && (choice.squad = o.squad),
    [0, 1].includes(o.move) && (choice.move = o.move));
} catch {}
