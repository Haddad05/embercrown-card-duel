// Synthesised sound: card flips, chain chimes, ignite booms and a soft ember pad.
// Everything is oscillators and filtered noise — no audio files, no network.

let ctx = null;
let muted = false;
let padNodes = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (padNodes) padNodes.gain.gain.value = muted ? 0 : 0.035;
  return muted;
}

function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.12, filterFreq = 1800, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

// A quiet two-oscillator pad under the duel, started on the first user gesture.
export function startAmbience() {
  if (padNodes) return;
  const ac = ensureCtx();
  if (!ac) return;
  const gain = ac.createGain();
  gain.gain.value = muted ? 0 : 0.035;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  [110, 164.8, 220].forEach((freq, i) => {
    const osc = ac.createOscillator();
    osc.type = i === 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.07 + i * 0.045;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = freq * 0.006;
    lfo.connect(lfoGain).connect(osc.frequency);
    osc.connect(filter);
    osc.start();
    lfo.start();
  });
  filter.connect(gain).connect(ac.destination);
  padNodes = { gain };
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  flip() { noise(0.14, 0.1, 2600); tone(420, 0.1, 'triangle', 0.05, 720); },
  play() { noise(0.16, 0.14, 1400); tone(196, 0.22, 'triangle', 0.14, 130); },
  draw() { noise(0.12, 0.07, 3200); },
  burn() { noise(0.35, 0.16, 900); tone(320, 0.3, 'sawtooth', 0.04, 90); },
  chain(count) { tone(440 * Math.pow(1.335, count), 0.24, 'sine', 0.15); tone(880 * Math.pow(1.335, count), 0.3, 'sine', 0.07, null, 0.05); },
  counter() { tone(880, 0.16, 'square', 0.07, 440); noise(0.2, 0.12, 2400); },
  ignite() {
    noise(0.6, 0.26, 700);
    tone(98, 0.65, 'sine', 0.3, 49);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.07));
  },
  attack() { noise(0.12, 0.16, 1100); tone(240, 0.16, 'triangle', 0.12, 90); },
  hurt() { tone(160, 0.22, 'sawtooth', 0.1, 80); },
  heal() { [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, null, i * 0.08)); },
  shield() { tone(740, 0.25, 'sine', 0.1, 980); },
  freeze() { tone(1560, 0.35, 'sine', 0.09, 2090); noise(0.25, 0.05, 5200); },
  death() { noise(0.3, 0.14, 600); tone(220, 0.35, 'triangle', 0.1, 55); },
  turn() { tone(523, 0.14, 'triangle', 0.08); tone(784, 0.18, 'triangle', 0.08, null, 0.09); },
  win() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.55, 'triangle', 0.14, null, i * 0.11)); noise(0.8, 0.05, 4200, 0.2); },
  lose() { [392, 349, 311, 233].forEach((f, i) => tone(f, 0.6, 'triangle', 0.13, null, i * 0.16)); },
  target() { tone(980, 0.09, 'sine', 0.09, 1320); },
  snap() { noise(0.07, 0.12, 2000); tone(320, 0.09, 'triangle', 0.1, 210); },
  feat() { [784, 988, 1175].forEach((f, i) => tone(f, 0.35, 'sine', 0.11, null, i * 0.07)); },
};
