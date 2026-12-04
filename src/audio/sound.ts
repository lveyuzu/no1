// All sounds are synthesised with WebAudio: soft clicks, paper, a gentle chime,
// a rain bed and an optional slow music loop. Nothing plays until the player
// has interacted with the page (browsers require a gesture).

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let ambBus: GainNode | null = null;
let volume = 0.6;

function ensure(): Ctx | null {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = volume;
  sfxBus.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(master);
  ambBus = ctx.createGain();
  ambBus.gain.value = 0;
  ambBus.connect(master);
  return ctx;
}

/** Call from the first pointer/key event so audio can start. */
export function unlockAudio() {
  ensure();
}

export function setSfxVolume(v: number) {
  volume = v;
  if (sfxBus) sfxBus.gain.value = v;
}

function tone(freq: number, dur: number, opt: { type?: OscillatorType; gain?: number; attack?: number; delay?: number; slide?: number; bus?: GainNode | null } = {}) {
  const c = ensure();
  if (!c || volume <= 0) return;
  const t = c.currentTime + (opt.delay ?? 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = opt.type ?? "triangle";
  o.frequency.setValueAtTime(freq, t);
  if (opt.slide) o.frequency.exponentialRampToValueAtTime(freq * opt.slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(opt.gain ?? 0.2, t + (opt.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(opt.bus ?? sfxBus!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: Ctx) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function burst(dur: number, freq: number, q: number, gain: number) {
  const c = ensure();
  if (!c || volume <= 0) return;
  const t = c.currentTime;
  const s = c.createBufferSource();
  s.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sfxBus!);
  s.start(t, Math.random());
  s.stop(t + dur);
}

export const sfx = {
  hover: () => tone(880, 0.04, { gain: 0.03, type: "sine" }),
  click: () => tone(520, 0.06, { gain: 0.12, type: "square", slide: 0.6 }),
  open: () => {
    burst(0.18, 2400, 0.8, 0.12); // paper
    tone(392, 0.12, { gain: 0.06, delay: 0.03 });
  },
  close: () => burst(0.12, 1800, 0.8, 0.08),
  place: () => tone(330, 0.07, { gain: 0.14, type: "square", slide: 0.5 }),
  remove: () => tone(220, 0.09, { gain: 0.12, type: "square", slide: 0.5 }),
  toggle: (on: boolean) => tone(on ? 660 : 440, 0.06, { gain: 0.12, type: "square" }),
  connect: () => {
    tone(587, 0.05, { gain: 0.1, type: "square" });
    tone(880, 0.08, { gain: 0.08, type: "square", delay: 0.05 });
  },
  error: () => {
    tone(196, 0.12, { gain: 0.12, type: "sawtooth" });
    tone(185, 0.14, { gain: 0.1, type: "sawtooth", delay: 0.08 });
  },
  success: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { gain: 0.12, delay: i * 0.09 })),
  stamp: () => {
    burst(0.08, 300, 1.5, 0.4);
    tone(110, 0.12, { gain: 0.2, type: "sine" });
  },
  type: () => tone(1200 + Math.random() * 300, 0.02, { gain: 0.04, type: "square" }),
};

// ---------- rain ambience ----------
let rainSrc: AudioBufferSourceNode | null = null;
export function setAmbience(on: boolean) {
  const c = ensure();
  if (!c || !ambBus) return;
  if (on && !rainSrc) {
    rainSrc = c.createBufferSource();
    rainSrc.buffer = noise(c);
    rainSrc.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 300;
    rainSrc.connect(lp).connect(hp).connect(ambBus);
    rainSrc.start();
  }
  ambBus.gain.setTargetAtTime(on ? 0.05 : 0, c.currentTime, 0.6);
}

// ---------- music: a slow, sparse loop of soft chords and plucks ----------
const CHORDS = [
  [174.6, 220, 261.6, 329.6], // Fmaj7
  [164.8, 196, 246.9, 293.7], // Em7
  [146.8, 174.6, 220, 261.6], // Dm7
  [130.8, 164.8, 196, 246.9], // Cmaj7
];
const MELODY = [523.3, 587.3, 659.3, 784, 880];
let musicTimer: number | null = null;
let bar = 0;

function playBar() {
  const c = ensure();
  if (!c || !musicBus) return;
  const chord = CHORDS[bar % CHORDS.length];
  chord.forEach((f) => tone(f, 3.6, { gain: 0.05, attack: 0.8, type: "sine", bus: musicBus }));
  for (let i = 0; i < 4; i++) if (Math.random() < 0.55) tone(MELODY[Math.floor(Math.random() * MELODY.length)], 0.9, { gain: 0.035, delay: i * 0.9 + 0.2, type: "triangle", bus: musicBus });
  bar++;
}

export function setMusic(on: boolean) {
  const c = ensure();
  if (!c || !musicBus) return;
  musicBus.gain.setTargetAtTime(on ? 0.9 : 0, c.currentTime, 0.5);
  if (on && musicTimer === null) {
    playBar();
    musicTimer = window.setInterval(playBar, 3600);
  } else if (!on && musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
