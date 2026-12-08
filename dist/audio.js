// Procedural Web Audio engine: Master Dynamics Compressor + Crisp Arcade Foley + Adaptive Lo-Fi Music-Box BGM.
// Zero external MP3 files; unlocks reliably on first pointer/touch/keyboard gesture and never drops queued tones.

let ctx = null;
let master = null;
let sfxBus = null;
let bgmBus = null;
let enabled = true;
let bgmTimer = null;
let bgmStep = 0;
let currentMood = 'ready'; // 'ready' | 'tension' | 'win'
const pendingTones = [];

function ensureContext() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // Master compressor makes every foley detail & music-box note clearly audible on phone/laptop speakers without clipping!
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    master = ctx.createGain();
    master.gain.value = 0.92;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.95;

    bgmBus = ctx.createGain();
    bgmBus.gain.value = 0.34;

    sfxBus.connect(comp);
    bgmBus.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      while (pendingTones.length) {
        const w = pendingTones.shift();
        playSfxNow(w);
      }
      startBgmLoop();
    }).catch(() => {});
  } else if (ctx.state === 'running') {
    startBgmLoop();
  }
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = !!on;
  if (!ctx) {
    if (enabled) ensureContext();
    return;
  }
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(enabled ? 0.92 : 0.0001, now, 0.04);
  if (enabled) {
    ensureContext();
    startBgmLoop();
  } else {
    stopBgmLoop();
  }
}

export function unlockAudio() {
  ensureContext();
}

export function setAudioMood(mood) {
  currentMood = mood;
  if (!ctx || !bgmBus) return;
  const now = ctx.currentTime;
  // Sidechain-duck BGM during win fanfare so the celebration chime shines!
  const target = mood === 'win' ? 0.10 : mood === 'tension' ? 0.42 : 0.32;
  bgmBus.gain.setTargetAtTime(target, now, 0.08);
}

function oscNote(dest, freq, delay, dur, vol, type = 'sine', endFreq = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.22));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noiseBurst(dest, delay, freq, dur, vol, q = 5) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.36));
  const src = ctx.createBufferSource();
  const filt = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  filt.type = 'bandpass';
  filt.frequency.value = freq;
  filt.Q.value = q;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt).connect(g).connect(dest);
  src.start(t0);
}

function playSfxNow(which) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  if (which === 'tick') {
    noiseBurst(sfxBus, 0, 2600, 0.022, 0.16, 4);
    oscNote(sfxBus, 620, 0, 0.065, 0.14, 'triangle', 760);
    return;
  }
  if (which === 'rotate') {
    noiseBurst(sfxBus, 0, 2400, 0.035, 0.22, 4);
    oscNote(sfxBus, 780, 0, 0.07, 0.15, 'triangle', 940);
    return;
  }
  if (which === 'coin') {
    oscNote(sfxBus, 1318.5, 0, 0.16, 0.24, 'sine');
    oscNote(sfxBus, 1760, 0.055, 0.30, 0.26, 'sine');
    oscNote(sfxBus, 3520, 0.055, 0.18, 0.10, 'triangle');
    return;
  }
  if (which === 'perfect') {
    // Crisp crystalline lock-on chord when dropping on a Perfect Aim!
    [880, 1108.7, 1318.5, 1760].forEach((f, i) => {
      oscNote(sfxBus, f, i * 0.032, 0.26, 0.18, 'triangle');
    });
    return;
  }
  if (which === 'lower') {
    setAudioMood('tension');
    noiseBurst(sfxBus, 0, 1100, 0.045, 0.22, 3);
    oscNote(sfxBus, 420, 0.02, 0.52, 0.17, 'triangle', 220);
    oscNote(sfxBus, 210, 0.02, 0.52, 0.13, 'sine', 115);
    return;
  }
  if (which === 'touch') {
    oscNote(sfxBus, 155, 0, 0.13, 0.28, 'sine', 64);
    noiseBurst(sfxBus, 0, 480, 0.065, 0.18, 1.8);
    return;
  }
  if (which === 'close') {
    noiseBurst(sfxBus, 0, 1850, 0.05, 0.26, 5);
    oscNote(sfxBus, 440, 0.01, 0.16, 0.19, 'triangle', 620);
    return;
  }
  if (which === 'grabbed') {
    oscNote(sfxBus, 659.25, 0, 0.15, 0.22, 'sine');
    oscNote(sfxBus, 987.77, 0.05, 0.24, 0.20, 'triangle');
    return;
  }
  if (which === 'lift') {
    oscNote(sfxBus, 260, 0, 0.58, 0.16, 'triangle', 460);
    oscNote(sfxBus, 520, 0.04, 0.44, 0.10, 'sine', 740);
    return;
  }
  if (which === 'carry') {
    oscNote(sfxBus, 360, 0, 0.40, 0.14, 'triangle', 430);
    oscNote(sfxBus, 540, 0.08, 0.32, 0.09, 'sine', 600);
    return;
  }
  if (which === 'release') {
    noiseBurst(sfxBus, 0, 1950, 0.042, 0.24, 4);
    oscNote(sfxBus, 680, 0.01, 0.20, 0.18, 'sine', 360);
    return;
  }
  if (which === 'slip') {
    oscNote(sfxBus, 560, 0, 0.25, 0.24, 'sawtooth', 210);
    noiseBurst(sfxBus, 0.07, 680, 0.08, 0.16, 2);
    return;
  }
  if (which === 'thud') {
    oscNote(sfxBus, 130, 0, 0.11, 0.24, 'sine', 52);
    return;
  }
  if (which === 'miss') {
    setAudioMood('ready');
    oscNote(sfxBus, 392, 0, 0.21, 0.22, 'triangle', 365);
    oscNote(sfxBus, 311.13, 0.14, 0.32, 0.20, 'triangle', 277.18);
    return;
  }
  if (which === 'win') {
    setAudioMood('win');
    setTimeout(() => setAudioMood('ready'), 1800);
    // Grand arcade brass + glockenspiel victory fanfare!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      oscNote(sfxBus, f, i * 0.078, 0.52, 0.28, 'triangle');
      oscNote(sfxBus, f * 2, i * 0.078 + 0.01, 0.34, 0.12, 'sine');
    });
    oscNote(sfxBus, 261.63, 0.38, 0.75, 0.22, 'sine');
  }
}

