// Sonido sintetizado con Web Audio. Solo se activa tras una interacción del usuario.
let ctx = null;
let muted = false;
let master = null;
let spinBus = null;

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 1;
  if (m) stopSpin();
}
export const isMuted = () => muted;

/** Llamar desde un gesto del usuario (pointerdown/click). */
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function tone(freq, dur, { type = 'sine', vol = 0.12, at = 0, to = null, bus = null } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus || master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  tap: () => tone(520, 0.07, { type: 'triangle', vol: 0.08 }),
  select: () => { tone(660, 0.08, { type: 'triangle' }); tone(880, 0.1, { type: 'triangle', at: 0.05, vol: 0.09 }); },
  land: () => tone(300, 0.14, { type: 'sine', vol: 0.16, to: 180 }),
  gain: () => { tone(523, 0.1, { type: 'triangle' }); tone(784, 0.16, { type: 'triangle', at: 0.08 }); },
  big: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, { type: 'triangle', at: i * 0.07 })); },
  win21: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: 'triangle', at: i * 0.09, vol: 0.14 })); },
  bust: () => { tone(330, 0.3, { type: 'sawtooth', vol: 0.08, to: 110 }); tone(220, 0.35, { type: 'sine', vol: 0.12, at: 0.1, to: 90 }); },
  stand: () => { tone(440, 0.12, { type: 'triangle' }); tone(330, 0.18, { type: 'triangle', at: 0.1 }); },
  record: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', at: i * 0.1 })); },
};

/** Clics de ruleta cuya cadencia sigue la desaceleración del giro. */
export function spinTicks(durationMs, count = 16) {
  if (!ctx || muted) return;
  stopSpin();
  spinBus = ctx.createGain();
  spinBus.connect(master);
  for (let i = 1; i <= count; i++) {
    const p = i / count;
    const t = (1 - Math.pow(1 - p, 1 / 3)) * (durationMs / 1000);
    tone(1000 + (i % 2) * 120, 0.03, { type: 'square', vol: 0.035, at: t, bus: spinBus });
  }
}
export function stopSpin() {
  if (spinBus) { try { spinBus.disconnect(); } catch { /* noop */ } spinBus = null; }
}
