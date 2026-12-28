import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CPI, CPI_RATES } from '../src/data/cpi.js';
import { amortization, extraPayment, refinance, affordFor, affordMultiple, caMinDown, dti, cardInterest, inflation, salesTax } from '../src/tools.js';
import { SALES_TAX } from '../src/data/sales-tax.js';
import { STATE_LIST } from '../src/data/states.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('Amortization matches the annuity formula and pays the loan off', () => {
  const a = amortization({ principal: 200000, ratePct: 6, years: 30 });
  near(a.payment, 1199.10);
  assert.equal(a.months, 360);
  near(a.monthly[0].interest, 1000);
  assert.equal(a.yearly.at(-1).balance, 0);
  // Canadian semi-annual compounding gives a lower payment than monthly compounding at the same rate.
  assert.ok(amortization({ principal: 200000, ratePct: 5, years: 25, compounding: 'semi' }).payment < amortization({ principal: 200000, ratePct: 5, years: 25 }).payment);
  near(amortization({ principal: 100000, ratePct: 5, years: 25, compounding: 'semi' }).payment, 581.60);
});

test('Extra payments and refinance', () => {
  const e = extraPayment({ principal: 200000, ratePct: 6, years: 30, extraMonthly: 100 });
  assert.ok(e.monthsSaved === 65 && e.interestSaved > 49000);
  const r = refinance({ balance: 300000, currentRatePct: 7.5, remainingYears: 30, newRatePct: 6.5, newYears: 30, closingCosts: 5000 });
  near(r.monthlySavings, 2097.64 - 1896.20, 0.02);
  assert.equal(r.breakEven, Math.ceil(5000 / r.monthlySavings));
});

test('Affordability respects lender ratios', () => {
  const us = affordFor('us', { income: 120000, debts: 0, down: 100000, ratePct: 7, years: 30, taxPct: 1, insuranceYear: 1800 });
  assert.ok(us.testPayment <= 120000 / 12 * 0.28 + 0.01);
  const withDebt = affordFor('us', { income: 120000, debts: 1000, down: 100000, ratePct: 7, years: 30, taxPct: 1, insuranceYear: 1800 });
  assert.ok(withDebt.price < us.price);
  const ca = affordFor('ca', { income: 100000, debts: 0, down: 50000, ratePct: 4.39, years: 25, taxPct: 1, otherMonthly: 150 });
  assert.equal(ca.testRate, 6.39);
  assert.ok(ca.testPayment <= 100000 / 12 * 0.39 + 0.01);
  assert.ok(50000 >= caMinDown(ca.price));
  assert.equal(caMinDown(600000), 35000);
  assert.equal(affordMultiple({ income: 50000, multiple: 4.5, deposit: 20000, ratePct: 5, years: 25 }).price, 245000);
});

test('DTI, card interest, inflation and sales tax', () => {
  const d = dti({ income: 60000, housing: 1500, car: 300 });
  near(d.back, 36); assert.equal(d.rating, 'good');
  near(cardInterest({ balance: 3650, aprPct: 20, days: 30 }).thisMonth, 60);
  assert.ok(cardInterest({ balance: 5000, aprPct: 24, payment: 50 }).never);
  near(inflation({ amount: 100, from: 2020, to: 2024 }).value, 121.20, 0.05);
  assert.deepEqual(salesTax({ amount: 108.25, ratePct: 8.25, mode: 'remove' }), { net: 100, tax: 8.25, gross: 108.25 });
  for (const s of STATE_LIST) assert.ok(SALES_TAX[s.slug], s.slug);
});

test('studentLoanPayoff writes off or clears', async () => {
  const { studentLoanPayoff } = await import('../src/tools.js');
  const repay = (i) => Math.max(0, (i - 28470) * 0.09);
  const big = studentLoanPayoff({ balance: 50000, income: 35000, ratePct: 6, growthPct: 2, writeOffYears: 30, repayFor: repay });
  assert.equal(big.cleared, false); assert.ok(big.writtenOff > 0);
  const small = studentLoanPayoff({ balance: 5000, income: 60000, ratePct: 4, growthPct: 2, writeOffYears: 30, repayFor: repay });
  assert.equal(small.cleared, true); assert.equal(small.writtenOff, 0);
});

test('UK inflation follows the ONS headline CPI, not CPIH', () => {
  // Published yearly rates (D7G7) and the index (D7BT) must agree, allowing for the index being rounded to 0.1.
  for (const [y, rate] of Object.entries(CPI_RATES.uk)) assert.ok(Math.abs((CPI.uk[y] / CPI.uk[y - 1] - 1) * 100 - rate) < 0.15, y);
});
