import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateAustraliaPay, incomeTax, lito, medicareLevy, helpRepayment, stampDuty, australiaMortgage } from '../src/australia.js';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('2026-27 resident income tax matches the ATO table', () => {
  near(incomeTax(18200), 0);
  near(incomeTax(45000), 4020);
  near(incomeTax(135000), 31020);
  near(incomeTax(190000), 51370);
  near(incomeTax(200000), 55870); // 51,370 + 45% of 10,000
});

test('Low income tax offset, Medicare levy and HELP', () => {
  near(lito(30000), 700);
  near(lito(45000), 325);
  near(lito(60000), 100); // 325 - 1.5% of 15,000
  near(lito(70000), 0);
  near(medicareLevy(28000), 0);
  near(medicareLevy(30000), 198.9); // 10% of (30,000 - 28,011)
  near(medicareLevy(80000), 1600);
  near(helpRepayment(69000), 0);
  near(helpRepayment(100000), 4570.8); // 15% of (100,000 - 69,528)
  near(helpRepayment(150000), 9028 + 0.17 * (150000 - 129717));
  near(helpRepayment(200000), 20000);
});

test('Take-home pay: $80,000 and $60,000 salaries', () => {
  const r = calculateAustraliaPay({ salary: 80000, frequency: 'fortnightly' });
  near(r.annual.tax, 14520);
  near(r.annual.medicare, 1600);
  near(r.annual.net, 63880);
  near(r.perCheck.net, 2456.92);
  near(r.annual.super, 9600);
  const low = calculateAustraliaPay({ salary: 60000, frequency: 'annual' });
  near(low.annual.tax, 8420); // 4,020 + 4,500 - 100 LITO
  // Package including 12% super: $112,000 package = $100,000 base.
  near(calculateAustraliaPay({ salary: 112000, superIncluded: true, frequency: 'annual' }).annual.gross, 100000);
  // Hourly with overtime at 1.5x: 38h x $30 + 2h x $45 per week.
  near(calculateAustraliaPay({ mode: 'hourly', rate: 30, hoursPerWeek: 38, overtimeHours: 2, frequency: 'weekly' }).perCheck.gross, 1230);
  // Salary sacrifice lowers taxable income and counts for HELP.
  const s = calculateAustraliaPay({ salary: 100000, sacrificePct: 10, help: true, frequency: 'annual' });
  near(s.taxable, 90000);
  near(s.annual.help, helpRepayment(100000));
});

test('Stamp duty: general and owner-occupier rates', () => {
  // NSW 2026-27: 11,602 + 4.5% of (800,000 - 387,000)
  near(stampDuty({ state: 'new-south-wales', price: 800000 }).duty, 30187);
  // VIC: 960k-2M band is 5.5% of the whole price; PPR concession up to $550,000.
  near(stampDuty({ state: 'victoria', price: 1000000 }).duty, 55000);
  near(stampDuty({ state: 'victoria', price: 500000 }).duty, 21970);
  near(stampDuty({ state: 'victoria', price: 500000, ownerOccupier: false }).duty, 25070);
  // QLD home concession vs general at $500,000.
  near(stampDuty({ state: 'queensland', price: 500000, ownerOccupier: false }).duty, 15925);
  near(stampDuty({ state: 'queensland', price: 500000 }).duty, 8750);
  // SA: 21,330 + 5.5% of 300,000
  near(stampDuty({ state: 'south-australia', price: 800000 }).duty, 37830);
  // NT formula: (0.06571441 V^2) + 15V with V in thousands; 4.95% from $525,000.
  near(stampDuty({ state: 'northern-territory', price: 400000 }).duty, 16514.31);
  near(stampDuty({ state: 'northern-territory', price: 700000 }).duty, 34650);
  // ACT owner-occupier vs investor at $600,000.
  near(stampDuty({ state: 'australian-capital-territory', price: 600000 }).duty, 12728);
  near(stampDuty({ state: 'australian-capital-territory', price: 600000, ownerOccupier: false }).duty, 15720);
  // Per $100 "or part": WA rounds the excess up.
  near(stampDuty({ state: 'western-australia', price: 400050 }).duty, 11115 + 0.0475 * 40100);
});

test('Stamp duty: first home buyer concessions', () => {
  near(stampDuty({ state: 'new-south-wales', price: 800000, firstHome: true }).duty, 0);
  // NSW official example for 2026-27: $850,000 -> $9,796.75
  near(stampDuty({ state: 'new-south-wales', price: 850000, firstHome: true }).duty, 9796.75);
  near(stampDuty({ state: 'victoria', price: 600000, firstHome: true }).duty, 0);
  near(stampDuty({ state: 'victoria', price: 675000, firstHome: true }).duty, (2870 + 0.06 * 545000) / 2);
  near(stampDuty({ state: 'queensland', price: 700000, firstHome: true }).duty, 0);
  near(stampDuty({ state: 'queensland', price: 750000, firstHome: true }).duty, 19600 - 8675);
  near(stampDuty({ state: 'western-australia', price: 700000, firstHome: true }).duty, 16150);
  near(stampDuty({ state: 'australian-capital-territory', price: 1500000, firstHome: true }).duty, 0);
  near(stampDuty({ state: 'south-australia', price: 500000, firstHome: true }).duty, 21330);
});

test('Mortgage repayments and cash needed', () => {
  // $480,000 at 6% over 30 years, monthly: 2,877.84
  const m = australiaMortgage({ state: 'victoria', price: 600000, depositPct: 20, ratePct: 6, years: 30 });
  near(m.payment, 2877.84);
  near(m.cashNeeded, 120000 + 31070);
  assert.equal(m.lmiLikely, false);
  assert.equal(australiaMortgage({ state: 'victoria', price: 600000, depositPct: 10 }).lmiLikely, true);
  const f = australiaMortgage({ state: 'victoria', price: 600000, depositPct: 20, ratePct: 6, years: 30, frequency: 'fortnightly' });
  assert.ok(f.payment > 1320 && f.payment < 1330, `fortnightly ${f.payment}`);
});
