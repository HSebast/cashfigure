import { test } from 'node:test';
import assert from 'node:assert/strict';
import { taxRefund, eitc, capitalGains, stateGainTax, homePropertyTax } from '../src/ustax.js';

test('Tax refund: withholding minus tax, standard deduction and brackets (2026)', () => {
  // $60,000 single: taxable 43,900 -> 10% x 12,400 + 12% x 31,500 = 1,240 + 3,780 = 5,020
  const r = taxRefund({ year: 2026, status: 'single', wages: 60000, withheld: 6500 });
  assert.equal(r.before, 5020);
  assert.equal(r.refund, 1480);
  assert.equal(taxRefund({ year: 2026, wages: 60000, withheld: 4000 }).refund, -1020);
});

test('Earned income credit and additional child tax credit are refundable', () => {
  assert.equal(eitc({ year: 2026, status: 'single', kids: 1, earned: 13020, agi: 13020 }), 4427);
  assert.equal(eitc({ year: 2026, status: 'single', kids: 1, earned: 60000, agi: 60000 }), 0);
  // MFJ, 2 kids, $40,000: 7,316 - (40,000 - 31,160) x 21.06% = 5,454.30
  assert.equal(eitc({ year: 2026, status: 'mfj', kids: 2, earned: 40000, agi: 40000 }), 5454.3);
  const r = taxRefund({ year: 2026, status: 'mfj', wages: 40000, children: 2, eitcKids: 2, withheld: 2000 });
  assert.equal(r.tax, 0);
  assert.equal(r.actc, 3400); // 2 x $1,700 refundable limit
  assert.equal(r.refund, 2000 + 3400 + 5454.3);
});

test('Long-term capital gains are stacked on taxable income (2026)', () => {
  // Single, $40,000 income -> taxable 23,900; 0% up to 49,450, so a $50,000 gain is 25,550 at 0% and 24,450 at 15%
  const r = capitalGains({ year: 2026, income: 40000, basis: 0, sale: 50000, state: 'texas' });
  assert.equal(r.zeroPart, 25550);
  assert.equal(r.fifteenPart, 24450);
  assert.equal(r.federal, 3667.5);
  assert.equal(r.niit, 0);
  const high = capitalGains({ year: 2026, income: 700000, basis: 0, sale: 100000, state: 'texas' });
  assert.equal(high.twentyPart, 100000);
  assert.equal(high.federal, 20000);
  assert.equal(high.niit, 3800);
});

test('Short-term gains use ordinary brackets; home sale exclusion; NIIT threshold', () => {
  const s = capitalGains({ year: 2026, income: 100000, basis: 0, sale: 10000, longTerm: false, state: 'texas' });
  assert.equal(s.federal, 2200); // 22% bracket, taxable 83,900 + 10,000 stays below 105,700
  const home = capitalGains({ year: 2026, income: 100000, basis: 300000, sale: 700000, homeSale: true, state: 'texas' });
  assert.equal(home.exclusion, 250000);
  assert.equal(home.taxableGain, 150000);
  assert.equal(capitalGains({ year: 2026, status: 'mfj', income: 100000, basis: 300000, sale: 700000, homeSale: true }).taxableGain, 0);
  // NIIT applies to the smaller of the gain or income over $200,000
  assert.equal(capitalGains({ year: 2026, income: 190000, basis: 0, sale: 30000, state: 'texas' }).niit, 760);
});

test('State capital gains rules', () => {
  const g = { year: 2026, income: 80000, gain: 50000 };
  assert.equal(stateGainTax({ ...g, state: 'texas' }).tax, 0);
  assert.equal(stateGainTax({ ...g, state: 'missouri' }).tax, 0);
  assert.equal(stateGainTax({ ...g, state: 'massachusetts' }).tax, 2500);
  assert.equal(stateGainTax({ ...g, state: 'massachusetts', longTerm: false }).tax, 4250);
  assert.equal(stateGainTax({ ...g, state: 'arizona' }).tax, 937.5); // 2.5% x 75%
  assert.equal(stateGainTax({ ...g, state: 'washington' }).tax, 0); // under the deduction
  assert.equal(stateGainTax({ year: 2026, income: 0, gain: 478000, state: 'washington' }).tax, 14000); // 200,000 x 7%
  assert.ok(stateGainTax({ ...g, state: 'california' }).tax > 3000);
});

test('Property tax', () => {
  const p = homePropertyTax({ value: 400000, ratePct: 1.25, exemption: 50000, usRatePct: 0.9 });
  assert.equal(p.year, 4375);
  assert.equal(p.month, 364.58);
  assert.equal(homePropertyTax({ value: 400000, ratePct: 0.9 }).vsUs, 0);
});