export function tone(which) {
  if (!enabled) return;
  const c = ensureContext();
  if (!c) return;
  if (c.state === 'running') {
    playSfxNow(which);
  } else {
    if (pendingTones.length < 4) pendingTones.push(which);
  }
}

// ===== ADAPTIVE LO-FI RHODES & CELESTA ARCADE SOUNDTRACK =====
// Fmaj7 -> Em7 -> Dm7 -> Cmaj7 warm jazzy progression; shifts to suspenseful pulse during claw descent/carry!
const CHORDS = [
  [174.61, 261.63, 329.63, 440.00], // Fmaj7
  [164.81, 246.94, 293.66, 392.00], // Em7
  [146.83, 220.00, 261.63, 349.23], // Dm7
  [130.81, 196.00, 246.94, 329.63], // Cmaj7
];
const MELODY = [
  523.25, 0, 659.25, 587.33, 523.25, 0, 440.00, 0,
  493.88, 0, 587.33, 523.25, 392.00, 0, 440.00, 493.88,
  440.00, 0, 523.25, 659.25, 587.33, 0, 440.00, 0,
  392.00, 440.00, 523.25, 0, 659.25, 587.33, 523.25, 0,
];

function tickBgm() {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const step = bgmStep % 32;
  const bar = Math.floor(step / 8);
  const chord = CHORDS[bar];
  const tension = currentMood === 'tension';

  // Warm electric-piano chord pad on beat 0 & beat 4 of each bar
  if (step % 8 === 0 || (tension && step % 4 === 0)) {
    chord.forEach((f, idx) => {
      const freq = tension && idx === 0 ? f * 2 : f;
      oscNote(bgmBus, freq, 0.01 * idx, tension ? 0.42 : 1.15, idx === 0 ? 0.14 : 0.075, 'sine');
    });
  }

  // Gentle upright bass / heartbeat pulse
  if (step % 4 === 0 || (tension && step % 2 === 0)) {
    oscNote(bgmBus, chord[0] * (tension ? 1 : 0.5), 0, tension ? 0.18 : 0.32, tension ? 0.16 : 0.12, 'triangle');
  }

  // Soft vinyl brush hat on off-beats
  if (step % 2 === 1) {
    noiseBurst(bgmBus, 0, tension ? 5400 : 4200, 0.025, tension ? 0.045 : 0.024, 7);
  }

  // Music-box celesta melody bell (+ octave shimmer)
  const mel = MELODY[step];
  if (mel > 0) {
    const f = tension ? mel * 1.12246 : mel; // subtle whole-step suspense lift during grab!
    oscNote(bgmBus, f, 0, 0.46, 0.085, 'sine');
    oscNote(bgmBus, f * 2, 0.006, 0.22, 0.026, 'triangle');
  }

  bgmStep++;
}

function startBgmLoop() {
  if (bgmTimer || !enabled) return;
  bgmTimer = setInterval(tickBgm, 240); // ~125 BPM eighth-note chill arcade groove
}

function stopBgmLoop() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

// Auto-unlock Web Audio on the very first interaction anywhere on the page (including 3D canvas taps/drags)!
if (typeof window !== 'undefined') {
  const onFirstGesture = () => {
    if (enabled) ensureContext();
  };
  for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
    window.addEventListener(ev, onFirstGesture, { passive: true });
  }
}
