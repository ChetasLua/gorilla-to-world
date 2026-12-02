// node tools/master.mjs -> 2560x1440 frames from dist/film.html + JS score (src/d_audio.js) -> dist/gorilla-to-world-2k.mp4
// Needs: Chrome (see tools/cap.mjs, or set CHROME) and ffmpeg on PATH (or set FFMPEG). Run `node tools/build.mjs film` first.
import fs from 'node:fs'; import { execFileSync, spawnSync } from 'node:child_process'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), tmp = `${root}/qa/master`; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
if (!fs.existsSync(`${root}/dist/film.html`)) { console.error('dist/film.html missing: run `node tools/build.mjs film` first'); process.exit(2); }
{ const r = spawnSync('node', [`${root}/tools/arender.mjs`, `${tmp}/score.wav`], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
const uniq = []; for (let i = 1; i <= 901; i++) if (i % 5 !== 2) uniq.push(i); uniq.push(901);
for (let k = 0; k < uniq.length; k += 180) { const r = spawnSync('node', [`${root}/tools/cap.mjs`, 'film', [...new Set(uniq.slice(k, k + 180))].join(','), '--w', '2560', '--out', tmp, '--timeout', '560'], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
let list = ''; for (let i = 1; i <= 901; i++) { const f = i % 5 === 2 ? i - 1 : i; list += `file '${tmp}/${String(f).padStart(4, '0')}.jpg'\nduration ${(1 / 30).toFixed(6)}\n`; } list += `file '${tmp}/0901.jpg'\n`; fs.writeFileSync(`${tmp}/list.txt`, list);
const ff = a => execFileSync('nice', ['-n', '10', process.env.FFMPEG || 'ffmpeg', '-v', 'error', '-y', '-threads', '6', ...a], { stdio: 'inherit' });
ff(['-f', 'concat', '-safe', '0', '-i', `${tmp}/list.txt`, '-i', `${tmp}/score.wav`, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-t', '30.033', '-movflags', '+faststart', `${root}/dist/gorilla-to-world-2k.mp4`]);
fs.rmSync(tmp, { recursive: true, force: true }); console.log('done', `${root}/dist/gorilla-to-world-2k.mp4`, fs.statSync(`${root}/dist/gorilla-to-world-2k.mp4`).size);
