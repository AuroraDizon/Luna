// The round clock faces. Each is an SVG drawing with three groups, .hh .mh and .sh, that app.js turns
// around the middle (200, 200) as hands. Colors come from the theme's CSS variables.

import {PLANETS, planetAngle, moonAngle, moonName} from './astro.js';
import {planetPicture, moonPicture, sunPicture, skyDial, corona, REACH} from './globe.js';
import {metal, METALS} from './metal.js';
import {CHART} from './chart.js';
import {art, rosePicture, ROSE} from './pictures.js';

export const GROUPS = ['Sky', 'Signs and symbols', 'Nature', 'Old worlds', 'Simple'];
export const FACES = [ // name, label, group
  ['constellation', 'Constellation', 0], ['planets', 'Planet hands', 0], ['solar', 'Solar system today', 0], ['live', 'Real-time sun and moon', 0], ['moon', 'Tonight’s moon', 0], ['eclipse', 'Eclipse', 0],
  ['zodiac', 'Zodiac', 1], ['planetary', 'Planetary symbols', 1], ['runes', 'Elder Futhark', 1], ['tarot', 'Tarot card', 1],
  ['roses', 'Roses', 2], ['nightroses', 'Night sky roses', 2], ['forest', 'Forest', 2],
  ['cartography', 'Cartography', 3], ['baroque', 'Baroque', 3], ['clockwork', 'Clockwork', 3], ['cathedral', 'Cathedral', 3], ['cemetery', 'Old cemetery', 3],
  ['classic', 'Classic', 4], ['roman', 'Roman', 4], ['minimal', 'Minimal', 4]
];

