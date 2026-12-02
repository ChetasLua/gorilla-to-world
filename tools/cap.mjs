// node tools/cap.mjs <lane> <frames> [--w 1276] [--out dir]   frames: "1,5,9" and/or ranges "1-30:3". One headless Chrome at a time (lock), memory-gated, always closed.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn, execSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), [lane, spec] = process.argv.slice(2), arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const w = +arg('--w', 1276), out = path.resolve(arg('--out', `${root}/qa/${lane}`)); fs.mkdirSync(out, { recursive: true });
const frames = spec.split(',').flatMap(s => { const m = s.match(/^(\d+)-(\d+)(?::(\d+))?$/); if (!m) return [+s]; const r = []; for (let i = +m[1]; i <= +m[2]; i += +(m[3] || 1)) r.push(i); return r; });
const lock = `${root}/tools/.gpu.lock`, sleep = ms => new Promise(r => setTimeout(r, ms)); const t0 = Date.now();
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };
for (;;) { try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch { let p = 0; try { p = +fs.readFileSync(lock, 'utf8'); } catch {} if (p && !alive(p)) { try { fs.unlinkSync(lock); } catch {} continue; } if (Date.now() - t0 > 900e3) { console.error('lock timeout'); process.exit(3); } await sleep(700); } }
let chrome, dir; const done = c => { try { chrome && process.kill(-chrome.pid, 'SIGKILL'); } catch {} try { fs.unlinkSync(lock); } catch {} setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(c); }, 250); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => done(130)); process.on('uncaughtException', e => { console.error(e); done(1); }); setTimeout(() => { console.error('cap timeout'); done(4); }, +arg('--timeout', 240) * 1000).unref();
// macOS only: wait while free memory is low (other systems skip this gate).
const memLevel = () => { try { return +execSync('sysctl -n kern.memorystatus_level', { stdio: ['ignore', 'pipe', 'ignore'] }) || 100; } catch { return 100; } };
for (let k = 0; memLevel() < 18; k++) { if (k > 120) { console.error('low memory'); done(5); } await sleep(1000); }
dir = fs.mkdtempSync(path.join(os.tmpdir(), 'g2w-chrome-'));
const CHROME = process.env.CHROME || { darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' }[process.platform] || 'google-chrome';
chrome = spawn(CHROME, ['--headless=new', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--js-flags=--max-old-space-size=3072', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--window-size=1280,720', 'about:blank'], { detached: true, stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((res, rej) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/[^\s]+/); if (m) res(m[0]); }); setTimeout(() => rej(new Error('no devtools ' + b.slice(-300))), 25000); });
const port = new URL(ws).port; let tg; for (let k = 0; k < 40; k++) { tg = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); if (tg) break; await sleep(100); }
const sock = new WebSocket(tg.webSocketDebuggerUrl); await new Promise(r => sock.onopen = r); let id = 0; const pend = new Map(); const logs = [];
sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 1800)); else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 1200)); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval'); return r.result?.result?.value; };
try {
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: `file://${root}/dist/${lane}.html#dev` });
  for (let k = 0; ; k++) { await sleep(120); const s = await ev('window.__err||(window.__ready?1:0)').catch(() => 0); if (s === 1) break; if (typeof s === 'string') throw new Error(s); if (k > 400) throw new Error('not ready'); }
  const ms = []; for (const i of frames) { const r = await ev(`window.__frame(${i},${w})`); ms.push(+r.ms.toFixed(0)); fs.writeFileSync(`${out}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(r.data, 'base64')); }
  const e = arg('--eval', null); if (e) console.log('eval:', JSON.stringify(await ev(e)));
  console.log(`${frames.length} frames -> ${out}  ms/frame ${ms.slice(0, 12).join(' ')}${ms.length > 12 ? ' …' : ''}`);
} catch (e) { console.error('FAIL', e.message.slice(0, 1500)); process.exitCode = 1; }
if (logs.length) console.log('console:', [...new Set(logs)].slice(0, 6).join('\n').slice(0, 3500));
done(process.exitCode || 0);
