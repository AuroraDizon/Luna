// Reading news feeds: RSS and Atom, and finding the feed when all we have is a website's address.
// Feeds are written by strangers, so everything taken from them ends up as plain text.

const enc = s => 'api/feed?u=' + encodeURIComponent(s);

/** What was typed, as a web address, or '' if it can't be one. */
export function cleanAddress(s) {
  s = s.trim().replace(/^feed:(\/\/)?(?=https?:)/i, '').replace(/^feed:\/\//i, 'https://');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !u.username && (u.hostname.includes('.') || u.hostname === 'localhost') ? u.href : ''; } catch { return ''; }
}

export const webLink = (s, base) => { try { const u = new URL(s, base); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };

async function get(url) {
  const r = await fetch(enc(url));
  if (!r.ok) throw new Error((await r.text()).trim() || 'Couldn’t reach that site.');
  const bytes = new Uint8Array(await r.arrayBuffer()), kind = r.headers.get('X-Kind') || '';
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  const set = /charset=["']?([\w-]+)/i.exec(kind)?.[1] || /<\?xml[^>]*encoding=["']([\w-]+)/i.exec(head)?.[1] || /<meta[^>]*charset=["']?([\w-]+)/i.exec(head)?.[1] || 'utf-8';
  let text; try { text = new TextDecoder(set).decode(bytes); } catch { text = new TextDecoder().decode(bytes); }
  return {text: text.replace(/^[\ufeff\s]+/, ''), final: r.headers.get('X-Final') || url};
}

// titles can hold markup of their own, or have it written out as text
const plain = s => { s = s || ''; if (/[<&]/.test(s)) s = new DOMParser().parseFromString(s, 'text/html').body.textContent; return s.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim(); };
const OTHER = /mrss|itunes|search\.yahoo/; // <media:title> names the picture, not the story
const kids = (n, name) => [...n.children].filter(c => c.localName === name && !OTHER.test(c.namespaceURI || ''));
const first = (n, ...names) => { for (const k of names) { const t = kids(n, k)[0]?.textContent?.trim(); if (t) return t; } return ''; };

/** The headlines in a feed, newest first, or null if this isn't one. */
export function parse(text, base) {
  const doc = new DOMParser().parseFromString(text, 'text/xml'), top = doc.documentElement;
  if (!top || !/^(rss|feed|RDF)$/i.test(top.localName) || doc.querySelector('parsererror')) return null;
  const home = kids(top, 'channel')[0] || top, all = [...doc.getElementsByTagNameNS('*', 'item'), ...doc.getElementsByTagNameNS('*', 'entry')];
  const now = Date.now(), items = all.map(n => {
    const links = kids(n, 'link'), l = links.find(x => !x.getAttribute('rel') || x.getAttribute('rel') === 'alternate') || links[0];
    const guid = kids(n, 'guid')[0], id = guid && guid.getAttribute('isPermaLink') !== 'false' && /^https?:/i.test(guid.textContent.trim()) ? guid.textContent.trim() : '';
    const where = l?.getAttribute('href') || l?.textContent.trim() || id;
    let title = plain(first(n, 'title')); if (!title) { title = plain(first(n, 'description', 'summary')); if (title.length > 140) title = title.slice(0, 140).trim() + '…'; }
    return {title, link: where ? webLink(where, base) : '', t: Math.min(now, Date.parse(first(n, 'pubDate', 'published', 'date', 'updated')) || 0)};
  }).filter(x => x.title);
  return {name: plain(first(home, 'title')), items: items.sort((a, b) => b.t - a.t)};
}

export async function readFeed(url) {
  const {text, final} = await get(url), f = parse(text, final);
  if (!f) throw new Error('There’s no feed at that address.');
  return f;
}

/** Reads the address as a feed, or looks for the feed of the website that's there. */
export async function findFeed(url) {
  const {text, final} = await get(url), f = parse(text, final);
  if (f) return {...f, url};
  const links = [...new DOMParser().parseFromString(text, 'text/html').querySelectorAll('link[rel~="alternate"]')].filter(l => /rss|atom/i.test(l.type))
    .map(l => ({url: webLink(l.getAttribute('href'), final), late: /comment/i.test(l.title + l.getAttribute('href'))})).sort((a, b) => a.late - b.late).map(l => l.url);
  const tries = [...links.slice(0, 4), ...['/feed', '/rss', '/rss.xml', '/feed.xml', '/atom.xml', '/index.xml'].map(p => new URL(p, final).href)];
  for (const u of new Set(tries.filter(Boolean))) { try { return {...await readFeed(u), url: u}; } catch { /* the next one, then */ } }
  throw new Error('Couldn’t find a news feed there.');
}
