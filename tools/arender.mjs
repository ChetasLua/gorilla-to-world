// node tools/arender.mjs out.wav [--only=stem,stem] : renders src/d_audio.js to a 16-bit stereo WAV
import {writeFileSync} from 'node:fs';
const t0=performance.now();
const m=await import('../src/d_audio.js');
const out=process.argv[2]||'qa/ours.wav';
const opt={sr:48000}; for(const a of process.argv.slice(3)) if(a.startsWith('--only=')) opt.only=a.slice(7).split(',');
  else if(a.startsWith('--bands=')) opt.bands=a.slice(8).split(',').map(Number); else if(a.startsWith('--seed=')) opt.seed=+a.slice(7); else if(a.startsWith('--skip=')) opt.skip=a.slice(7).split(',');
const {L,R}=m.renderScore(opt); const t1=performance.now();
const n=L.length,b=Buffer.alloc(44+n*4); let pk=0,bad=0;
b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(48000,24);b.writeUInt32LE(192000,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);
for(let i=0;i<n;i++){const l=L[i],r=R[i];if(!(l===l)||!(r===r))bad++;pk=Math.max(pk,Math.abs(l),Math.abs(r));b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(l*32767)))||0,44+i*4);b.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(r*32767)))||0,46+i*4);}
writeFileSync(out,b);console.log(`render ${((t1-t0)/1000).toFixed(2)}s n=${n} peak=${pk.toFixed(3)} nan=${bad}`);
