import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const lines = (f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('/'));
const noindex = lines('data/noindex.txt');
const merged = lines('data/merged.txt').map((l) => l.split(' '));
const page = (p) => readFileSync(`dist${p}index.html`, 'utf8');
const xml = readFileSync('dist/sitemap.xml', 'utf8');

test('noindex pages are published, tagged noindex and out of the sitemap', () => {
  assert.equal(new Set(noindex).size, noindex.length);
  for (const p of noindex) {
    assert.match(page(p), /<meta name="robots" content="noindex">/, p);
    assert.ok(!xml.includes(`cashfigure.com${p}<`), p);
  }
});

test('merged pages redirect to a page that exists and Google can index', () => {
  const redirects = readFileSync('dist/_redirects', 'utf8');
  const old = new Set(merged.map(([from]) => from));
  for (const [from, to] of merged) {
    assert.ok(!existsSync(`dist${from}index.html`), from);
    assert.ok(!old.has(to) && !noindex.includes(to), to);
    assert.match(page(to), /<meta name="robots" content="index/, to);
    assert.ok(redirects.includes(`\n${from} ${to} 301\n`), from);
    assert.ok(!xml.includes(`cashfigure.com${from}<`), from);
  }
});

test('no page, menu or search result points to a merged page', () => {
  const olds = merged.map(([from]) => from);
  const files = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html') && !f.startsWith('panel'));
  for (const f of files) {
    const html = readFileSync(`dist/${f}`, 'utf8');
    const urls = new Set([...html.matchAll(/(?:href|"item")(?:=|:)"(?:https:\/\/cashfigure\.com)?([^"#]+)"/g)].map((m) => m[1]));
    for (const p of olds) assert.ok(!urls.has(p), `${f} -> ${p}`);
  }
  const search = readFileSync('dist/search-index.json', 'utf8');
  for (const p of olds) assert.ok(!search.includes(`"${p}"`), p);
});
