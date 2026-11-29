// Reglas puras de GIRA 21. Sin DOM, sin estado: solo cálculo.
export const TARGET = 21;
export const ROUNDS = 3;
export const CARDS_PER_HAND = 3;
export const MAX_SCORE = TARGET * ROUNDS;

// Orden = sentido horario desde el puntero (arriba).
export const MODIFIERS = Object.freeze([
  Object.freeze({ id: 'plus0', label: '+0', type: 'add', value: 0 }),
  Object.freeze({ id: 'plus1', label: '+1', type: 'add', value: 1 }),
  Object.freeze({ id: 'plus2', label: '+2', type: 'add', value: 2 }),
  Object.freeze({ id: 'times2', label: '×2', type: 'mul', value: 2 }),
]);

/** Entero uniforme 0..n-1 con un rng que devuelve [0,1). */
export function randInt(rng, n) {
  return Math.min(n - 1, Math.floor(rng() * n));
}

export function drawCard(rng) {
  return randInt(rng, 6) + 1; // 1..6 equiprobable
}

export function drawHand(rng) {
  return Array.from({ length: CARDS_PER_HAND }, () => drawCard(rng));
}

export function spinIndex(rng) {
  return randInt(rng, MODIFIERS.length);
}

/** Valor que aporta la jugada: solo la carta elegida se modifica. */
export function applyModifier(card, modifier) {
  return modifier.type === 'mul' ? card * modifier.value : card + modifier.value;
}

/** Resultado de sumar `gain` a `score`. */
export function evaluatePlay(score, gain) {
  const total = score + gain;
  const status = total > TARGET ? 'bust' : total === TARGET ? 'exact' : 'continue';
  return { total, status };
}

/** Puntos que se conservan al terminar la ronda. */
export function keptPoints(total, status) {
  return status === 'bust' ? 0 : total;
}

export function finalTotal(rounds) {
  return rounds.reduce((a, b) => a + b, 0);
}
