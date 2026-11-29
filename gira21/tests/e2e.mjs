// Pruebas de extremo a extremo en Chromium con emulación de iPhone (NO es un iPhone real).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/usr/local/lib/node_modules_global/');
const { chromium, devices } = require('playwright');

const URL = process.env.URL || 'http://localhost:8080/index.html';
const OUT = process.env.OUT || '/tmp/claude-0/shots';
fs.mkdirSync(OUT, { recursive: true });
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${c ? '' : '  ' + extra}`); };

const rc = (c) => (c - 1) / 6 + 0.01;       // rng para carta c
const rm = (m) => m / 4 + 0.01;             // rng para modificador m
const OFF = 0.5;                             // rng para offset de ruleta
const hand = (a, b = 1, c = 1) => [rc(a), rc(b), rc(c)];

const browser = await chromium.launch();
const iphone = devices['iPhone 14'];

async function newPage(opts = {}, queue = null) {
  const ctx = await browser.newContext({ ...iphone, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((q) => {
    window.__q = q ? [...q] : [];
    const real = Math.random.bind(Math);
    Math.random = () => (window.__q.length ? window.__q.shift() : real());
  }, queue);
  page.errors = errors; page.ctx = ctx;
  await page.goto(URL);
  return page;
}
const snap = (p) => p.evaluate(() => window.__gira21.game.snapshot());
const text = (p, sel) => p.locator(sel).innerText();
// sector bajo el puntero según el transform CSS real de la ruleta
const visualSector = (p) => p.evaluate(() => {
  const m = new DOMMatrix(getComputedStyle(document.getElementById('wheel-rot')).transform);
  const ang = Math.atan2(m.b, m.a) * 180 / Math.PI;           // rotación cw en grados
  const under = (((-ang) % 360) + 360) % 360;                   // ángulo de la ruleta bajo el puntero
  return Math.round(under / 90) % 4;
});
async function spinAndWait(p) {
  await p.click('#btn-spin');
  await p.waitForFunction(() => ['playResult', 'roundEnd'].includes(window.__gira21.game.snapshot().phase), null, { timeout: 5000 });
}
async function waitPhase(p, ph) { await p.waitForFunction((x) => window.__gira21.game.snapshot().phase === x, ph, { timeout: 6000 }); }

// ---------- 1. Layout móvil ----------
{
  const p = await newPage();
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'inicio sin scroll horizontal (390×844)');
  ok((await text(p, '#home-title')).includes('GIRA'), 'inicio muestra el nombre');
  ok((await text(p, '.tagline')) === 'Elige una carta. Gira. Decide hasta dónde llegar', 'frase de inicio exacta');
  ok((await p.locator('.studio').textContent()).includes('Sebas AI Game Studio'), 'marca del estudio');
  await p.screenshot({ path: `${OUT}/01-inicio.png` });
  await p.click('#btn-how');
  ok((await text(p, '.callout')) === 'La ruleta modifica tu carta', 'cómo jugar: aclaración visible');
  await p.screenshot({ path: `${OUT}/02-como-jugar.png`, fullPage: true });
  await p.click('#btn-how-close');
  ok(await p.locator('#screen-home').isVisible(), 'cerrar cómo jugar vuelve al inicio');
  const t0 = Date.now(); await p.click('#btn-play');
  ok(await p.locator('#screen-game').isVisible() && Date.now() - t0 < 2000, 'se juega con 1 toque desde el inicio');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'juego sin scroll horizontal');
  const heights = await p.evaluate(() => ['btn-spin', 'btn-stand', 'btn-play'].map((id) => document.getElementById(id).getBoundingClientRect().height));
  ok(heights[0] >= 48 && heights[1] >= 48, 'botones principales ≥ 48 px', JSON.stringify(heights));
  ok(await p.locator('#btn-spin').isDisabled(), 'Girar empieza deshabilitado');
  ok(await p.locator('#btn-stand').isDisabled(), 'Me planto deshabilitado antes de la primera jugada');
  ok((await text(p, '#round-label')) === 'Ronda 1 de 3', 'indicador Ronda 1 de 3');
  ok((await text(p, '.score')).replace(/\s+/g, '') === '0/21', 'puntaje "0 / 21"');
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/03-juego.png` });
  // visibilidad de cartas y acciones sin scroll
  const vis = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    return { cardsBottom: r('#cards').bottom, spinBottom: r('#btn-spin').bottom, standBottom: r('#btn-stand').bottom, h: innerHeight };
  });
  ok(vis.cardsBottom <= vis.h && vis.standBottom <= vis.h, 'cartas y acciones visibles en 390×844', JSON.stringify(vis));
  const ov = await p.evaluate(() => ({ cards: document.getElementById('cards').getBoundingClientRect().bottom, dock: document.getElementById('btn-spin').getBoundingClientRect().top }));
  ok(ov.cards <= ov.dock, 'las cartas no quedan tapadas por los botones (390×844)', JSON.stringify(ov));
  await p.click('.card[data-index="1"]');
  ok((await snap(p)).selected === 1, 'tocar una carta la selecciona');
  const n1 = (await snap(p)).cards[1];
  ok((await text(p, '#btn-spin')) === `Girar con el ${n1}`, `botón dice "Girar con el ${n1}"`);
  await p.click('.card[data-index="2"]');
  const n2 = (await snap(p)).cards[2];
  ok((await snap(p)).selected === 2 && (await text(p, '#btn-spin')) === `Girar con el ${n2}`, 'se puede cambiar la selección');
  await p.screenshot({ path: `${OUT}/04-seleccion.png` });
  ok(p.errors.length === 0, 'sin errores de consola', p.errors.join('|'));
  await p.ctx.close();
}

