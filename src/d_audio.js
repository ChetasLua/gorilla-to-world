// d_audio.js : the soundtrack hook.
//
// The soundtrack used in the private version of this film was rebuilt from measurements of the
// original video's audio, so it is not part of this public release. This stub returns 30.033 s of
// silence, so the player, the capture tools and the MP4 master all work unchanged.
//
// To add a score, replace renderScore with your own synthesis. Contract:
//   renderScore({ sr, onProgress }) -> { L, R }   two Float32Arrays of Math.round(DUR * sr) samples,
//   values in -1..1. It runs in a Web Worker in the page and in Node for the MP4 master, so use
//   plain JS only (no DOM, no Web Audio nodes). Keep it deterministic so every render matches.

const DUR = 30.033;

export function renderScore({ sr = 48000, onProgress } = {}) {
  const N = Math.round(DUR * sr);
  const L = new Float32Array(N), R = new Float32Array(N);
  if (onProgress) onProgress(1);
  return { L, R };
}
