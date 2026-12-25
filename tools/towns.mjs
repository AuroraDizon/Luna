// Makes towns.gz, the list of towns Luna looks in. The towns come from GeoNames (CC BY 4.0), by way of two npm
// packages: cities.json (every town with more than about 500 people) and all-the-cities (how many live there).
//   node tools/towns.mjs FOLDER   where FOLDER is one in which you ran: npm install cities.json all-the-cities
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';
const {fold} = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../web/fold.js', import.meta.url), 'utf8')));
const need = createRequire(resolve(process.argv[2]) + '/x.js'), towns = need('cities.json'), admin = need('cities.json/admin1.json'), old = need('all-the-cities');
const country = new Intl.DisplayNames('en', {type: 'region'}), area = new Map(admin.map(a => [a.code, a.name]));

// what people who live there call some of the towns that the list has in English
const HOME = {Munich: 'München', Cologne: 'Köln', Nuremberg: 'Nürnberg', Hanover: 'Hannover', Vienna: 'Wien', Zürich: 'Zuerich', Geneva: 'Genève|Genf', Bern: 'Berne', Basel: 'Bâle', Rome: 'Roma', Milan: 'Milano', Florence: 'Firenze', Naples: 'Napoli', Turin: 'Torino', Venice: 'Venezia', Genoa: 'Genova', Prague: 'Praha', Warsaw: 'Warszawa', 'Kraków': 'Cracow', Copenhagen: 'København', Gothenburg: 'Göteborg', Lisbon: 'Lisboa', Seville: 'Sevilla', Brussels: 'Bruxelles|Brussel', Antwerp: 'Antwerpen|Anvers', Ghent: 'Gent', Bruges: 'Brugge', 'The Hague': 'Den Haag', Athens: 'Athina', Bucharest: 'București', Belgrade: 'Beograd', Moscow: 'Moskva', 'Saint Petersburg': 'Sankt Peterburg', Kyiv: 'Kiev', Mumbai: 'Bombay', Chennai: 'Madras', Kolkata: 'Calcutta', Bengaluru: 'Bangalore', Beijing: 'Peking', Guangzhou: 'Canton', 'Mexico City': 'Ciudad de México', Cairo: 'Al Qahirah', 'Ho Chi Minh City': 'Saigon', 'New York City': 'New York NYC', Istanbul: 'Constantinople', Jerusalem: 'Yerushalayim'};

const known = new Map(); // by name and country
for (const c of old) for (const n of new Set([fold(c.name), fold(c.altName || '')])) if (n) { const k = n + '/' + c.country; if (!known.has(k)) known.set(k, []); known.get(k).push(c); }
const regions = new Map(), list = [];
for (const t of towns) {
  const lat = +t.lat, lon = +t.lng, key = fold(t.name); if (!key) continue;
  let people = 0, other = ''; for (const c of known.get(key + '/' + t.country) || []) { const [x, y] = c.loc.coordinates; if (Math.abs(x - lon) < .15 && Math.abs(y - lat) < .15 && c.population >= people) { people = c.population; other = c.altName || ''; } }
  const place = `${t.country}.${t.admin1}`; if (!regions.has(place)) { const n = area.get(place) || '', land = country.of(t.country); regions.set(place, [n, land, fold(`${n} ${t.country === 'US' || t.country === 'CA' || t.country === 'AU' ? t.admin1 : ''} ${land} ${t.country}${t.country === 'US' ? ' usa' : t.country === 'GB' ? ' uk' : ''}`)]); }
  const keys = [...new Set([key, fold(other), ...(people > 1e5 && HOME[t.name] || '').split('|').map(fold)])].filter(Boolean); list.push({name: t.name, keys, place, lat, lon, people});
}
list.sort((a, b) => b.people - a.people || (a.name < b.name ? -1 : 1)); // the biggest first
const at = [...regions.keys()], clean = s => s.replace(/[\t\n|]/g, ' ');
const text = at.map(k => regions.get(k).map(clean).join('\t')).join('\n') + '\n\n' + list.map(t => [clean(t.name), t.keys.length === 1 && t.keys[0] === t.name.toLowerCase() ? '' : t.keys.join('|'), at.indexOf(t.place), t.lat.toFixed(2), t.lon.toFixed(2)].join('\t')).join('\n') + '\n';
const packed = gzipSync(text, {level: 9}); writeFileSync(new URL('../towns.gz', import.meta.url), packed);
console.log(`${list.length} towns, ${(packed.length / 1e6).toFixed(1)} MB`);
