import {FACES, GROUPS, middle, faceOf, drawFace, setHands, forged} from './faces.js';
import {METALS} from './metal.js';
import {ROSE} from './pictures.js';
import {loadMaps, noise, STARLIGHT} from './globe.js';
import {liveSky, REACH} from './live.js';
import {moonAngle, moonName, sunHeight, moonHeight, nextCrossing} from './astro.js';
import {skyMark} from './mark.js';
import {ZONES, OLD} from './zones.js';
import {fold} from './fold.js';
import {readFeed, findFeed, cleanAddress} from './feeds.js';

const drawer = document.getElementById('drawer'), $ = id => document.getElementById(id) || drawer.querySelector('#' + id); // the settings can be in another window
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const send = (path, body) => fetch('api/' + path, {method: 'POST', body});

// ---------- choices

const THEMES = {
  nebula: {name: 'Violet Nebula', note: 'violet and gold', bg: '#0d0a17', bg2: '#1d1636', ink: '#dcdde9', dim: '#8f8aa8', acc: '#b07cff', acc2: '#e8a64a'},
  giant: {name: 'Red Giant', note: 'embers of an old sun', bg: '#140b07', bg2: '#2a1710', ink: '#f2e2cc', dim: '#a68a72', acc: '#ff8f40', acc2: '#c0503a'},
  starlight: {name: 'Starlight', note: 'black and silver', bg: '#07080b', bg2: '#151821', ink: '#eaedf3', dim: '#8b93a6', acc: '#c9d3ea', acc2: '#7f8fb8'},
  chart: {name: 'Old Star Map', note: 'paper by lamplight', bg: '#1c150e', bg2: '#33271a', ink: '#ecdcbf', dim: '#a8957a', acc: '#d1a54a', acc2: '#8c5a3c'},
  andromeda: {name: 'Andromeda', note: 'deep blue and violet', bg: '#040615', bg2: '#13183e', ink: '#e0e6ff', dim: '#8d95c4', acc: '#b996ff', acc2: '#5f7dff'},
  rosette: {name: 'Rosette Nebula', note: 'rose on black', bg: '#0b0610', bg2: '#26112e', ink: '#ecdcee', dim: '#9a84a0', acc: '#c46bd8', acc2: '#e8a64a'},
  lights: {name: 'Northern Lights', note: 'forest green', bg: '#06140d', bg2: '#123a26', ink: '#e2f0e4', dim: '#86a892', acc: '#7fd69a', acc2: '#c9a75a'},
  neptune: {name: 'Neptune', note: 'navy blue', bg: '#060f24', bg2: '#132c5c', ink: '#e6eefb', dim: '#8ba0c4', acc: '#6fb2ff', acc2: '#d8b46a'},
  pinkmoon: {name: 'Pink Moon', note: 'pink on plum', bg: '#1c0a16', bg2: '#4a1a38', ink: '#ffe6f1', dim: '#c08ba6', acc: '#ff8fc0', acc2: '#ffc38f'},
  pulsar: {name: 'Ice Giant', note: 'teal and frost', bg: '#041416', bg2: '#0d3a3e', ink: '#def5f3', dim: '#7fa9a8', acc: '#4fdcd0', acc2: '#8fb7ff'},
  crimson: {name: 'Crimson Star', note: 'deep red and gold', bg: '#160507', bg2: '#451019', ink: '#fae6e0', dim: '#b58482', acc: '#f0b656', acc2: '#e0495a'},
  sunset: {name: 'Sunset on Mars', note: 'coral and dusk blue', bg: '#161327', bg2: '#4d2a3c', ink: '#ffeadb', dim: '#b697a0', acc: '#ff9270', acc2: '#7fa8e8'},
  dawn: {name: 'Pink Dawn', note: 'light, soft pink', bg: '#f6d3de', bg2: '#fff1f2', ink: '#4b2136', dim: '#8a5a70', acc: '#b92f6d', acc2: '#7a5bb5'},
  daylight: {name: 'Daylight Moon', note: 'light, pale blue', bg: '#c9d9ea', bg2: '#f4f8fc', ink: '#1b2a41', dim: '#556a86', acc: '#1f5fae', acc2: '#a5692a'}
};
THEMES.parchment = {name: 'Old Parchment', note: 'ink on worn paper', paper: true, bg: '#c9a869', bg2: '#ecd8aa', ink: '#2f1b0d', dim: '#5f452a', acc: '#83261a', acc2: '#6d4c1f'};
const ACCENTS = {Gold: '#e8b04a', Amber: '#ff9540', Coral: '#ff7d6b', Red: '#e5484d', Pink: '#ff7ab8', Rose: '#c2407c', Purple: '#b07cff', Violet: '#7a5bd6', Blue: '#5fa8ff', Navy: '#24508f', Teal: '#3fd0c4', Green: '#62c983', Forest: '#2f7d4f', Silver: '#cdd5e4'};
const ROSES = {Purple: ROSE, Lavender: '#b9a0e6', Crimson: '#a3122a', Scarlet: '#e02a2a', Burgundy: '#5c0f24', Pink: '#f08fb4', Magenta: '#c81e78', Peach: '#f7b08a', Orange: '#e8702a', Yellow: '#f0c63c', Cream: '#f3e6c8', White: '#f4f2f0', Blue: '#2f5fc0', Teal: '#1f8f8c', Black: '#1c161d'};
const SUNS = {Gold: '#ff9a20', Amber: '#ffb52e', Orange: '#ff6f1c', Red: '#ee3a1e', White: '#ffe9c8', Pink: '#ff7fa6', Violet: '#a878ff', Blue: '#5f9dff', Teal: '#35cdb8', Green: '#7fcf4e'};
const MOONS = {Natural: '#ffffff', Silver: '#d5e2fa', Harvest: '#ffc477', Copper: '#e8854f', Blood: '#d8493a', Pink: '#ffb0cb', Violet: '#c4a4ff', Blue: '#86b4ff', Teal: '#86e6da', Green: '#aee69c'};
const isLive = () => S.face === 'live' && S.clock && S.mode !== 'digital', darkSky = () => isLive() && S.liveSky;
const manyStars = () => isLive() && shade(colors().bg) < .2;
const colors = () => { let T = S.theme === 'custom' ? S.custom : THEMES[S.theme];
  if (darkSky()) { const on = (c, or, k = 4) => c && clash(c, '#0a0d18', k) ? or : c; T = {...T, ink: on(T.ink, '#e6eaf4'), dim: on(T.dim, '#98a1b8', 3), acc: on(T.acc, '#f0b45a', 3), hand: on(T.hand, ''), num: on(T.num, ''), paper: false, bg: '#020309', bg2: '#070b18'}; }
  return S.accent ? {...T, acc: S.accent} : T; }; // the accent is chosen apart from the sky
