import test from 'node:test';
import assert from 'node:assert/strict';
import { CL, clTax, clNetPay, clBonus, clOvertime, clSettlement, clMortgage, clp0, peTax, peNetPay, pePension, peBonus, peCts, peSettlement, peOvertime, peLoan, pen2 } from '../src/cl-pe.js';
import { buildChilePages } from '../src/content/chile.js';
import { buildPeruPages } from '../src/content/peru.js';

const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`);

test('Chile: impuesto único matches the SII table for January 2027 (UTM $73.239)', () => {
  const sii = [[988726.5, 4, 39549.06], [2197170, 8, 127435.86], [3661950, 13.5, 328843.11], [5126730, 23, 815882.46], [6591510, 30.4, 1303654.2], [8788680, 35, 1707933.48], [22704090, 40, 2843137.98]];
  sii.forEach(([from, rate, minus], i) => { const [u, r, m] = CL.tax[i + 1]; near(u * CL.utm, from); assert.equal(r, rate); near(m * CL.utm, minus); });
  assert.equal(clTax(988726).tax, 0);
  near(clTax(3000000).tax, 3000000 * 0.08 - 127435.86);
  // No jump at the edge of a bracket.
  for (const [u] of CL.tax.slice(1)) near(clTax(u * CL.utm - 1).tax, clTax(u * CL.utm + 1).tax, 1);
});

test('Chile: take-home pay, gratificación, overtime and finiquito', () => {
  const r = clNetPay({ monthly: 1000000 });
  near(r.pension, 112700); near(r.health, 70000); near(r.afc, 6000); near(r.net, 811300);
  assert.equal(clNetPay({ monthly: 1000000, contract: 'fijo' }).afc, 0);
  near(clNetPay({ monthly: 9000000 }).pension, 90 * CL.uf * 0.1127);
  near(clBonus({ base: 1000000 }).bonus, 219114.73); near(clBonus({ base: 600000 }).bonus, 150000);
  near(clOvertime({ base: 900000, hours: 1 }).extra, 7500);
  const f = clSettlement({ monthly: 1000000, years: 3, months: 7, sinceMonths: 6 });
  assert.equal(f.severance, 4000000); assert.equal(f.noticePay, 1000000); near(f.holidays, 7.5 * 1.4 * 1000000 / 30);
  assert.equal(clSettlement({ years: 20 }).paidYears, 11); assert.equal(clSettlement({ years: 5, reason: 'renuncia' }).severance, 0);
  assert.equal(clSettlement({ years: 0, months: 8 }).severance, 0);
  assert.equal(clMortgage({ price: 3000 }).loan, 2400); assert.equal(clp0(1234567.4), '$1.234.567');
});

test('Perú: quinta categoría, pension and benefits', () => {
  near(peTax({ monthly: 3500 }).tax, 728); // 49,000 - 39,900 (7 UIT of 5,700) = 9,100 at 8%
  near(peTax({ monthly: 5000 }).tax, 28500 * 0.08 + 1600 * 0.14);
  near(peNetPay({ monthly: 3500, pension: 'profuturo' }).net, 3500 * (1 - 0.1 - 0.0169 - 0.0112) - 728 / 12);
  near(peNetPay({ monthly: 1230, pension: 'onp' }).net, 1230 * 0.87);
  near(pePension(20000).insurance, 12732.7 * 0.0112);
  near(peBonus({ monthly: 3000 }).total, 3270); near(peBonus({ monthly: 3000, months: 3, eps: 'yes' }).total, 1500 * 1.0675);
  near(peCts({ monthly: 3000 }).total, 1750);
  near(peSettlement({ monthly: 3000, reason: 'despido', years: 2, months: 6 }).severance, 11250);
  assert.equal(peSettlement({ monthly: 3000, reason: 'despido', years: 20 }).severance, 36000);
  near(peOvertime({ monthly: 2400, first: 2, later: 1 }).total, 25 + 13.5);
  near(peLoan({ amount: 10000, tea: 30, months: 24 }).effective, 30, 0.05);
  assert.equal(pen2(1234.5), 'S/\u00a01,234.50');
});

test('Chile and Perú pages are complete and unique', () => {
  const all = [...buildChilePages(), ...buildPeruPages()];
  assert.equal(all.length, 19);
  assert.equal(new Set(all.map((p) => p.title)).size, all.length);
  for (const p of all) {
    assert.ok(p.title.length <= 60, `${p.path} title ${p.title.length}`);
    assert.ok(p.description.length > 80 && p.description.length <= 175, `${p.path} description ${p.description.length}`);
    assert.doesNotMatch(p.title + p.description + p.lead + p.calc + p.body + JSON.stringify(p.faq), /NaN|undefined|Infinity|\[object/, p.path);
  }
});
