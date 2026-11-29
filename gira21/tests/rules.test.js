import test from 'node:test';
import assert from 'node:assert/strict';
import { MODIFIERS, applyModifier, evaluatePlay, keptPoints, drawCard, drawHand, spinIndex, MAX_SCORE } from '../js/rules.js';
import { createGame } from '../js/state.js';

// rng que devuelve una secuencia fija, luego cicla
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
// valor de rng para carta c (1..6) y para modificador m (0..3)
const rc = (c) => (c - 1) / 6 + 0.01;
const rm = (m) => m / 4 + 0.01;

test('los cuatro modificadores con carta 4', () => {
  assert.deepEqual(MODIFIERS.map((m) => applyModifier(4, m)), [4, 5, 6, 8]);
});
test('distribución de cartas 1..6 y de la ruleta', () => {
  const n = 60000, c = Array(7).fill(0), m = Array(4).fill(0);
  for (let i = 0; i < n; i++) { c[drawCard(Math.random)]++; m[spinIndex(Math.random)]++; }
  assert.equal(c[0], 0);
  for (let v = 1; v <= 6; v++) assert.ok(Math.abs(c[v] / n - 1 / 6) < 0.01, `carta ${v}`);
  m.forEach((x) => assert.ok(Math.abs(x / n - 0.25) < 0.01));
  assert.equal(drawHand(Math.random).length, 3);
  assert.equal(drawCard(() => 0.999999999), 6);
});
test('evaluatePlay y puntos conservados', () => {
  assert.deepEqual(evaluatePlay(12, 8), { total: 20, status: 'continue' });
  assert.deepEqual(evaluatePlay(15, 6), { total: 21, status: 'exact' });
  assert.deepEqual(evaluatePlay(20, 2), { total: 22, status: 'bust' });
  assert.equal(keptPoints(21, 'exact'), 21);
  assert.equal(keptPoints(22, 'bust'), 0);
  assert.equal(MAX_SCORE, 63);
});

test('no se puede girar sin carta seleccionada', () => {
  const g = createGame({ rng: seq(rc(4), rc(2), rc(3), rm(3)) });
  g.start();
  assert.equal(g.beginSpin().ok, false);
  assert.equal(g.snapshot().phase, 'choosing');
  assert.equal(g.snapshot().canSpin, false);
});
test('solo se modifica la carta seleccionada; ejemplo 12 + (4×2) = 20', () => {
  // mano [4,2,3]; modificador ×2; carta elegida: 0
  const g = createGame({ rng: seq(rc(4), rc(2), rc(3), rm(3)) });
  g.start(); g.select(1); g.select(0);
  const sp = g.beginSpin();
  const r = g.completeSpin(sp.token);
  assert.equal(r.play.gain, 8);
  assert.equal(g.snapshot().roundScore, 8);
  // plantarse deshabilitado antes de completar la jugada... y habilitado luego del avance
  assert.equal(g.snapshot().canStand, false);
  g.advance();
  assert.equal(g.snapshot().canStand, true);
});
test('no se puede girar dos veces ni sumar dos veces', () => {
  const g = createGame({ rng: seq(rc(4), rc(2), rc(3), rm(3)) });
  g.start(); g.select(0);
  const sp = g.beginSpin();
  assert.equal(g.beginSpin().ok, false);
  assert.equal(g.select(1).ok, false);       // cartas bloqueadas
  assert.equal(g.stand().ok, false);         // plantarse bloqueado
  assert.equal(g.completeSpin(sp.token).ok, true);
  assert.equal(g.completeSpin(sp.token).ok, false);
  assert.equal(g.snapshot().roundScore, 8);
  assert.equal(g.advance().ok, true);
  assert.equal(g.advance().ok, false);
});
test('continuar reemplaza cartas y limpia selección', () => {
  const g = createGame({ rng: seq(rc(1), rc(1), rc(1), rm(0), rc(6), rc(5), rc(4)) });
  g.start(); g.select(2);
  g.completeSpin(g.beginSpin().token); g.advance();
  const s = g.snapshot();
  assert.deepEqual(s.cards, [6, 5, 4]);
  assert.equal(s.selected, null);
  assert.equal(s.canSpin, false);
});

