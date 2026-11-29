// localStorage con tolerancia a fallos (modo privado, bloqueado, etc.).
const BEST = 'gira21.best';
const MUTED = 'gira21.muted';
const mem = {}; // respaldo en memoria si no hay almacenamiento

function read(k) { try { return window.localStorage.getItem(k); } catch { return mem[k] ?? null; } }
function write(k, v) { try { window.localStorage.setItem(k, String(v)); } catch { mem[k] = String(v); } }

export function getBest() { const n = parseInt(read(BEST), 10); return Number.isFinite(n) && n >= 0 ? n : null; }
export function setBest(n) { write(BEST, n); }
export function getMuted() { return read(MUTED) === '1'; }
export function setMuted(m) { write(MUTED, m ? '1' : '0'); }
