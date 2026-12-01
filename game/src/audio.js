// Sunpatch Hollow — generated WebAudio sounds. No audio files, no network:
// every blip is synthesized so the game plays fully offline.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gainPeak = 0.12, when = 0, slideTo = null) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gainPeak, when = 0, filterFreq = 1200) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export function playPlant() {
  tone(320, 0.09, 'triangle', 0.14, 0, 520);
  noiseBurst(0.06, 0.05, 0, 900);
}

export function playWater() {
  noiseBurst(0.35, 0.11, 0, 1600);
  tone(880, 0.12, 'sine', 0.05, 0.05, 620);
  tone(1040, 0.1, 'sine', 0.04, 0.16, 760);
}

export function playHarvest() {
  tone(660, 0.1, 'triangle', 0.13);
  tone(880, 0.12, 'triangle', 0.13, 0.07);
  tone(1320, 0.16, 'sine', 0.1, 0.14);
}

export function playCoin() {
  tone(1560, 0.07, 'square', 0.06);
  tone(2090, 0.14, 'square', 0.06, 0.06);
}

export function playClear() {
  noiseBurst(0.12, 0.09, 0, 700);
  tone(200, 0.1, 'triangle', 0.08, 0, 140);
}

export function playDeny() {
  tone(180, 0.14, 'sawtooth', 0.06, 0, 130);
}

export function playDayEnd() {
  tone(523, 0.16, 'sine', 0.1);
  tone(659, 0.16, 'sine', 0.1, 0.12);
  tone(784, 0.24, 'sine', 0.11, 0.24);
}

export function playSeasonEnd(won) {
  const notes = won ? [523, 659, 784, 1046, 1318] : [392, 440, 523, 440];
  notes.forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.14));
}
