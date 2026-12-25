// Hands forged from metal. Damascus steel is made of many layers of two steels, folded and twisted together;
// ground flat and etched, the layers show as dark and bright waves.

import {noise} from './globe.js';

export const METALS = {damascus: 'Damascus', blued: 'Blued', bronze: 'Bronze'};
const TONES = {damascus: [[52, 54, 60], [214, 219, 226]], blued: [[14, 22, 52], [128, 168, 240]], bronze: [[62, 30, 14], [244, 190, 118]]}; // the dark steel and the bright one
const made = {}, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/** A strip of the metal, 40 by 240, as a picture. */
export function metal(kind) {
  if (made[kind]) return made[kind];
  const Z = 6, w = 40 * Z, h = 240 * Z, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), px = g.createImageData(w, h), f = noise(61), [a, b] = TONES[kind];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / Z, y = j / Z, fold = x * .42 + 13 * f(x * .06 + 3, y * .034 + 8, 3) + 1.5 * f(x * .3 + 20, y * .16 + 5, 2), wave = Math.sin(fold * 6.283), thin = Math.sin(fold * 6.283 * 3 + 1);
    let k = step(-.75, .55, wave) * (.55 + .5 * f(x * .12 + 60, y * .05 + 9, 2)) + .09 * thin + .10; k += .13 * (f(x * 6 + 40, y * .9, 2) - .5) + .10 * Math.exp(-((wave + .1) ** 2) * 18); // scratches along the blade, and a bright line where the acid stopped
    const shine = .90 + .16 * Math.sin(y * .052 + x * .11 + 1.2), p = (j * w + i) * 4; for (let n = 0; n < 3; n++) px.data[p + n] = (a[n] + (b[n] - a[n]) * clamp(k)) * shine; px.data[p + 3] = 255;
  }
  g.putImageData(px, 0, 0); return made[kind] = c.toDataURL();
}
