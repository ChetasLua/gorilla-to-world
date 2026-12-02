import { renderScore } from './d_audio.js';
self.onmessage = e => { try { const { L, R } = renderScore({ sr: e.data.sr, onProgress: p => self.postMessage({ p }) }); self.postMessage({ L, R }, [L.buffer, R.buffer]); } catch (x) { self.postMessage({ err: String(x && x.stack || x) }); } };
