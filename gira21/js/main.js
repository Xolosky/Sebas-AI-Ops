// Interfaz y animaciones de GIRA 21. Toda la lógica de reglas vive en rules.js / state.js.
import { MODIFIERS, TARGET, ROUNDS, MAX_SCORE } from './rules.js';
import { createGame } from './state.js';
import * as store from './storage.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const game = createGame();
window.__gira21 = { game }; // gancho de depuración/pruebas (solo lectura útil)

const SPIN_MS = 2000;
const SECTOR_COLORS = [
  { fill: '#4b7f72', ink: '#F8FAFC' },  // +0
  { fill: '#10B981', ink: '#06251d' },  // +1
  { fill: '#BEF264', ink: '#1d3a0c' },  // +2
  { fill: '#FBBF24', ink: '#3b2a00' },  // ×2
];

/* ---------- Temporizadores ligados a la partida (se cancelan al reiniciar) ---------- */
let epoch = 0;
const timers = new Set();
function later(fn, ms) {
  const my = epoch;
  const id = setTimeout(() => { timers.delete(id); if (my === epoch) fn(); }, ms);
  timers.add(id);
}
function cancelAll() { epoch++; timers.forEach(clearTimeout); timers.clear(); audio.stopSpin(); }

/* ---------- Ruleta ---------- */
function sectorPath(k, r) {
  const pt = (deg) => { const a = (deg * Math.PI) / 180; return [(r * Math.sin(a)).toFixed(2), (-r * Math.cos(a)).toFixed(2)]; };
  const [x1, y1] = pt(k * 90 - 45), [x2, y2] = pt(k * 90 + 45);
  return `M0 0L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`;
}
function buildSectors(g, r, withLabels) {
  const ns = 'http://www.w3.org/2000/svg';
  MODIFIERS.forEach((m, k) => {
    const grp = document.createElementNS(ns, 'g');
    grp.dataset.sector = String(k);
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', sectorPath(k, r));
    p.setAttribute('fill', SECTOR_COLORS[k].fill);
    p.setAttribute('stroke', '#082B24'); p.setAttribute('stroke-width', '2.5');
    grp.appendChild(p);
    if (withLabels) {
      const t = document.createElementNS(ns, 'text');
      t.textContent = m.label;
      t.setAttribute('transform', `rotate(${k * 90}) translate(0,-58)`);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('dominant-baseline', 'central');
      t.setAttribute('font-size', '27'); t.setAttribute('font-weight', '900');
      t.setAttribute('fill', SECTOR_COLORS[k].ink);
      grp.appendChild(t);
    }
    g.appendChild(grp);
  });
}
let wheelRot = 0;
function wheelTarget(modIndex) {
  const offset = (Math.random() - 0.5) * 56; // ±28° dentro del sector (que mide ±45°)
  const residue = (((-modIndex * 90 + offset) % 360) + 360) % 360;
  let next = wheelRot + 360 * (reduced() ? 1 : 5);
  next += (((residue - next) % 360) + 360) % 360;
  return next;
}
function setWheel(deg, ms) {
  const el = $('wheel-rot');
  el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.12,.62,.12,1)` : 'none';
  el.style.transform = `rotate(${deg}deg)`;
  wheelRot = deg;
}

/* ---------- Pantallas ---------- */
const screens = ['home', 'how', 'game', 'final'];
function show(name, focusSel) {
  screens.forEach((s) => { const el = $('screen-' + s); el.hidden = s !== name; el.classList.remove('fade-out'); });
  const el = $('screen-' + name);
  el.scrollTop = 0; window.scrollTo(0, 0);
  const f = focusSel ? el.querySelector(focusSel) : null;
  if (f) f.focus({ preventScroll: true });
}
function refreshBest() {
  const b = store.getBest();
  $('home-best').textContent = b === null ? 'Aún sin partidas' : `${b} / ${MAX_SCORE}`;
}

/* ---------- Mensajes ---------- */
function say(text, kind = '') {
  const m = $('message');
  m.textContent = text;
  m.className = 'message ' + kind;
  void m.offsetWidth;
  if (!reduced()) m.classList.add('pop');
}

/* ---------- Puntaje ---------- */
let shownScore = 0;
function tension(score, status) {
  if (status === 'bust') return 'bust';
  if (status === 'exact') return 'exact';
  if (score >= 18) return 'hot';
  if (score >= 15) return 'warm';
  return '';
}
function paintScore(n, status, animate) {
  const num = $('score-num'), block = $('score-block');
  const from = shownScore;
  shownScore = n;
  block.dataset.tension = tension(n, status);
  $('meter-fill').style.width = Math.min(100, (n / TARGET) * 100) + '%';
  $('score-sr').textContent = `Puntaje de la ronda: ${n} de ${TARGET}`;
  if (!animate || reduced() || from === n) { num.textContent = n; return; }
  const steps = Math.abs(n - from), dir = n > from ? 1 : -1, dt = Math.min(90, 500 / steps);
  num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
  for (let i = 1; i <= steps; i++) later(() => { num.textContent = from + dir * i; }, i * dt);
}

/* ---------- Render desde el estado ---------- */
let renderedHand = -1;
function renderCards(s, animate = true) {
  const box = $('cards');
  if (renderedHand !== s.handId) {
    renderedHand = s.handId;
    box.textContent = '';
    s.cards.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'card'; b.dataset.n = v; b.dataset.index = i;
      b.style.setProperty('--i', animate ? i : 0);
      b.setAttribute('aria-label', `Carta ${v}`);
      b.setAttribute('aria-pressed', 'false');
      b.textContent = v;
      b.addEventListener('click', () => onSelect(i));
      box.appendChild(b);
    });
  }
  const locked = s.phase !== 'choosing';
  [...box.children].forEach((b, i) => {
    const sel = s.selected === i;
    b.setAttribute('aria-pressed', sel ? 'true' : 'false');
    b.disabled = locked;
    b.classList.toggle('dim', locked && s.selected !== null && !sel);
  });
}
function render() {
  const s = game.snapshot();
  $('round-label').textContent = `Ronda ${s.round} de ${ROUNDS}`;
  $('banked').textContent = s.rounds.length ? s.rounds.reduce((a, b) => a + b, 0) : 0;
  renderCards(s);
  const spin = $('btn-spin');
  spin.disabled = !s.canSpin;
  spin.textContent = s.canSpin ? `Girar con el ${s.cards[s.selected]}` : 'Girar';
  $('btn-stand').disabled = !s.canStand;
  const ended = s.phase === 'roundEnd';
  $('cards').style.visibility = ended ? 'hidden' : '';
  $('actions').hidden = ended;
  $('roundend').hidden = !ended;
  return s;
}

/* ---------- Acciones ---------- */
function onSelect(i) {
  audio.unlock();
  if (!game.select(i).ok) return;
  audio.sfx.select();
  const s = render();
  say(`Elegiste el ${s.cards[i]}. Toca “Girar con el ${s.cards[i]}”.`);
}

function onSpin() {
  audio.unlock();
  const r = game.beginSpin();
  if (!r.ok) return;
  const { token, modIndex, card } = r;
  render();
  say(`Girando con el ${card}…`);
  $('hub-label').textContent = '';
  $('wheel-wrap').classList.remove('landed');
  document.querySelectorAll('.sector-win').forEach((e) => e.classList.remove('sector-win'));
  const ms = reduced() ? 450 : SPIN_MS;
  setWheel(wheelTarget(modIndex), ms);
  audio.spinTicks(ms);
  later(() => land(token), ms + 60);
}

function land(token) {
  const res = game.completeSpin(token);
  if (!res.ok) return;
  audio.stopSpin();
  const p = res.play;
  audio.sfx.land();
  const wrap = $('wheel-wrap');
  wrap.classList.add('landed');
  const hub = $('hub-label');
  hub.textContent = p.modifier.label;
  hub.classList.remove('reveal'); void hub.offsetWidth; hub.classList.add('reveal');
  document.querySelector(`#wheel-sectors [data-sector="${p.modIndex}"]`)?.classList.add('sector-win');

  const calc = p.modifier.type === 'mul' ? `Carta ${p.card} × 2 = +${p.gain}` : `Carta ${p.card} + ${p.modifier.value} = +${p.gain}`;
  render();
  if (p.status === 'continue') {
    say(`${calc}. Llevas ${p.total} de ${TARGET}.`, 'good');
    p.modifier.type === 'mul' ? audio.sfx.big() : audio.sfx.gain();
  } else if (p.status === 'exact') {
    say(`${calc}. ¡21 exacto!`, 'good');
  } else {
    say(`${calc}. Llegas a ${p.total}: te pasaste de 21.`, 'bad');
  }
  paintScore(p.total, p.status, true);
  if (p.status === 'exact') celebrate();
  if (p.status === 'bust') busted();
  later(() => advance(), p.status === 'continue' ? 1300 : 1500);
}

