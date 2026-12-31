var LIB = "https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js";
var SEAL = "sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu";
var NAME = "plastilina-nieve-1-";
var lib = null;

var load = () =>
  self.Peer
    ? Promise.resolve()
    : (lib ??= new Promise((ok, no) => {
        let s = document.createElement("script");
        ((s.src = LIB),
          (s.integrity = SEAL),
          (s.crossOrigin = "anonymous"),
          (s.onload = ok),
          (s.onerror = () => {
            ((lib = null), no());
          }),
          document.head.append(s));
      }));

var make = (id) => new self.Peer(NAME + id, self.ENLACE ?? {});
var HELLO = "hola";
var BYE = "adios";
var QUIET = 7e3;

function wire() {
  let w = { conn: null, heard: 0, over: !1, peer: null, beat: 0 };
  return (
    (w.send = (m) => {
      try {
        w.conn?.open && w.conn.send(m);
      } catch {}
    }),
    (w.close = () => {
      w.over || ((w.over = !0), clearInterval(w.beat), w.send(BYE), setTimeout(() => w.peer?.destroy(), 250));
    }),
    (w.watch = (lost2) => {
      (clearInterval(w.beat),
        (w.beat = setInterval(() => {
          (w.send(HELLO), w.conn && Date.now() - w.heard > QUIET && lost2());
        }, 1500)));
    }),
    (w.link = (c, on, lost2) => {
      ((w.conn = c),
        (w.heard = Date.now()),
        c.on("data", (m) => {
          c !== w.conn ||
            w.over ||
            ((w.heard = Date.now()),
            m === BYE ? ((w.conn = null), c.close(), on.leave()) : m !== HELLO && on.data?.(m));
        }),
        c.on("close", () => {
          c === w.conn && !w.over && lost2();
        }));
    }),
    (w.again = () => {
      w.over ||
        setTimeout(() => {
          try {
            !w.over && w.peer.disconnected && !w.peer.destroyed && w.peer.reconnect();
          } catch {}
        }, 1500);
    }),
    w
  );
}

function crear(on) {
  let w = wire(),
    code = "",
    known = !1,
    tries = 0,
    fail = (why) => {
      w.over || (w.close(), on.fail(why));
    },
    late = setTimeout(() => {
      known || fail("red");
    }, 15e3),
    lost2 = () => {
      let c = w.conn;
      ((w.conn = null), c?.close(), on.lost());
    },
    open = () => {
      if (w.over) return;
      code = String(1e3 + Math.floor(Math.random() * 9e3));
      let peer = (w.peer = make(code));
      (peer.on("open", () => {
        known || ((known = !0), clearTimeout(late), on.code(code));
      }),
        peer.on("connection", (c) =>
          c.on("open", () => {
            if (w.over) return c.close();
            let old = w.conn;
            (w.link(c, on, lost2), old?.close(), on.join());
          }),
        ),
        peer.on("disconnected", w.again),
        peer.on("error", (e) => {
          if (!known) {
            if (e.type === "unavailable-id" && ++tries < 6) return open();
            fail(e.type === "browser-incompatible" ? "navegador" : "red");
          }
        }));
    };
  return (w.watch(lost2), load().then(open, () => fail("red")), w);
}

function unir(code, on) {
  let w = wire(),
    joined = !1,
    since = 0,
    late = 0,
    fail = (why) => {
      w.over || (clearTimeout(late), w.close(), on.fail(why));
    },
    call = () => {
      if (w.over || w.conn?.open) return;
      if ((clearTimeout(late), joined && Date.now() - since > 6e4)) return fail("ido");
      if (((late = setTimeout(() => (joined ? call() : fail("ver")), joined ? 8e3 : 2e4)), w.peer.disconnected))
        return w.again();
      let c = w.peer.connect(NAME + code, { reliable: !0, serialization: "json" });
      c?.on("open", () => {
        if (w.over) return c.close();
        (clearTimeout(late), (joined = !0), w.link(c, on, lost2), on.join());
      });
    },
    lost2 = () => {
      let c = w.conn;
      ((w.conn = null), c?.close(), (since = Date.now()), on.lost(), setTimeout(call, 600));
    };
  return (
    load().then(
      () => {
        if (w.over) return;
        late = setTimeout(() => fail("red"), 15e3);
        let peer = (w.peer = make("otro-" + Math.random().toString(36).slice(2, 12)));
        (peer.on("open", call),
          peer.on("disconnected", w.again),
          peer.on("error", (e) => {
            e.type === "peer-unavailable"
              ? joined || fail("codigo")
              : joined || fail(e.type === "browser-incompatible" ? "navegador" : "red");
          }));
      },
      () => fail("red"),
    ),
    w.watch(lost2),
    w
  );
}

