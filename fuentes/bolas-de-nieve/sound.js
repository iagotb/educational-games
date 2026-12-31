import { st } from "./state.js";

var tone = (a, b, d, type = "sine", vol = 0.15, at2 = 0) => {
  if (!st.audio || st.demo) return;
  let t = st.audio.currentTime + at2,
    o = st.audio.createOscillator(),
    n = st.audio.createGain();
  ((o.type = type),
    o.frequency.setValueAtTime(a, t),
    o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d),
    n.gain.setValueAtTime(0, t),
    n.gain.linearRampToValueAtTime(vol, t + 0.015),
    n.gain.exponentialRampToValueAtTime(0.001, t + d),
    o.connect(n).connect(st.audio.destination),
    o.start(t),
    o.stop(t + d + 0.02));
};

var noise = (d, type, from, to, vol) => {
  if (!st.audio || st.demo) return;
  let t = st.audio.currentTime,
    n = st.audio.sampleRate * d,
    b = st.audio.createBuffer(1, n, st.audio.sampleRate),
    q = b.getChannelData(0);
  for (let i = 0; i < n; i++)
    q[i] = (Math.random() * 2 - 1) * (type === "bandpass" ? Math.sin((i / n) * Math.PI) : (1 - i / n) ** 2);
  let s = st.audio.createBufferSource(),
    f = st.audio.createBiquadFilter(),
    v = st.audio.createGain();
  ((s.buffer = b),
    (f.type = type),
    f.frequency.setValueAtTime(from, t),
    f.frequency.exponentialRampToValueAtTime(to, t + d),
    (v.gain.value = vol),
    s.connect(f).connect(v).connect(st.audio.destination),
    s.start(t));
};

var tune = (list, step, type = "triangle", vol = 0.13) =>
  list.forEach((f, i) => f && tone(f, f, step * 2, type, vol, i * step));

export var sfx = {
  throw: (me) => noise(0.16, "bandpass", 1100, 3400, me ? 0.32 : 0.14),
  splat: (v) => noise(0.16, "lowpass", 1500, 250, v),
  crumble: () => {
    (noise(0.3, "lowpass", 900, 120, 0.5), tone(150, 70, 0.18, "sine", 0.14));
  },
  hit: (good) => {
    (noise(0.2, "lowpass", 2200, 300, 0.6),
      good ? tone(520, 880, 0.14, "triangle", 0.16) : tone(320, 170, 0.22, "triangle", 0.16));
  },
  out: (good) => (good ? tune([660, 880, 1175], 0.07) : tune([440, 330, 247], 0.1)),
  tick: () => tone(1250, 1250, 0.06, "square", 0.035),
  arrive: () => tune([784, 988, 1175], 0.08, "sine", 0.09),
  grab: () => tune([523, 784, 1047], 0.07),
  go: () => tune([523, 523, 784], 0.1),
  win: () => tune([523, 659, 784, 1047, 784, 1047], 0.12),
  lose: () => tune([392, 349, 311, 262], 0.17),
  duck: () => tone(420, 260, 0.1, "triangle", 0.1),
  tired: () => {
    (tone(330, 150, 0.5, "sawtooth", 0.07), noise(0.5, "bandpass", 700, 400, 0.2));
  },
  ready: () => tune([523, 784], 0.07),
  worn: () => tone(180, 140, 0.14, "square", 0.05),
  step: () => tone(480, 640, 0.08, "triangle", 0.07),
  mega: () => {
    (noise(1.5, "bandpass", 160, 90, 0.9), tone(70, 45, 1.3, "triangle", 0.2));
  },
  rumble: () => {
    (noise(1.6, "bandpass", 90, 240, 0.8), tune([330, 262, 330, 262], 0.16, "triangle", 0.12));
  },
  boom: () => {
    (noise(0.5, "lowpass", 1800, 90, 0.8), tone(130, 40, 0.45, "sine", 0.3));
  },
};