function advance() {
  const r = game.advance();
  if (!r.ok) return;
  const s = render();
  if (s.phase === 'choosing') {
    say('Elige otra carta o plántate.');
    $('hub-label').textContent = '';
    return;
  }
  showRoundEnd(s);
}

function showRoundEnd(s) {
  const outcome = s.roundOutcome, kept = s.rounds[s.rounds.length - 1];
  $('roundend').className = 'roundend ' + outcome;
  const titles = { exact: '¡21 exacto!', bust: 'Te pasaste de 21', stand: 'Te plantaste' };
  $('re-title').textContent = titles[outcome];
  $('re-pts').innerHTML = outcome === 'bust'
    ? 'Pierdes los puntos de esta ronda: <strong>0</strong>'
    : `Conservas <strong>${kept}</strong> ${kept === 1 ? 'punto' : 'puntos'}`;
  $('btn-next').textContent = s.round >= ROUNDS ? 'Ver resultado' : 'Siguiente ronda';
  $('banked').textContent = s.rounds.reduce((a, b) => a + b, 0);
  say(`Ronda ${s.round} terminada. ${outcome === 'bust' ? 'Conservas 0 puntos.' : `Conservas ${kept} ${kept === 1 ? 'punto' : 'puntos'}.`}`, outcome === 'bust' ? 'bad' : 'good');
  later(() => $('re-title').focus({ preventScroll: true }), 80);
}

