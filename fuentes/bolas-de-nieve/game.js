import {
  ARM,
  REACH,
  LEASH,
  battle,
  ARMS,
  PICKUP,
  LEAD,
  RUN,
  MARCH,
  GRAVITY,
  KINDS,
  WALLS,
  BLOCK,
  FIELD,
  MAPS,
  longMap,
  duel,
} from "./data.js";
import { HILL, dug } from "./hill.js";
import { WIDE, yards } from "./yards.js";

var TALL = 2.3;
var LOW = 1.45;
var FAT = 0.46;
var HAND = 1.95;
var near = (a, b, k) => a + (b - a) * k;
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
var CELL = 0.4;

export function createGame(
  n,
  { crew, lost: lost2 = 0, squad = 3, duel: duel3 = !1, pair = !1, foe = squad, at: from2 = 0, mode = 0, rnd: rnd3 = Math.random } = {},
) {
  let L2 = duel3 ? duel(n, squad, foe) : battle(n, lost2, squad, mode),
    CREW = squad,
    // «Contra otro» conserva la calle estrecha; el resto juega también en los jardines.
    wide = !duel3,
    hill = L2.hill ? HILL : null,
    FIELD2 = { ...FIELD, ...(hill ? { z0: hill.z0, z1: hill.z1 } : wide ? WIDE : {}), x1: L2.far ?? FIELD.x1 },
    yard = wide && !hill ? yards(from2, FIELD2.x0, FIELD2.x1) : { bars: [], solid: [], hides: [] },
    ran3 = (a, b) => a + rnd3() * (b - a),
    pick = (a) => a[Math.floor(rnd3() * a.length)],
    g2 = {
      n,
      L: L2,
      time: 0,
      kids: [],
      covers: [],
      balls: [],
      pickup: null,
      over: null,
      events: [],
      lead: [null, null],
      rolls: [],
      nextRoll: hill?.roll.first,
      hill,
      nextArm: PICKUP.first,
      march: !0,
      x1: FIELD2.x1,
      z0: FIELD2.z0,
      z1: FIELD2.z1,
      wide,
      next: FIELD2.x1 - FIELD.x1 + BLOCK,
    };
  Object.defineProperty(g2, "me", {
    get: () => g2.lead[0],
    set: (k) => {
      g2.lead[0] = k;
    },
  });
  // `lead` dice a quién lleva cada mando: uno por equipo en «Contra otro», los dos del equipo 0 en «Juntos».
  let led = (k) => g2.lead.includes(k),
    able = (k) => !g2.over && !g2.march && k?.hp > 0,
    // Jugador de referencia para la IA: el más cercano a un niño o, sin niño, uno cualquiera.
    guide = (k) => {
      if (!pair) return g2.me;
      let up = g2.lead.filter((o) => o?.hp > 0);
      if (up.length < 2) return up[0] ?? g2.me;
      return k ? up.sort((a, b) => dist(k, a) - dist(k, b))[0] : pick(up);
    },
    // El jugador que va más adelantado.
    ahead = () => (pair ? g2.lead.reduce((a, b) => (b?.hp > 0 && !(a?.hp > 0 && a.x > b.x) ? b : a), g2.me) : g2.me),
    // ¿Se aleja demasiado del otro jugador al pasar de `x` a su sitio actual?
    taut = (k, x) => {
      let o = pair && !g2.march && led(k) && g2.lead.find((q) => q !== k);
      return !!o && o.hp > 0 && Math.abs(k.x - o.x) > LEASH && Math.abs(k.x - o.x) > Math.abs(x - o.x);
    },
    tell = (type, o = {}) => g2.events.push({ type, ...o });
  g2.covers = [...(L2.map ?? (L2.far ? longMap(L2, L2.block) : MAPS[L2.block])), ...yard.hides, ...yard.solid]
    .flatMap(([kind, x, z], wall2) =>
      WALLS[kind]
        ? Array.from({ length: WALLS[kind] }, (_, i) => {
            let u = i - (WALLS[kind] - 1) / 2;
            return ["block", x - (x < 0 ? -1 : 1) * -u * u * (WALLS[kind] > 5 ? 0.035 : 0.055), z + u * 0.64, wall2];
          })
        : [[kind, x, z]],
    )
    .map(([kind, x, z, wall2], id) => ({
      id,
      wall: wall2,
      kind,
      x,
      z,
      ...KINDS[kind],
      stage: 0,
      was: 0,
      left: KINDS[kind].life,
    }));
  // Los sólidos de los jardines ya los dibuja la calle.
  for (let c of g2.covers.slice(g2.covers.length - yard.solid.length)) c.fixed = !0;
  let high = (c) => c.h[c.stage] ?? 0,
    gap = (c, x, z) => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz)),
    standing = null,
    alive = () => (standing ??= g2.covers.filter((c) => high(c)));
  ((g2.high = high),
    (g2.setStage = (c, i) => {
      ((c.stage = c.was = i), (standing = null), map());
    }));
  let nx = Math.round((FIELD2.x1 - FIELD2.x0) / CELL) + 1,
    nz = Math.round((FIELD2.z1 - FIELD2.z0) / CELL) + 1,
    wall,
    px = (i) => FIELD2.x0 + (i % nx) * CELL,
    pz = (i) => FIELD2.z0 + Math.floor(i / nx) * CELL,
    bump = (c, x, z) => Math.abs(c.x - x) < c.hx + 0.36 && gap(c, x, z) < 0.36,
    free = (x, z) => !alive().some((c) => bump(c, x, z)) && !yard.bars.some((c) => bump(c, x, z)),
    map = () => {
      wall = new Uint8Array(nx * nz);
      for (let i = 0; i < nx * nz; i++) wall[i] = !free(px(i), pz(i));
    };
  map();
  let cell = (x, z) => {
      let a = clamp(Math.round((x - FIELD2.x0) / CELL), 0, nx - 1),
        best = clamp(Math.round((z - FIELD2.z0) / CELL), 0, nz - 1) * nx + a;
      if (!wall[best]) return best;
      let d = 1e9;
      for (let i = 0; i < nx * nz; i++)
        if (!wall[i]) {
          let q = (px(i) - x) ** 2 + (pz(i) - z) ** 2;
          q < d && ((d = q), (best = i));
        }
      return best;
    },
    clear = (x, z, u, w) => {
      let d = Math.hypot(u - x, w - z),
        k = Math.ceil(d / 0.15);
      for (let i = 1; i <= k; i++) if (!free(near(x, u, i / k), near(z, w, i / k))) return !1;
      return !0;
    };
  function route(x, z, u, w) {
    if (((u = clamp(u, FIELD2.x0, FIELD2.x1)), (w = clamp(w, FIELD2.z0, FIELD2.z1)), free(u, w) && clear(x, z, u, w)))
      return [[u, w]];
    let s = cell(x, z),
      e = cell(u, w),
      cost = new Float32Array(nx * nz).fill(1e9),
      from = new Int32Array(nx * nz).fill(-1),
      open = [s],
      shut = new Uint8Array(nx * nz),
      h = (i) => Math.hypot(px(i) - px(e), pz(i) - pz(e));
    for (cost[s] = 0; open.length;) {
      let b = 0,
        f = 1e9;
      for (let i = 0; i < open.length; i++) {
        let v = cost[open[i]] + h(open[i]);
        v < f && ((f = v), (b = i));
      }
      let c = open[b];
      if (((open[b] = open[open.length - 1]), open.pop(), c === e)) break;
      if (shut[c]) continue;
      shut[c] = 1;
      let a = c % nx,
        r = Math.floor(c / nx);
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          if ((!p && !q) || a + p < 0 || a + p >= nx || r + q < 0 || r + q >= nz) continue;
          let t = c + p + q * nx;
          if (wall[t] || shut[t] || (p && q && (wall[c + p] || wall[c + q * nx]))) continue;
          let v = cost[c] + CELL * Math.hypot(p, q);
          v < cost[t] && ((cost[t] = v), (from[t] = c), open.push(t));
        }
    }
    if (from[e] < 0 && e !== s) return [];
    let all = [];
    for (let i = e; i !== s && i >= 0; i = from[i]) all.unshift([px(i), pz(i)]);
    free(u, w) && all.push([u, w]);
    let out = [],
      at2 = [x, z];
    for (let i = 0; i < all.length;) {
      let j = all.length - 1;
      for (; j > i && !clear(...at2, ...all[j]);) j--;
      (out.push((at2 = all[j])), (i = j + 1));
    }
    return out;
  }
  let sides = (c) => [
      { c, x: c.x + c.hx + 0.56, z: c.z },
      { c, x: c.x - c.hx - 0.56, z: c.z },
      { c, x: c.x, z: c.z + c.hz + 0.56 },
      { c, x: c.x, z: c.z - c.hz - 0.56 },
    ],
    inside = (x, z) => x >= FIELD2.x0 && x <= FIELD2.x1 && z >= FIELD2.z0 && z <= FIELD2.z1,
    // ¿Queda el escondite entre este sitio y el rival?
    screens = (s, o) => {
      let ux = s.x - s.c.x,
        uz = s.z - s.c.z,
        vx = o.x - s.x,
        vz = o.z - s.z;
      return -(ux * vx + uz * vz) > 0.78 * Math.hypot(ux, uz) * Math.hypot(vx, vz);
    },
    // En la colina, las trincheras cubren por todos lados y no se rompen.
    DITCH = { id: -1, kind: "ditch", ditch: !0, x: 0, z: 0, hx: 0.3, hz: 0.3, h: [1.5], stage: 0, life: 1 / 0 },
    sunk = (k) => !!hill && dug(k.x, k.z) > 0.6,
    ditches = !hill
      ? []
      : hill.lines.flatMap(({ x, parts }) =>
          parts.flatMap(([a, b]) => {
            let n2 = Math.floor((b - a - 0.8) / 1.3);
            return Array.from({ length: n2 + 1 }, (_, i) => ({ c: DITCH, x, z: (a + b) / 2 + (i - n2 / 2) * 1.3 }));
          }),
        ),
    // Rival más cercano: de él hay que cubrirse.
    threat = (k) => foes(k).sort((a, b) => dist(k, a) - dist(k, b))[0],
    onside = (team, c) =>
      L2.far ? team || c.x < front() : team ? c.x > (L2.plan && ahead() ? Math.min(-1.2, ahead().x + 2.5) : -1.2) : c.x < 1.2,
    spots = (team, from) =>
      from
        ? alive()
            .filter((c) => high(c) > 0.95 && onside(team, c))
            .flatMap(sides)
            .filter((s) => inside(s.x, s.z) && screens(s, from) && free(s.x, s.z))
            .concat(ditches.filter((s) => onside(team, s)))
        : alive()
            .filter((c) => high(c) > 0.95 && onside(team, c) && Math.abs(c.z) < 4)
            .map((c) => ({
              c,
              x: clamp(c.x + (team ? 1 : -1) * (c.hx + 0.56), FIELD2.x0, FIELD2.x1),
              z: c.z,
            }))
            .filter((s) => free(s.x, s.z)),
    front = () => {
      let x = Math.min(...g2.kids.filter((o) => o.team && o.hp > 0).map((o) => o.x)) - 3;
      return ahead() ? Math.min(x, ahead().x + 3) : 1.2;
    },
    reach = (k) => (L2.far ? REACH * ARMS[k.arm].far * (k.team ? 1.03 : 1) : 99),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  g2.near = (k, o) => dist(k, o) <= reach(k);
  let foes = (k) => g2.kids.filter((o) => o.team !== k.team && o.hp > 0),
    pals = (k) => g2.kids.filter((o) => o.team === k.team && o.hp > 0),
    // Escondite que tapa a un niño; en el mapa ancho depende de por dónde venga el rival.
    shield = (k, to = k.aim) =>
      sunk(k) ? DITCH : alive()
        .filter((c) => gap(c, k.x, k.z) < 0.95 && (wide ? between(c, k, to ?? threat(k)) : k.team ? c.x < k.x : c.x > k.x))
        .sort((a, b) => gap(a, k.x, k.z) - gap(b, k.x, k.z))[0];
  function between(c, k, o) {
    if (!o) return k.team ? c.x < k.x : c.x > k.x;
    let ux = clamp(k.x, c.x - c.hx, c.x + c.hx) - k.x,
      uz = clamp(k.z, c.z - c.hz, c.z + c.hz) - k.z;
    return ux * (o.x - k.x) + uz * (o.z - k.z) > 0.5 * Math.hypot(ux, uz) * dist(o, k);
  }
  g2.shield = shield;
  g2.sunk = sunk;
  // Mega-bola que va a pasar por encima de alguien dentro de poco.
  g2.danger = (k, soon = 1.5) => {
    if (!hill) return null;
    let { r, v0, pull, most } = hill.roll;
    for (let o of [...g2.rolls, ...g2.balls]) {
      if (!o.hill || Math.abs(g2.where(k).z - o.z) > r + FAT + 0.25 || o.x < k.x - r || k.x < hill.end - 1) continue;
      let v = o.t < 0 ? v0 : -o.vx,
        d = Math.max(0, o.x - k.x - r),
        rush = Math.min(most, Math.sqrt(v * v + 2 * pull * d));
      if (Math.max(0, -o.t || 0) + (2 * d) / (v + rush) < soon) return o.roll ?? o;
    }
    return null;
  };
  // Reparto de papeles: en grupo, la mitad del equipo rodea, cada uno por un lado.
  let mates = (k) => g2.kids.filter((o) => o.team === k.team && !led(o)),
    flanker = (k) => L2.plan === "group" && !k.chief && mates(k).indexOf(k) % 2 === 1,
    wing = (k) => (mates(k).indexOf(k) % 4 === 1 ? -1 : 1),
    partner = (k) => {
      let all = mates(k),
        i = all.indexOf(k);
      return all[i % 2 ? i - 1 : i + 1];
    },
    shifting = (k) => k?.hp > 0 && k.state === "run" && k.shift,
    // ¿Le toca cambiar de sitio? Nunca a la vez que quien le cubre.
    turn2 = (k) => {
      if (!L2.every || (k.thrown ?? 0) < L2.every + (k.team ? 0 : 1)) return !1;
      return L2.plan === "pairs" ? !shifting(partner(k)) : mates(k).filter(shifting).length < Math.ceil(pals(k).length / 2);
    },
    // Quien se queda aprovecha para tirar mientras el compañero corre.
    coverMe = (k) => {
      let list = L2.plan === "pairs" ? [partner(k)] : mates(k).filter((o) => !flanker(o));
      for (let o of list) if (o && o !== k && o.hp > 0 && o.state === "idle") o.t = Math.min(o.t, 0.25);
    },
    // Cuanto menor, mejor sitio para avanzar o rodear al rival `o`.
    worth = (k, o, s) => {
      let far = Math.hypot(s.x - o.x, s.z - o.z),
        cost2 = Math.hypot(s.x - k.x, s.z - k.z) * 0.5 + Math.abs(far - (flanker(k) ? 5.5 : 7.5));
      flanker(k) && (cost2 -= Math.min(5, Math.max(0, (s.z - o.z) * wing(k))) * 0.9);
      return far < 3 ? cost2 + 20 : cost2;
    };
  function shift(k) {
    let o = threat(k);
    ((k.thrown = 0), (k.shift = !0), hide(k, !0, (s) => worth(k, o, s)), k.state === "run" && coverMe(k));
  }
  function hide(k, far, rank) {
    let me = guide(k),
      used = pals(k)
        .filter((o) => o !== k)
        .map((o) => o.goal ?? o),
      all = spots(k.team, wide ? threat(k) : null).filter(
        (s2) =>
          !used.some((o) => Math.hypot(o.x - s2.x, o.z - s2.z) < 0.8) &&
          Math.hypot(s2.x - k.x, s2.z - k.z) > (far ? 1 : 0) &&
          (!L2.far || (k.team ? Math.abs(s2.x - k.home.x) < (rank ? 6.5 : 4.5) : !me || Math.abs(s2.x - me.x) < 5)),
      );
    if (!all.length)
      return L2.far && !k.team && me?.x > k.x + 3
        ? go(k, me.x - 1, clamp(me.z + (k.id - 1) * 1.6, -3.2, 3.2))
        : go(k, clamp(k.x + (k.team ? 1 : -1), FIELD2.x0, FIELD2.x1), ran3(-3, 3));
    let cost = rank ?? ((s2) => Math.hypot(s2.x - k.x, s2.z - k.z));
    all.sort((a, b) => cost(a) - cost(b));
    let s = all[Math.floor(rnd3() * Math.min(rank ? 2 : 3, all.length))];
    go(k, s.x, s.z);
  }
  function go(k, x, z) {
    return (
      (k.path = route(k.x, k.z, x, z)),
      (k.goal = k.path.length ? { x: k.path.at(-1)[0], z: k.path.at(-1)[1] } : null),
      k.path.length && (k.state = "run"),
      k.goal
    );
  }
  // Los yetis se reparten por las trincheras; el jefe, en la más alta.
  let line = (i) => {
    let { x } = hill.lines[[3, 1, 2, 1, 2, 3, 1][i % 7]],
      free2 = ditches.filter((s) => s.x === x && !g2.kids.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 1.2));
    return i ? pick(free2) : free2.sort((a, b) => Math.abs(a.z) - Math.abs(b.z))[0];
  };
  let put = (team, i) => {
    let post = L2.far && !hill && team ? L2.posts[L2.posts.length - 1 - (i % L2.posts.length)] : null,
      turn = post === null ? i : Math.floor(i / L2.posts.length),
      s = spots(team)
        .filter((q2) => post === null || (q2.c.x > post - 2 && q2.c.x < post + 3))
        .sort((a, b) => (team ? b.x - a.x : a.x - b.x)),
      fort = s.filter((q2) => q2.c.wall !== void 0).sort((a, b) => a.z - b.z),
      order = [
        ...(fort.length > 5 ? [3, 1, 5, 7] : [2, 4, 0]).map((i2) => fort[i2]).filter(Boolean),
        ...s.filter((q2) => q2.c.wall === void 0),
      ],
      q = hill && team ? line(i) : order[turn % order.length],
      chief = team && L2.chief && !i;
    g2.kids.push({
      id: g2.kids.length,
      team,
      look: i,
      chief: !!chief,
      x: q.x,
      z: q.z,
      home: q,
      duck: !1,
      lean: 0,
      slip: 0,
      side: 0,
      ry: team ? -Math.PI / 2 : Math.PI / 2,
      hp: chief ? L2.chief : team ? (L2.theirs ?? 3) : L2.hits,
      full: chief ? L2.chief : team ? (L2.theirs ?? 3) : L2.hits,
      power: 1,
      tired: 0,
      state: "idle",
      low: team ? 1 : 0,
      t: ran3(1.2, 2.6) + i * 0.9,
      path: [],
      goal: null,
      arm: "ball",
      ammo: 1 / 0,
      cool: 0,
      hurt: 0,
      vx: 0,
      vz: 0,
      aim: null,
      shots: [],
    });
  };
  for (let i = 0; i < CREW; i++) put(0, i);
  for (let i = 0; i < L2.many; i++) put(1, i);
  if (
    ((g2.me = g2.kids[0]),
    duel3 ? (g2.lead[1] = g2.kids[CREW]) : pair && (g2.lead[1] = g2.kids[1]),
    g2.kids.slice(0, CREW).forEach((k, i) => {
      let c = crew?.[i] ?? { x: -12.5 - i * 0.9, z: (i - 1) * 1.1 },
        way = c.way ?? [];
      ((k.x = c.x), (k.z = c.z));
      let last2 = [FIELD2.x0, Math.max(-3, Math.min(3, k.home.z))];
      ((k.path = [...way, last2, ...route(...last2, k.home.x, k.home.z)]), (k.state = "run"));
    }),
    duel3)
  )
    for (let i = 0; i < L2.many; i++) {
      let k = g2.kids[CREW + i],
        last2 = [FIELD2.x1, Math.max(-3, Math.min(3, k.home.z))];
      ((k.x = 12.5 + i * 0.9),
        (k.z = (1 - i) * 1.1),
        (k.low = 0),
        (k.path = [last2, ...route(...last2, k.home.x, k.home.z)]),
        (k.state = "run"),
        (k.duck = !1));
    }
  ((g2.leave = () =>
    g2.kids.slice(0, CREW).map((k, i) => {
      let z = (i - 1) * 1.6,
        w = free(FIELD2.x1, z) ? z : ([-3, -1, 0, 1, 3].find((v) => free(FIELD2.x1, v)) ?? 0);
      return { x: k.x - g2.next, z: k.z, way: [...route(k.x, k.z, FIELD2.x1, w)].map(([x, z2]) => [x - g2.next, z2]) };
    })),
    (g2.where = (k) => ({ x: k.x + k.slip, z: k.z + k.lean })));
  let tall = (k) => near(TALL, LOW, k.low) * (k.chief ? 1.2 : 1);
  g2.tall = tall;
  let chest = (k) => (k.low > 0.5 ? 0.8 : 1.75),
    flight = (a, b, speed) => {
      let d = Math.hypot(b.x - a.x, b.z - a.z),
        T3 = Math.max(0.12, d / speed);
      return {
        x: a.x,
        y: a.y,
        z: a.z,
        vx: (b.x - a.x) / T3,
        vz: (b.z - a.z) / T3,
        vy: (b.y - a.y + (GRAVITY * T3 * T3) / 2) / T3,
        T: T3,
      };
    },
    hand = (k) => {
      let p = g2.where(k);
      return { x: p.x + Math.sin(k.ry) * 0.3, y: HAND, z: p.z + Math.cos(k.ry) * 0.3 };
    },
    blocks2 = (b, mine2) =>
      b.y > 3.4
        ? void 0
        : alive().find(
            (c) => c.id !== mine2 && b.y < high(c) && Math.abs(c.x - b.x) < c.hx + 0.1 && gap(c, b.x, b.z) < 0.1,
          );
  g2.preview = (k, to) => {
    let b = flight(hand(k), to, ARMS[k.arm].speed),
      own = shield(k, to)?.id,
      out = [],
      stop = null;
    for (let t = 0; t <= b.T; t += 0.02) {
      let q = { x: b.x + b.vx * t, z: b.z + b.vz * t, y: b.y + b.vy * t - (GRAVITY * t * t) / 2 };
      if ((out.push(q), blocks2(q, own))) {
        stop = q;
        break;
      }
    }
    return { points: out, stop };
  };
  let roll = (k, to, a) => {
    let p = hand(k),
      d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
    return {
      x: p.x,
      y: HAND + 0.9,
      z: p.z,
      vx: ((to.x - p.x) / d) * a.speed,
      vz: ((to.z - p.z) / d) * a.speed,
      vy: 1,
      r: a.r,
      skip: alive()
        .filter((c) => gap(c, k.x, k.z) < 1.5)
        .map((c) => c.id),
    };
  };
  function rolling(b, h) {
    b.hill && (b.vx = Math.max(-hill.roll.most, b.vx - hill.roll.pull * h));
    ((b.vy -= 16 * h), (b.x += b.vx * h), (b.z += b.vz * h), (b.y += b.vy * h), b.y < b.r && ((b.y = b.r), (b.vy = 0)));
    for (let c of alive())
      !b.skip.includes(c.id) &&
        b.y - b.r < high(c) &&
        gap(c, b.x, b.z) < b.r &&
        ((c.stage = c.was = c.h.length), (c.left = 0), (standing = null), map(), tell("crumble", { c }));
    let k = g2.kids.find(
      (o) =>
        o.team !== b.team &&
        o.hp > 0 &&
        !(b.hill && sunk(o) && o.low > 0.5) &&
        b.y - b.r < tall(o) &&
        Math.hypot(g2.where(o).x - b.x, g2.where(o).z - b.z) < b.r + FAT - 0.1,
    );
    (k || (b.hill && b.x < hill.end) || b.x < FIELD2.x0 - 3 || b.x > FIELD2.x1 + 3 || b.z < FIELD2.z0 - 1.2 || b.z > FIELD2.z1 + 1.2) &&
      ((b.gone = !0), tell("boom", { b }), k && !g2.over && hit(k, b));
  }
  let shot = 0,
    fire = (k, to) => {
      let a = ARMS[k.arm],
        b = a.r ? roll(k, to, a) : flight(hand(k), to, a.speed);
      (g2.balls.push({ ...b, id: ++shot, team: k.team, own: shield(k, to)?.id, from: hill && { x: k.x, z: k.z }, hurt: a.hurt, arm: k.arm, t: 0, by: k.id }),
        tell("throw", { k, arm: k.arm }));
    };
  function shoot(k, to, wait = 0.12) {
    let a = ARMS[k.arm];
    ((k.shots = Array.from({ length: a.burst }, (_, i) => ({
      t: wait + i * 0.16,
      to: { ...to, z: to.z + (i ? ran3(-0.35, 0.35) : 0) },
    }))),
      (k.cool = a.again),
      (k.state = "throw"),
      (k.t = wait + 0.3 + (a.burst - 1) * 0.16),
      (k.face = Math.atan2(to.x - k.x, to.z - k.z)),
      k.ammo !== 1 / 0 && (k.last = --k.ammo <= 0));
  }
  let drop = (k) => {
    k.last && ((k.arm = "ball"), (k.ammo = 1 / 0), (k.last = !1), tell("arm", { k }));
  };
  function smash(c, hurt) {
    if (c.left !== 1 / 0) {
      for (c.left -= hurt; c.left <= 0 && high(c); c.left += c.life) c.stage++;
      (c.left > 0 && c.left < c.life && c.life > 1 && tell("chip", { c }),
        c.stage !== c.was && ((c.was = c.stage), (standing = null), tell("crumble", { c }), high(c) || map()));
    }
  }
  function hit(k, b) {
    if (((k.hp = Math.max(0, k.hp - b.hurt)), (k.hurt = 0.55), tell("hit", { k, b, by: g2.kids[b.by] }), k.hp)) {
      (!led(k) &&
        k.state !== "run" &&
        ((k.state = "idle"), (k.t = ran3(0.5, 1.2) + (k.team && !duel3 ? L2.rest * 0.4 : 1))),
        (k.want = null));
      return;
    }
    if (
      ((k.state = "out"),
      (k.path = []),
      (k.goal = null),
      (k.shots = []),
      (k.aim = null),
      (k.z += k.lean),
      (k.x += k.slip),
      (k.lean = k.slip = 0),
      tell("out", { k }),
      !foes(g2.kids.find((o) => o.team !== k.team)).length)
    )
      ((g2.over = k.team ? "win" : "lose"), tell("over", { win: !!k.team }));
    else if (led(k)) {
      // En «Juntos» puede no quedar relevo: entonces se espera al final de la batalla.
      let o = pals(k).find((q) => !led(q));
      if (!o) return;
      g2.lead[g2.lead.indexOf(k)] = o;
      ((o.aim = o.want = null),
        (o.path = []),
        (o.goal = null),
        (o.state = "idle"),
        (o.shots = []),
        (o.duck = !0),
        tell("swap", { k: o }));
    }
  }
  ((g2.walk = (x, z, side = 0) => {
    let k = g2.lead[side],
      o = pair && g2.lead[1 - side];
    if (!able(k)) return null;
    o?.hp > 0 && (x = clamp(x, Math.min(k.x, o.x - LEASH), Math.max(k.x, o.x + LEASH)));
    // En la colina, tocar cerca de una trinchera es meterse en ella.
    let ditch = hill?.lines.find((l) => Math.abs(l.x - x) < 1.3 && dug(l.x, z) > 0.6);
    ditch && (x = ditch.x);
    return k.state === "throw" ? null : ((k.duck = !1), (k.want = null), go(k, x, z));
  }),
    (g2.behind = (x, z, side = 0) => {
      let c = alive().find((c2) => gap(c2, x, z) < 0.55 && high(c2) > 0.95);
      if (c && wide && g2.lead[side]) {
        let list = foes(g2.lead[side]),
          near2 = (s) => Math.hypot(s.x - x, s.z - z),
          safe = (s) => list.reduce((n2, o) => n2 + (screens(s, o) ? 1 / (1 + dist(s, o)) : 0), 0);
        return (
          sides(c)
            .filter((s) => inside(s.x, s.z) && free(s.x, s.z))
            .sort((a, b) => safe(b) - safe(a) || near2(a) - near2(b))[0] ?? null
        );
      }
      return c ? { c, x: c.x + (side ? 1 : -1) * (c.hx + 0.56), z: c.z } : null;
    }),
    (g2.duck = (on, side = 0) => {
      let k = g2.lead[side];
      !able(k) ||
        k.state === "throw" ||
        ((k.duck = on ?? !k.duck),
        k.duck && ((k.want = null), k.state === "run" && ((k.state = "idle"), (k.path = []), (k.goal = null))));
    }));
  let worn = (k) => (k.tired <= 0 ? !1 : (tell("worn", { k }), !0));
  ((g2.hurl = (o, side = 0) => {
    let k = g2.lead[side];
    return !able(k) || !o || o.hp <= 0 || worn(k) ? !1 : ((k.duck = !1), (k.want = o), !0);
  }),
    (g2.wreck = (c, side = 0) => {
      let k = g2.lead[side];
      return !able(k) || !high(c) || (c.life === 1 / 0 && k.arm !== "mega") || worn(k)
        ? !1
        : ((k.duck = !1), (k.want = { c }), !0);
    }),
    (g2.handy = (side = 0) => {
      let k = g2.lead[side],
        score = (o) => dist(k, o) + (o.low > 0.5 ? 5 : 0) + (g2.near(k, o) ? 0 : 50);
      return k ? foes(k).sort((a, b) => score(a) - score(b))[0] : null;
    }),
    (g2.steers = [null, null]),
    Object.defineProperty(g2, "steer", {
      get: () => g2.steers[0],
      set: (v) => {
        g2.steers[0] = v;
      },
    }));
  let mine = (k) => {
    let o = k.want;
    if (
      !o ||
      k.state === "throw" ||
      k.cool > 0 ||
      ((k.want = null), (k.at = o.c ? null : o), (o.c ? !high(o.c) : o.hp <= 0) || k.tired > 0)
    )
      return;
    ((k.path = []),
      (k.goal = null),
      (k.power -= ARM.cost),
      k.power <= 0.001 && ((k.power = 0), (k.tired = ARM.tired), tell("tired", { k })));
    let short = (to) => {
      let d = dist(k, to),
        m = reach(k);
      return d <= m ? to : { x: k.x + ((to.x - k.x) / d) * m, y: 0.05, z: k.z + ((to.z - k.z) / d) * m };
    };
    if (o.c)
      return shoot(
        k,
        short({ x: o.c.x + (k.team ? 1 : -1) * o.c.hx, y: Math.max(0.2, high(o.c) - 0.2), z: o.c.z }),
        0.16,
      );
    let p = g2.where(k),
      q = g2.where(o),
      T3 = Math.hypot(q.x - p.x, q.z - p.z) / ARMS[k.arm].speed + 0.16;
    shoot(k, short({ x: q.x + o.vx * T3 * LEAD, y: chest(o), z: q.z + o.vz * T3 * LEAD }), 0.16);
  };
  // Apartarse de una mega-bola: agacharse en la trinchera o salir del carril.
  function dodge(k) {
    let o = k.state !== "run" && k.state !== "throw" && g2.danger(k);
    if (!o) return !1;
    k.state === "aim" && ((k.state = "idle"), (k.aim = null));
    k.t = Math.max(k.t, 0.4);
    if (!sunk(k) && !k.team) {
      let side = (Math.sign(k.z - o.z) || 1) * (Math.abs(o.z) > 4 ? -Math.sign(o.z) * (Math.sign(k.z - o.z) || 1) : 1);
      go(k, k.x, clamp(o.z + side * 2.3, FIELD2.z0, FIELD2.z1));
    }
    return !0;
  }
  function think(k, dt) {
    if (hill && dodge(k)) return;
    if ((k.t -= dt) > 0 || k.state === "run" || k.state === "throw") return;
    let own = duel3 || !k.team ? L2.mate : L2,
      rest = own.rest,
      err = own.err;
    if (k.state === "aim") {
      let o = k.at;
      if (!o || o.hp <= 0) {
        ((k.state = "idle"), (k.t = 0.4));
        return;
      }
      let q = g2.where(o),
        p = g2.where(k),
        d = Math.hypot(q.x - p.x, q.z - p.z),
        e = (err * d) / 9,
        s2 = () => (rnd3() + rnd3() + rnd3() - 1.5) * 1.15 * e;
      ((k.aim = null), shoot(k, { x: q.x + s2(), y: chest(o), z: q.z + s2() }));
      return;
    }
    if (
      g2.pickup &&
      g2.pickup.arm !== "mega" &&
      k.team &&
      !duel3 &&
      (!L2.far || Math.abs(k.x - g2.pickup.x) < 7) &&
      rnd3() < L2.grab &&
      !g2.kids.some((o) => o.fetch && o.hp > 0) &&
      ((k.fetch = !0), (k.t = 1), go(k, g2.pickup.x, g2.pickup.z))
    )
      return;
    k.fetch = !1;
    let s = shield(k);
    if (s && high(s) >= 0.95 && turn2(k)) {
      (shift(k), (k.t = ran3(0.3, 0.7)));
      return;
    }
    if (!s || high(s) < 0.95 || (k.moved === !1 && !L2.every && rnd3() < (k.team && !duel3 ? L2.move : 0.15))) {
      ((k.moved = !0), hide(k, !!s), (k.t = ran3(0.5, 1.1)));
      return;
    }
    if (
      g2.kids.filter((o) => !led(o) && o.team === k.team && o.state === "aim").length >=
      (k.team && !duel3 ? L2.once : 1)
    ) {
      k.t = ran3(0.3, 0.8);
      return;
    }
    let can = foes(k).filter((o) => g2.near(k, o));
    if (!can.length) {
      ((k.t = ran3(0.3, 0.7)), !k.team && guide(k) && Math.abs(k.x - guide(k).x) > 4 && hide(k, !0));
      return;
    }
    k.moved = !1;
    k.thrown = (k.thrown ?? 0) + 1;
    let seen = can.filter((o) => o.low < 0.5);
    ((k.at = pick(seen.length && rnd3() < 0.7 ? seen : can)),
      (k.state = "aim"),
      (k.t = k.team && !duel3 ? L2.wind : duel3 ? 1.1 : 0.9),
      (k.rest = rest),
      (k.aim = { x: k.at.x, z: k.at.z }),
      tell("wind", { k }));
  }
  // Mientras quede en pie el jefe, bajan mega-bolas desde la cima.
  function avalanche(dt) {
    let { r, hurt, grow, v0 } = hill.roll,
      [every, many] = L2.rolls,
      chief = g2.kids.find((k) => k.chief);
    if (chief.hp > 0 && (g2.nextRoll -= dt) <= 0) {
      g2.nextRoll = every;
      let { z: at2 } = guide(),
        lanes = [...hill.lanes].sort((a, b) => Math.abs(a - at2) - Math.abs(b - at2)),
        first = rnd3() < 0.5 ? lanes[0] : pick(lanes);
      // Con dos a la vez queda siempre un carril libre entre ellas.
      let rest = lanes.filter((z) => Math.abs(z - first) > 3);
      for (let z of [first, pick(rest)].slice(0, many)) {
        let roll2 = { hill: !0, x: hill.start, z, t: -grow, grow };
        (g2.rolls.push(roll2), tell("rumble", { roll: roll2 }));
      }
    }
    for (let o of g2.rolls)
      (o.t += dt) >= 0 &&
        ((o.gone = !0),
        g2.balls.push({
          id: ++shot,
          hill: !0,
          roll: o,
          team: 1,
          by: chief.id,
          arm: "mega",
          hurt,
          r,
          x: o.x,
          y: r,
          z: o.z,
          vx: -v0,
          vy: 0,
          vz: 0,
          t: 0,
          skip: [],
        }),
        tell("roll", {}));
    g2.rolls = g2.rolls.filter((o) => !o.gone);
  }
  return (
    (g2.step = (dt) => {
      g2.time += dt;
      for (let k of g2.kids) {
        if (((k.hurt = Math.max(0, k.hurt - dt)), (k.cool = Math.max(0, k.cool - dt)), k.state === "out")) {
          k.vx = k.vz = 0;
          continue;
        }
        (!g2.over && !g2.march && (led(k) ? mine(k) : think(k, dt)),
          k.tired > 0
            ? (k.tired -= dt * (k.duck && k.low > 0.5 ? 1.6 : 1)) <= 0 && ((k.power = 1), tell("ready", { k }))
            : k.state !== "throw" &&
              (k.power = Math.min(1, k.power + dt * (k.duck && k.low > 0.5 ? ARM.duck : ARM.rest))),
          (k.vx = k.vz = 0));
        let push = led(k) ? g2.steers[g2.lead.indexOf(k)] : null;
        if (push && !g2.march && !g2.over && k.state !== "throw") {
          let s2 = push,
            step = RUN * dt,
            ok = (x2, z2) =>
              x2 >= FIELD2.x0 &&
              x2 <= FIELD2.x1 &&
              z2 >= FIELD2.z0 &&
              z2 <= FIELD2.z1 &&
              (free(x2, z2) || !free(k.x, k.z)),
            x = k.x,
            z = k.z;
          ((k.duck = !1), (k.path = []), (k.goal = null), (k.steered = !0), (k.state = "run"));
          let put2 = (u, w) => (u || w) && ok(x + u * step, z + w * step) && ((k.x += u * step), (k.z += w * step), !0),
            dir = s2.x + "," + s2.z;
          if (
            (k.dir !== dir && ((k.dir = dir), (k.round = null)),
            !k.round &&
              !put2(s2.x, s2.z) &&
              !(
                (z + s2.z * step > FIELD2.z1 ||
                  z + s2.z * step < FIELD2.z0 ||
                  x + s2.x * step > FIELD2.x1 ||
                  x + s2.x * step < FIELD2.x0) &&
                (put2(Math.abs(s2.x) > 0.2 ? Math.sign(s2.x) * 0.85 : 0, 0) ||
                  put2(0, Math.abs(s2.z) > 0.2 ? Math.sign(s2.z) * 0.85 : 0))
              ))
          )
            for (let d = 0.8; d < 10 && !k.round; d += 0.4) {
              let u = clamp(x + s2.x * d, FIELD2.x0, FIELD2.x1),
                w = clamp(z + s2.z * d, FIELD2.z0, FIELD2.z1);
              if (free(u, w) && Math.hypot(u - x, w - z) > 0.5) {
                let r = route(x, z, u, w);
                r.length && (k.round = r);
              }
            }
          if (k.round) {
            let left = step;
            for (; left > 0 && k.round.length;) {
              let [u, w] = k.round[0],
                d = Math.hypot(u - k.x, w - k.z);
              d <= left
                ? ((k.x = u), (k.z = w), (left -= d), k.round.shift())
                : ((k.x += ((u - k.x) / d) * left), (k.z += ((w - k.z) / d) * left), (left = 0));
            }
            k.round.length || (k.round = null);
          }
          taut(k, x) && ((k.x = x), (k.round = null), free(x, k.z) || (k.z = z));
          ((k.vx = (k.x - x) / dt),
            (k.vz = (k.z - z) / dt),
            (k.face = k.vx || k.vz ? Math.atan2(k.vx, k.vz) : Math.atan2(s2.x, s2.z)),
            !k.vx && !k.vz && (k.state = "idle"));
        } else
          k.steered &&
            ((k.steered = !1),
            (k.dir = k.round = null),
            k.state === "run" && ((k.state = "idle"), (k.face = k.team ? -Math.PI / 2 : Math.PI / 2)));
        if (k.state === "run" && !k.steered) {
          let left = (g2.march ? MARCH * (L2.far || g2.hurry ? 1.25 : 1) : k.team && !duel3 ? L2.run : RUN) * dt,
            x = k.x,
            z = k.z;
          for (; left > 0 && k.path.length;) {
            let [u, w] = k.path[0],
              d = Math.hypot(u - k.x, w - k.z);
            d <= left
              ? ((k.x = u), (k.z = w), (left -= d), k.path.shift())
              : ((k.x += ((u - k.x) / d) * left), (k.z += ((w - k.z) / d) * left), (left = 0));
          }
          taut(k, x) && ((k.x = x), (k.z = z), (k.path = []));
          ((k.vx = (k.x - x) / dt),
            (k.vz = (k.z - z) / dt),
            (k.x !== x || k.z !== z) && (k.face = Math.atan2(k.x - x, k.z - z)),
            k.path.length ||
              ((k.state = "idle"),
              (k.goal = null),
              (k.shift = !1),
              (k.face = k.team ? -Math.PI / 2 : Math.PI / 2),
              led(k) || (k.t = Math.max(k.t, ran3(0.4, 1)))));
        }
        if (
          (k.state === "aim" && k.at && !led(k) && (k.face = Math.atan2(k.at.x - k.x, k.at.z - k.z)),
          k.state === "throw")
        ) {
          for (let s2 of k.shots) s2.t -= dt;
          let due = k.shots.filter((s2) => s2.t <= 0);
          ((k.shots = k.shots.filter((s2) => s2.t > 0)),
            due.forEach((s2) => fire(k, s2.to)),
            (k.t -= dt) <= 0 &&
              (drop(k),
              (k.state = "idle"),
              (k.t = (k.rest ?? 3) * ran3(0.7, 1.35)),
              (k.face = k.team ? -Math.PI / 2 : Math.PI / 2)));
        }
        let up = k.state === "aim" || k.state === "throw",
          s = up ? shield(k) : null,
          across = s && wide && Math.abs(k.z - s.z) - s.hz > Math.abs(k.x - s.x) - s.hx;
        if (up && s && high(s) > 1.75 && across) {
          // Escondido por arriba o por abajo: se asoma hacia los lados.
          k.side ||= Math.sign((k.aim?.x ?? s.x) - s.x) || 1;
          let u = s.x + k.side * (s.hx + 0.5);
          (u > FIELD2.x1 + 0.3 || u < FIELD2.x0 - 0.3) && (k.side *= -1);
          k.slip = near(k.slip, s.x + k.side * (s.hx + 0.5) - k.x, Math.min(1, dt * 9));
        } else if (up && s && high(s) > 1.75) {
          if (!k.side) {
            let o = (k.aim?.z ?? s.z) - s.z;
            k.side = Math.abs(k.z - s.z) > 0.15 ? Math.sign(k.z - s.z) : Math.sign(o) || 1;
            let w = s.z + k.side * (s.hz + 0.5);
            (w > FIELD2.z1 + 0.3 || w < FIELD2.z0 - 0.3) && (k.side *= -1);
          }
          k.lean = near(k.lean, s.z + k.side * (s.hz + 0.5) - k.z, Math.min(1, dt * 9));
        } else
          (up || (k.side = 0),
            (k.lean = near(k.lean, 0, Math.min(1, dt * 9))),
            (k.slip = near(k.slip, 0, Math.min(1, dt * 9))));
        k.low = near(
          k.low,
          k.state === "idle" && (led(k) ? k.duck : !g2.march || (k.team && !duel3)) ? 1 : 0,
          Math.min(1, dt * 11),
        );
        let turn = (k.face ?? k.ry) - k.ry;
        ((turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI), (k.ry += turn * Math.min(1, dt * 12)));
      }
      for (let b of g2.balls)
        for (let i = 0; i < 3 && !b.gone; i++) {
          let h = dt / 3;
          if (((b.t += h), b.r)) {
            rolling(b, h);
            continue;
          }
          ((b.vy -= GRAVITY * h), (b.x += b.vx * h), (b.y += b.vy * h), (b.z += b.vz * h));
          let k = g2.kids.find(
              (o) =>
                o.team !== b.team &&
                o.hp > 0 &&
                b.y < tall(o) &&
                b.y > 0 &&
                !(b.from && o.low > 0.5 && sunk(o) && dist(b.from, o) > hill.safe) &&
                Math.hypot(g2.where(o).x - b.x, g2.where(o).z - b.z) < FAT * (o.chief ? 1.2 : 1) + 0.1,
            ),
            c = blocks2(b, b.own);
          c
            ? ((b.gone = !0), tell("splat", { b, c }), smash(c, b.hurt))
            : k
              ? ((b.gone = !0), g2.over ? tell("splat", { b }) : hit(k, b))
              : b.y < 0.08 && ((b.gone = !0), tell("splat", { b }));
        }
      if (
        ((g2.balls = g2.balls.filter((b) => !b.gone)),
        g2.march && g2.kids.every((k) => (k.team && !duel3) || k.state !== "run") && ((g2.march = !1), tell("fight")),
        !g2.over && !g2.march)
      ) {
        hill && avalanche(dt);
        if (!g2.pickup && (g2.nextArm -= dt) <= 0) {
          let x,
            z,
            i = 0;
          do {
            let m = L2.far ? clamp(guide().x + ran3(2, 5), -1.6, FIELD2.x1 - 6) : 0;
            ((x = duel3 ? ran3(-0.7, 0.7) : m + ran3(-1.6, 1)), (z = hill ? ran3(-5.5, 5.5) : wide ? ran3(-6.6, 6.8) : ran3(-2.6, 2.6)));
          } while (!(free(x, z) && free(x + 0.5, z) && free(x - 0.5, z)) && ++i < 40);
          ((g2.pickup = { x, z, arm: rnd3() < PICKUP.mega ? "mega" : pick(["sling", "cannon"]) }),
            tell("arrive", { p: g2.pickup }));
        }
        if (g2.pickup) {
          let k = g2.kids.find(
            (o) =>
              o.hp > 0 &&
              ((o.team && !duel3 && g2.pickup.arm !== "mega") || led(o)) &&
              Math.hypot(o.x - g2.pickup.x, o.z - g2.pickup.z) < 0.75,
          );
          k &&
            ((k.arm = g2.pickup.arm),
            (k.ammo = ARMS[k.arm].ammo),
            (k.last = !1),
            (k.fetch = !1),
            tell("grab", { k, arm: k.arm }),
            (g2.pickup = null),
            (g2.nextArm = PICKUP.every),
            led(k) || (hide(k), (k.t = 0.4)));
        }
      }
    }),
    g2
  );
}