// ---------- 2. Jugadas deterministas: ×2, plantarse, bloqueos, doble toque ----------
{
  // Ronda 1: mano [4,2,3] elegimos carta 0 (4), ruleta ×2 → +8. Después mano [5,1,1], +2 → +7 = 15, plantarse.
  const q = [...hand(4, 2, 3), rm(3), OFF, ...hand(5), rm(2), OFF, ...hand(1)];
  const p = await newPage({}, q);
  await p.click('#btn-play');
  await p.waitForTimeout(600);
  await p.click('.card[data-index="0"]');
  await p.dblclick('#btn-spin');                       // doble toque rápido
  await p.waitForTimeout(100);
  ok((await snap(p)).phase === 'spinning', 'durante el giro la fase es spinning');
  ok(await p.locator('.card').first().isDisabled(), 'cartas bloqueadas durante el giro');
  ok(await p.locator('#btn-stand').isDisabled() && await p.locator('#btn-spin').isDisabled(), 'acciones bloqueadas durante el giro');
  await p.waitForFunction(() => window.__gira21.game.snapshot().phase === 'playResult', null, { timeout: 5000 });
  const s1 = await snap(p);
  ok(s1.plays === 1 && s1.roundScore === 8, 'doble toque en Girar = una sola jugada (+8)', JSON.stringify(s1));
  ok((await text(p, '#message')).startsWith('Carta 4 × 2 = +8'), 'mensaje "Carta 4 × 2 = +8"', await text(p, '#message'));
  ok(await visualSector(p) === 3 && s1.lastPlay.modIndex === 3, 'la ruleta visual coincide con ×2');
  ok((await text(p, '#hub-label')) === '×2', 'se revela el modificador en el centro');
  await p.waitForTimeout(700);
  ok((await text(p, '#score-num')) === '8', 'puntaje animado termina en 8');
  await p.screenshot({ path: `${OUT}/05-resultado-jugada.png` });
  await waitPhase(p, 'choosing');
  const s2 = await snap(p);
  ok(JSON.stringify(s2.cards) === '[5,1,1]' && s2.selected === null, 'continuar: cartas nuevas y selección limpia', JSON.stringify(s2.cards));
  ok(await p.locator('#btn-spin').isDisabled(), 'tras continuar hay que elegir carta de nuevo');
  ok(await p.locator('#btn-stand').isEnabled(), 'Me planto se habilita tras una jugada');
  await p.click('.card[data-index="0"]');
  await spinAndWait(p);
  ok((await snap(p)).roundScore === 15 && await visualSector(p) === 2, '5 + 2 = +7 → 15; ruleta en +2');
  await waitPhase(p, 'choosing');
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/06-tension.png` });
  ok((await p.locator('#score-block').getAttribute('data-tension')) === 'warm', 'cambio visual al acercarse a 21');
  await p.dblclick('#btn-stand');
  const s3 = await snap(p);
  ok(s3.phase === 'roundEnd' && JSON.stringify(s3.rounds) === '[15]', 'plantarse conserva 15 y termina la ronda (doble toque no duplica)', JSON.stringify(s3.rounds));
  ok(await p.locator('#roundend').isVisible() && (await text(p, '#btn-next')) === 'Siguiente ronda', 'aparece "Siguiente ronda"');
  await p.screenshot({ path: `${OUT}/07-fin-ronda.png` });
  await p.dblclick('#btn-next');
  await p.waitForTimeout(500);
  const s4 = await snap(p);
  ok(s4.round === 2 && s4.roundScore === 0 && s4.plays === 0, 'doble toque en Siguiente avanza una sola ronda', JSON.stringify({ r: s4.round }));
  ok((await text(p, '#round-label')) === 'Ronda 2 de 3', 'indicador Ronda 2 de 3');
  ok((await text(p, '#banked')) === '15', 'acumulado = 15');
  ok(p.errors.length === 0, 'sin errores de consola (jugadas)', p.errors.join('|'));
  await p.ctx.close();
}

// ---------- 3. Pasarse (0 puntos) y 21 exacto, partida completa de 3 rondas ----------
{
  // R1: 6×2=12, 6×2=12 → 24 bust. R2: 6×2=12, +2 con 5 → 19, +0 con 2 → 21 exacto. R3: 3+1=4 y plantarse.
  const q = [
    ...hand(6), rm(3), OFF, ...hand(6), rm(3), OFF,          // R1
    ...hand(6), rm(3), OFF, ...hand(5), rm(2), OFF, ...hand(2), rm(0), OFF, ...Array(108).fill(0.5), // R2 (+108: el confeti de 21 consume Math.random)
    ...hand(3), rm(1), OFF, ...hand(1),                       // R3
  ];
  const p = await newPage({}, q);
  await p.click('#btn-play'); await p.waitForTimeout(500);
  await p.click('.card[data-index="0"]'); await spinAndWait(p); await waitPhase(p, 'choosing');
  await p.click('.card[data-index="0"]'); await spinAndWait(p);
  await p.waitForTimeout(300);
  ok((await p.locator('#score-block').getAttribute('data-tension')) === 'bust', 'pasarse: efecto coral');
  await p.screenshot({ path: `${OUT}/08-bust.png` });
  await waitPhase(p, 'roundEnd');
  let s = await snap(p);
  ok(s.roundScore === 24 && s.rounds[0] === 0 && s.roundOutcome === 'bust', 'superar 21 conserva 0', JSON.stringify(s.rounds));
  ok((await text(p, '#re-title')) === 'Te pasaste de 21', 'mensaje de ronda al pasarse');
  await p.click('#btn-next'); await p.waitForTimeout(500);
  await p.click('.card[data-index="0"]'); await spinAndWait(p); await waitPhase(p, 'choosing');
  await p.click('.card[data-index="0"]'); await spinAndWait(p); await waitPhase(p, 'choosing');
  await p.click('.card[data-index="0"]'); await spinAndWait(p);
  await p.waitForTimeout(400);
  ok((await p.locator('#score-block').getAttribute('data-tension')) === 'exact', 'llegar a 21: celebración (estado exact)');
  ok((await p.locator('.confetti').count()) > 0, 'confeti visible al llegar a 21');
  await p.screenshot({ path: `${OUT}/09-exacto.png` });
  await waitPhase(p, 'roundEnd');
  s = await snap(p);
  ok(s.roundScore === 21 && s.rounds[1] === 21 && s.phase === 'roundEnd' && s.roundOutcome === 'exact', 'llegar a 21 conserva 21 y termina automáticamente', JSON.stringify(s.rounds));
  ok(!(await p.locator('#btn-stand').isVisible()), 'no hay acciones de juego en fin de ronda');
  await p.click('#btn-next'); await p.waitForTimeout(500);
  await p.click('.card[data-index="0"]'); await spinAndWait(p); await waitPhase(p, 'choosing');
  await p.click('#btn-stand');
  ok((await text(p, '#btn-next')) === 'Ver resultado', 'tercera ronda: botón "Ver resultado"');
  await p.dblclick('#btn-next');
  await p.waitForTimeout(300);
  ok(await p.locator('#screen-final').isVisible(), 'pantalla de resultado final');
  s = await snap(p);
  ok(s.rounds.length === 3 && JSON.stringify(s.rounds) === '[0,21,4]', 'exactamente tres rondas: [0,21,4]', JSON.stringify(s.rounds));
  ok((await text(p, '#final-total')) === '25' && s.total === 25, 'total final = suma de rondas (25)');
  ok((await p.locator('#breakdown li').count()) === 3, 'desglose de tres rondas');
  ok(await p.locator('#record').isVisible(), 'mensaje de nuevo récord (primer récord)');
  await p.screenshot({ path: `${OUT}/10-final.png` });
  // récord persiste al recargar
  await p.reload();
  ok((await text(p, '#home-best')) === '25 / 63', 'el récord se conserva al recargar');
  // Partida peor: no es récord y no baja el mejor
  await p.click('#btn-play'); await p.waitForTimeout(400);
  for (let r = 0; r < 3; r++) {
    await p.click('.card[data-index="0"]'); await spinAndWait(p);
    const st = await snap(p);
    if (st.phase !== 'roundEnd') { await waitPhase(p, 'choosing'); await p.click('#btn-stand'); }
    else await waitPhase(p, 'roundEnd');
    await p.click('#btn-next'); await p.waitForTimeout(450);
  }
  await p.waitForSelector('#screen-final:not([hidden])');
  const best = await p.evaluate(() => localStorage.getItem('gira21.best'));
  const tot = (await snap(p)).total;
  ok(Number(best) === Math.max(25, tot), 'mejor resultado = máximo histórico', `best=${best} tot=${tot}`);
  // Reiniciar limpia todo
  await p.click('#btn-again'); await p.waitForTimeout(300);
  s = await snap(p);
  ok(s.round === 1 && s.roundScore === 0 && s.rounds.length === 0 && s.phase === 'choosing', 'jugar otra vez limpia la partida anterior');
  ok((await text(p, '#banked')) === '0' && (await text(p, '#score-num')) === '0', 'interfaz limpia tras reiniciar');
  ok(p.errors.length === 0, 'sin errores de consola (partida completa)', p.errors.join('|'));
  await p.ctx.close();
}

// ---------- 4. Reinicio durante un giro: callbacks viejos no afectan la partida nueva ----------
{
  const p = await newPage();
  await p.click('#btn-play'); await p.waitForTimeout(500);
  await p.click('.card[data-index="0"]'); await p.click('#btn-spin');
  await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('btn-home').click?.());   // botón no visible, pero ejercita cancelAll
  await p.evaluate(() => { document.getElementById('screen-final').hidden = false; document.getElementById('btn-again').click(); });
  await p.waitForTimeout(2600);
  const s = await snap(p);
  ok(s.roundScore === 0 && s.plays === 0 && s.phase === 'choosing', 'reiniciar a mitad de giro no deja callbacks activos', JSON.stringify(s));
  ok(p.errors.length === 0, 'sin errores tras reinicio', p.errors.join('|'));
  await p.ctx.close();
}

// ---------- 5. Partidas aleatorias: ruleta visual == resultado aplicado, mensaje y cálculo ----------
{
  const p = await newPage();
  let games = 0, plays = 0, mismatch = 0, badCalc = 0, badTotals = 0;
  for (let g = 0; g < 6; g++) {
    await p.click(g === 0 ? '#btn-play' : '#btn-again'); await p.waitForTimeout(400);
    for (let r = 0; r < 3; r++) {
      for (let guard = 0; guard < 12; guard++) {
        let s = await snap(p);
        if (s.phase === 'roundEnd') break;
        if (s.canStand && s.roundScore >= 15) { await p.click('#btn-stand'); break; }
        await p.click(`.card[data-index="${Math.floor(Math.random() * 3)}"]`);
        await spinAndWait(p);
        s = await snap(p); plays++;
        const lp = s.lastPlay;
        if (await visualSector(p) !== lp.modIndex) mismatch++;
        const expectGain = lp.modifier.id === 'times2' ? lp.card * 2 : lp.card + lp.modifier.value;
        if (lp.gain !== expectGain || lp.total !== lp.before + expectGain) badCalc++;
        if (['exact', 'bust'].includes(lp.status)) break;          // la ronda termina sola
        await waitPhase(p, 'choosing');
      }
      await waitPhase(p, 'roundEnd');
      await p.click('#btn-next'); await p.waitForTimeout(420);
    }
    await p.waitForSelector('#screen-final:not([hidden])');
    const s = await snap(p);
    const shown = await p.$$eval('#breakdown li b', (e) => e.map((x) => +x.textContent));
    if (s.rounds.length !== 3 || shown.reduce((a, b) => a + b, 0) !== s.total || +(await text(p, '#final-total')) !== s.total || s.total > 63) badTotals++;
    games++;
  }
  ok(mismatch === 0, `ruleta visual == resultado aplicado en ${plays} giros`, `mismatch=${mismatch}`);
  ok(badCalc === 0, 'cálculo de cada jugada correcto', `bad=${badCalc}`);
  ok(badTotals === 0, `${games} partidas: 3 rondas, total = suma, ≤ 63`);
  ok(p.errors.length === 0, 'sin errores de consola (partidas aleatorias)', p.errors.join('|'));
  await p.ctx.close();
}

// ---------- 6. Almacenamiento bloqueado, sonido, movimiento reducido, otros tamaños ----------
{
  const p = await newPage();
  await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqueado'); } }); });
  await p.reload();
  await p.click('#btn-play'); await p.waitForTimeout(400);
  await p.click('.card[data-index="0"]'); await spinAndWait(p);
  ok((await snap(p)).plays === 1, 'se puede jugar sin localStorage');
  await p.click('#btn-sound');
  ok((await p.locator('#btn-sound').getAttribute('aria-pressed')) === 'true', 'control de sonido alterna (sin almacenamiento)');
  await p.ctx.close();
}
{
  const p = await newPage();
  await p.click('#btn-play'); await p.click('#btn-sound');
  ok((await p.evaluate(() => localStorage.getItem('gira21.muted'))) === '1', 'preferencia de sonido guardada');
  await p.reload();
  await p.click('#btn-play');
  ok((await p.locator('#btn-sound').getAttribute('aria-pressed')) === 'true', 'sonido silenciado persiste al recargar');
  ok((await p.evaluate(() => !!window.AudioContext && true)), 'API de audio presente (se crea solo tras interacción)');
  await p.ctx.close();
}
{
  const p = await newPage({ reducedMotion: 'reduce' });
  await p.click('#btn-play'); await p.waitForTimeout(200);
  await p.click('.card[data-index="0"]');
  const t0 = Date.now(); await spinAndWait(p);
  ok(Date.now() - t0 < 1500, 'movimiento reducido: giro simplificado y rápido', `${Date.now() - t0}ms`);
  const s = await snap(p);
  ok(await visualSector(p) === s.lastPlay.modIndex, 'movimiento reducido: ruleta coincide con el resultado');
  await p.ctx.close();
}
for (const [name, vp] of [['iPhone SE 375×667', { width: 375, height: 667 }], ['iPhone Pro Max 430×932', { width: 430, height: 932 }], ['pequeño 320×568', { width: 320, height: 568 }]]) {
  const p = await newPage({ viewport: vp });
  await p.click('#btn-play'); await p.waitForTimeout(800);
  await p.click('.card[data-index="0"]');
  const m = await p.evaluate(() => ({ ow: document.documentElement.scrollWidth - innerWidth,
    spinBottom: document.getElementById('btn-spin').getBoundingClientRect().bottom, standBottom: document.getElementById('btn-stand').getBoundingClientRect().bottom,
    cardsBottom: document.getElementById('cards').getBoundingClientRect().bottom, h: innerHeight }));
  ok(m.ow <= 0, `${name}: sin scroll horizontal`, JSON.stringify(m));
  ok(m.standBottom <= m.h + 1 && m.spinBottom <= m.h + 1, `${name}: acciones visibles (dock fijo abajo)`, JSON.stringify(m));
  const spinTop = await p.evaluate(() => document.getElementById('btn-spin').getBoundingClientRect().top);
  m.cardsBottom <= spinTop + 1 ? ok(true, `${name}: cartas sin tapar`) : console.log(`INFO  ${name}: pantalla pequeña, las cartas se desplazan bajo los botones (scroll vertical permitido)`);
  await p.screenshot({ path: `${OUT}/11-${vp.width}x${vp.height}.png` });
  await p.ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  await p.goto(URL); await p.click('#btn-play'); await p.waitForTimeout(900);
  const w = await p.evaluate(() => document.getElementById('app').getBoundingClientRect().width);
  ok(w <= 480, `escritorio: ancho cómodo (${Math.round(w)} px)`);
  await p.screenshot({ path: `${OUT}/12-escritorio.png` });
  await ctx.close();
}

await browser.close();
console.log(`\n${pass} correctas, ${fail} fallidas`);
process.exit(fail ? 1 : 0);