var asked;

export var openRoom = () =>
  (asked ??= (async () => {
    try {
      return (await globalThis.claude?.use?.("room")) ?? null;
    } catch {
      return null;
    }
  })());

export function meet(room, squad, on) {
  let state = "w",
    of = null,
    since = 0,
    away = 0,
    last2 = null,
    shut = !1,
    skip = new Map(),
    now = () => performance.now(),
    put = (p) => Promise.resolve(room.presence(p)).catch(() => {}),
    tell = () => put({ vs: { s: state, of, q: squad } }),
    back = () => {
      (of && skip.set(of, now() + 15e3), (state = "w"), (of = null), tell());
    },
    end = (why) => {
      shut || (api.close(), on.gone(why));
    },
    size = (q) => ([1, 2, 3].includes(q) ? q : 3);
  function look2() {
    if (shut) return;
    let all = room.peers(),
      me = all.find((p) => p.sameTab)?.peer;
    if (!me) return;
    let others = all.filter(
        (p) => !p.sameTab && p.kind !== "agent" && p.presence?.vs && typeof p.presence.vs == "object",
      ),
      mate = others.find((p) => p.peer === of),
      vs = mate?.presence.vs;
    if (state === "w") {
      let call = others.find((p) => p.presence.vs.s === "h" && p.presence.vs.of === me);
      if (call)
        return ((state = "g"), (of = call.peer), tell(), on.start({ host: !1, theirs: size(call.presence.vs.q) }));
      let line = [
          me,
          ...others.filter((p) => p.presence.vs.s === "w" && !(skip.get(p.peer) > now())).map((p) => p.peer),
        ].sort(),
        i = line.indexOf(me);
      i % 2 === 0 && line[i + 1] && ((state = "h"), (of = line[i + 1]), (since = now()), tell());
      return;
    }
    if (state === "h") {
      if (vs?.s === "g" && vs.of === me) return ((state = "H"), on.start({ host: !0, theirs: size(vs.q) }));
      (!mate || now() - since > 6e3 || vs.s !== "w") && back();
      return;
    }
    mate && vs.of === me
      ? ((away = 0), mate.presence.d && mate.presence.d !== last2 && ((last2 = mate.presence.d), on.data(last2)))
      : away
        ? now() - away > (all.some((p) => p.peer === of) ? 400 : 6e3) && end("left")
        : (away = now());
  }
  let off = room.onPeers(look2, () => end("fail")),
    timer = setInterval(look2, 300),
    api = {
      send: (d) => {
        shut || put({ d });
      },
      close() {
        shut || ((shut = !0), off(), clearInterval(timer), put({ vs: null, d: null }));
      },
    };
  return (tell(), api);
}

export var inClaude = () => typeof globalThis.claude?.use == "function";

export function meetByCode(code, squad, on) {
  let host = !code,
    id = Math.random().toString(36).slice(2, 10),
    wire2,
    started = null,
    shut = !1,
    away = 0,
    size = (q) => ([1, 2, 3].includes(q) ? q : 3),
    end = (why) => {
      shut || (api.close(), on.gone(why));
    },
    hooks2 = {
      code: (c) => {
        shut || on.code(c);
      },
      join: () => {
        (clearTimeout(away), wire2.send({ hi: squad, id }));
      },
      lost: () => {
        (clearTimeout(away), !shut && started && (away = setTimeout(() => end("left"), 6e4)));
      },
      leave: () => {
        started && end("left");
      },
      fail: (why) => end(started ? "left" : why),
      data: (m) => {
        if (!(shut || !m || typeof m != "object"))
          if (m.hi) {
            let who = String(m.id);
            started !== who && ((started = who), on.start({ host, theirs: size(m.hi) }));
          } else started && m.d && on.data(m.d);
      },
    },
    api = {
      send: (d) => {
        shut || wire2.send({ d });
      },
      close() {
        shut || ((shut = !0), clearTimeout(away), wire2?.close());
      },
    };
  return ((wire2 = host ? crear(hooks2) : unir(code, hooks2)), api);
}
