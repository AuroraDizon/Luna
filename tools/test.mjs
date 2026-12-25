// Checks the astronomy against known dates and times: node tools/test.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {planetAngle, moonAngle, moonName} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../web/astro.js', import.meta.url), 'utf8')));
const near = (a, b, off, what) => { const d = Math.abs(((a - b + 540) % 360) - 180); assert(d <= off, `${what}: ${a.toFixed(2)} should be ${b}`); };
for (const [when, angle] of [['2024-04-08T18:21Z', 0], ['2025-03-14T06:55Z', 180], ['2000-01-21T04:40Z', 180], ['2017-08-21T18:30Z', 0]]) near(moonAngle(Date.parse(when)), angle, .6, 'Moon ' + when);
assert.equal(moonName(0), 'New moon'); assert.equal(moonName(359), 'New moon'); assert.equal(moonName(45), 'Waxing crescent'); assert.equal(moonName(200), 'Waning gibbous');
near(planetAngle(2, Date.parse('2024-03-20T03:06Z')), 180, .5, 'Earth at the March equinox');
const meet = Date.parse('2020-11-02T00:00Z'); near(planetAngle(4, meet), planetAngle(5, meet), .5, 'Jupiter and Saturn in line');
console.log('astronomy: ok');
const {sunHeight, moonHeight, nextCrossing} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../web/astro.js', import.meta.url), 'utf8')));
const chicago = [41.85, -87.65], soon = (height, from, when, what) => { const off = Math.abs(nextCrossing(height, Date.parse(from), chicago) - Date.parse(when)) / 6e4; assert(off < 4, `${what} is ${off.toFixed(1)} minutes off`); };
soon(sunHeight, '2026-12-25T06:00Z', '2026-12-25T13:16Z', 'Sunrise'); soon(sunHeight, '2026-12-25T18:00Z', '2026-12-25T22:24Z', 'Sunset'); soon(moonHeight, '2026-12-25T06:00Z', '2026-12-25T14:55Z', 'Moonset');
assert.equal(nextCrossing(sunHeight, Date.parse('2026-12-21T12:00Z'), [80, 0]), null); // polar night
console.log('rising and setting: ok');
