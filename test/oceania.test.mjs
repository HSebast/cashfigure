import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mlsRate, medicareSurcharge, auTaxReturn, soleTraderTax, negativeGearing, mortgageOffset, personalLoan, nesWeeks, auRedundancy,
  rentalYield, nzIncomeTaxSummary, bestSecondaryCode, secondaryTax, nzRedundancy, nzHolidayPay, nzTaxRefund, pirFor, pieTax, auTotalTax,
} from '../src/oceania.js';

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('Medicare levy surcharge 2026-27 tiers (ATO)', () => {
  assert.equal(mlsRate(105000).rate, 0);
  assert.equal(mlsRate(105001).rate, 0.01);
  assert.equal(mlsRate(123001).rate, 0.0125);
  assert.equal(mlsRate(164001).rate, 0.015);
  assert.equal(mlsRate(211000, { family: true, children: 2 }).rate, 0); // 210,000 + 1,500
  assert.equal(medicareSurcharge({ income: 130000 }).surcharge, 1625);
});

test('Tax return: $85,000, $1,500 deductions, $18,000 withheld', () => {
  // Taxable 83,500: 4,020 + 0.30 x 38,500 = 15,570 tax; Medicare 1,670; LITO nil.
  const r = auTaxReturn({});
  assert.equal(r.tax, 15570);
  assert.equal(r.medicare, 1670);
  assert.equal(r.refund, 760);
  assert.equal(auTaxReturn({ privateCover: false, income: 120000, deductions: 0, withheld: 0 }).mls, 1200);
});

test('Sole trader: small business offset capped at $1,000', () => {
  assert.equal(soleTraderTax({ profit: 200000 }).sbito, 1000);
  const r = soleTraderTax({ profit: 40000 });
  near(r.sbito, (40000 - 18200) * 0.15 * 0.16, 0.01);
  near(r.total, auTotalTax(40000) - r.sbito, 0.01);
});

test('Negative gearing saves tax at the marginal rate', () => {
  const r = negativeGearing({ salary: 100000, weeklyRent: 500, interest: 30000, expenses: 6000, depreciation: 0 });
  assert.equal(r.net, -10000);
  near(r.taxSaved, 3200, 0.5); // 30% + 2% Medicare
});

test('Offset: zero offset saves nothing; offset shortens the loan', () => {
  const a = mortgageOffset({ offset: 0, monthlyAdd: 0 });
  assert.equal(a.saved, 0);
  near(a.payment, 3597.3, 0.1);
  const b = mortgageOffset({ offset: 50000, monthlyAdd: 0 });
  assert.ok(b.saved > 0 && b.monthsSaved > 0);
});

test('Personal loan: no fees means the real rate equals the interest rate', () => {
  const r = personalLoan({ establishmentFee: 0, monthlyFee: 0 });
  near(r.realRatePct, 11, 0.001);
  near(r.payment, 434.85, 0.01);
  assert.ok(personalLoan({}).realRatePct > 11);
});

test('NES redundancy weeks and 2026-27 tax-free limit', () => {
  assert.deepEqual([0, 1, 2, 5, 9, 10, 15].map(nesWeeks), [0, 4, 6, 10, 16, 12, 12]);
  const r = auRedundancy({ weeklyPay: 2000, years: 3, payout: 50000 });
  assert.equal(r.taxFreeLimit, 13598 + 3 * 6801);
  assert.equal(r.tax, Math.round((50000 - 34001) * 0.32 * 100) / 100);
});

test('Rental yield', () => {
  const r = rentalYield({ price: 520000, weeklyRent: 500, expenses: 0, vacancyWeeks: 0 });
  near(r.grossPct, 5, 1e-9);
});

test('NZ income tax and ACC (IRD brackets)', () => {
  const r = nzIncomeTaxSummary({ income: 75000 });
  // 1,638 + 6,632.50 + 6,450 = 14,720.50
  assert.equal(r.tax, 14720.5);
  assert.equal(r.acc, 1312.5);
});

test('NZ secondary tax codes follow total income', () => {
  assert.equal(bestSecondaryCode(15000), 'SB');
  assert.equal(bestSecondaryCode(65000), 'SH');
  assert.equal(bestSecondaryCode(200000), 'SA');
  const r = secondaryTax({ mainIncome: 50000, secondIncome: 15000 });
  assert.equal(r.code, 'SH');
  assert.ok(r.diff > 0); // a flat 30% on the whole second job over-deducts
});

test('NZ redundancy uses the extra-pay rate without ACC', () => {
  const r = nzRedundancy({ salary: 80000, years: 5 });
  assert.equal(r.weeks, 12);
  assert.equal(r.rate, 0.33);
  assert.equal(nzRedundancy({ salary: 40000, years: 1 }).rate, 0.175);
});

test('NZ holiday pay: greater of OWP and AWE; 8% on leaving', () => {
  assert.equal(nzHolidayPay({ ordinaryWeekly: 1000, earnings12: 78000, weeksTaken: 1 }).pay, 1500);
  assert.equal(nzHolidayPay({ mode: 'final', ordinaryWeekly: 1000, earnings12: 0, untakenWeeks: 0, sinceAnniversary: 20000 }).pay, 1600);
});

test('NZ tax refund: part-year work is over-taxed', () => {
  assert.ok(nzTaxRefund({ mode: 'partyear', salary: 90000, weeksWorked: 26 }).refund > 0);
  assert.equal(nzTaxRefund({ income: 60000, paye: 0, donations: 300 }).donation, 100);
});

test('NZ PIR thresholds from 1 April 2025', () => {
  assert.equal(pirFor(15600, 30000), 0.105);
  assert.equal(pirFor(15600, 40000), 0.175);
  assert.equal(pirFor(50000, 2000), 0.175);
  assert.equal(pirFor(50000, 30000), 0.28);
  assert.equal(pirFor(90000, 0), 0.28);
  assert.equal(pieTax({ taxable: 50000, pieIncome: 2000, chosen: '0.28' }).extra, 210);
});
