// audio-ambience.js — all sound is made here: lapping water, a gull now and
// then, the pluck of a cast, reel clicks, and a small chime for a landing.
// Nothing loads; the harbour is synthesised.

let ctx = null;
let master = null;
let muted = false;
let waterNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startWater();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
export function isMuted() { return muted; }

// Filtered noise, swelling slowly: water against the pier posts.
function startWater() {
  const seconds = 3;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const swell = ctx.createOscillator(); swell.frequency.value = 0.09;
  const swellDepth = ctx.createGain(); swellDepth.gain.value = 0.07;
  swell.connect(swellDepth); swellDepth.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); swell.start();
  waterNodes = { src, gain };
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type; osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(now); osc.stop(now + dur + 0.02);
}

export function playCast() { tone(660, 0.22, 'sine', 0.10, 240); }
export function playPlop() { tone(320, 0.16, 'sine', 0.16, 90); }
export function playNibble() { tone(880, 0.07, 'triangle', 0.06); }
export function playStrike() { tone(520, 0.14, 'triangle', 0.14, 920); }
export function playReelClick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.025); }
export function playSnap() { tone(1100, 0.18, 'sawtooth', 0.08, 180); }
export function playCoin() { tone(1320, 0.12, 'sine', 0.09); setTimeout(() => tone(1760, 0.18, 'sine', 0.09), 70); }
export function playCatchChime(rare) {
  const notes = rare ? [784, 988, 1175, 1568] : [784, 988, 1319];
  notes.forEach((n, i) => setTimeout(() => tone(n, 0.34, 'sine', 0.11), i * 95));
}
export function playGull() {
  if (!ctx || muted) return;
  tone(1450, 0.28, 'sawtooth', 0.018, 980);
  setTimeout(() => tone(1380, 0.22, 'sawtooth', 0.014, 940), 320);
}