function onStand() {
  audio.unlock();
  if (!game.stand().ok) return;
  audio.sfx.stand();
  showRoundEnd(render());
}

function onNext() {
  audio.unlock();
  const s0 = game.snapshot();
  if (s0.phase !== 'roundEnd') return;       // evita avanzar dos rondas con toques repetidos
  audio.sfx.tap();
  const el = $('screen-game');
  if (s0.round >= ROUNDS) { game.nextRound(); finish(); return; }
  game.nextRound();                           // el estado cambia una sola vez
  const doIt = () => { beginRoundUI(); el.classList.remove('fade-out'); };
  if (reduced()) doIt();
  else { el.classList.add('fade-out'); later(doIt, 260); }
  $('btn-next').disabled = true; later(() => { $('btn-next').disabled = false; }, 400);
}

function beginRoundUI() {
  const s = game.snapshot();
  setWheel(wheelRot % 360, 0);
  $('hub-label').textContent = '';
  $('wheel-wrap').classList.remove('landed');
  document.querySelectorAll('.sector-win').forEach((e) => e.classList.remove('sector-win'));
  shownScore = 0; paintScore(0, '', false);
  renderedHand = -1;
  render();
  say(s.round === 1 ? 'Elige una carta' : `Ronda ${s.round}. Elige una carta.`);
  const b = $('round-banner');
  b.textContent = `Ronda ${s.round}`;
  b.classList.remove('show'); void b.offsetWidth;
  if (!reduced()) b.classList.add('show');
}

