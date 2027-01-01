import { st } from "./state.js";
import { choice } from "./choice.js";
import { $, renderer, scene, camera } from "./stage.js";
import { resize, screen } from "./camera.js";
import { touch, duck } from "./input.js";
import { tick, frame } from "./loop.js";
import { versus } from "./versus.js";
import { begin, cover } from "./menu.js";
import "./versus.js";

renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
addEventListener("resize", resize);
resize();
cover();
renderer.setAnimationLoop(frame);
document.addEventListener("visibilitychange", () => {
  ((st.last = performance.now()), document.hidden ? st.audio?.suspend?.() : st.audio?.resume?.());
});
$("go").disabled = !1;
$("go").classList.add("ready");

self.nieve = {
  tick,
  begin,
  touch,
  duck,
  screen,
  renderer,
  scene,
  camera,
  get g() {
    return st.g;
  },
  get ox() {
    return st.ox;
  },
  get live() {
    return st.live;
  },
  get number() {
    return st.number;
  },
  get duel() {
    return st.duel;
  },
  get pair() {
    return st.pair;
  },
  versus,
  get focus() {
    return st.focus;
  },
  choice,
};
