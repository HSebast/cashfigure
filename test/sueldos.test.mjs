import test from 'node:test';
import assert from 'node:assert/strict';
import { SUELDOS } from '../src/data/sueldos.js';
import { buildSpainSalaryPages, buildMonthlySalaryPages } from '../src/content/sueldos.js';
import { clNetPay, peNetPay } from '../src/cl-pe.js';
import { esNetPay, mxNetPay, esDefaultYear } from '../src/es-mx.js';

const text = (h) => h.replace(/<[^>]+>/g, ' ');
const sets = { es: buildSpainSalaryPages(), ...Object.fromEntries(Object.keys(SUELDOS).filter((r) => r !== 'es').map((r) => [r, buildMonthlySalaryPages(r)])) };

test('Spain: 30.000 € in 2026 worked by hand', () => {
  // SS 6.5% = 1,950. Net work income after 2,000 of expenses = 26,050.
  // Scale: 12,450 at 19% + 7,750 at 24% + 5,850 at 30% = 5,980.50; less the personal minimum 5,550 at 19% = 1,054.50 -> 4,926.
  const r = esNetPay({ gross: 30000, payments: 12, year: 2026 });
  assert.equal(Math.round(r.ss.total), 1950);
  assert.equal(Math.round(r.tax), 4926);
  assert.equal(Math.round(r.net), 23124);
});

for (const [region, pages] of Object.entries(sets)) {
  test(`${region}: salary pages are complete, unique and free of broken values`, () => {
    const s = SUELDOS[region];
    assert.equal(pages.length, 1 + s.amounts.length + s.nets.length);
    for (const key of ['path', 'title', 'h1', 'description', 'lead']) assert.equal(new Set(pages.map((p) => p[key])).size, pages.length, key);
    const paths = new Set(pages.map((p) => p.path));
    for (const p of pages) {
      assert.ok(p.title.length <= 60, `${p.path} title ${p.title.length}`);
      assert.ok(p.description.length <= 160, `${p.path} description ${p.description.length}`);
      const all = [p.title, p.description, p.lead, text(p.body), ...p.faq.flatMap((f) => [f.q, f.a])].join(' ');
      assert.doesNotMatch(all, /NaN|undefined|Infinity|\[object|de el /, p.path);
      for (const [, href] of p.body.matchAll(/href="([^"]+)"/g)) if (/\/sueldo-(neto|bruto|liquido)\//.test(href)) assert.ok(paths.has(href), `${p.path} -> ${href}`);
    }
  });
}

test('net to gross pages reach the target pay', () => {
  for (const [region, netOf, step] of [
    ['es', (g) => esNetPay({ gross: g, payments: 12, year: esDefaultYear() }).monthly, 10],
    ['mx', (g) => mxNetPay({ monthly: g }).net, 1],
    ['cl', (g) => clNetPay({ monthly: g }).net, 1000],
    ['pe', (g) => peNetPay({ monthly: g }).net, 1],
  ]) for (const n of SUELDOS[region].nets) {
    const page = sets[region].find((p) => p.path === `${SUELDOS[region].gross}${n}/`);
    const g = Number(page.lead.match(/(?:unos|de unos) (?:\$|S\/\s)?([\d.,]+)/)[1].replace(/[.,]/g, ''));
    assert.ok(netOf(g) >= n - 0.5 && netOf(g - step - 1) < n, `${page.path} ${g}`);
  }
});
