// All sound is synthesised with WebAudio — no audio files, no network.
// A filtered noise loop is the stone's rumble (gain follows its speed),
// short noise bursts are granite clacks and brush swishes.

let ctx = null;
let master = null;
let rumbleGain = null;
let muted = false;

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  // Looping brown-ish noise for the sliding stone.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.03 * white) / 1.03;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  src.connect(filter).connect(rumbleGain).connect(master);
  src.start();
  return true;
}

export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}

export function isMuted() { return muted; }

// Call every frame with the live stone's speed (0 when nothing slides).
export function setRumble(speed) {
  if (!ctx || !rumbleGain) return;
  const target = Math.min(0.5, speed / 900);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

function burst({ freq, q = 1, gain = 0.4, decay = 0.12, type = 'bandpass' }) {
  if (!ensure()) return;
  const len = Math.floor(ctx.sampleRate * decay);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export function clack(power) {
  const strength = Math.min(1, power / 420);
  burst({ freq: 2100, q: 6, gain: 0.12 + 0.5 * strength, decay: 0.09 });
  burst({ freq: 640, q: 2, gain: 0.25 * strength, decay: 0.14, type: 'lowpass' });
}

export function swish() {
  burst({ freq: 3400, q: 0.7, gain: 0.16, decay: 0.22, type: 'highpass' });
}

export function release() {
  burst({ freq: 900, q: 1, gain: 0.18, decay: 0.18, type: 'lowpass' });
}

export function cheer() {
  if (!ensure()) return;
  [523, 659, 784].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.13;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g).connect(master);
    osc.start(t); osc.stop(t + 0.55);
  });
}
