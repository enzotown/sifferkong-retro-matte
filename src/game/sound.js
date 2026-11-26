// Retroljud med Web Audio – inga filer, fungerar offline.
let ctx;
let on = true;

export function setSound(v) { on = v; }

function play(notes, type = 'square', vol = 0.12) {
  if (!on) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    let at = ctx.currentTime;
    for (const [hz, s] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.value = hz;
      g.gain.setValueAtTime(vol, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + s);
      o.connect(g).connect(ctx.destination);
      o.start(at);
      o.stop(at + s);
      at += s * 0.8;
    }
  } catch { /* ljud behövs inte för att spela */ }
}

export const sfx = {
  start: () => play([[392, 0.08], [523, 0.08], [659, 0.14]]),
  correct: () => play([[660, 0.07], [880, 0.07], [1320, 0.16]]),
  wrong: () => play([[196, 0.16], [147, 0.22]], 'sawtooth', 0.07),
  pop: () => play([[523, 0.05], [784, 0.09]], 'triangle'),
  coin: () => play([[988, 0.06], [1319, 0.2]]),
  hit: () => play([[110, 0.14]], 'sawtooth', 0.09),
  climb: () => play([[440, 0.035]], 'triangle', 0.05),
  jump: () => play([[300, 0.055], [520, 0.09]], 'square', 0.07),
  win: () => play([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.22], [784, 0.08], [1047, 0.32]]),
};
