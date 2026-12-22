// Original WebAudio harbour sounds: engine hum, item chimes, drift squeal,
// countdown beeps and a little dockside synth loop. No audio files.
let ctx = null, master = null, engineOsc = null, engineGain = null;
let muted = false, musicTimer = 0, noteStep = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

export const sfx = {
  countBeep: (go) => tone(go ? 880 : 440, go ? 0.42 : 0.16, 'square', 0.13),
  pickup: () => { tone(740, 0.1, 'triangle', 0.16); tone(1180, 0.14, 'triangle', 0.16, null, 0.07); },
  boost: () => { noiseBurst(0.4, 0.2, 900); tone(220, 0.38, 'sawtooth', 0.08, 660); },
  driftReady: () => tone(1320, 0.12, 'sine', 0.12),
  spin: () => tone(620, 0.5, 'square', 0.1, 140),
  shield: () => tone(520, 0.25, 'sine', 0.14, 780),
  gull: () => { tone(1500, 0.16, 'square', 0.07, 900); tone(1500, 0.16, 'square', 0.07, 900, 0.2); },
  lap: () => { tone(660, 0.12, 'triangle', 0.15); tone(990, 0.2, 'triangle', 0.15, null, 0.1); },
  finish: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.13)),
  bump: () => noiseBurst(0.09, 0.14, 300),
  click: () => tone(900, 0.06, 'triangle', 0.1),
};

// Engine pitch follows player speed; a soft bass-and-bell loop plays in race.
export function updateAudio(player, racing, dt) {
  if (!ctx) return;
  const target = racing && !muted ? 0.035 + Math.min(0.05, Math.abs(player.speed) / 6000) : 0;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(62 + Math.abs(player.speed) * 0.42, ctx.currentTime, 0.06);
  if (!racing || muted) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 0.24;
    const bass = [110, 110, 131, 98, 110, 110, 165, 147][noteStep % 8];
    tone(bass, 0.22, 'triangle', 0.055);
    if (noteStep % 2 === 0) tone(bass * 4, 0.16, 'sine', 0.028);
    noteStep++;
  }
}