// family, name, size next to the others, and what to use for words (some have only figures, or are hard to read)
const FONTS = [
  ['Cormorant Garamond', 'Cormorant', 1.1], ['Cinzel', 'Cinzel', .95], ['IM Fell English', 'Old press', 1.05], ['Inter', 'Plain', .92],
  ['DSEG7 Classic', 'Digital display', .8, 'Inter'], ['Orbitron', 'Starship', .85], ['Audiowide', 'Racer', .82, 'Inter'], ['Righteous', 'Retro', .95],
  ['Monoton', 'Neon', .82, 'Inter'], ['Limelight', 'Cinema', .92], ['DM Serif Display', 'Elegant', 1], ['Space Mono', 'Typewriter', .85], ['VT323', 'Terminal', 1.12], ['Caveat', 'Handwritten', 1.15]
];
const DEF = {
  v: 2, clock: true, news: true, theme: 'nebula', mode: 'analog', face: 'constellation', font: 'Cormorant Garamond', scale: 100, glow: 100, h24: false, secs: true, showDate: true,
  stars: true, falling: true, hourLights: true, still: false, onTop: false, touchNote: false, vol: 50, layout: 'ticker', newsSize: 100, speed: 60, refresh: 15, perSrc: 10, checks: true,
  custom: null, accent: null, rose: ROSE,
  liveShow: 'auto', sunShade: SUNS.Gold, moonShade: MOONS.Natural, sunMoves: true, moonGlow: true, liveSky: true, liveHands: true, liveNums: 'none', metal: 'plain', town: '', place: null, // place is [latitude, longitude], and town its name
  sources: [
    {name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', on: true},
    {name: 'NPR', url: 'https://feeds.npr.org/1001/rss.xml', on: true},
    {name: 'The Guardian', url: 'https://www.theguardian.com/world/rss', on: true},
    {name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', on: true},
    {name: 'NASA', url: 'https://www.nasa.gov/news-release/feed/', on: true},
    {name: 'Hacker News', url: 'https://hnrss.org/frontpage', on: false}
  ]
};

const CUSTOM = ['bg', 'bg2', 'ink', 'dim', 'acc', 'acc2', 'hand', 'num'];
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('luna.v1')) || {}; } catch { /* start fresh */ }
  if (!s.v) { // from before version 2
    if (s.layout === 'off') { s.news = false; s.layout = 'ticker'; }
    delete s.chime;
    if (Array.isArray(s.sources)) s.sources = s.sources.filter(x => !/^https?:\/\/([\w-]+\.)*reddit\.com\//i.test(x.url)); // Reddit no longer has feeds
  }
  s = {...structuredClone(DEF), ...s, v: 2};
  if (s.theme === 'custom' ? !CUSTOM.every(k => /^#[0-9a-f]{6}$/i.test(s.custom?.[k])) : !THEMES[s.theme]) s.theme = DEF.theme;
  if (!/^#[0-9a-f]{6}$/i.test(s.accent)) s.accent = null;
  if (!/^#[0-9a-f]{6}$/i.test(s.rose)) s.rose = DEF.rose;
  if (!/^#[0-9a-f]{6}$/i.test(s.sunShade)) s.sunShade = DEF.sunShade;
  if (!/^#[0-9a-f]{6}$/i.test(s.moonShade)) s.moonShade = DEF.moonShade;
  if (!['none', 'plain', 'roman'].includes(s.liveNums)) s.liveNums = 'none';
  if (!METALS[s.metal]) s.metal = 'plain';
  if (!Array.isArray(s.place) || !s.place.every(Number.isFinite)) s.place = null;
  if (!s.place || typeof s.town !== 'string') s.town = '';
  if (!FONTS.some(f => f[0] === s.font)) s.font = DEF.font;
  if (!Array.isArray(s.sources)) s.sources = structuredClone(DEF.sources);
  if (!s.clock && !s.news) s.clock = true;
  s.face = faceOf(s.face);
  return s;
}
const S = load();
const save = () => { try { localStorage.setItem('luna.v1', JSON.stringify(S)); } catch { /* full, or not allowed */ } };
const lessMotion = matchMedia('(prefers-reduced-motion:reduce)');
const calm = () => S.still || lessMotion.matches;

// ---------- sky

const cv = $('sky'), cx = cv.getContext('2d');
let starsFor, stars = [], falls = [], W = 0, H = 0, nextFall = performance.now() + 8000;
function sizeSky() {
  const dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  starsFor = manyStars(); const many = starsFor;
  stars = Array.from({length: Math.round(W * H / (many ? 620 : 2600))}, () => { const m = Math.random() ** (many ? 5.5 : 9); // a great many faint ones, very few bright ones
    return {x: Math.random() * W, y: Math.random() * H, r: .28 + (many ? 1.2 : 1) * m, a: .14 + .5 * Math.random() ** 2.5 + .6 * m, c: STARLIGHT[Math.random() * 5 | 0], p: Math.random() * 6.28, s: .3 + Math.random() * 1.2, v: .02 + Math.random() * .05}; });
  drawPaper();
}
function sky(t, dt) {
  const T = colors(), moving = !calm(); cx.clearRect(0, 0, W, H);
  if (S.stars) { const light = shade(T.bg) > .2;
    for (const s of stars) { if (moving) { s.x += s.v * dt * .05; if (s.x > W) s.x = 0; s.p += dt * .001 * s.s; }
      cx.globalAlpha = Math.min(1, s.a) * (.72 + .28 * Math.sin(s.p)); cx.fillStyle = light || S.theme === 'custom' && !darkSky() ? T.ink : `rgb(${s.c})`;
      if (s.r < .6) cx.fillRect(s.x, s.y, s.r * 2, s.r * 2); else { cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill(); cx.globalAlpha *= .22; cx.beginPath(); cx.arc(s.x, s.y, s.r * 2.3, 0, 6.283); cx.fill(); } } }
  if (S.falling && moving) {
    if (t > nextFall) { falls.push({x: Math.random() * W * .8, y: Math.random() * H * .4, vx: .55 + Math.random() * .4, vy: .22 + Math.random() * .2, life: 1}); nextFall = t + 25000 + Math.random() * 50000; }
    for (const f of falls) { f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt / 1400;
      const g = cx.createLinearGradient(f.x, f.y, f.x - f.vx * 160, f.y - f.vy * 160); g.addColorStop(0, T.acc); g.addColorStop(1, 'transparent');
      cx.globalAlpha = Math.max(0, f.life); cx.strokeStyle = g; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(f.x, f.y); cx.lineTo(f.x - f.vx * 160, f.y - f.vy * 160); cx.stroke(); }
    falls = falls.filter(f => f.life > 0);
  }
  cx.globalAlpha = 1;
}

// Old parchment, in the colors in use: cloudy, stained and creased, and darker towards its worn edges.
let paperKey = '';
function drawPaper() {
  const T = colors(), c = $('paper'), key = T.paper ? [W, H, T.bg, T.bg2].join() : ''; c.hidden = !T.paper; if (key === paperKey || !W) return; paperKey = key; if (!T.paper) return;
  const w = c.width = Math.ceil(W / 1.5), h = c.height = Math.ceil(H / 1.5), g = c.getContext('2d'), px = g.createImageData(w, h), f = noise(23), a = rgb(T.bg2), b = rgb(T.bg), k = 1 / 260;
  const step = (lo, hi, v) => { v = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return v * v * (3 - 2 * v); };
  const spots = Array.from({length: 7}, (_, i) => ({x: f(i * 7.3, 1.7, 2) * 1.7 - .35, y: f(i * 5.1, 9.2, 2) * 1.7 - .35, r: 30 + 95 * f(i * 3.7, 4.4, 1)}));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * k, y = j * k, cloud = f(x * 2.2, y * 2.2, 5), grain = f(x * 38 + 7, y * 38, 2), fibre = f(x * 14 + 3, y * 95 + 8, 2), blot = f(x * 1.3 + 40, y * 1.3 + 17, 5);
    let d = .10 + .95 * step(.36, .78, cloud) * .55 + .42 * step(.55, .74, blot) + .30 * (grain - .5) + .16 * (fibre - .5); // how brown it is
    const rough = 34 * (f(x * 5 + 60, y * 5 + 60, 4) - .5), e = Math.min(i, j, w - i, h - j) + rough, reach = Math.min(w, h) * .20; d += .95 * (1 - step(0, reach, e)) ** 1.7; let dark = .55 * (1 - step(0, reach * .22, e));
    for (const s of spots) { const q = Math.hypot(i - s.x * w, j - s.y * h) / s.r + .5 * (f(x * 4 + s.r, y * 4, 3) - .5); if (q < 1.1) d += .13 * (1 - step(.9, 1.05, q)) + .30 * step(.86, .98, q) * (1 - step(.99, 1.06, q)); } // old water marks have a dark line round them
    for (const [at, l] of [[.335 * w + 5 * (cloud - .5), i], [.668 * w - 4 * (cloud - .5), i], [.5 * h + 5 * (cloud - .5), j]]) { const q = l - at; if (Math.abs(q) < 5) { d += .26 * Math.exp(-q * q / 1.5) * (.4 + grain); d -= .22 * Math.exp(-((q - 2) ** 2) / 2); } } // it was folded for a long time
    const p = (j * w + i) * 4; for (let n = 0; n < 3; n++) { let v = d < 0 ? a[n] - d * 40 : d < 1 ? a[n] + (b[n] - a[n]) * d : b[n] * (1 - .42 * Math.min(1, d - 1) * [.8, 1, 1.25][n]); px.data[p + n] = v * (1 - dark * [.62, .74, .86][n]); } px.data[p + 3] = 255;
  }
  g.putImageData(px, 0, 0);
}

// ---------- the clock

// The real-time face: which of the two is up, and the canvas they're drawn on.
const orb = document.createElement('canvas'); orb.id = 'orb'; const orbR = () => S.liveHands && S.liveNums !== 'none' ? 122 : 138; // numerals need some room
let drawOrb, orbKey = '', orbAt = 0, orbCost = 0, orbSlow = false, upNow = '';
const zone = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return ZONES[z] ? z : OLD[z] || ''; };
const whereAmI = () => S.place || ZONES[zone()] || [35, -new Date().getTimezoneOffset() / 4]; // without a name, the clock still tells how far round the world
function liveNow() {
  const t = Date.now(), place = whereAmI(), what = S.liveShow === 'auto' ? sunHeight(t, place) > 0 ? 'sun' : 'moon' : S.liveShow, height = what === 'sun' ? sunHeight : moonHeight, name = what === 'sun' ? 'The Sun' : moonName(moonAngle(t));
  const high = height(t, place), round = 180 - Math.abs(180 - moonAngle(t)), ease = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const there = what === 'sun' ? 1 : +((S.liveShow === 'moon' ? 1 : ease(0, 7, high)) * ease(7, 18, round)).toFixed(3); // by day and night, the Moon takes about forty minutes to fade in once it has risen, and to fade out before it sets; picked by hand, it's always there; when new, it's a ghost either way
  let words = what === 'sun' ? '' : high > 0 ? name : `${name} · below the horizon`;
  if (S.place) { const next = nextCrossing(height, t, place); if (next) words = `${name} · ${high > 0 ? 'sets' : 'rises'} ${new Date(next).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit', hourCycle: S.h24 ? 'h23' : 'h12'})}`; }
  return {what, name, words, there, nums: S.liveHands ? S.liveNums : 'none', r: orbR(), glow: S.moonGlow, south: place[0] < 0, shade: what === 'sun' ? S.sunShade : S.moonShade, still: !drawOrb};
}
async function startOrb() {
  try { const i = new Image(); i.src = 'planets/moon.webp'; await i.decode(); drawOrb = liveSky(orb, i) || null; } catch { drawOrb = null; }
}
/** Draws the Sun or Moon again, if it's time to. */
function moveOrb(t) {
  if (!isLive() || !drawOrb || !upNow || document.hidden) return;
  const L = upNow, sun = L.what === 'sun', moving = !calm() && (sun ? S.sunMoves : S.moonGlow), px = Math.round(orb.clientWidth * Math.min(2, devicePixelRatio || 1)), most = orbSlow ? 520 : 1300, size = Math.min(most, Math.max(64, px));
  const key = [L.what, size, L.shade, L.glow, L.south, L.there, moving].join(), wait = moving ? orbSlow ? 1000 : sun ? 80 : 100 : 6e4; if (key === orbKey && t - orbAt < wait) return;
  const fresh = key !== orbKey, now = performance.now(), secs = moving ? Date.now() / 1000 % 1e5 : 3000; orbKey = key; orbAt = t;
  const breath = moving ? .72 + .28 * Math.sin(secs * 2 * Math.PI / 11) : .8; // eleven seconds, about a slow breath in and out and in again
  try { drawOrb(L.what, {time: secs, size, shade: L.shade, angle: moonAngle(Date.now()), glow: L.glow ? breath : 0, south: L.south, there: L.there}); } catch { drawOrb = null; buildFace(); return; }
  if (fresh && !orbSlow) { // how long this computer takes; the first time also has getting ready in it
    const g = orb.getContext('webgl'), first = !orbCost; g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); orbCost = performance.now() - now;
    if (first) orbKey = ''; else orbSlow = orbCost > 60; // without a graphics card it's drawn smaller, and once a second
  }
}

let faceSvg, faceAt = 0, lastHour = new Date().getHours();
let markKey = '';
function setMark() { // between the headlines
  const angle = Math.round(moonAngle(Date.now()) / 3) * 3, key = upNow ? [upNow.what, upNow.shade, upNow.glow, upNow.south, upNow.what === 'moon' && angle].join() : ''; if (key === markKey) return;
  const m = upNow && skyMark(upNow, angle); $('news').style.setProperty('--mark', `url("${m || 'mark.png'}")`); markKey = m ? key : '';
}
function buildFace() { faceAt = Date.now(); const was = upNow.what; upNow = isLive() ? liveNow() : ''; setMark(); if (was && upNow && was !== upNow.what && !calm()) orb.animate([{opacity: 0}, {opacity: 1}], 4000); $('face').innerHTML = drawFace(S.face, {glow: S.glow / 100, rose: S.rose, ready: buildFace, orb: upNow, metal: S.metal}); orb.style.setProperty('--reach', REACH * orbR() / 200); if (upNow && drawOrb) $('face').prepend(orb); faceSvg = $('face').querySelector('svg'); turnHands(new Date()); }
function turnHands(d) {
  const s = d.getSeconds() + (calm() ? 0 : d.getMilliseconds() / 1000), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
  setHands(faceSvg, h, m, s, calm());
}
const digits = s => [...s].map(c => `<span class="d">${c}</span>`).join('');
let shown = '';
function tick(d) {
  if (S.clock && S.mode !== 'digital') { if (Date.now() - faceAt > (S.face === 'live' ? 3e4 : 3e5)) buildFace(); /* the Moon and planets move on */ turnHands(d); }
  const H = d.getHours(), h = S.h24 ? String(H).padStart(2, '0') : String(H % 12 || 12), mm = String(d.getMinutes()).padStart(2, '0'), ss = String(d.getSeconds()).padStart(2, '0');
  const now = `${h}:${mm}:${S.secs ? ss : ''}`;
  if (now !== shown) {
    const refit = shown.length !== now.length; shown = now;
    $('digital').innerHTML = `${digits(h)}<span class="colon">:</span>${digits(mm)}${S.secs ? `<span class="sec">${digits(ss)}</span>` : ''}${S.h24 ? '' : `<span class="ap">${H < 12 ? 'AM' : 'PM'}</span>`}`;
    const date = S.showDate ? d.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}) : '';
    if ($('date').textContent !== date) $('date').textContent = date;
    const label = `${h}:${mm}${S.h24 ? '' : H < 12 ? ' AM' : ' PM'}`;
    if ($('face').getAttribute('aria-label') !== label) $('face').setAttribute('aria-label', label);
    if (refit) fit();
  }
  if (H !== lastHour) { lastHour = H; if (S.hourLights && !calm()) hourLights(); }
}
function fit() { // wide numerals shrink rather than run off the window
  const r = document.documentElement.style, room = $('stage').clientWidth - 24; r.setProperty('--fit', 1);
  const w = $('digital').getBoundingClientRect().width; if (w > room && room > 0) r.setProperty('--fit', room / w);
}
function light(i, long) { const m = document.querySelector(`#face .mark[data-i="${i}"]`); if (m) { m.classList.add('lit'); setTimeout(() => m.classList.remove('lit'), long); } }
function hourLights() { for (let i = 0; i < 12; i++) setTimeout(light, i * 140, i, 2600); }

let ac;
function note(freq) {
  try { ac ||= new AudioContext(); } catch { return; }
  if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime, len = 2.4, g = ac.createGain(); if (!S.vol) return;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(S.vol / 100 * .21, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(ac.destination);
  for (const [k, loud] of [[1, 1], [2.01, .45], [2.76, .25], [5.4, .1]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = freq * k; og.gain.value = loud; o.connect(og).connect(g); o.start(t); o.stop(t + len); }
}
const NOTES = [293.7, 329.6, 370, 392, 440, 493.9, 554.4, 587.3, 659.3, 740, 784, 880];
$('face').addEventListener('pointerdown', e => {
  const r = $('face').getBoundingClientRect(), dot = document.createElement('div'); dot.className = 'ripple'; dot.style.left = e.clientX - r.left + 'px'; dot.style.top = e.clientY - r.top + 'px';
  $('face').append(dot); setTimeout(() => dot.remove(), 1500);
  const i = Math.round((Math.atan2(e.clientY - r.top - r.height * middle(S.face), e.clientX - r.left - r.width / 2) + 1.5708) / 6.283 * 12 + 12) % 12;
  light(i, 1800); if (S.touchNote) note(NOTES[i]);
});

// ---------- news

let items = [], got = {}, round = 0;
const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + 'm ago'; const h = Math.round(m / 60); return h < 24 ? h + 'h ago' : Math.round(h / 24) + 'd ago'; };
async function fetchAll() {
  if (!S.news) return;
  const mine = ++round, on = S.sources.filter(s => s.on);
  const all = await Promise.all(on.map(async s => {
    try { const f = await readFeed(s.url), list = f.items.slice(0, S.perSrc).map(x => ({...x, src: s.name})); got[s.url] = {n: list.length, list}; return list; }
    catch (e) { const old = got[s.url]?.list || []; got[s.url] = {bad: e instanceof TypeError ? 'Luna’s program isn’t running. Close this window and open Luna again.' : e.message, list: old}; return old; } // keep what we had
  }));
  if (mine !== round) return;
  const seen = new Set();
  items = all.flat().filter(x => { const k = x.link || x.title; return !seen.has(k) && seen.add(k); }).sort((a, b) => b.t - a.t);
  renderNews(); renderSources();
}
function renderNews() {
  const tr = $('track'), msg = $('newsMsg'); msg.hidden = items.length > 0;
  if (!items.length) { tr.innerHTML = ''; msg.textContent = S.sources.some(s => s.on) ? (round && Object.keys(got).length ? 'No news could be reached. Luna will keep trying.' : 'Gathering the dispatches…') : 'No news sources chosen. Open the settings to add some.'; return; }
  const list = extra => items.map((x, i) => `<a class="item" data-i="${i}" ${x.link ? `href="${esc(x.link)}"` : ''} title="${esc(x.title)}" ${extra}><span class="s">${esc(x.src)}</span><span class="t">${esc(x.title)}</span><span class="a">${esc(ago(x.t))}</span></a>`).join('');
  tr.innerHTML = list('');
  if (S.layout === 'ticker' && S.news && !calm()) { // repeated until it fills the window, then moved along by one length
    const w = tr.scrollWidth; if (!w) return;
    tr.innerHTML += list('aria-hidden="true" tabindex="-1"').repeat(Math.max(1, Math.ceil(innerWidth / w)));
    tr.style.setProperty('--shift', -w + 'px'); tr.style.setProperty('--dur', Math.max(5, w / S.speed) + 's');
  }
}
let over = false, part = 0;
$('scroller').addEventListener('pointerenter', () => over = true); $('scroller').addEventListener('pointerleave', () => over = false);
function roll(dt) {
  const sc = $('scroller'); if (!S.news || S.layout !== 'side' || over || calm() || sc.contains(document.activeElement)) return;
  part += S.speed * dt / 4000; const n = Math.floor(part); if (!n) return; part -= n;
  sc.scrollTop = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1 ? 0 : sc.scrollTop + n;
}
$('track').addEventListener('click', e => { const a = e.target.closest('.item'); if (!a) return; e.preventDefault(); const x = items[a.dataset.i]; if (x?.link) send('open', x.link); });
let timer; const schedule = () => { clearInterval(timer); timer = setInterval(fetchAll, S.refresh * 6e4); };
setInterval(() => { document.querySelectorAll('#track .item').forEach(a => { a.lastElementChild.textContent = ago(items[a.dataset.i]?.t); }); }, 6e4);

// ---------- settings

const TOGGLES = {clock: 'clock', news: 'news-on', h24: 'h24', secs: 'secs', showDate: 'showDate', stars: 'stars', falling: 'falling', hourLights: 'hourLights', sunMoves: 'sunMoves', moonGlow: 'moonGlow', liveSky: 'liveSky', liveHands: 'liveHands', still: 'still', onTop: 'onTop', touchNote: 'touchNote', checks: 'checks'};
const press = (box, key, v) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === v));
function buildThemes() {
  $('themes').innerHTML = [...Object.entries(THEMES), ...(S.custom ? [['custom', {name: 'My colors', note: 'made by you', ...S.custom}]] : [])].map(([k, t]) => `<button class="sw" data-v="${k}" style="background:radial-gradient(circle at 30% 20%,${t.bg2},${t.bg});color:${t.ink}"><b>${t.name}</b><i>${t.note}</i><span class="dots">${[t.acc, t.acc2, t.ink].map(c => `<span style="background:${c}"></span>`).join('')}</span></button>`).join('');
}
function build() {
  $('accents').innerHTML = `<button data-v="" title="The sky’s own" aria-label="The sky’s own accent">✦</button>` + Object.entries(ACCENTS).map(([n, c]) => `<button data-v="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join('');
  $('roses').innerHTML = Object.entries(ROSES).map(([n, c]) => `<button data-v="${c}" title="${n}" aria-label="${n} roses" style="background:${c}"></button>`).join('');
  for (const [box, list, what] of [['suns', SUNS, 'sun'], ['moons', MOONS, 'moon']]) $(box).innerHTML = Object.entries(list).map(([n, c]) => `<button data-v="${c}" title="${n}" aria-label="${n} ${what}" style="background:${c}"></button>`).join('');
  buildThemes();
  drawThumbs();
  $('fonts').innerHTML = FONTS.map(([f, name, k]) => `<button data-v="${f}"><b style="font-family:'${f}',serif;font-size:${Math.round(25 * k)}px">12:34</b>${name}</button>`).join('');
}
const setShade = (k, v) => { S[k] = v; save(); showLive(); buildFace(); };
function showLive() {
  $('liveSet').hidden = S.face !== 'live'; $('metalLab').hidden = $('metalSet').hidden = !forged(S.face); $('skyMsg').textContent = darkSky() ? 'The real-time sun and moon has its own dark, starry sky. Pick a sky here to use that one instead.' : ''; press($('suns'), 'v', S.sunShade); press($('moons'), 'v', S.moonShade); $('ownSun').value = S.sunShade; $('ownMoon').value = S.moonShade;
  if (!$('townMsg').dataset.said) $('townMsg').textContent = S.place ? S.town : zone() ? `Going by your PC’s clock: near ${zone().split('/').pop().replaceAll('_', ' ')}` : 'Going by your PC’s clock';
}

// Your town: typed, or found by the browser when you ask.
let towns = [], townAt = -1, townTurn = 0, townWait;
const sayTown = t => { $('townMsg').textContent = t; $('townMsg').dataset.said = t ? 1 : ''; if (!t) showLive(); };
function showTowns(list) {
  towns = list; townAt = -1; $('towns').hidden = !list.length; $('town').setAttribute('aria-expanded', !!list.length); $('town').removeAttribute('aria-activedescendant');
  $('towns').innerHTML = list.map((t, i) => `<div role="option" id="town${i}" data-i="${i}"><b>${esc(t.name)}</b><small>${esc(t.region)}</small></div>`).join(''); if (list.length) $('towns').scrollIntoView({block: 'nearest'});
}
function pickTown(t) { S.place = t.place; S.town = `${t.name}, ${t.region}`; $('town').value = ''; showTowns([]); save(); sayTown(''); buildFace(); }
async function lookUp() {
  const mine = ++townTurn, q = fold($('town').value); if (q.length < 2) return showTowns([]);
  try {
    const list = await (await fetch('api/towns?q=' + encodeURIComponent(q))).json(); if (mine !== townTurn) return;
    showTowns(list); sayTown(list.length ? '' : 'No town like that. Try a bigger one nearby.');
  } catch { sayTown('Luna’s program isn’t running. Close this window and open Luna again.'); }
}
function markTown(i) { townAt = (i + towns.length) % towns.length; [...$('towns').children].forEach((d, n) => d.setAttribute('aria-selected', n === townAt)); $('town').setAttribute('aria-activedescendant', 'town' + townAt); $('towns').children[townAt].scrollIntoView({block: 'nearest'}); }
$('town').addEventListener('input', () => { clearTimeout(townWait); townWait = setTimeout(lookUp, 120); });
$('town').addEventListener('keydown', async e => {
  if (e.key === 'Escape') { showTowns([]); return; }
  if (e.key === 'Enter') { e.preventDefault(); clearTimeout(townWait); if (townAt < 0) await lookUp(); if (towns.length) pickTown(towns[Math.max(0, townAt)]); return; }
  if (towns.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); markTown(e.key === 'ArrowDown' ? townAt + 1 : townAt < 0 ? -1 : townAt - 1); }
});
$('town').addEventListener('blur', () => showTowns([]));
$('towns').addEventListener('pointerdown', e => { const d = e.target.closest('[data-i]'); e.preventDefault(); if (d) pickTown(towns[d.dataset.i]); }); // before the box loses the keyboard
$('findMe').addEventListener('click', () => {
  const sorry = 'You can type your town instead.'; if (!navigator.geolocation) return sayTown('This browser can’t tell where you are. ' + sorry);
  sayTown('Looking… Your browser may ask if that’s all right.'); $('findMe').disabled = true;
  const done = () => { $('findMe').disabled = false; };
  drawer.ownerDocument.defaultView.navigator.geolocation.getCurrentPosition(async p => {
    done(); const lat = +p.coords.latitude.toFixed(2), lon = +p.coords.longitude.toFixed(2);
    try { const [t] = await (await fetch(`api/towns?lat=${lat}&lon=${lon}`)).json(); pickTown({...t, place: [lat, lon]}); } catch { sayTown('Luna’s program isn’t running. Close this window and open Luna again.'); }
  }, e => { done(); sayTown((e.code === 1 ? 'Finding you isn’t allowed. That can be changed in Windows’ settings, under Privacy, Location. ' : 'Windows couldn’t tell where you are. ') + sorry); }, {timeout: 20000, maximumAge: 6e5});
});
const thumb = k => drawFace(k, {id: 't-' + k, small: true, rose: S.rose, ready: () => freshThumb('roses')});
function drawThumbs() {
  $('faces').innerHTML = GROUPS.map((g, i) => `<div class="lab">${g}</div><div class="faces">${FACES.filter(f => f[2] === i).map(([k, name]) => `<button data-v="${k}" class="kind-${k}">${thumb(k)}${name}</button>`).join('')}</div>`).join('');
  $('faces').querySelectorAll('svg').forEach(s => setHands(s, 10.15, 9, 37));
}
function freshThumb(k) { const s = $('faces').querySelector(`[data-v=${k}] svg`); if (s) { s.outerHTML = thumb(k); setHands($('faces').querySelector(`[data-v=${k}] svg`), 10.15, 9, 37); } }
let roseAt = 0;
function setRose(v) { // at most one new picture for each drawn frame, however fast the color changes
  S.rose = v; save(); press($('roses'), 'v', v); $('ownRose').value = v; if (!roseAt) roseAt = requestAnimationFrame(() => { roseAt = 0; buildFace(); freshThumb('roses'); });
}
function renderSources() {
  $('srcList').innerHTML = S.sources.map((s, i) => { const g = s.on && got[s.url];
    return `<div class="src"><input type="checkbox" class="tog" data-i="${i}" ${s.on ? 'checked' : ''} aria-label="Use ${esc(s.name)}"><div><div class="n">${esc(s.name)}</div><div class="u">${esc(s.url)}</div>${g ? `<div class="st ${g.bad ? 'bad' : 'ok'}">${g.bad ? esc(g.bad) : g.n + (g.n === 1 ? ' headline' : ' headlines')}</div>` : ''}</div><button class="x" data-del="${i}" aria-label="Remove ${esc(s.name)}">✕</button></div>`; }).join('');
}
async function digitWidth(font) { // every figure gets the width of the widest, so the time doesn't wobble
  try { await document.fonts.load(`100px '${font}'`, '0123456789:'); } catch { /* the fallback, then */ }
  cx.save(); cx.font = `100px '${font}',Georgia,serif`; const w = Math.max(...[...'0123456789'].map(c => cx.measureText(c).width)); cx.restore();
  if (S.font === font) { document.documentElement.style.setProperty('--dw', w / 100 + 'em'); fit(); }
}
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const shade = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }; // how light, 0 to 1
const contrast = (a, b) => { const x = shade(a), y = shade(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const clash = (a, b, least) => contrast(a, b) < least;
const bestOn = c => contrast('#100c14', c) > contrast('#ffffff', c) ? '#100c14' : '#ffffff';
function setAccent(v) { S.accent = v; save(); apply(); }
function ownColor(k, v) { // starts from the colors in use
  if (k === 'acc') return setAccent(v);
  const T = S.theme === 'custom' ? S.custom : THEMES[S.theme], c = S.custom = {ownGlow: false, ...T, hand: T.hand || T.ink, num: T.num || T.ink, [k]: v}; delete c.name; delete c.note;
  if (k === 'bg2') c.ownGlow = true;
  if (k === 'hand' || k === 'num') c[k + 'Own'] = true;
  if (k === 'hand' && S.metal !== 'plain') { S.metal = 'plain'; buildFace(); }
  if (isLive() && ['bg', 'bg2', 'paper'].includes(k)) S.liveSky = false;
  if (k === 'bg' && !c.ownGlow) c.bg2 = mix(v, '#ffffff', shade(v) > .3 ? .6 : .14); // the glow follows the background until it's picked
  if (k === 'bg' || k === 'ink') c.dim = mix(c.ink, c.bg, .38);
  S.theme = 'custom'; save(); buildThemes(); apply(); sky(performance.now(), 0);
}
function apply() {
  const r = document.documentElement.style, T = colors(), font = FONTS.find(f => f[0] === S.font);
  for (const k of ['bg', 'bg2', 'ink', 'dim', 'acc', 'acc2']) r.setProperty('--' + k, T[k]);
  r.setProperty('--hand', T.hand || T.ink); r.setProperty('--numc', T.num || T.ink); r.setProperty('--on', bestOn(T.acc)); r.colorScheme = shade(T.bg) > .3 ? 'light' : 'dark';
  const day = isLive() && shade(T.bg) > .2, seen = (c, or) => day ? c : clash(c, '#0a0d18', 4) ? or : c, on = $('app').style; // on the faces with a night sky of their own, which is always dark
  on.setProperty('--sink', seen(T.ink, '#eef1f8')); on.setProperty('--shand', seen(T.hand || T.ink, '#eef1f8')); on.setProperty('--snum', seen(T.num || T.ink, '#eef1f8')); on.setProperty('--sacc', seen(T.acc, '#f0b45a'));
  for (const [k, c] of [['hand', T.hand], ['num', T.num]]) { // faces with a dial of their own have hands to match, until you pick others
    const picked = S.theme === 'custom' && T[k + 'Own'], own = picked || S.theme === 'custom' && c && c !== T.ink; for (const [n, back] of [['d', '#0a0d18'], ['l', '#8f8d86']]) if (own && (picked || !clash(c, back, 2.5))) on.setProperty(`--${n}${k}`, c); else on.removeProperty(`--${n}${k}`); }
  drawPaper(); $('ownPaper').checked = !!T.paper;
  const d = drawer.style, ink = clash(T.ink, T.bg, 4) ? bestOn(T.bg) : T.ink; // the settings stay readable, whatever was picked
  d.setProperty('--ink', ink); d.setProperty('--dim', clash(T.dim, T.bg, 3) ? mix(ink, T.bg, .3) : T.dim); const acc = clash(T.acc, T.bg, 2.2) ? ink : T.acc; d.setProperty('--acc', acc); d.setProperty('--on', bestOn(acc));
  drawer.querySelectorAll('#own input').forEach(i => { i.value = T[i.dataset.c] || T.ink; });
  $('ownMsg').textContent = [T.ink, T.hand || T.ink, T.num || T.ink].some(c => clash(c, T.bg, 2.5)) ? 'Some of these are close to the background, so they may be hard to see.' : '';
  r.setProperty('--scale', S.scale / 100); r.setProperty('--glow', S.glow / 100 * (shade(T.bg) > .2 ? .3 : 1)); r.setProperty('--news', S.newsSize / 100);
  r.setProperty('--num', `'${S.font}'`); r.setProperty('--text', `'${font[3] || S.font}'`); r.setProperty('--roman', `'${['DSEG7 Classic', 'VT323', 'Space Mono', 'Audiowide', 'Orbitron'].includes(S.font) ? 'Cinzel' : S.font}'`);
  $('digital').style.zoom = font[2];
  $('app').className = `mode-${S.mode} lay-${S.layout} ${S.clock ? '' : 'no-clock'} ${S.news ? '' : 'no-news'} ${S.secs ? '' : 'no-secs'} ${isLive() && !S.liveHands ? 'no-hands' : ''}`; showLive(); if (starsFor !== manyStars() && W) sizeSky();
  $('face').className = 'kind-' + S.face; document.body.classList.toggle('calm', calm());
  $('gear').style.cssText = S.news && S.clock && S.layout === 'side' ? 'right:auto;left:14px' : '';
  $('clockSet').hidden = !S.clock; $('newsSet').hidden = !S.news; $('volRow').hidden = !S.touchNote; $('faceSet').hidden = S.mode === 'digital'; $('roseSet').hidden = S.face !== 'roses'; $('ownRose').value = S.rose; press($('roses'), 'v', S.rose);
  for (const [k, id] of Object.entries(TOGGLES)) $(id).checked = !!S[k];
  for (const id of ['scale', 'glow', 'vol', 'speed', 'newsSize', 'refresh', 'perSrc']) $(id).value = S[id];
  drawer.querySelectorAll('.seg').forEach(g => press(g, 'v', S[g.dataset.k]));
  press($('themes'), 'v', S.theme); press($('accents'), 'v', S.accent || ''); press($('faces'), 'v', S.face); press($('fonts'), 'v', S.font);
  shown = ''; tick(new Date()); fit(); dress();
}
function set(k, v) {
  const hidden = k === 'theme' && darkSky(); // a sky that's picked is meant to be seen, also when it was picked before
  if (S[k] === v && !hidden) return;
  S[k] = v; if (hidden) S.liveSky = false;
  if (k === 'clock' && !v) S.news = true; // one of them always stays
  if (k === 'news' && !v) S.clock = true;
  save(); apply();
  if (['face', 'glow', 'mode', 'clock', 'news', 'liveShow', 'liveNums', 'liveHands', 'metal', 'moonGlow', 'h24'].includes(k)) buildFace();
  if (k === 'font') digitWidth(v);
  if (['clock', 'news', 'layout', 'speed', 'newsSize', 'still'].includes(k)) renderNews();
  if (k === 'refresh') schedule();
  if (k === 'perSrc' || (S.news && (k === 'news' || k === 'clock') && !items.length)) fetchAll();
  if (k === 'onTop') send('top', v ? 'on' : 'off').catch(() => {});
  if (k === 'checks') send('checks', v ? 'on' : 'off').catch(() => {});
}
for (const [k, id] of Object.entries(TOGGLES)) $(id).addEventListener('change', e => set(k, e.target.checked));
for (const id of ['scale', 'glow', 'vol', 'speed', 'newsSize']) $(id).addEventListener('input', e => set(id, +e.target.value));
for (const id of ['refresh', 'perSrc']) $(id).addEventListener('change', e => set(id, +e.target.value));
const picks = (box, k) => box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(k, b.dataset.v); });
picks($('themes'), 'theme'); $('own').addEventListener('input', e => ownColor(e.target.dataset.c, e.target.value)); $('accents').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setAccent(b.dataset.v || null); }); $('ownPaper').addEventListener('change', e => ownColor('paper', e.target.checked)); picks($('faces'), 'face'); $('roses').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setRose(b.dataset.v); }); $('ownRose').addEventListener('input', e => setRose(e.target.value)); picks($('fonts'), 'font'); drawer.querySelectorAll('.seg').forEach(g => picks(g, g.dataset.k));

for (const [box, own, k] of [['suns', 'ownSun', 'sunShade'], ['moons', 'ownMoon', 'moonShade']]) { $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (b) setShade(k, b.dataset.v); }); $(own).addEventListener('input', e => setShade(k, e.target.value)); }

$('srcList').addEventListener('change', e => { const i = e.target.dataset.i; if (i == null) return; S.sources[i].on = e.target.checked; save(); fetchAll(); });
$('srcList').addEventListener('click', e => { const i = e.target.dataset.del; if (i == null) return; S.sources.splice(i, 1); save(); renderSources(); fetchAll(); });
$('addForm').addEventListener('submit', async e => {
  e.preventDefault(); const say = (t, c = '') => { $('addMsg').textContent = t; $('addMsg').className = c; }, url = cleanAddress($('feedUrl').value);
  if (!url) { say('That doesn’t look like a web address.', 'bad'); $('feedUrl').focus(); return; }
  if (/^https?:\/\/([\w-]+\.)*reddit\.com\//i.test(url)) { say('Reddit doesn’t offer news feeds any more, so Luna can’t show it.', 'bad'); return; }
  say('Looking for the feed…'); $('addFeed').disabled = true;
  try {
    const f = await findFeed(url), name = $('feedName').value.trim() || f.name || new URL(url).hostname.replace(/^www\./, '');
    const old = S.sources.find(s => s.url === f.url); if (old) { old.on = true; old.name = $('feedName').value.trim() || old.name; } else S.sources.push({name, url: f.url, on: true});
    save(); $('feedUrl').value = $('feedName').value = ''; say(old ? `${old.name} was already here.` : `Added ${name}.`, 'ok'); renderSources(); fetchAll();
  } catch (err) { say(err.message, 'bad'); }
  $('addFeed').disabled = false;
});
$('refreshNow').addEventListener('click', fetchAll);
$('lic').addEventListener('click', async e => { e.preventDefault(); const t = $('licText'); if (t.hidden && !t.textContent) t.textContent = await (await fetch('licenses.txt')).text(); t.hidden = !t.hidden; if (!t.hidden) t.scrollIntoView({block: 'nearest'}); });

const slide = v => { drawer.classList.toggle('open', v); drawer.inert = !v; (v ? $('close') : $('gear')).focus({preventScroll: true}); if (!v) document.activeElement.blur(); };

// The settings open in a window of their own, since the clock's can be tiny. The panel itself moves there, with
// everything it can do, so a change shows on the clock at once. If the browser won't open one, it slides in here.
let pop = null, popWait;
const away = () => drawer.ownerDocument !== document;
function dress() { if (away()) { const to = drawer.ownerDocument; to.documentElement.style.cssText = document.documentElement.style.cssText; to.body.classList.toggle('calm', calm()); } }
function comeHome() { if (away()) { document.body.append(drawer); slide(false); } }
window.settingsHere = win => {
  clearTimeout(popWait); pop = win; slide(false);
  win.document.body.append(drawer); drawer.inert = false; drawer.classList.add('open'); dress();
  win.addEventListener('pagehide', comeHome); win.addEventListener('keydown', keys); win.focus();
};
function openDrawer(v) {
  const open = pop && !pop.closed;
  if (!v) { if (open) pop.close(); comeHome(); slide(false); return; }
  if (open && away()) { pop.focus(); return; }
  try { pop = window.open('settings.html', 'luna-settings', 'popup,width=480,height=760'); } catch { pop = null; }
  if (!pop) return slide(true);
  clearTimeout(popWait); popWait = setTimeout(() => { if (!away()) { pop?.close(); slide(true); } }, 6000);
}
addEventListener('pagehide', () => { if (pop && !pop.closed) pop.close(); });
const fullScreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
$('gear').addEventListener('click', () => openDrawer(true)); $('close').addEventListener('click', () => openDrawer(false));
addEventListener('keydown', keys);
function keys(e) {
  if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|SELECT)$/.test(e.target.tagName) && !/^(checkbox|range)$/.test(e.target.type)) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') openDrawer(false); else if (k === 's') openDrawer(!away() && !drawer.classList.contains('open'));
  else if (k === 'f') fullScreen(); else if (k === 'c') set('clock', !S.clock); else if (k === 'n') set('news', !S.news); else if (k === 't') set('onTop', !S.onTop);
}
$('app').addEventListener('dblclick', e => { if (!e.target.closest('.item')) fullScreen(); });
let sizing; addEventListener('resize', () => { sizeSky(); sky(performance.now(), 0); fit(); clearTimeout(sizing); sizing = setTimeout(renderNews, 200); });
lessMotion.addEventListener('change', () => { apply(); renderNews(); });

// ---------- Luna's program: it stays as long as this window does, and tells it about new versions

let version = '';
const LATER = 'luna.later'; // the version that was put off
function showUpdate(u) { // at the top of the settings, and on the clock until it's put off
  let later = ''; try { later = localStorage.getItem(LATER); } catch { /* not allowed */ }
  $('gear').classList.toggle('new', !!u); $('update').hidden = !u; $('newer').hidden = !u || u.version === later && !u.stage; if (!u) return;
  for (const box of [$('update'), $('newer')]) {
    const [text, btn] = box.children;
    text.textContent = u.error || (u.stage === 'getting' ? `Getting Luna ${u.version}… ${u.percent}%` : `Luna ${u.version} is out.`);
    btn.textContent = !u.easy ? 'See it' : u.error ? 'Try again' : 'Update'; btn.disabled = u.stage === 'getting';
    btn.onclick = () => u.easy ? send('update') : send('open', u.page);
  }
  $('newer').lastElementChild.onclick = () => { try { localStorage.setItem(LATER, u.version); } catch { /* not allowed */ } $('newer').hidden = true; };
}
let known = null; const topup = TopUpdate({app: 'Luna', button: $('topup'), text: 'It’s fetched and checked, and Luna opens again with your settings as they are.', async look() { const r = await send('look'); if (!r.ok) throw new Error(await r.text()); await new Promise(k => setTimeout(k, 400)); return known?.version || ''; }, go: () => known?.easy ? send('update') : send('open', known?.page)});
const line = new EventSource('api/stay');
line.onopen = () => { send('checks', S.checks ? 'on' : 'off').catch(() => {}); send('top', S.onTop ? 'on' : 'off').catch(() => {}); };
line.onmessage = e => {
  const m = JSON.parse(e.data); if (version && m.version !== version) return location.reload(); // a new version took over
  version = $('version').textContent = m.version; known = m.update; showUpdate(m.update); topup.is(m.update?.version); topup.busy(m.update?.stage === 'getting' ? `Getting it… ${m.update.percent}%` : ''); if (m.kind === 'bye') window.close();
};
$('look').addEventListener('click', async () => {
  $('look').disabled = true; $('lookMsg').textContent = 'Looking…';
  try { const r = await send('look'); $('lookMsg').textContent = r.ok ? ($('update').hidden ? 'You have the newest version.' : 'There’s a new version. See the top of this list.') : await r.text(); } catch { $('lookMsg').textContent = 'Luna’s program isn’t running.'; }
  $('look').disabled = false;
});

// ---------- go

build(); sizeSky(); buildFace(); apply(); renderSources(); digitWidth(S.font);
let skyAt = 0, tickAt = 0, rollAt = 0;
requestAnimationFrame(function frame(t) { // a clock is open all day, so nothing is drawn more often than can be seen
  requestAnimationFrame(frame);
  const slow = calm(), d = new Date();
  if (t - skyAt > (slow ? 1000 : falls.length ? 15 : 60)) { sky(t, Math.min(200, t - skyAt)); skyAt = t; }
  if (t - tickAt > (slow || (!S.secs && S.face !== 'clockwork') || !S.clock || S.mode === 'digital' ? 200 : 45)) { tick(d); tickAt = t; }
  moveOrb(t); roll(Math.min(100, t - rollAt)); rollAt = t;
});
document.fonts.ready.then(renderNews);
startOrb().then(() => { if (isLive()) buildFace(); });
loadMaps().then(() => { buildFace(); drawThumbs(); press($('faces'), 'v', S.face); }, () => { /* no pictures, then */ });
fetchAll(); schedule();
