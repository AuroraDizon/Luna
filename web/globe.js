// Real maps of the Sun, Moon and planets, wrapped round a globe and lit from one side. Everything is
// worked out a dot at a time into small pictures, which the faces then use.

const rad = Math.PI / 180, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const NAMES = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'sun', 'moon', 'rings'];
const maps = {};
export const SUN = 8, MOON = 9;

/** Reads the maps; the faces are drawn without globes until then. */
export async function loadMaps() {
  await Promise.all(NAMES.map(async n => {
    const i = new Image(); i.src = `planets/${n}.webp`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0);
    maps[n] = {w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data};
  }));
}

const out = [0, 0, 0, 0];
function look(m, u, v) { // the map's color at u (east) and v (down), both 0 to 1, blended between dots
  let x = (u - Math.floor(u)) * m.w - .5, y = v * m.h - .5; if (x < 0) x += m.w; y = y < 0 ? 0 : y > m.h - 1.001 ? m.h - 1.001 : y;
  const a = x | 0, b = y | 0, fx = x - a, fy = y - b, c = (a + 1) % m.w, r = Math.min(b + 1, m.h - 1), p = (b * m.w + a) * 4, q = (b * m.w + c) * 4, s = (r * m.w + a) * 4, t = (r * m.w + c) * 4;
  for (let k = 0; k < 4; k++) out[k] = (m.d[p + k] * (1 - fx) + m.d[q + k] * fx) * (1 - fy) + (m.d[s + k] * (1 - fx) + m.d[t + k] * fx) * fy;
  return out;
}
const shine = (m, u, v) => { look(m, u, v); return (out[0] + out[1] + out[2]) / 765; };

const made = new Map();
function picture(key, size, dot) {
  if (made.has(key)) return made.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), px = g.createImageData(size, size), o = [0, 0, 0, 0];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { o[3] = 0; dot((i + .5) / size * 2 - 1, (j + .5) / size * 2 - 1, o); if (o[3] > 0) { const p = (j * size + i) * 4; px.data[p] = o[0]; px.data[p + 1] = o[1]; px.data[p + 2] = o[2]; px.data[p + 3] = o[3] * 255; } }
  g.putImageData(px, 0, 0); if (made.size > 60) made.delete(made.keys().next().value);
  const url = c.toDataURL(); made.set(key, url); return url;
}

// tilt of each planet's pole towards us and to the side, how much its air softens the edge, and the air's color
const LOOK = [
  {lean: 4, roll: 0, gain: 1.25}, {lean: 8, roll: 3, gain: 1.05, air: [255, 226, 170], haze: .35, tint: [1.12, 1, .74]}, {lean: 20, roll: 18, gain: 1.35, air: [120, 175, 255], haze: .75},
  {lean: 15, roll: 20, gain: 1.15, air: [240, 190, 150], haze: .22}, {lean: 3, roll: 5, gain: 1.12, air: [235, 205, 170], haze: .15}, {lean: 21, roll: 14, gain: 1.12, air: [240, 220, 170], haze: .12},
  {lean: 40, roll: 70, gain: 1.1, air: [190, 240, 245], haze: .3}, {lean: 22, roll: -20, gain: 1.15, air: [110, 160, 255], haze: .4}
];
export const REACH = [1, 1, 1, 1, 1, 2.32, 1, 1]; // Saturn's picture has room for its rings

