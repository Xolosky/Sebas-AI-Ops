// Estado de la partida: máquina de estados explícita. Sin DOM.
import { ROUNDS, MODIFIERS, drawHand, spinIndex, applyModifier, evaluatePlay, keptPoints, finalTotal } from './rules.js';

// Fases: idle → choosing → spinning → playResult → (choosing | roundEnd) → … → gameEnd
export function createGame({ rng = () => Math.random() } = {}) {
  let s = blank();
  let gameCounter = 0;
  let handCounter = 0;
  let spinCounter = 0;
  let pending = null;

  function blank() {
    return {
      gameId: 0, phase: 'idle', round: 1, roundScore: 0, plays: 0,
      cards: [], handId: 0, selected: null, rounds: [], lastPlay: null,
      roundOutcome: null, spinToken: 0,
    };
  }
  const newHand = () => { s.cards = drawHand(rng); s.selected = null; s.handId = ++handCounter; };
  const fail = (reason) => ({ ok: false, reason });

  function startRound() {
    s.roundScore = 0; s.plays = 0; s.lastPlay = null; s.roundOutcome = null;
    newHand();
    s.phase = 'choosing';
  }
  function endRound(outcome) {
    s.roundOutcome = outcome;
    s.rounds.push(keptPoints(s.roundScore, outcome === 'bust' ? 'bust' : outcome));
    s.phase = 'roundEnd';
  }

  const api = {
    snapshot() {
      return { ...s, cards: [...s.cards], rounds: [...s.rounds], lastPlay: s.lastPlay && { ...s.lastPlay },
        total: finalTotal(s.rounds), canStand: s.phase === 'choosing' && s.plays >= 1,
        canSpin: s.phase === 'choosing' && s.selected !== null };
    },
    start() {
      s = blank(); pending = null;
      s.gameId = ++gameCounter;
      startRound();
      return { ok: true, gameId: s.gameId };
    },
    select(i) {
      if (s.phase !== 'choosing' || !Number.isInteger(i) || i < 0 || i >= s.cards.length) return fail('no-select');
      s.selected = i;
      return { ok: true };
    },
    /** Decide el resultado UNA sola vez por jugada. */
    beginSpin() {
      if (s.phase !== 'choosing') return fail('phase');
      if (s.selected === null) return fail('no-card');
      s.phase = 'spinning';
      pending = { token: ++spinCounter, cardIndex: s.selected, card: s.cards[s.selected], modIndex: spinIndex(rng) };
      s.spinToken = pending.token;
      return { ok: true, token: pending.token, modIndex: pending.modIndex, card: pending.card };
    },
    /** Aplica la jugada. Ignora tokens viejos y llamadas duplicadas. */
    completeSpin(token) {
      if (s.phase !== 'spinning' || !pending || pending.token !== token) return fail('stale');
      const { card, modIndex, cardIndex } = pending;
      pending = null;
      const modifier = MODIFIERS[modIndex];
      const gain = applyModifier(card, modifier);
      const { total, status } = evaluatePlay(s.roundScore, gain);
      const before = s.roundScore;
      s.roundScore = total; s.plays += 1;
      s.lastPlay = { card, cardIndex, modifier, modIndex, gain, before, total, status };
      s.phase = 'playResult';
      return { ok: true, play: { ...s.lastPlay } };
    },
    /** Tras mostrar el resultado: nuevas cartas o fin de ronda. */
    advance() {
      if (s.phase !== 'playResult') return fail('phase');
      const st = s.lastPlay.status;
      if (st === 'continue') { newHand(); s.phase = 'choosing'; }
      else endRound(st);
      return { ok: true, phase: s.phase };
    },
    stand() {
      if (s.phase !== 'choosing' || s.plays < 1) return fail('no-stand');
      endRound('stand');
      return { ok: true };
    },
    nextRound() {
      if (s.phase !== 'roundEnd') return fail('phase');
      if (s.round >= ROUNDS) { s.phase = 'gameEnd'; return { ok: true, phase: 'gameEnd', total: finalTotal(s.rounds) }; }
      s.round += 1;
      startRound();
      return { ok: true, phase: 'choosing' };
    },
    reset() { s = blank(); pending = null; },
  };
  return api;
}
