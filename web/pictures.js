// The faces that are pictures: modeled and lit in 3-D for Luna, with the hands drawn on top.
// The petals of the rose face are kept without color and take on the one that's picked.

export const ROSE = '#7434ad';
export const art = (name, small) => `faces/${small ? 'small/' : ''}${name}.webp`;

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** The colors a petal goes through, from its deepest fold to where the light falls on it. */
export function petalColors(color) {
  const c = rgb(color), light = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, avg = (c[0] + c[1] + c[2]) / 3;
  const rich = c.map(v => Math.max(0, avg + (v - avg) * 1.18)), lift = .08 + .22 * (1 - light); // a black rose still needs some light on its edges
  const stops = [[0, rich.map(v => v * .06)], [.30, rich.map(v => v * .36)], [.52, rich.map(v => v * .72)], [.78, c.map(v => (v + (255 - v) * lift * .25) * (1 - .13 * light))], [1, c.map(v => v + (255 - v) * (lift + .10))]];
  const out = new Uint8ClampedArray(768);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 1; while (t > stops[k][0]) k++; const [a, p] = stops[k - 1], [b, q] = stops[k], f = (t - a) / (b - a); for (let j = 0; j < 3; j++) out[i * 3 + j] = p[j] + (q[j] - p[j]) * f; }
  return out;
}

const petals = {}, made = {};
/** The petals in one color, or '' while they're being fetched (then() is called once they're here). */
export function rosePicture(color, small, then) {
  const n = small ? 'small' : 'big', p = petals[n];
  if (!p) {
    const i = new Image(); petals[n] = {}; i.src = art('petals', small);
    i.decode().then(() => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0); petals[n] = {c, g, d: g.getImageData(0, 0, c.width, c.height)}; then?.(); }, () => { delete petals[n]; });
    return '';
  }
  if (!p.d) return '';
  if (made[n]?.color === color) return made[n].url;
  const ramp = petalColors(color), to = p.g.createImageData(p.c.width, p.c.height), a = p.d.data, b = to.data;
  for (let i = 0; i < a.length; i += 4) if (b[i + 3] = a[i + 3]) { const v = a[i] * 3; b[i] = ramp[v]; b[i + 1] = ramp[v + 1]; b[i + 2] = ramp[v + 2]; }
  p.g.putImageData(to, 0, 0); made[n] = {color, url: p.c.toDataURL('image/webp', .93)}; return made[n].url;
}