/** Planet i as a picture: lit from the direction (lx, ly) on the page, turned to longitude lon. */
export function planetPicture(i, size, lx, ly, lon = 0) {
  const m = maps[NAMES[i]]; if (!m) return '';
  const L = LOOK[i], far = Math.hypot(lx, ly) || 1, n = Math.hypot(1, .8), sx = lx / far / n, sy = ly / far / n, sz = .8 / n; // the light comes a little towards us, so most of the globe shows
  const cl = Math.cos(L.lean * rad), sl = Math.sin(L.lean * rad), cr = Math.cos(L.roll * rad), sr = Math.sin(L.roll * rad), R = REACH[i], edge = size / 2 / R, rings = i === 5 && maps.rings;
  return picture([i, size, Math.round(Math.atan2(ly, lx) / rad), Math.round(lon)].join(), size, (X, Y, o) => {
    X *= R; Y *= R;
    const d = Math.hypot(X, Y), cover = clamp((1 - d) * edge + .5), a = X * cr + Y * sr, b = -X * sr + Y * cr; // a along the equator, b down the pole
    if (cover > 0) {
      const z = Math.sqrt(Math.max(0, 1 - d * d)), up = -b * cl + z * sl, fw = z * cl + b * sl;
      look(m, Math.atan2(a, fw) / (2 * Math.PI) + .5 + lon / 360, Math.acos(Math.max(-1, Math.min(1, up))) / Math.PI);
      const s = X * sx + Y * sy + z * sz; let lit = smooth(-.12, .92, s) * L.gain + .012; if (L.haze) lit *= .86 + .14 * z;
      let shadow = 1;
      if (rings) { const h = up / Math.max(.15, Math.abs(sl)) * .55, q = Math.hypot(a, fw) + h; if (h > 0 && h < .5) { look(maps.rings, (q - .22) / 1.03, .5); if (q > .22 && q < 1.25) shadow = 1 - .35 * out[3] / 255; look(m, Math.atan2(a, fw) / (2 * Math.PI) + .5, Math.acos(Math.max(-1, Math.min(1, up))) / Math.PI); } }
      const t = L.tint || [1, 1, 1], rim = L.haze ? L.haze * (1 - z) ** 2.6 * smooth(-.25, .7, s) : 0;
      for (let k = 0; k < 3; k++) o[k] = Math.min(255, out[k] * t[k] * lit * shadow + (L.air ? L.air[k] * rim : 0));
      o[3] = cover;
    }
    if (rings) { // a flat sheet seen at the same lean: hidden behind the globe on its far side, in front of it on the near one
      const depth = b / sl, q = Math.hypot(a, depth);
      if (q > 1.241 && q < 2.274 && !(depth < 0 && cover >= 1)) {
        look(maps.rings, (q - 1.241) / 1.033, .5); let k = out[3] / 255 * 1.05, light = 1.15;
        const along = X * sx + Y * sy, across = Math.abs(X * sy - Y * sx) / Math.hypot(sx, sy); if (along < 0 && across < .96) light *= .12 + .88 * smooth(.86, .98, across); // the globe's shadow
        k = clamp(k); if (depth < 0) k *= 1 - cover;
        for (let c = 0; c < 3; c++) o[c] = o[3] ? o[c] * (1 - k) + Math.min(255, out[c] * light) * k : Math.min(255, out[c] * light); o[3] = o[3] + k * (1 - o[3]);
      }
    }
  });
}

/** The Moon as it faces us: angle is 0 when new, 180 when full. earthshine is how much of the dark side shows. */
export function moonPicture(angle, size, earthshine = .022) {
  const m = maps.moon; if (!m) return '';
  const sx = Math.sin(angle * rad), sz = -Math.cos(angle * rad), edge = size / 2, e = 1.1 / m.w;
  return picture(['m', Math.round(angle), size, earthshine].join(), size, (x, y, o) => {
    const d = Math.hypot(x, y), cover = clamp((1 - d) * edge + .5); if (cover <= 0) return;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), u = Math.atan2(x, z) / (2 * Math.PI) + .5, v = Math.acos(Math.max(-1, Math.min(1, -y))) / Math.PI;
    // slopes, from how the ground's brightness changes: they show where the sunlight is low
    const gx = shine(m, u + e, v) - shine(m, u - e, v), gy = shine(m, u, v + e) - shine(m, u, v - e);
    look(m, u, v);
    const flat = x * sx + z * sz, low = 1 - smooth(.05, .75, flat), rough = flat - gx * (1.1 * low + .35) * sx * 1.5 + (gx * -.35 + gy * -.35) * .55;
    const lit = smooth(-.03, .30, rough) * (.30 + .70 * clamp(rough) ** .62), tone = i => ((out[i] / 255) ** 1.22) * 1.62;
    for (let k = 0; k < 3; k++) o[k] = 255 * clamp(tone(k) * (lit + earthshine * [.75, .95, 1.35][k])) ** .96;
    o[3] = cover;
  });
}

/** The Sun's face, darker and redder at the edge. */
export function sunPicture(size) {
  const m = maps.sun; if (!m) return '';
  return picture('s' + size, size, (x, y, o) => {
    const d = Math.hypot(x, y), cover = clamp((1 - d) * size / 2 + .5); if (cover <= 0) return;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), t = shine(m, Math.atan2(x, z) / (2 * Math.PI) + .4, Math.acos(Math.max(-1, Math.min(1, -y))) / Math.PI), k = (.50 + .50 * z) * (.62 + .85 * t);
    o[0] = 255 * clamp(k * 1.45); o[1] = 240 * clamp(k ** 1.35 * 1.12); o[2] = 170 * clamp(k ** 2.3 * .95); o[3] = cover;
  });
}

// ---- the night sky behind the globes, and the metal rim round it

function dice(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }
export function noise(seed) { // smooth, cloudy noise from 0 to 1
  const r = dice(seed), t = Float32Array.from({length: 4096}, r), at = (x, y) => t[(x & 63) + (y & 63) * 64], e = k => k * k * (3 - 2 * k);
  const one = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = e(x - a), w = e(y - b); return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - w) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * w; };
  return (x, y, n = 4) => { let s = 0, k = .5, all = 0; for (let i = 0; i < n; i++) { s += one(x, y) * k; all += k; k *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; } return s / all; };
}

