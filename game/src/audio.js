// The Lanternkeeper's Study — sound. Every sound is synthesized with the
// Web Audio API: short oscillator bleeps and filtered noise, no audio files.

let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, gain, when) {
  if (state.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, cutoff) {
  if (state.muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = cutoff || 1200;
  const amp = ctx.createGain();
  amp.gain.value = gain || 0.06;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
}

// Named sound effects, one per game event.
function sfxClick()    { tone(660, 0.07, 'triangle', 0.05); }
function sfxPickup()   { tone(880, 0.09, 'sine', 0.07); tone(1318, 0.14, 'sine', 0.06, 0.07); }
function sfxUnlock()   { noiseBurst(0.08, 0.08, 900); tone(196, 0.18, 'square', 0.05, 0.02); tone(294, 0.16, 'square', 0.04, 0.12); }
function sfxDenied()   { tone(220, 0.12, 'sawtooth', 0.04); tone(174, 0.16, 'sawtooth', 0.04, 0.09); }
function sfxStep()     { noiseBurst(0.05, 0.03, 500); }
function sfxLight()    { noiseBurst(0.25, 0.09, 2400); tone(523, 0.3, 'sine', 0.05, 0.1); tone(784, 0.4, 'sine', 0.05, 0.2); }
function sfxFanfare()  {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, i * 0.12));
  tone(1318, 0.6, 'sine', 0.06, 0.5);
}
