import test from 'node:test';
import assert from 'node:assert/strict';
import { CO, coSunday, coNetPay, coTax, coContributions, coPrima, coCesantias, coSeverance, coSettlement, coOvertime, coLoan, cop0 } from '../src/colombia.js';
import { buildColombiaPages } from '../src/content/colombia.js';

const near = (a, b, d = 1) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`);

test('Colombia: take-home pay with the 2027 rules', () => {
  // Published example for 4 minimum wages: health 346,994, pension 308,439, solidarity 77,110, withholding 145,358.
  const r = coNetPay({ monthly: 4 * CO.sm });
  near(r.health, 346994); near(r.pension, 308439); near(r.solidarity, 77110); near(r.tax, 145358); near(r.net, 6833083); assert.equal(r.aid, 0);
  near(coNetPay({ monthly: CO.sm }).net, CO.sm * 0.92 + CO.aid);
  assert.equal(coNetPay({ monthly: 2 * CO.sm }).aid, CO.aid); assert.equal(coNetPay({ monthly: 2 * CO.sm + 1 }).aid, 0);
  for (const [w, rate] of [[3, 4], [3.5, 4.5], [4.1, 5.5], [10, 5.5], [15, 6], [22, 6.5]]) assert.equal(coContributions(w * CO.sm).healthRate, rate, `${w}`);
  assert.equal(coContributions(30 * CO.sm).health, 25 * CO.sm * 0.065);
});

test('Colombia: withholding caps and brackets', () => {
  const r = coTax({ monthly: 30000000 });
  near(r.exempt, 52.5 * CO.uvt);
  assert.ok(coTax({ monthly: 30000000, dependents: 'yes', interest: 9000000 }).limited);
  assert.ok(coTax({ monthly: 10000000, dependents: 'yes' }).tax < coTax({ monthly: 10000000 }).tax);
  assert.equal(coTax({ monthly: 5000000 }).tax, 0);
});

test('Colombia: benefits, severance and overtime', () => {
  near(coPrima({ monthly: CO.sm }).total, 1111000);
  const c = coCesantias({ monthly: CO.sm }); near(c.fund, 2222000); near(c.interest, 266640);
  assert.equal(coSeverance({ monthly: 3000000, years: 3 }).pay, 7000000); assert.equal(coSeverance({ monthly: 3000000, years: 0, months: 4 }).days, 30);
  assert.equal(coSeverance({ monthly: 10 * CO.sm, years: 2 }).days, 35);
  const s = coSettlement({ monthly: 5000000, yearDays: 180, halfDays: 180, holidayDays: 180 });
  near(s.total, 2500000 + 2500000 + 150000 + 1250000);
  const v = coOvertime({ rate: 90 }).value;
  for (const [k, x] of [['day', 11475], ['night', 16065], ['sundayDay', 19736], ['sundayNight', 24326]]) near(v[k], x);
  assert.equal(coSunday(new Date('2027-06-30')), 90); assert.equal(coSunday(new Date('2027-07-01')), 100);
  near(coLoan({ ea: 24 }).effective, 24, 0.05); assert.equal(cop0(1234567.4), '$1.234.567');
});

test('Colombia pages are complete and unique', () => {
  const all = buildColombiaPages();
  assert.equal(all.length, 10); assert.equal(new Set(all.map((p) => p.title)).size, 10);
  for (const p of all) {
    assert.ok(p.title.length <= 60, `${p.path} title ${p.title.length}`);
    assert.ok(p.description.length > 80 && p.description.length <= 175, `${p.path} description ${p.description.length}`);
    assert.doesNotMatch(p.title + p.description + p.lead + p.calc + p.body + JSON.stringify(p.faq), /NaN|undefined|Infinity|\[object/, p.path);
  }
});
