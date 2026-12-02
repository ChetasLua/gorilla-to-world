# From Stone to World

A 30-second film rendered live in the browser with **three.js and plain JavaScript**. There are no image, model, video or audio files: every shape, texture, shader and effect is written in code, and the whole film ships as one self-contained HTML file (`index.html`, about 1 MB, three.js bundled inline).

An ape throws a stone, and the stone keeps becoming the next thing: flint point, spear, arrow, bullet, shell, missile, jet, space station, and finally an engine wrapped around the Earth.

Preview: [`media/preview-1080p.mp4`](media/preview-1080p.mp4) (silent; see [Soundtrack](#soundtrack)).

## Credit

This is a code remake of a short video posted by [@chad_infi on X](https://x.com/chad_infi/status/2087215458621719031). The idea, the shot order and the timing come from that video; all credit for them goes to its creator. This repository adds no footage, frames or audio from it.

**What was measured from the original video.** To match the timing and look, some numbers were measured from the original and are stored in the code as plain tables:

- `src/savanna_data.js`: coarse colour grids and key positions for the savanna (no image data)
- `src/ape_data.json`: pose and colour keys for the ape, one per key frame
- `src/rockprof.js`, `src/dress.js`, `src/jet_cam.js` and the key tables inside other modules: silhouette outlines, prop positions and camera keys

Everything is generated at run time from those numbers and the code: the ray-marched ape with its fur, the grass and mesas, the battlefield, the projectile, the clouds, the jet, the station and the Earth.

## Watch it

Open `index.html` in a browser with WebGL2 (recent Chrome, Edge, Safari or Firefox). Loading takes a few seconds while the opening frames are baked. Then:

| Key | Action |
| --- | --- |
| Click or Space | Play / pause |
| R | Restart |
| F | Fullscreen |
| ← / → | Step one frame (Shift: one second) |

The film renders at 2560×1440 in real time, so it needs a capable GPU to hold 30 fps.

If your browser blocks pages opened from disk, serve the folder instead:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Build it

Requires Node 22 or newer.

```bash
cd tools && npm install && cd ..
node tools/build.mjs film
cp dist/film.html index.html
```

`tools/build.mjs` bundles `src/entry_film.js` (plus the audio worker) with esbuild into `src/shell.html`, giving one HTML file. The build is deterministic: the same source gives a byte-identical file.

## Render the MP4

Requires Google Chrome and ffmpeg. The script finds Chrome in its usual place on macOS and Windows, or uses `google-chrome` elsewhere; set `CHROME=/path/to/chrome` to override. ffmpeg comes from your `PATH`, or set `FFMPEG=/path/to/ffmpeg`.

```bash
node tools/build.mjs film
node tools/master.mjs
```

This renders every unique frame at 2560×1440 in headless Chrome, renders the score from `src/d_audio.js` to a WAV, and encodes `dist/gorilla-to-world-2k.mp4`. It takes a while and is GPU-heavy. It runs one Chrome at a time, and on macOS waits whenever memory is low. It has been run on macOS (Apple Silicon) only.

To grab single frames: `node tools/cap.mjs film 1,120,600 --w 1276` writes JPEGs to `qa/film/`.

## How it works

The film is 901 frames at 30 fps, animated on a 24 fps cadence: every fifth frame repeats (`engine.js`, `F(i)` and `uniq(i)`). Each scene module draws into one HDR linear frame buffer, and a shared post pass adds bloom and grading.

| File | What it draws |
| --- | --- |
| `engine.js` | Frame buffer, scene compositing, film timing, post |
| `savanna.js` | Frames 1–152: procedural grass, mesas and sky, the whip pan, the defocused savanna |
| `ape.js`, `ape_glsl.js` | Frames 1–38: the ray-marched ape with volumetric fur and the held stone |
| `battle.js`, `dress.js` | Frames 138–446: defocused siege walls, rubble, fires and smoke |
| `proj.js`, `rockprof.js` | The projectile: stone → flint → spear → arrow → bullet → shell → missile |
| `sky.js` | Storm cloud → bright cloud → stratosphere → space |
| `jet*.js`, `station.js` | The jet that unfolds into the space station (shared world, camera, procedural hull) |
| `earth.js` | Night Earth behind the station and the planet-engine finale |
| `glsl.js` | Shared GLSL helpers |
| `entry_film.js` | The player: loading, frame baking, playback, keys |
| `entry_*.js`, `dev.js` | Single-scene lanes for development (`node tools/build.mjs ape`, and so on) |

## Soundtrack

The original version of this film had a soundtrack rebuilt from measurements of the original video's audio. It is not included here. `src/d_audio.js` is a stub that returns silence through the same `renderScore` function the player and the MP4 renderer use. Write your own score there and both pick it up.

## Third-party code

[three.js](https://threejs.org) (MIT licence) is bundled into `index.html` by the build. [esbuild](https://esbuild.github.io) is used to build it.
