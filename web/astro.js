// Where the planets are around the Sun, and how full the Moon is. Good to a degree or so, which is
// finer than a clock face can show.

const rad = Math.PI / 180;
const days = t => (t - Date.UTC(2000, 0, 1, 12)) / 864e5; // since noon on 1 January 2000
const turn = d => ((d % 360) + 360) % 360;

// The shape of each planet's path: JPL's approximate elements for 1800 to 2050
// (eccentricity, mean longitude, longitude of perihelion; each with its change per century).
export const PLANETS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const ORBITS = [
  [0.20563593, 0.00001906, 252.25032350, 149472.67411175, 77.45779628, 0.16047689],
  [0.00677672, -0.00004107, 181.97909950, 58517.81538729, 131.60246718, 0.00268329],
  [0.01671123, -0.00004392, 100.46457166, 35999.37244981, 102.93768193, 0.32327364],
  [0.09339410, 0.00007882, -4.55343205, 19140.30268499, -23.94362959, 0.44441088],
  [0.04838624, -0.00013253, 34.39644051, 3034.74612775, 14.72847983, 0.21252668],
  [0.05386179, -0.00050991, 49.95424423, 1222.49362201, 92.59887831, -0.41897216],
  [0.04725744, -0.00004397, 313.23810451, 428.48202785, 170.95427630, 0.40805281],
  [0.00859048, 0.00005105, -55.12002969, 218.45945325, 44.96476227, -0.32241464]
];

/** A planet's direction from the Sun, in degrees along the ecliptic. t is a time in milliseconds. */
export function planetAngle(i, t) {
  const c = days(t) / 36525, [e0, e1, l0, l1, p0, p1] = ORBITS[i];
  const e = e0 + e1 * c, near = p0 + p1 * c, m = turn(l0 + l1 * c - near) * rad;
  let E = m;
  for (let n = 0; n < 8; n++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
  const v = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  return turn(v / rad + near);
}

/** How far the Moon has gone round since new: 0 new, 90 first quarter, 180 full. */
export function moonAngle(t) {
  const c = days(t) / 36525;
  const d = turn(297.8501921 + 445267.1114034 * c) * rad;
  const sun = turn(357.5291092 + 35999.0502909 * c) * rad, moon = turn(134.9633964 + 477198.8675055 * c) * rad;
  return turn(d / rad + 6.289 * Math.sin(moon) - 2.100 * Math.sin(sun) + 1.274 * Math.sin(2 * d - moon) +
    0.658 * Math.sin(2 * d) + 0.214 * Math.sin(2 * moon) + 0.110 * Math.sin(d));
}

export function moonName(angle) {
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  for (let i = 0; i < 4; i++) if (Math.abs(((angle - i * 90 + 540) % 360) - 180) < 7) return names[i * 2]; // about half a day either way
  return names[Math.floor(angle / 90) * 2 + 1];
}

// ---- where the Sun and the Moon stand in the sky

const siderealTurn = t => 280.46061837 + 360.98564736629 * days(t); // how far the Earth has turned
function up(lon, lat, t, place) { // the height above the horizon of something at this place on the ecliptic
  const e = 23.4393 * rad, l = lon * rad, b = lat * rad, dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), h = (siderealTurn(t) + place[1]) * rad - ra, p = place[0] * rad;
  return Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(h)) / rad;
}
const sunLon = t => { const d = days(t), g = (357.529 + .98560028 * d) * rad; return 280.459 + .98564736 * d + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g); };
/** How high the Sun's upper edge is, in degrees; place is [latitude, longitude]. Above 0, it's up. */
export const sunHeight = (t, place) => up(sunLon(t), 0, t, place) + .833; // the air bends its light, and it has a size
/** The same for the Moon. */
export function moonHeight(t, place) {
  const c = days(t) / 36525, f = turn(93.2720950 + 483202.0175233 * c) * rad, m = turn(134.9633964 + 477198.8675055 * c) * rad, d = turn(297.8501921 + 445267.1114034 * c) * rad;
  const lat = 5.128 * Math.sin(f) + .281 * Math.sin(m + f) + .278 * Math.sin(m - f) + .173 * Math.sin(2 * d - f), far = 60.27 - 3.28 * Math.cos(m) - .58 * Math.cos(2 * d - m) - .46 * Math.cos(2 * d); // in radii of the Earth
  const h = up(sunLon(t) + moonAngle(t), lat, t, place); return h - Math.cos(h * rad) / far / rad + .833; // it's near enough that where you stand matters
}
/** When a height next goes through the horizon, within the next day and a bit; null if it doesn't. */
export function nextCrossing(height, t, place) {
  const step = 6e5, before = height(t, place) > 0;
  for (let i = 1; i <= 156; i++) if (height(t + i * step, place) > 0 !== before) {
    let a = t + (i - 1) * step, b = t + i * step; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (height(m, place) > 0 === before) a = m; else b = m; } return b;
  }
  return null;
}
