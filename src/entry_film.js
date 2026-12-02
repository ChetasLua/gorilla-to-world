import { createEngine, W, H, FPS, FRAMES, DUR, F, uniq } from './engine.js';
import WORKER from './_worker.js';
import savanna from './savanna.js'; import ape from './ape.js'; import battle from './battle.js'; import proj from './proj.js'; import sky, { veil } from './sky.js';
import { earthBg, finale } from './earth.js'; import jet from './jet.js'; import station from './station.js';
const $ = id => document.getElementById(id), canvas = $('c');
const scenes = [savanna, ape, battle, proj, sky, veil, jet, station, earthBg, finale];
const raf = () => new Promise(r => requestAnimationFrame(r));
let eng, buf, actx, src, t0 = 0, pos = 0, playing = false, last = -1, smooth = false, ready = false;
const bar = v => { $('bar').style.transform = `scaleX(${v})`; };
function score(sr) { return new Promise((res, rej) => { const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })); const w = new Worker(url); w.onmessage = e => { if (e.data.L) { res(e.data); w.terminate(); URL.revokeObjectURL(url); } else if (e.data.err) { rej(new Error(e.data.err)); w.terminate(); } }; w.onerror = e => rej(new Error(e.message)); w.postMessage({ sr }); }); }
const BAKE_TO = 37, cache = new Map();
function draw(i) { const c = cache.get(uniq(i)); if (c) eng.blit(c); else eng.render(i); last = i; }
function now() { return playing ? Math.min(DUR, actx.currentTime - t0) : pos; }
function stop() { if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } }
function play(at) { if (!ready) return; actx.resume(); stop(); pos = at;
  src = actx.createBufferSource(); src.buffer = buf.node; src.connect(actx.destination); const when = actx.currentTime + .12; src.start(when, at); t0 = when - at; playing = true; document.body.className = 'on'; }
function pause() { pos = Math.max(0, now()); playing = false; stop(); document.body.className = 'ready'; }
function loop() { requestAnimationFrame(loop); if (!ready || !playing) return; const t = now(); if (t < 0) return; if (t >= DUR - .001) { playing = false; stop(); pos = 0; document.body.className = 'ready'; return; }
  if (smooth && t * FPS > BAKE_TO) { eng.render(1 + t * FPS + 1e-4); last = -2; return; } const i = Math.min(FRAMES, 1 + Math.floor(t * FPS + 1e-6)); if (last < 0 || uniq(i) !== uniq(last)) draw(i); else last = i; }
function seek(i) { pause(); i = Math.max(1, Math.min(FRAMES, i)); pos = (i - 1) / FPS + 1e-4; draw(i); }
async function boot() {
  try {
    const audio = score(48000); await raf(); eng = createEngine(canvas, scenes, {}); window.__eng = eng;
    const warm = [1, 12, 26, 60, 88, 101, 128, 150, 200, 224, 300, 345, 360, 391, 430, 445, 475, 505, 530, 560, 590, 610, 630, 660, 700, 740, 765, 800, 817, 822, 835, 870];
    for (let k = 0; k < warm.length; k++) { bar(.45 * (k + .5) / warm.length); await raf(); eng.setMaxSamples(1); eng.render(warm[k]); eng.sync(); }
    eng.setMaxSamples(99); for (let i = 1, n = 0; i <= BAKE_TO; i++) { const u = uniq(i); if (cache.has(u)) continue; const rt = eng.bakeRT(); eng.render(i, rt); eng.sync(); cache.set(u, rt); bar(.45 + .5 * i / BAKE_TO); if (n++ % 2) await raf(); } buf = await audio; window.__buf = buf; actx = new AudioContext({ sampleRate: 48000 }); buf.node = actx.createBuffer(2, buf.L.length, 48000); buf.node.copyToChannel(buf.L, 0); buf.node.copyToChannel(buf.R, 1); bar(1); await raf(); const h = /f=(\d+)/.exec(location.hash); pos = 0; draw(h ? +h[1] : 1); ready = true; document.body.className = 'ready'; if (h) pos = (+h[1] - 1) / FPS;
    window.__ready = true; loop();
  } catch (e) { window.__err = String(e.stack || e); $('msg').textContent = 'This film needs WebGL2. ' + e.message; console.error(e); }
}
canvas.parentElement.addEventListener('click', () => playing ? pause() : play(pos >= DUR - .05 ? 0 : pos));
addEventListener('keydown', e => { if (!ready) return; const k = e.key; if (k === ' ') { e.preventDefault(); playing ? pause() : play(pos); } else if (k === 'r' || k === 'R') play(0); else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); else if (k === 'ArrowRight') seek((playing ? 1 + Math.floor(now() * FPS) : Math.round(pos * FPS) + 1) + (e.shiftKey ? 30 : 1)); else if (k === 'ArrowLeft') seek((playing ? 1 + Math.floor(now() * FPS) : Math.round(pos * FPS) + 1) - (e.shiftKey ? 30 : 1)); else if (k === 's' || k === 'S') smooth = !smooth; });
// QA hooks
const c2 = document.createElement('canvas'), g2 = c2.getContext('2d');
window.__frame = async (i, w = 1276, q = .92) => { const a = performance.now(); eng.render(i); eng.sync(); const ms = performance.now() - a, h = w === 2560 ? 1440 : Math.round(w * 720 / 1276); c2.width = w; c2.height = h; g2.imageSmoothingQuality = 'high'; g2.drawImage(canvas, 0, 0, W, H, 0, 0, w, h); return { ms, gl: eng.renderer.info.memory, data: c2.toDataURL('image/jpeg', q).split(',')[1] }; };
window.__state = () => ({ playing, t: now(), last });
window.__play = play; window.__pause = pause;
boot();
