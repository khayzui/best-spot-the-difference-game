// sound.js — tiny WebAudio bleeps, generated, no audio files. Find = rising
// two-tone (pitch climbs with the multiplier), decoy = descending buzz,
// win = little arpeggio. Everything is guarded: no audio, no crash.
let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', gain = 0.12) {
  const c = ac();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

export function sfx(name, mult = 1) {
  try {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    if (name === 'find') {
      const base = 520 + mult * 70;
      tone(base, t, 0.12);
      tone(base * 1.5, t + 0.07, 0.16);
    } else if (name === 'chain') {
      tone(660, t, 0.1); tone(880, t + 0.07, 0.1); tone(1320, t + 0.14, 0.2);
    } else if (name === 'wrong') {
      tone(160, t, 0.18, 'square', 0.07);
    } else if (name === 'decoy') {
      tone(700, t, 0.14, 'sawtooth', 0.08);
      tone(420, t + 0.1, 0.22, 'sawtooth', 0.08);
    } else if (name === 'hint') {
      tone(990, t, 0.1); tone(990, t + 0.16, 0.1);
    } else if (name === 'phase2') {
      tone(220, t, 0.2, 'square', 0.09); tone(330, t + 0.12, 0.2, 'square', 0.09); tone(440, t + 0.24, 0.3, 'square', 0.09);
    } else if (name === 'win') {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.24));
    } else if (name === 'lose') {
      [392, 330, 262].forEach((f, i) => tone(f, t + i * 0.16, 0.26, 'triangle'));
    } else if (name === 'click') {
      tone(740, t, 0.05, 'sine', 0.06);
    }
  } catch {
    // Audio is decoration; never break the game for it.
  }
}
