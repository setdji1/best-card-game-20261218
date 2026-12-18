// Tiny WebAudio chimes — synthesized, no audio files, no network.
let ctx = null;
let enabled = true;
export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }
function tone(freq, dur = 0.14, type = 'sine', gain = 0.08, when = 0) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration */ }
}
export const sfx = {
  play: () => { tone(520, .1, 'triangle'); tone(780, .12, 'triangle', .06, .05); },
  hit: () => tone(150, .2, 'sawtooth', .07),
  guard: () => tone(330, .16, 'sine', .09),
  heal: () => { tone(660, .14); tone(880, .18, 'sine', .07, .09); },
  resonance: () => [523, 659, 784].forEach((f, i) => tone(f, .16, 'triangle', .08, i * .07)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, 'triangle', .09, i * .13)),
  loss: () => [392, 330, 262].forEach((f, i) => tone(f, .32, 'sine', .08, i * .16)),
};
