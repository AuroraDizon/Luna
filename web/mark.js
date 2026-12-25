// The little pictures between the headlines: the Sun or the Moon while the real-time face shows them, and Luna's own eclipse otherwise.

import {moonPicture, sunPicture} from './globe.js';

const parts = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), n = v => +v.toFixed(3);

/** orb is what the real-time face shows, and angle how far the Moon is from new. Empty while the pictures aren't there yet. */
export function skyMark(orb, angle) {
  const sun = orb.what === 'sun', c = parts(orb.shade), map = sun ? sunPicture(64) : moonPicture(angle, 64, .16); if (!map) return ''; // more of the Moon's dark side than on the face, or a thin crescent would be lost at this size
  const table = c.map(v => `${n(v * .22)} ${n(v * .82)} ${n(v + (1 - v) * .3)}`), turn = !sun && orb.south ? ' transform="rotate(180 50 50)"' : '';
  const tint = sun ? `<feColorMatrix type="saturate" values="0"/><feComponentTransfer>${['R', 'G', 'B'].map((k, i) => `<feFunc${k} type="table" tableValues="${table[i]}"/>`).join('')}</feComponentTransfer>`
    : `<feColorMatrix values="${c.map((v, i) => [0, 1, 2].map(j => j === i ? n(v) : 0).join(' ') + ' 0 0').join(' ')} 0 0 0 1 0"/>`;
  const light = sun ? .55 : orb.glow ? .06 + .3 * (1 - Math.cos(angle * Math.PI / 180)) / 2 : 0;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><defs><filter id="t" color-interpolation-filters="sRGB">${tint}</filter><radialGradient id="g"><stop offset=".72" stop-color="${orb.shade}" stop-opacity="${n(light)}"/><stop offset="1" stop-color="${orb.shade}" stop-opacity="0"/></radialGradient></defs>
<circle cx="50" cy="50" r="50" fill="url(#g)"/><image href="${map}" x="12" y="12" width="76" height="76" filter="url(#t)"${turn}/>${sun ? '' : `<circle cx="50" cy="50" r="37.5" fill="none" stroke="${orb.shade}" stroke-opacity=".45" stroke-width="1.5"/>`}</svg>`)}`;
}