// how bright stars are: a great many faint ones and very few bright ones, in slightly different whites
export const STARLIGHT = ['255,255,255', '214,228,255', '236,241,255', '255,240,220', '255,222,190'];
export function scatter(g, w, h, count, rnd, scale = 1) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = rnd() * h, m = rnd() ** 9, r = (.32 + 1.05 * m) * scale, a = .16 + .5 * rnd() ** 2.5 + .6 * m, c = STARLIGHT[rnd() * 5 | 0];
    const f = g.createRadialGradient(x, y, 0, x, y, r * 2.6); f.addColorStop(0, `rgba(${c},${Math.min(1, a)})`); f.addColorStop(.35, `rgba(${c},${Math.min(1, a) * .45})`); f.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = f; g.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  }
}

let dialUrl = {};
/** A round window onto the night sky, 800 dots across, with a silver rim. */
export function skyDial(small) {
  if (dialUrl[small]) return dialUrl[small];
  const N = small ? 160 : 800, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), px = g.createImageData(N, N), f = noise(5), h = N / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N * 2 - 1, y = j / N * 2 - 1, d = Math.hypot(x, y), p = (j * N + i) * 4; if (d > 1) continue;
    const along = x * .8 - y * .6, off = x * .6 + y * .8 - .05 + .22 * (f(along * 2 + 7, 3) - .5), band = Math.exp(-off * off * 11), cloud = f(x * 3.2 + 9, y * 3.2 + 4, 6), dust = smooth(.40, .66, f(x * 4.5 + 30, y * 4.5 + 12, 6)) * Math.exp(-off * off * 38);
    const k = band * (cloud ** 2) * (1 - .8 * dust) * .62, dim = 1 - .35 * d * d;
    px.data[p] = (5 + 118 * k) * dim; px.data[p + 1] = (7 + 110 * k) * dim; px.data[p + 2] = (15 + 128 * k) * dim; px.data[p + 3] = 255;
  }
  g.putImageData(px, 0, 0); g.save(); g.beginPath(); g.arc(h, h, h * .99, 0, 7); g.clip(); const rnd = dice(41); scatter(g, N, N, small ? 90 : 1500, rnd, small ? .5 : 1); g.restore();
  // the rim: rounded metal, so it has a bright line and a dark line that change as it goes round
  const w = N * .017;
  for (const [r, width, shift, a] of [[h - w / 2, w, 0, 1], [h - w * .32, w * .30, .9, .9], [h - w * .78, w * .22, 2.6, .8]]) {
    const q = g.createConicGradient(shift - 2.2, h, h); [['#f7f9fd', 0], ['#8b909c', .09], ['#3a3d47', .17], ['#aab0bd', .27], ['#ffffff', .33], ['#6c707c', .42], ['#23252d', .52], ['#8f95a3', .62], ['#eef1f7', .70], ['#747a88', .79], ['#2f323b', .88], ['#c3c8d3', .96], ['#f7f9fd', 1]].forEach(([k, at]) => q.addColorStop(at, k));
    g.globalAlpha = a; g.strokeStyle = q; g.lineWidth = width; g.beginPath(); g.arc(h, h, r, 0, 7); g.stroke();
  }
  g.globalAlpha = .55; g.strokeStyle = '#000'; g.lineWidth = N * .003; g.beginPath(); g.arc(h, h, h - w - N * .001, 0, 7); g.stroke();
  return dialUrl[small] = c.toDataURL();
}

let coronaUrl;
/** The Sun's corona round a covered disc that is half as wide as the picture. */
export function corona(small) {
  if (coronaUrl) return coronaUrl;
  const f = noise(19), N = 520;
  return coronaUrl = picture('corona', N, (x, y, o) => {
    const d = Math.hypot(x, y) * 2; if (d < .97 || d > 2) return; const a = Math.atan2(y, x), cx = Math.cos(a), cy = Math.sin(a), h = Math.max(0, d - 1);
    const reach = .55 + .75 * Math.abs(Math.cos(a - .35)) ** 1.5 * (.6 + .8 * f(cx * 2 + 9, cy * 2 + 9)); // longer streamers to the sides
    const thread = .55 + .9 * f(cx * 9 + 20 + h * .4, cy * 9 + 20 + h * .4, 5) ** 1.6 + .5 * (f(cx * 34 + 50, cy * 34 + 50, 3) - .5);
    const k = clamp(1.25 * Math.exp(-h * 13) + .62 * Math.exp(-h * 3.6 / reach) * thread) * (1 - smooth(.55, 1, h));
    o[0] = 255; o[1] = 250; o[2] = 246; o[3] = k;
  });
}