// Juega una ronda con jugadas dadas [[carta, mod], ...] (mano de 3 cartas: la elegida va en la 0)
function rngFor(plays) {
  // Por jugada: mano (3 cartas, la elegida es la 0) + modificador. advance() roba la mano siguiente.
  const out = [];
  plays.forEach(([c, m]) => { out.push(rc(c), rc(1), rc(1), rm(m)); });
  out.push(rc(1), rc(1), rc(1));
  return seq(...out);
}
function runRound(g, plays) {
  for (const _ of plays) { g.select(0); g.completeSpin(g.beginSpin().token); g.advance(); }
}

test('llegar a 21 exacto conserva 21 y termina la ronda', () => {
  const h = createGame({ rng: rngFor([[6, 3], [5, 2], [2, 0]]) }); // 12, +7 = 19, +2 = 21
  h.start();
  runRound(h, [0, 1, 2]);
  const s = h.snapshot();
  assert.equal(s.roundScore, 21);
  assert.equal(s.phase, 'roundEnd');
  assert.equal(s.roundOutcome, 'exact');
  assert.deepEqual(s.rounds, [21]);
});
test('superar 21 conserva cero', () => {
  const g = createGame({ rng: rngFor([[6, 3], [6, 3]]) }); g.start(); // 12, 24
  runRound(g, [0, 1]);
  const s = g.snapshot();
  assert.equal(s.roundScore, 24);
  assert.equal(s.roundOutcome, 'bust');
  assert.deepEqual(s.rounds, [0]);
});
test('plantarse conserva el puntaje actual; exige una jugada previa', () => {
  const g = createGame({ rng: rngFor([[4, 3]]) }); g.start();
  assert.equal(g.stand().ok, false);
  runRound(g, [0]);
  assert.equal(g.stand().ok, true);
  assert.deepEqual(g.snapshot().rounds, [8]);
  assert.equal(g.snapshot().roundOutcome, 'stand');
  assert.equal(g.stand().ok, false);
});
test('partida de exactamente tres rondas y total = suma', () => {
  const hand = (c, m) => [rc(c), rc(1), rc(1), rm(m), rc(1), rc(1), rc(1)]; // mano, mod, mano que roba advance()
  const g = createGame({ rng: seq(...hand(4, 3), ...hand(6, 2), ...hand(2, 1)) }); g.start();
  const playAndStand = () => { g.select(0); g.completeSpin(g.beginSpin().token); g.advance(); return g.stand(); };
  assert.equal(playAndStand().ok, true);                  // R1: 4×2 = 8
  assert.equal(g.nextRound().phase, 'choosing');
  assert.equal(playAndStand().ok, true);                  // R2: 6+2 = 8
  assert.equal(g.snapshot().round, 2);
  g.nextRound();
  assert.equal(playAndStand().ok, true);                  // R3: 2+1 = 3
  assert.equal(g.snapshot().round, 3);
  const end = g.nextRound();
  assert.equal(end.phase, 'gameEnd');
  const s = g.snapshot();
  assert.deepEqual(s.rounds, [8, 8, 3]);
  assert.equal(s.total, 19);
  assert.equal(end.total, 19);
  assert.equal(g.nextRound().ok, false);
});
test('reiniciar limpia toda la partida y anula giros anteriores', () => {
  const g = createGame({ rng: seq(rc(4), rc(1), rc(1), rm(3)) }); g.start();
  g.select(0);
  const old = g.beginSpin();
  g.start();
  const s = g.snapshot();
  assert.equal(s.roundScore, 0); assert.equal(s.round, 1); assert.deepEqual(s.rounds, []); assert.equal(s.phase, 'choosing');
  assert.equal(g.completeSpin(old.token).ok, false);
  assert.equal(g.snapshot().roundScore, 0);
});
