import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { sitemapNote } from '../src/panel.js';

test('every indexable built page is in the sitemap, with a lastmod, except the ones held back', () => {
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  const locs = new Set([...xml.matchAll(/<loc>https:\/\/cashfigure\.com([^<]+)<\/loc><lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)].map((m) => m[1]));
  assert.equal(locs.size, (xml.match(/<url>/g) || []).length, 'every <url> has a valid lastmod, no duplicates');
  const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const missing = walk('dist').filter((f) => f.endsWith('index.html'))
    .filter((f) => !/<meta name="robots" content="noindex/.test(readFileSync(f, 'utf8')))
    .map((f) => f.slice(4).replace(/index\.html$/, '').replace(/\\/g, '/'))
    .filter((p) => !locs.has(p));
  const held = readFileSync('data/sitemap-hold.txt', 'utf8').split('\n').filter((l) => l.startsWith('/')).sort();
  assert.deepEqual(missing.sort(), held);
  assert.ok(locs.has('/currency-converter/'));
});

test('panel warns when Google read an older, shorter sitemap', () => {
  assert.match(sitemapNote({ lastDownloaded: '2026-12-10', urls: 900, errors: 0 }, 922, true), /Enviar/);
  assert.doesNotMatch(sitemapNote({ lastDownloaded: '2026-12-19', urls: 922, errors: 0 }, 922, true), /Enviar/);
  assert.match(sitemapNote(null, 922, true), /no tiene el sitemap/);
  assert.equal(sitemapNote(undefined, 922, true), '');
});
