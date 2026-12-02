// Dev harness used by every lane entry: exposes window.__frame(i, w) -> base64 JPEG of the rendered frame.
import { createEngine, W, H } from './engine.js';
export function dev(factories, opt = {}) {
  try {
    const eng = createEngine(document.getElementById('c'), factories, opt); window.__eng = eng;
    const c2 = document.createElement('canvas'), g = c2.getContext('2d');
    window.__frame = async (i, w = 1276, q = .92) => {
      const t0 = performance.now(); eng.render(i); eng.sync(); const ms = performance.now() - t0; const h = Math.round(w * 720 / 1276);
      let src = eng.renderer.domElement; c2.width = w; c2.height = h; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H, 0, 0, w, h);
      return { ms, gl: eng.renderer.info.memory, data: c2.toDataURL('image/jpeg', q).split(',')[1] };
    };
    window.__ready = true;
  } catch (e) { window.__err = String(e.stack || e); console.error(e); }
}