const rad = Math.PI / 180, N = v => +v.toFixed(2);
const at = (deg, r) => [N(200 + Math.sin(deg * rad) * r), N(200 - Math.cos(deg * rad) * r)]; // clockwise from the top
const each = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
const spoke = (deg, a, b, more = '') => { const p = at(deg, a), q = at(deg, b); return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" ${more}/>`; };
const star4 = (x, y, r) => { const k = r * .28; return `M${N(x)} ${N(y - r)}L${N(x + k)} ${N(y - k)}L${N(x + r)} ${N(y)}L${N(x + k)} ${N(y + k)}L${N(x)} ${N(y + r)}L${N(x - k)} ${N(y + k)}L${N(x - r)} ${N(y)}L${N(x - k)} ${N(y - k)}Z`; };
const mark = (i, d, fill = 'var(--ink)') => `<path class="mark" data-i="${i}" d="${d}" fill="${fill}"/>`;
const starMark = (i, r, big, small) => { const p = at(i * 30, r); return mark(i, star4(p[0], p[1], i % 3 ? small : big)); };
const number = (i, r, size, text, more = '') => { const p = at(i * 30, r); return `<text class="mark num" data-i="${i}" x="${p[0]}" y="${p[1]}" font-size="${size}" ${more}>${text}</text>`; };
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const dial = id => `<circle cx="200" cy="200" r="192" fill="url(#${id}dial)" stroke="var(--ink)" stroke-opacity=".35"/>
  <circle cx="200" cy="200" r="196" fill="none" stroke="var(--acc)" stroke-opacity=".25" stroke-width=".6"/>`;
const ticks = (a, b, op = .4) => `<g stroke="var(--ink)" stroke-opacity="${op}" stroke-width=".8">${each(60, i => i % 5 ? spoke(i * 6, a, b) : '')}</g>`;
// How far the hour and minute hands reach on each face, for hands forged from metal (see metal.js). The planet hands stay planets.
const TIPS = {live: [106, 44], moon: [106, 44], solar: [108, 46], eclipse: [146, 114], constellation: [106, 58], classic: [106, 48], roman: [104, 46], minimal: [112, 46], cartography: [88, 62], tarot: [140, 98], clockwork: [122, 48], cathedral: [132, 78], baroque: [142, 106], cemetery: [128, 72], forest: [128, 84], zodiac: [142, 100], planetary: [142, 100], runes: [142, 100], roses: [142, 100], nightroses: [142, 100]};
let forge = null; // while a face is drawn: {id, tips, kind}
export const forged = k => !!TIPS[k];
function blade(id, w, tip, tail) {
  const len = 200 - tip, wide = N(200 - len * .34), half = s => `M200 ${200 + tail}C${200 + s * w * .5} ${200 + tail * .8} ${200 + s * w * .62} ${200 + tail * .3} ${200 + s * w * .55} 200C${200 + s * w * .5} ${N(200 - len * .12)} ${200 + s * w} ${N(200 - len * .2)} ${200 + s * w} ${wide}C${200 + s * w} ${N(200 - len * .55)} ${200 + s * w * .5} ${N(200 - len * .8)} 200 ${tip}`;
  const all = `${half(-1)}Z${half(1)}Z`;
  return `<path d="${all}" fill="#000" opacity=".5" transform="translate(1.8 2.6)"/><path d="${all}" fill="url(#${id}metal)" stroke="#07080c" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke"/>
    <path class="glint" d="${half(-1)}Z" fill="#fff" opacity=".16"/><path class="gloom" d="${half(1)}Z" fill="#05060a" opacity=".34"/>
    <path d="M200 ${200 + tail}V${tip}" stroke="#fff" stroke-opacity=".42" stroke-width=".5"/><path d="${all}" fill="none" stroke="#f6f8fc" stroke-opacity=".5" stroke-width=".45"/>`;
}
function hands(h, m, s) {
  if (forge) { const [a, b] = forge.tips, w = len => Math.min(9, 3.6 + len * .052); h = blade(forge.id, N(w(200 - a) + .9), a, 20); m = blade(forge.id, N(w(200 - b) * .84), b, 24); }
  return `<g class="hh">${h}</g><g class="mh">${m}</g><g class="sh">${s}</g>`;
}
const hub = `<circle cx="200" cy="200" r="4.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.4"/>`;
const second = (gl, tip = 40) => `<line x1="200" y1="228" x2="200" y2="${tip + 10}" stroke="var(--acc)" stroke-width="1.4" ${gl}/><path d="${star4(200, tip + 6, 6)}" fill="var(--acc)" ${gl}/>`;

function constellation(id, gl) {
  const pts = [...Array(12)].map((_, i) => at(i * 30, 158 + (i % 3 ? (i % 2 ? 3 : -3) : 0)));
  const join = (a, b, more = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${more}/>`;
  const lines = each(12, i => join(pts[i], pts[(i + 1) % 12])) + [0, 3, 6, 9].map(i => join(pts[i], pts[(i + 4) % 12], 'opacity=".35"')).join('');
  const arcs = [[120, .35, 1.2], [96, 2.2, 3.1], [132, 3.7, 4.4], [108, 4.9, 5.9]].map(([r, a, b]) => {
    const p = [N(200 + Math.cos(a) * r), N(200 + Math.sin(a) * r)], q = [N(200 + Math.cos(b) * r), N(200 + Math.sin(b) * r)];
    return `<path d="M${p}A${r} ${r} 0 0 1 ${q}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.2" fill="var(--acc)"/>`; }).join('');
  return `${dial(id)}${ticks(184, 189)}
    <g stroke="var(--acc)" stroke-opacity=".28" stroke-width=".8" fill="none">${lines}</g>
    <g stroke="var(--acc)" stroke-opacity=".45" stroke-width="1.2" fill="none" ${gl}>${arcs}</g>
    ${pts.map((p, i) => mark(i, star4(p[0], p[1], i % 3 ? 6 : 11))).join('')}
    ${hands(`<path d="M200 214L194 200L200 106L206 200Z" fill="var(--ink)"/><line x1="200.01" y1="196" x2="200" y2="118" stroke="var(--acc)" stroke-width="1.6" ${gl}/>`,
      `<path d="M200 220L196 200L200 58L204 200Z" fill="var(--ink)"/><line x1="200.01" y1="194" x2="200" y2="72" stroke="var(--acc)" stroke-width="1.2" ${gl}/>`,
      `<line x1="200.01" y1="226" x2="200" y2="52" stroke="var(--acc)" stroke-width="1.4" ${gl}/><path d="${star4(200, 46, 7)}" fill="var(--acc)" ${gl}/>`)}
    <g stroke="var(--acc)" stroke-width="1.6" stroke-linecap="round" ${gl}>${[0, 60, 120].map(d => spoke(d, 15, -15)).join('')}</g>
    <circle cx="200" cy="200" r="4" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.2"/>`;
}

function classic(id, gl) {
  const baton = (w, tip) => `<path d="M${200 - w} 218L${200 - w * .7} ${tip + 8}L200 ${tip}L${200 + w * .7} ${tip + 8}L${200 + w} 218Z" fill="var(--ink)"/>`;
  return `${dial(id)}${ticks(180, 187, .5)}<g stroke="var(--acc)" stroke-width="2.4">${each(12, i => spoke(i * 30, 177, 187))}</g>
    ${each(12, i => number(i, 152, 34, i || 12))}
    ${hands(baton(5, 106), baton(3.6, 48), second(gl, 28))}${hub}`;
}

function roman(id, gl) {
  // slender hands with an open circle near the tip, as on old pocket watches
  const old = (tip, r, w) => { const y = tip + 32; return `<path d="M${200 - w} 220L${200 - w * .6} ${y + r}L${200 + w * .6} ${y + r}L${200 + w} 220Z" fill="var(--ink)"/>
    <circle cx="200" cy="${y}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="2.6"/><path d="M${200 - 2.6} ${y - r}L200 ${tip}L${200 + 2.6} ${y - r}Z" fill="var(--ink)"/>`; };
  return `${dial(id)}<g fill="none" stroke="var(--ink)" stroke-opacity=".55" stroke-width=".9"><circle cx="200" cy="200" r="186"/><circle cx="200" cy="200" r="178"/><circle cx="200" cy="200" r="126" stroke-opacity=".25"/></g>
    ${ticks(178, 186, .7)}<g stroke="var(--acc)" stroke-width="2.6">${each(12, i => spoke(i * 30, 178, 186))}</g>
    ${each(12, i => number(i, 152, 30, ROMAN[i], `transform="rotate(${i * 30} ${at(i * 30, 152)})"`))}
    <path d="${star4(200, 200, 60)}" fill="var(--acc)" opacity=".09"/><path d="${star4(200, 200, 60)}" fill="var(--acc)" opacity=".06" transform="rotate(45 200 200)"/>
    ${hands(old(104, 8, 3.4), old(46, 6, 2.6), second(gl, 26))}${hub}`;
}

function minimal(id, gl) {
  return `<g stroke="var(--ink)" stroke-linecap="round">${each(12, i => { const p = at(i * 30, 178), q = at(i * 30, i % 3 ? 184 : 160);
      return `<path class="mark line" data-i="${i}" d="M${p}L${q}" stroke-width="${i % 3 ? 1.4 : 2.6}" stroke-opacity="${i % 3 ? .5 : .95}"/>`; })}</g>
    <g stroke-linecap="round">${hands('<line x1="200.01" y1="200" x2="200" y2="112" stroke="var(--ink)" stroke-width="5"/>',
      '<line x1="200.01" y1="200" x2="200" y2="46" stroke="var(--ink)" stroke-width="3"/>',
      `<line x1="200.01" y1="222" x2="200" y2="34" stroke="var(--acc)" stroke-width="1.4" ${gl}/>`)}</g><circle cx="200" cy="200" r="5" fill="var(--acc)"/>`;
}

// ---- faces with a window onto the night sky. They look the same on a light background.

const window_ = small => `<image class="sky" href="${skyDial(small)}" x="4" y="4" width="392" height="392"/>`;
const fine = (a = 180, b = 187) => `<g stroke="var(--ink)" stroke-linecap="round">${each(60, i => i % 5 ? spoke(i * 6, b - 3, b, 'stroke-width=".7" stroke-opacity=".45"') : '')}
  ${each(12, i => { const p = at(i * 30, i % 3 ? a : a - 6), q = at(i * 30, b); return `<path class="mark line" data-i="${i}" d="M${p}L${q}" stroke-width="${i % 3 ? 1.6 : 2.4}"/>`; })}</g>`;
const pic = (url, x, y, r, more = '') => url ? `<image href="${url}" x="${N(x - r)}" y="${N(y - r)}" width="${N(2 * r)}" height="${N(2 * r)}" ${more}/>` : '';
const edge = 'stroke="#04050a" stroke-opacity=".8" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke"'; // keeps a hand clear of what's behind it
// a hand like polished metal: one half catches the light
const steel = (w, tip, tail = 20) => `<path d="M200 ${200 + tail}L${200 - w} 200L200 ${tip}L${200 + w} 200Z" fill="var(--ink)" ${edge}/><path d="M200 ${200 + tail}L${200 + w} 200L200 ${tip}Z" fill="#000" opacity=".38"/>`;
const needle = (gl, tip = 26) => `<line x1="200.01" y1="230" x2="200" y2="${tip}" stroke="#04050a" stroke-opacity=".55" stroke-width="3.4" stroke-linecap="round"/><line x1="200.01" y1="230" x2="200" y2="${tip}" stroke="var(--acc)" stroke-width="1.5" stroke-linecap="round" ${gl}/>`;
const cap = `<circle class="hub" cx="200" cy="200" r="5" fill="var(--ink)" ${edge}/><circle cx="200" cy="200" r="2" fill="#0a0b12"/>`;

function moon(id, gl, now, small) {
  const a = moonAngle(now), name = moonName(a), full = (1 - Math.cos(a * rad)) / 2;
  return `${window_(small)}<circle cx="200" cy="200" r="140" fill="#cfd8ea" opacity="${N(.04 + .20 * full)}" filter="url(#${id}far)"/>
    ${pic(moonPicture(a, small ? 110 : 760), 200, 200, 138)}<circle cx="200" cy="200" r="138" fill="transparent"><title>${name}</title></circle>${fine()}
    <defs><path id="${id}arc" d="M46 200A154 154 0 0 0 354 200"/></defs>${small ? '' : `<text class="cap" font-size="11"><textPath href="#${id}arc" startOffset="50%">${name}</textPath></text>`}
    ${hands(steel(6, 106), steel(4.4, 44), needle(gl))}${cap}`;
}

// The Sun by day and the Moon by night. live.js draws them on a canvas behind the marks and hands; without a
// graphics card for that, and in the settings, a still picture does.
function live(id, gl, now, small, {orb} = {}) {
  const L = orb || {}, ring_ = !small && L.nums && L.nums !== 'none', R = small ? 160 : L.r || 138, tint = (c, k) => `<filter id="${id}${k}" color-interpolation-filters="sRGB"><feColorMatrix values="${[1, 3, 5].map((i, n) => [0, 1, 2].map(j => j === n ? parseInt(c.slice(i, i + 2), 16) / 255 : 0).join(' ') + ' 0 0').join(' ')} 0 0 0 1 0"/></filter>`;
  let back = '';
  if (small) back = `<clipPath id="${id}l"><path d="M200 0H0V400H200Z"/></clipPath><clipPath id="${id}r"><path d="M200 0H400V400H200Z"/></clipPath><circle cx="200" cy="200" r="168" fill="#ff9a35" opacity=".5" filter="url(#${id}far)" clip-path="url(#${id}l)"/>${pic(sunPicture(110), 200, 200, 160, `clip-path="url(#${id}l)"`)}${pic(moonPicture(150, 110), 200, 200, 160, `clip-path="url(#${id}r)"`)}`;
  else if (L.still) back = L.what === 'sun' ? sun(id, R, false) : `<defs>${tint(L.shade || '#ffffff', 'tint')}</defs>${L.glow && L.there ? `<circle cx="200" cy="200" r="${R + 2}" fill="${L.shade}" opacity="${N(L.there * (.06 + .2 * (1 - Math.cos(moonAngle(now) * rad)) / 2))}" filter="url(#${id}far)"/>` : ''}<circle cx="200" cy="200" r="${R - .5}" fill="none" stroke="#ccdbf2" stroke-opacity="${N(.5 * (1 - L.there))}"/>${pic(moonPicture(moonAngle(now), 760), 200, 200, R, `opacity="${N(.14 + .86 * L.there)}" filter="url(#${id}tint)"${L.south ? ' transform="rotate(180 200 200)"' : ''}`)}`;
  return `${back}${small ? '' : `<circle cx="200" cy="200" r="${R}" fill="transparent"><title>${L.name || ''}</title></circle><defs><path id="${id}arc" d="${ring_ ? 'M2 200A198 198 0 0 0 398 200' : 'M40 200A160 160 0 0 0 360 200'}"/></defs>
    <g class="dialmarks">${ring_ ? `${fine(180, 184).replace(/<path class="mark line".*?\/>/g, '')}<g stroke="var(--acc)" stroke-width="1.8">${each(12, i => spoke(i * 30, 178, 184))}</g>${each(12, i => number(i, 156, L.nums === 'roman' ? 24 : 27, L.nums === 'roman' ? ROMAN[i] : i || 12, L.nums === 'roman' ? `transform="rotate(${i * 30} ${at(i * 30, 156)})"` : ''))}` : fine()}</g><text class="cap" font-size="11"><textPath href="#${id}arc" startOffset="50%">${L.words || ''}</textPath></text>`}
    <g class="pointers">${hands(steel(6, 106), steel(4.4, 44), needle(gl))}${cap}</g>`;
}

const sun = (id, r, small) => `<circle cx="200" cy="200" r="${r * 2.4}" fill="#ff9a35" opacity=".34" filter="url(#${id}far)"/><circle cx="200" cy="200" r="${r * 1.25}" fill="#ffc56b" opacity=".75" filter="url(#${id}near)"/>${pic(sunPicture(small ? 40 : 200), 200, 200, r)}`;
const orbits = list => `<g fill="none" stroke="var(--ink)" stroke-opacity=".17" stroke-width=".7">${list.map(r => `<circle cx="200" cy="200" r="${r}"/>`).join('')}</g>`;
const beam = (from, to, w) => `<line x1="200.01" y1="${200 - from}" x2="200" y2="${200 - to}" stroke="var(--ink)" stroke-opacity=".42" stroke-width="${w}"/>`;
// a globe carried by a hand. setHands keeps it upright and lit from the middle as the hand goes round.
const carried = (i, y, r, small) => `<g class="up" data-body="${i}" data-y="${y}" data-size="${small ? 40 : Math.round(r * 5.2)}"><image x="${200 - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/></g>`;

// Planets as hands: Jupiter shows the hour, Earth the minutes, and a comet the seconds.
function planets(id, gl, now, small) {
  const R = 146, tail = (long, w, op, color, blur) => `<g fill="none" stroke="${color}" filter="url(#${id}${blur})">${each(18, i => { const p = at(-long * i / 18, R), q = at(-long * (i + 1.1) / 18, R); return `<path d="M${p}A${R} ${R} 0 0 0 ${q}" stroke-width="${N(w * (.5 + i / 18))}" stroke-opacity="${N(op * (1 - i / 18) ** 1.8)}"/>`; })}</g>`;
  const comet = `${tail(44, 5, .5, '#cfe3ff', 'soft')}${tail(30, 1.8, .8, '#f4f8ff', 'soft')}<circle cx="200" cy="${200 - R}" r="6" fill="#bcd9ff" opacity=".55" filter="url(#${id}soft)"/><circle cx="200" cy="${200 - R}" r="1.9" fill="#fff"/>`;
  return `${window_(small)}${orbits([76, 116, R])}${fine()}${each(12, i => number(i, 165, i % 3 ? 14 : 20, i || 12, i % 3 ? 'opacity=".8"' : ''))}
    ${sun(id, 25, small)}
    ${hands(`${beam(28, 154, 1.8)}${carried(4, 124, 23, small)}`, `${beam(28, 154, .9)}${carried(2, 84, 15.5, small)}`, comet)}`;
}

// The solar system as it is today, seen from above its north, with a clock's hands over it.
function solar(id, gl, now, small) {
  const R = [35, 49, 66, 83, 107, 134, 154, 169], size = [4.4, 7, 7.4, 5.6, 15, 11.5, 8.6, 8.4];
  const globes = R.map((r, i) => { const a = planetAngle(i, now) * rad, x = N(200 + Math.cos(a) * r), y = N(200 - Math.sin(a) * r), s = size[i] * (small ? 1.25 : 1), big = s * REACH[i];
    return `<g>${pic(planetPicture(i, small ? 40 : Math.round(big * 6), 200 - x, 200 - y, i === 4 ? 190 : 100), x, y, big)}<circle cx="${x}" cy="${y}" r="13" fill="transparent"><title>${PLANETS[i]}</title></circle></g>`; }).join('');
  return `${window_(small)}${orbits(R)}${fine(181)}${sun(id, 17, small)}${globes}
    ${hands(steel(3.6, 108, 0), steel(2.6, 46, 0), needle(gl).replaceAll('y1="230"', 'y1="200"'))}${pic(sunPicture(small ? 40 : 200), 200, 200, 17)}`;
}

function eclipse(id, gl, now, small) {
  const hand = (w, tip) => `<path d="M200 214L${200 - w} 200L200 ${tip}L${200 + w} 200Z" fill="var(--ink)"/><path d="M200 214L${200 + w} 200L200 ${tip}Z" fill="#000" opacity=".3"/>`;
  return `${window_(small)}<circle cx="200" cy="200" r="104" fill="var(--acc)" opacity=".30" filter="url(#${id}far)"/>${pic(corona(), 200, 200, 184)}
    ${pic(moonPicture(0, small ? 90 : 520, .105), 200, 200, 93)}${fine()}
    ${hands(hand(5, 146), hand(3.6, 114), `<circle cx="200" cy="107" r="13" fill="#fff" opacity=".8" filter="url(#${id}near)"/><circle cx="200" cy="107" r="5" fill="#fff" filter="url(#${id}soft)"/><circle cx="200" cy="107" r="3" fill="#fff"/>`)}<circle cx="200" cy="200" r="3.2" fill="var(--acc)"/>`;
}

// ---- faces that are pictures (see pictures.js)

const whole = (url, more = '') => url ? `<image href="${url}" width="400" height="400" ${more}/>` : '';
const shadow = d => `<path d="${d}" fill="#000" opacity=".34" transform="translate(1.6 2.4)"/>`; // a hand hangs a little above its dial
// a hand cut from metal: one half in the light, the other in shade, and a pierced heart
const cut = (w, tip, tail = 24) => { const m = N(tip + (200 - tip) * .30), d = `M200 ${200 + tail}L${200 - w * .55} 200L${N(200 - w * .42)} ${m + 10}Q${200 - w} ${m + 3} ${N(200 - w * .75)} ${m - 5}L200 ${tip}L${N(200 + w * .75)} ${m - 5}Q${200 + w} ${m + 3} ${N(200 + w * .42)} ${m + 10}L${200 + w * .55} 200Z`;
  return `${shadow(d)}<path d="${d}" fill="var(--ink)" class="cut"/><path d="M200 ${200 + tail}L${200 + w * .55} 200L${N(200 + w * .42)} ${m + 10}Q${200 + w} ${m + 3} ${N(200 + w * .75)} ${m - 5}L200 ${tip}Z" fill="#000" opacity=".30"/>`; };
const thin = (tip, gl) => `<line x1="201" y1="228" x2="201" y2="${tip + 2}" stroke="#000" stroke-opacity=".3" stroke-width="1.8"/><line x1="200.01" y1="226" x2="200" y2="${tip}" stroke="var(--acc)" stroke-width="1.3" stroke-linecap="round" ${gl}/>`;
const pin = `<circle cx="200.8" cy="201.4" r="6.2" fill="#000" opacity=".35"/><circle class="hub" cx="200" cy="200" r="5.6" fill="var(--ink)" stroke="#000" stroke-opacity=".5" stroke-width=".8"/><circle cx="199" cy="198.8" r="2.4" fill="#fff" opacity=".35"/>`;
const figures = (r, size, more = '') => each(12, i => number(i, r, i % 3 ? size * .86 : size, i || 12, more));
const inner = (gl, h = 142, m = 100) => `${hands(cut(6.4, h), cut(5, m), thin(m - 2, gl))}<g class="pin">${pin}</g>`;

const ring = name => (id, gl, now, small) => `${whole(art(name, small))}${small ? '' : figures(82, 25)}${inner(gl)}`;
const bower = id => `<radialGradient id="${id}bower"><stop offset="0" stop-color="var(--bg2)" stop-opacity=".85"/><stop offset=".82" stop-color="var(--bg)" stop-opacity=".72"/><stop offset="1" stop-color="var(--bg)" stop-opacity="0"/></radialGradient>`;
const wreath = (id, gl, small, pictures) => `<defs>${bower(id)}</defs><circle cx="200" cy="200" r="150" fill="url(#${id}bower)"/>
  <g stroke="var(--ink)" stroke-opacity=".5" stroke-width=".8">${each(60, i => i % 5 ? spoke(i * 6, 99, 101.5) : '')}</g><g stroke="var(--acc)" stroke-width="1.8">${each(12, i => spoke(i * 30, 97, 102))}</g>
  ${pictures}${small ? '' : figures(82, 25)}${inner(gl)}`;
const roses = (id, gl, now, small, o) => wreath(id, gl, small, whole(art('leaves', small)) + whole(rosePicture(o.rose || ROSE, small, o.ready)));
const nightroses = (id, gl, now, small) => wreath(id, gl, small, whole(art('nightroses', small)));

// ---- a sea chart, in the ink of the sky in use

const point = (deg, r, w, back = 45) => { const t = at(deg, r), a = at(deg - back, w), b = at(deg + back, w); return `<path d="M200 200L${a}L${t}Z" fill="var(--ink)" stroke="var(--ink)"/><path d="M200 200L${b}L${t}Z" fill="var(--bg2)" stroke="var(--ink)"/>`; }; // half of each point is inked
const SHIP = `<g fill="color-mix(in srgb,var(--bg2) 92%,var(--ink))" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-9 -15V4M1 -20V4M10 -13V3M10 2L20 -5" fill="none" stroke-width="1"/>
  <path d="M-14 -2C-11 -1 -7 -1 -4 -2C-3 -5 -3 -8 -5 -11C-8 -10 -11 -10 -13 -11C-12 -8 -12 -5 -14 -2Z"/><path d="M-5 0C-1 1 4 1 8 0C10 -4 9 -8 7 -11C3 -10 -1 -10 -4 -11C-3 -7 -3 -4 -5 0Z"/><path d="M-3 -12C0 -11 3 -11 6 -12C7 -14 6 -16 5 -18C3 -17 0 -17 -2 -18C-1 -16 -2 -14 -3 -12Z"/>
  <path d="M7 1C10 2 13 1 15 0C16 -3 16 -6 14 -9C12 -8 9 -8 7 -9C8 -6 8 -3 7 1Z"/>
  <path d="M-3 -10.500C-1 -7 -1 -3 -3 .3M3 -10.300C5 -7 5 -3 4 .6M-9 -10.300C-8 -7 -8 -5 -9 -1.400M11 -8.200C12 -6 12 -3 11 1.200" fill="none" stroke-width=".4" opacity=".7"/>
  <path d="M-9 -15C-12 -17 -14 -14 -17 -16C-15 -13 -12 -13 -9 -13ZM1 -20C-2 -22.500 -5 -19 -9 -21C-6 -17.500 -2 -18 1 -18ZM10 -13C8 -15 6 -12.500 3 -14C5 -11.500 8 -11 10 -11.400Z" fill="var(--acc)" stroke-width=".4"/>
  <path d="M-17 -3L-16 8C-14 12 -10 13 -6 13H7C12 12 15 8 17 2L12 3L10 5C4 6 -4 6 -9 4L-11 -1Z"/><path d="M-16.500 2C-13 4 -10 6 -6 7C0 8 7 8 14 5.500M-16 6C-10 9.500 0 11 12 9" fill="none" stroke-width=".5"/><path d="M-6 9.100V10M-2 9.500V10.400M2 9.600V10.500M6 9.400V10.300" fill="none" stroke-width="1.200"/></g>
  <path d="M-25 13C-22 10.500 -20 15 -16.500 13S-11 15.500 -7 13.500S0 15.500 4 13.500S11 15.500 15 13S21 15 24 12.500M-18 17C-15 15.500 -13 18.500 -9 17S-3 18.500 1 17S8 18.500 12 16.500" fill="none" stroke-width=".6"/>`;
const SERPENT = `<g fill="color-mix(in srgb,var(--bg2) 88%,var(--ink))" stroke-linejoin="round" stroke-linecap="round">
  <path d="M20 9C19 3 22 -1 26 -4C25 -7 27 -10 31 -11C30 -8 31 -6 33 -4C30 -3 28 -3 27 -2C25 2 25 6 26 9Z"/>
  <path d="M5 9C5 -1 9 -6 13 -6S20 0 20 9H15.500C15.500 3 15 -.5 12.800 -.5S9.800 4 9.800 9Z"/><path d="M-13 9C-13 -5 -8 -11 -3 -11S6 -4 6 9H.500C.500 0 -.5 -5 -3.400 -5S-7.500 1 -7.500 9Z"/>
  <path d="M-24 9C-26 1 -24 -4 -21 -8C-19 -11 -20 -13 -23 -13C-25 -12.500 -27 -11 -30 -11.500C-32 -12 -32.500 -13.500 -31 -14C-29 -14 -27.500 -14.500 -27 -15.500C-29 -15.300 -31 -15.800 -32 -17C-30 -18 -28 -18 -26.500 -19.500C-25.500 -21 -23 -21.500 -21 -20.500L-20.500 -23L-18.500 -20C-16 -18.500 -14 -16 -14.200 -12C-14.500 -7 -18 -4 -18 1C-18 4 -17.500 7 -17 9Z"/>
  <circle cx="-23.200" cy="-18.200" r=".8" fill="var(--ink)" stroke="none"/><path d="M-32 -11.700C-34 -11 -34.500 -9.500 -36 -9.800M-34 -11C-34.600 -11.800 -35.500 -12 -36.300 -11.600" fill="none" stroke="var(--acc)" stroke-width=".7"/>
  <path d="M-16 -17L-13.500 -18.500L-14.500 -15.200L-12 -15L-14.200 -12.200M-14.500 -9L-12.800 -8.300L-16 -5.500M-9.500 -8L-10.500 -11L-7 -10M-5 -11L-4.500 -13.800L-2 -11M1 -10L3 -12L3.500 -8M10 -5L10.500 -7.800L13 -6M16 -5L18 -6.500L18 -2.500" stroke-width=".6"/>
  <path d="M-21 -6C-20 -5 -18.500 -5 -17.500 -5M-22.600 -2.500C-21 -1.500 -19.500 -1.500 -18.200 -1.800M-23.300 1.500C-21.500 2.500 -19.500 2.500 -18 2M-23 5.500C-21 6.300 -19 6.300 -17.700 6M-11.800 -1C-10 -1 -8.500 -.5 -7.400 0M-12.700 4C-11 4 -9 4.500 -7.500 5M-8.600 -7C-7.500 -6.500 -7 -5.500 -6.500 -4M-3 -11C-2.700 -9 -3 -7 -3.300 -5M2.200 -7.500C1.500 -6 .5 -5 -.8 -4M5 -1C3.500 -.8 1.500 0 .3 .5M5.900 4.500C4 4.500 2 5 .5 5.500M7 0C8.500 .3 9.500 1 10.200 1.600M13 -6C13 -4 12.800 -2 12.700 -.5M18.500 0C17.500 .3 16 1 15.200 1.600" fill="none" stroke-width=".5" opacity=".8"/></g>
  <path d="M-29 9C-27 7.500 -25 10.500 -21.500 9S-16 10.500 -13 9S-7 10.500 -4 9S3 10.500 6 9S12 10.500 15 9S21 10.500 24 9S29 10 31 8.500M-22 12.500C-20 11.300 -17 13.700 -14 12.500S-8 13.700 -5 12.500S3 13.700 7 12.300S14 13.500 18 12.200" fill="none" stroke-width=".6"/>`;
function cartography(id, gl, now, small) {
  const winds = Array.from({length: 16}, (_, i) => at(i * 22.5, 139)), line = (a, b, more) => `<path d="M${a}L${b}" ${more}/>`;
  const rhumbs = winds.map((p, i) => line([200, 200], p, i % 4 ? '' : 'stroke="var(--acc)"') + (small || i % 2 ? '' : [5, 6, 7].map(k => line(p, winds[(i + k) % 16], i % 4 ? '' : 'stroke="var(--acc)"')).join(''))).join('');
  const scale = each(72, i => i % 2 ? '' : `<path d="M${at(i * 5, 184)}A184 184 0 0 1 ${at(i * 5 + 5, 184)}L${at(i * 5 + 5, 188.5)}A188.500 188.500 0 0 0 ${at(i * 5, 188.5)}Z"/>`);
  return `<defs><clipPath id="${id}sea"><circle cx="200" cy="200" r="139"/></clipPath><radialGradient id="${id}wash"><stop offset=".55" stop-color="var(--bg2)" stop-opacity=".78"/><stop offset="1" stop-color="var(--bg)" stop-opacity=".62"/></radialGradient></defs>
    <circle cx="200" cy="200" r="194" fill="url(#${id}wash)" stroke="var(--ink)" stroke-width="1.4"/>
    <g fill="none" stroke="var(--ink)"><circle cx="200" cy="200" r="190.500" stroke-width=".5"/><circle cx="200" cy="200" r="188.500" stroke-width=".7"/><circle cx="200" cy="200" r="184" stroke-width=".7"/><circle cx="200" cy="200" r="141.500" stroke-width="1.300"/><circle cx="200" cy="200" r="139" stroke-width=".5"/></g>
    <g fill="var(--ink)">${scale}</g>${small ? '' : `<g stroke="var(--ink)" stroke-width=".45">${each(360, i => i % 5 ? spoke(i, 181.8, 184) : spoke(i, i % 10 ? 180.5 : 179, 184))}</g>
    <g class="cap" font-size="6">${each(12, i => { const p = at(i * 30 + 15, 173); return `<text x="${p[0]}" y="${p[1]}" transform="rotate(${i * 30 + 15} ${p})">${i * 30 + 15}°</text>`; })}</g>`}
    <g clip-path="url(#${id}sea)"><path d="${CHART.land}" fill="color-mix(in srgb,var(--acc) 40%,var(--acc2))" opacity=".20"/><g fill="none" stroke="var(--ink)" stroke-width=".45" opacity=".38">${rhumbs}</g>
      <g fill="none" stroke="var(--ink)" stroke-linejoin="round" stroke-linecap="round">${small ? '' : `<path d="${CHART.water[0]}" stroke-width=".5" opacity=".6"/><path d="${CHART.water[1]}" stroke-width=".4" opacity=".42"/><path d="${CHART.water[2]}" stroke-width=".35" opacity=".28"/><path d="${CHART.rivers}" stroke-width=".7" opacity=".8"/>`}
      <path d="${CHART.coast}" stroke-width="${small ? 1.8 : 1.15}"/><path d="${CHART.hills}" stroke-width="${small ? 1.2 : .7}" fill="var(--bg2)"/>${small ? '' : `<path d="${CHART.shade}" stroke-width=".4"/><path d="${CHART.trees}" stroke-width=".5" fill="color-mix(in srgb,var(--ink) 45%,transparent)"/>`}</g>
      <g stroke="var(--ink)" stroke-width=".7"><g transform="translate(161 288) scale(1.12)">${SHIP}</g><g transform="translate(287 128) scale(.86)">${SERPENT}</g></g></g>
    <g stroke-width=".6" stroke-linejoin="round"><circle cx="200" cy="200" r="33" fill="var(--bg2)" fill-opacity=".55" stroke="var(--ink)"/><circle cx="200" cy="200" r="30.500" fill="none" stroke="var(--ink)"/>
      ${each(8, i => point(i * 45 + 22.5, 34, 6, 22.5))}${each(4, i => point(i * 90 + 45, 47, 9))}${each(4, i => point(i * 90, 62, 11))}
      <path d="M200 121C197 126 196 129 197.500 133C195 129.500 190.500 130 190.500 133.500C190.500 136 193.500 137 195 135.200L196.500 138H203.500L205 135.200C206.500 137 209.500 136 209.500 133.500C209.500 130 205 129.500 202.500 133C204 129 203 126 200 121Z" fill="var(--acc)" stroke="var(--ink)" stroke-width=".5"/></g>
    ${small ? '' : each(12, i => number(i, 157, 25, i || 12))}
    ${hands(compass(9, 88, 5), compass(7, 62, 3.6), thin(50, gl))}<g class="pin">${pin}</g>`;
}
// compass needles: a long lozenge, half inked and half pale, with a ring near the tip
const compass = (w, tip, r) => `<path d="M200 232L${200 - w * .62} 200L200 ${tip + r * 4}L${200 + w * .62} 200Z" fill="#000" opacity=".25" transform="translate(1.500 2.200)"/><path d="M200 230L${200 - w * .62} 200L200 ${tip + r * 4}Z" fill="var(--ink)"/><path d="M200 230L${200 + w * .62} 200L200 ${tip + r * 4}Z" fill="color-mix(in srgb,var(--ink) 55%,var(--bg2))"/><path d="M200 230L${200 - w * .62} 200L200 ${tip + r * 4}L${200 + w * .62} 200Z" fill="none" stroke="var(--ink)" stroke-width=".8"/>
  <circle cx="200" cy="${tip + r * 3.4}" r="${r}" fill="none" stroke="var(--ink)" stroke-width="1.800"/><path d="M200 ${tip - 4}L${200 - r * .8} ${tip + r * 2.2}Q200 ${tip + r * 1.5} ${200 + r * .8} ${tip + r * 2.2}Z" fill="var(--ink)"/>`;

// scenes seen through a frame
const scene = (name, r, fig, h, m) => (id, gl, now, small) => `${whole(art(name, small))}${small ? '' : figures(r, fig)}${inner(gl, h, m)}`;

// The Moon, the eighteenth card. It stands taller than the other faces (see BOX).
function tarot(id, gl, now, small) {
  const ray = i => { if (!i) return ''; // leaves room for the card's number
    const a = i * 11.25, p = at(a - (i % 2 ? 1.2 : 2.4), 131), q = at(a + (i % 2 ? 1.2 : 2.4), 131), t = at(a, i % 2 ? 142 : i % 4 ? 149 : 156); return `M${p}L${t}L${q}Z`; };
  const drops = [[150, 352, 5], [176, 372, 6], [200, 360, 7], [224, 372, 6], [250, 352, 5], [188, 398, 4.5], [212, 398, 4.5]].map(([x, y, r]) => `M${x} ${N(y - r * 1.9)}C${N(x + r * .25)} ${N(y - r * .8)} ${N(x + r * .7)} ${N(y - r * .3)} ${N(x + r * .7)} ${N(y + r * .2)}A${N(r * .7)} ${N(r * .7)} 0 0 1 ${N(x - r * .7)} ${N(y + r * .2)}C${N(x - r * .7)} ${N(y - r * .3)} ${N(x - r * .25)} ${N(y - r * .8)} ${x} ${N(y - r * 1.9)}Z`).join('');
  return `<defs><linearGradient id="${id}gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe6ae"/><stop offset=".35" stop-color="#d9a94e"/><stop offset=".55" stop-color="#8f6120"/><stop offset=".75" stop-color="#e6bd68"/><stop offset="1" stop-color="#7a4f18"/></linearGradient></defs>
    <image href="${art('tarot', small)}" x="0" y="36" width="400" height="640"/>
    <g fill="url(#${id}gold)" stroke="#2a1a08" stroke-width=".4"><path d="${each(32, ray)}"/><path d="${drops}"/></g>
    <circle cx="200" cy="200" r="130" fill="#0a1026" fill-opacity=".9"/>${pic(moonPicture(180, small ? 110 : 760), 200, 200, 91)}
    <g fill="none" stroke="url(#${id}gold)"><circle cx="200" cy="200" r="130" stroke-width="3"/><circle cx="200" cy="200" r="93" stroke-width="2"/><circle cx="200" cy="200" r="125.500" stroke-width=".6"/></g>
    <g stroke="#d9a94e" stroke-width=".8">${each(60, i => i % 5 ? spoke(i * 6, 121.5, 125) : spoke(i * 6, 119.5, 125.5, 'stroke-width="1.800"'))}</g>
    ${small ? '' : figures(107, 22)}${inner(gl, 140, 98)}`;
}
// ---- a pocket watch with its works showing. The wheels are geared like a real one: the center wheel carries the
// minute hand and drives the third wheel, that one the fourth (once a minute) and that one the escape wheel, which
// the balance lets go by four times a second. Places and sizes are parts of 196, the size of the dial.
const WORKS = {barrel: [-.2227, .2227, .30, .275], center: [0, 0, .32, .295], third: [.2585, .2169, .29, .265], fourth: [.3605, -.0715, .24, .215], escape: [.2405, -.2880, .13, .085], balance: [-.130, -.345, .25, .222]};
const GEARS = [['center', 80, 'third', 10], ['third', 75, 'fourth', 10], ['fourth', 80, 'escape', 10], ['center', 12, 'barrel', 96]]; // teeth of the one that drives, and of the one that's driven
function clockwork(id, gl, now, small) {
  const track = each(60, i => `<circle cx="${at(i * 6, 163)[0]}" cy="${at(i * 6, 163)[1]}" r="${i % 5 ? .8 : 1.7}"/>`);
  const works = Object.entries(WORKS).map(([k, [x, y, r, rim]]) => { const X = N(200 + x * 196), Y = N(200 - y * 196), R = r * 196;
    return `<g fill="none" stroke="#000"><circle cx="${X + 2}" cy="${Y + 3.4}" r="${N(rim * 196)}" stroke-width="11" opacity=".16"/><circle cx="${X + 1.6}" cy="${Y + 2.6}" r="${N(rim * 196)}" stroke-width="7" opacity=".26"/></g><image data-gear="${k}" data-x="${X}" data-y="${Y}" href="faces/clock/${k}.webp" x="${N(X - R)}" y="${N(Y - R)}" width="${N(2 * R)}" height="${N(2 * R)}"/>`; }).join('');
  if (small) return `<image href="${art('clockwork', true)}" x="0" y="-62" width="400" height="462"/>${inner(gl, 128, 76)}`;
  return `<image href="faces/clock/plate.webp" width="400" height="400"/><g class="works">${works}</g><image href="faces/clock/bridges.webp" width="400" height="400"/>
    <image href="faces/clock/case.webp" x="0" y="-62" width="400" height="462"/><g fill="#1d1a18">${track}</g>
    ${each(12, i => number(i, 145.5, 25, ROMAN[i], `transform="rotate(${i * 30} ${at(i * 30, 145.5)})"`))}${inner(gl, 122, 48)}`;
}
/** Turns the wheels to where they'd be at this minute and second. */
function turnWorks(g, m, still) {
  if (still && g.dataset.set) return; g.dataset.set = 1;
  const beats = m * 240, n = Math.floor(beats), sec = still ? n / 4 : (n + Math.min(1, (beats - n) / .35)) / 4, turn = {center: -sec / 10}; // turned the way of mathematics, against the clock
  for (const [a, na, b, nb] of GEARS) { const [ax, ay] = WORKS[a], [bx, by] = WORKS[b], way = Math.atan2(by - ay, bx - ax) / rad; turn[b] = way + 180 - 180 / nb + (way - turn[a]) * na / nb; }
  turn.balance = still ? 30 : 205 * Math.sin(Math.PI * beats);
  for (const i of g.querySelectorAll('[data-gear]')) i.setAttribute('transform', `rotate(${(-turn[i.dataset.gear] % 360).toFixed(2)} ${i.dataset.x} ${i.dataset.y})`);
}
const BOX = {tarot: '0 36 400 640', clockwork: '0 -62 400 462'};
/** How far down the middle of the dial is, as a part of the whole. */
export const middle = k => { const b = BOX[k]?.split(' '); return b ? (200 - b[1]) / b[3] : .5; };

const DRAW = {clockwork, cathedral: scene('cathedral', 143, 23, 132, 78), baroque: scene('baroque', 107.5, 17, 142, 106), cemetery: scene('cemetery', 159, 25, 128, 72), forest: scene('forest', 122, 25, 128, 84), tarot, cartography, zodiac: ring('zodiac'), planetary: ring('planetary'), runes: ring('runes'), roses, nightroses, constellation, planets, solar, live, moon, eclipse, classic, roman, minimal};
export const faceOf = k => DRAW[k] ? k : 'constellation';

/** The face as SVG. id keeps the names inside one drawing apart from another's; glow is 0 to 2; rose is the color of the roses, ready is called when a picture has come in, orb is what the live face shows, and metal is what the hands are forged from. */
export function drawFace(kind, {id = 'f', glow = 1, now = Date.now(), small = false, rose, ready, orb, metal: kindOfMetal} = {}) {
  const gl = glow && !small ? `filter="url(#${id}gl)"` : '';
  const box = 'x="0" y="0" width="400" height="400" filterUnits="userSpaceOnUse"';
  const k = faceOf(kind), forgedNow = !small && METALS[kindOfMetal] && TIPS[k]; forge = forgedNow ? {id, tips: TIPS[k]} : null;
  const body = DRAW[k](id, gl, now, small, {rose, ready, orb}), strip = forgedNow ? `<pattern id="${id}metal" patternUnits="userSpaceOnUse" x="180" y="0" width="40" height="240"><image href="${metal(kindOfMetal)}" width="40" height="240"/></pattern>` : ''; forge = null;
  return `<svg viewBox="${BOX[faceOf(kind)] || '0 0 400 400'}" aria-hidden="true"><defs>
    <filter id="${id}gl" ${box}><feGaussianBlur stdDeviation="${N(3 * glow) || 1}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${id}soft" ${box}><feGaussianBlur stdDeviation="1.6"/></filter><filter id="${id}far" ${box}><feGaussianBlur stdDeviation="16"/></filter><filter id="${id}near" ${box}><feGaussianBlur stdDeviation="6"/></filter>
    <radialGradient id="${id}dial"><stop offset="0" stop-color="var(--bg2)" stop-opacity=".7"/><stop offset="1" stop-color="var(--bg)" stop-opacity=".2"/></radialGradient>${strip}</defs>
    ${forgedNow ? body.replace(/(class="hub"[^>]*fill=")var\(--ink\)/, `$1url(#${id}metal)`) : body}</svg>`;
}

/** Turns the hands of a drawn face. */
export function setHands(svg, h, m, s, still = false) {
  const works = svg.querySelector('.works'); if (works) turnWorks(works, m, still);
  for (const [c, a] of [['.hh', h * 30], ['.mh', m * 6], ['.sh', s * 6]]) {
    const g = svg.querySelector(c); g.setAttribute('transform', `rotate(${a.toFixed(2)} 200 200)`);
    const glint = g.querySelector('.glint'); if (glint) { const face = Math.cos((a + 45) * rad); glint.setAttribute('opacity', (.17 + .15 * face).toFixed(2)); glint.nextElementSibling.setAttribute('opacity', (.27 + .17 * face).toFixed(2)); } // the light comes from the upper left, and plays over the metal as the hand goes round
    const b = g.querySelector('.up'); if (!b) continue;
    const d = b.dataset, i = +d.body, step = Math.round(a / 3) * 3; b.setAttribute('transform', `rotate(${(-a).toFixed(2)} 200 ${d.y})`);
    if (d.at === String(step)) continue; // a new picture only when the light has moved enough to see
    const url = planetPicture(i, +d.size, -Math.sin(step * rad), Math.cos(step * rad), i === 2 ? step : step * 2 + 200); if (url) { d.at = step; b.firstElementChild.setAttribute('href', url); }
  }
}
