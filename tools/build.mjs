// node tools/build.mjs <lane>  -> bundles src/entry_<lane>.js into dist/<lane>.html (single self-contained file)
import esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), lane = process.argv[2] || 'film';
if (lane === 'film') { const w = await esbuild.build({ entryPoints: [`${root}/src/audio_worker.js`], bundle: true, write: false, format: 'iife', minify: true, target: 'es2022', logLevel: 'error' }); fs.writeFileSync(`${root}/src/_worker.js`, 'export default ' + JSON.stringify(w.outputFiles[0].text) + ';\n'); }
const r = await esbuild.build({ entryPoints: [`${root}/src/entry_${lane}.js`], bundle: true, write: false, format: 'iife', minify: !process.argv.includes('--dev'), target: 'es2022', nodePaths: [`${root}/tools/node_modules`], legalComments: 'eof', charset: 'utf8', logLevel: 'error' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const shell = fs.readFileSync(`${root}/src/shell.html`, 'utf8');
fs.mkdirSync(`${root}/dist`, { recursive: true }); const out = `${root}/dist/${lane}.html`; fs.writeFileSync(out + '.tmp', shell.replace('/*__JS__*/', () => js)); fs.renameSync(out + '.tmp', out);
console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