/* ---------- Fin de partida ---------- */
function finish() {
  const s = game.snapshot();
  const prev = store.getBest();
  const isRecord = s.total > 0 && (prev === null || s.total > prev);
  if (prev === null || s.total > prev) store.setBest(s.total);
  $('final-total').textContent = s.total;
  $('record').hidden = !isRecord;
  const ol = $('breakdown'); ol.textContent = '';
  s.rounds.forEach((pts, i) => {
    const li = document.createElement('li');
    const tag = pts === 21 ? ' · 21 exacto' : pts === 0 ? ' · te pasaste' : '';
    li.className = pts === 21 ? 'exact' : pts === 0 ? 'bust' : '';
    li.innerHTML = `<span>Ronda ${i + 1}<span class="tag">${tag.replace(' · ', '')}</span></span><b>${pts}</b>`;
    ol.appendChild(li);
  });
  $('final-best').textContent = `${store.getBest() ?? s.total} / ${MAX_SCORE}`;
  show('final', '#final-title');
  // Protege contra el doble toque en "Ver resultado": el 2.º toque caería sobre "Jugar otra vez".
  ['btn-again', 'btn-home'].forEach((id) => { $(id).disabled = true; });
  later(() => ['btn-again', 'btn-home'].forEach((id) => { $(id).disabled = false; }), 700);
  if (isRecord) { audio.sfx.record(); if (!reduced()) confetti(30); }
  refreshBest();
}

/* ---------- Efectos ---------- */
function confetti(n = 36) {
  const layer = $('fx');
  const root = $('screen-final').hidden ? layer : $('screen-final');
  const colors = ['#BEF264', '#10B981', '#FBBF24', '#F8FAFC', '#FB7185'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span');
    c.className = 'confetti';
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', `${(Math.random() - 0.5) * 360}px`);
    c.style.setProperty('--dy', `${-120 + Math.random() * 380}px`);
    c.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    root.appendChild(c);
    setTimeout(() => c.remove(), 1500);
  }
}
function flash(kind) {
  const f = document.createElement('div');
  f.className = 'flash ' + kind;
  $('fx').appendChild(f);
  setTimeout(() => f.remove(), 700);
}
function celebrate() { audio.sfx.win21(); flash('win'); if (!reduced()) confetti(); }
function busted() {
  audio.sfx.bust(); flash('lose');
  if (!reduced()) { const g = $('screen-game'); g.classList.remove('shaking'); void g.offsetWidth; g.classList.add('shaking'); setTimeout(() => g.classList.remove('shaking'), 500); }
}

/* ---------- Inicio de partida ---------- */
function startGame() {
  cancelAll();
  game.start();
  $('screen-game').classList.remove('shaking');
  $('fx').textContent = '';
  $('btn-next').disabled = false;
  ['btn-again', 'btn-home'].forEach((id) => { $(id).disabled = false; });
  setWheel(0, 0);
  show('game');
  beginRoundUI();
}

/* ---------- Sonido ---------- */
function paintSound() {
  const m = audio.isMuted();
  const b = $('btn-sound');
  b.setAttribute('aria-pressed', m ? 'true' : 'false');
  b.setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar sonido');
  $('snd-on').hidden = m; $('snd-off').hidden = !m;
}

/* ---------- Arranque ---------- */
function init() {
  buildSectors($('wheel-sectors'), 96, true);
  buildSectors($('logo-sectors'), 96, false);
  audio.setMuted(store.getMuted());
  paintSound();
  refreshBest();

  $('btn-play').addEventListener('click', () => { audio.unlock(); audio.sfx.tap(); startGame(); });
  $('btn-how').addEventListener('click', () => { audio.unlock(); audio.sfx.tap(); show('how', '#how-title'); });
  $('btn-how-close').addEventListener('click', () => { audio.sfx.tap(); show('home', '#home-title'); });
  $('btn-spin').addEventListener('click', onSpin);
  $('btn-stand').addEventListener('click', onStand);
  $('btn-next').addEventListener('click', onNext);
  $('btn-again').addEventListener('click', () => { audio.unlock(); audio.sfx.tap(); startGame(); });
  $('btn-home').addEventListener('click', () => { cancelAll(); game.reset(); refreshBest(); show('home', '#home-title'); });
  $('btn-sound').addEventListener('click', () => {
    audio.unlock();
    const m = !audio.isMuted();
    audio.setMuted(m); store.setMuted(m); paintSound();
    if (!m) audio.sfx.tap();
  });
  // Evita zoom por doble toque y gestos de selección accidentales
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.card,.btn,.wheel-wrap')) e.preventDefault(); });
  show('home', '#home-title');
}
init();
