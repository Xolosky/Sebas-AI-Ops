/* Reel web interactivo: Ayuda a tu hijo con el pie de su primer depto
   Escenas S01-S08, 24 s en total. Solo datos del XML. */
(function () {
  'use strict';

  var stage = document.getElementById('stage');
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var segs = Array.prototype.slice.call(document.querySelectorAll('#progress i'));
  var label = document.getElementById('scenelabel');
  var caption = document.getElementById('caption');
  var whoosh = document.getElementById('whoosh');
  var btnPlay = document.getElementById('btnPlay');
  var clock = document.getElementById('clock');
  var controls = document.getElementById('controls');

  var TOTAL = 24;
  var params = new URLSearchParams(location.search);
  if (params.has('rec')) document.body.classList.add('rec');

  // Arranques y duraciones salen de data-start / data-end del storyboard.
  var START = scenes.map(function (s) { return +s.dataset.start; });
  var DUR = scenes.map(function (s) { return +s.dataset.end - +s.dataset.start; });

  var idx = -1;        // escena activa
  var enterAt = 0;     // performance.now() en que entró la escena
  var auto = false;    // reproducción automática
  var counters = [];
  var log = [];        // registro de entradas para verificación

  /* ---------- Formato chileno: miles con punto, decimales con coma ---------- */
  function fmt(n, dec) {
    var s = Math.abs(n).toFixed(dec || 0).split('.');
    return (n < 0 ? '-' : '') + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (s[1] ? ',' + s[1] : '');
  }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function setCount(el, v) {
    el.textContent = (el.dataset.pre || '') + fmt(v, +el.dataset.dec || 0) + (el.dataset.suf || '');
  }

  /* ---------- Escala 1080x1920 centrada ---------- */
  function fit() {
    var rec = document.body.classList.contains('rec');
    var ch = rec ? 0 : controls.offsetHeight + 8;
    var s = Math.min(innerWidth / 1080, (innerHeight - ch) / 1920);
    var x = (innerWidth - 1080 * s) / 2;
    var y = (innerHeight - ch - 1920 * s) / 2;
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
  }

  /* ---------- Entrar a una escena ---------- */
  function enter(i, at) {
    if (i < 0 || i >= scenes.length) return;
    idx = i;
    enterAt = at || performance.now();
    scenes.forEach(function (s) { s.classList.remove('active'); });
    void stage.offsetWidth; // reinicia las animaciones CSS
    var sc = scenes[i];
    sc.classList.add('active');

    counters = Array.prototype.slice.call(sc.querySelectorAll('[data-count]')).map(function (el) {
      var c = {
        el: el,
        from: el.dataset.from ? +el.dataset.from : 0,
        to: +el.dataset.to,
        delay: +(el.dataset.delay || 0),
        dur: +(el.dataset.dur || 1.5)
      };
      setCount(el, c.from);
      return c;
    });

    segs.forEach(function (sg, k) {
      sg.classList.toggle('done', k < i);
      sg.firstElementChild.style.width = k < i ? '100%' : '0%';
    });
    label.textContent = 'ESCENA ' + (i + 1) + '/' + scenes.length + ' · ' + sc.dataset.name.toUpperCase();
    caption.textContent = sc.dataset.narr;
    var av = document.getElementById('yasavatar');
    var pose = 'assets/yas-' + (sc.dataset.yas || 'explicando') + '.jpg';
    av.src = (window.REEL_ASSETS && window.REEL_ASSETS[pose]) || pose; // REEL_ASSETS: mapa del preview autocontenido
    av.classList.remove('swap'); void av.offsetWidth; av.classList.add('swap');
    stage.classList.toggle('dark', !!sc.dataset.dark);

    whoosh.classList.remove('go');
    void whoosh.offsetWidth;
    whoosh.classList.add('go');

    log.push({ scene: sc.id, atMs: Math.round(performance.now()), storyboardSec: START[i] });
  }

  /* ---------- Bucle de animación ---------- */
  function mmss(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function frame(now) {
    if (idx >= 0) {
      var t = (now - enterAt) / 1000;
      counters.forEach(function (c) {
        var p = Math.min(Math.max((t - c.delay) / c.dur, 0), 1);
        setCount(c.el, c.from + (c.to - c.from) * easeOut(p));
      });
      var frac = Math.min(t / DUR[idx], 1);
      segs[idx].firstElementChild.style.width = (frac * 100) + '%';

      var cur = Math.min(START[idx] + t, idx < scenes.length - 1 ? START[idx + 1] : TOTAL);
      clock.textContent = mmss(cur) + ' / ' + mmss(TOTAL);

      if (auto && t >= DUR[idx]) {
        if (idx < scenes.length - 1) {
          enter(idx + 1, enterAt + DUR[idx] * 1000); // sin deriva acumulada
        } else {
          setAuto(false);
          segs[idx].classList.add('done');
        }
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Controles ---------- */
  function setAuto(on) {
    auto = on;
    btnPlay.textContent = on ? '⏸ Pausa' : '▶ Play';
  }
  function play() {
    // Si el reel ya terminó, reinicia desde S01.
    if (idx === scenes.length - 1 && (performance.now() - enterAt) / 1000 >= DUR[idx]) enter(0);
    setAuto(true);
  }
  function next() { enter(Math.min(idx + 1, scenes.length - 1)); }
  function prev() { enter(Math.max(idx - 1, 0)); }
  function reset() { setAuto(false); log.length = 0; enter(0); }

  document.getElementById('btnNext').onclick = next;
  document.getElementById('btnPrev').onclick = prev;
  document.getElementById('btnReset').onclick = reset;
  btnPlay.onclick = function () { auto ? setAuto(false) : play(); };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === ' ') { e.preventDefault(); btnPlay.click(); }
    else if (e.key === 'r' || e.key === 'R') reset();
  });
  addEventListener('resize', fit);

  // API para verificación (Playwright)
  window.reel = { play: play, next: next, prev: prev, reset: reset, goto: enter, log: log,
    get scene() { return idx; }, START: START, DUR: DUR };

  fit();
  enter(0);
  requestAnimationFrame(frame);
  if (params.has('autoplay')) setAuto(true);
})();
