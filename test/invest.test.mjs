import { test } from 'node:test';
import assert from 'node:assert/strict';
import { investment, retirementPlan, savingsGoal, cd, apyFromApr, aprFromApy, simpleInterest, cagr, roi, dividends, fire } from '../src/invest.js';

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('investment: lump sum compounds at the yearly rate', () => {
  near(investment({ initial: 10000, ratePct: 7, years: 10 }).balance, 10000 * 1.07 ** 10, 0.05);
});
test('investment: yearly contributions at the start of each year equal the annuity formula', () => {
  near(investment({ contribution: 1000, frequency: 'yearly', timing: 'start', ratePct: 5, years: 10 }).balance, 1000 * ((1.05 ** 10 - 1) / 0.05) * 1.05, 0.05);
});
test('CD, APY, simple interest, CAGR, ROI', () => {
  near(cd({ deposit: 10000, apyPct: 4, months: 12 }).interest, 400, 0.01);
  near(apyFromApr(5, 12), 5.116, 0.001);
  near(aprFromApy(apyFromApr(5, 365), 365), 5, 1e-9);
  near(apyFromApr(5, Infinity), 5.127, 0.001);
  assert.equal(simpleInterest({ principal: 10000, ratePct: 5, years: 3 }).interest, 1500);
  near(cagr({ start: 100, end: 200, years: 5 }), 14.87, 0.01);
  const r = roi({ invested: 10000, returned: 15000, years: 4 });
  assert.equal(r.roiPct, 50); near(r.annualPct, 10.67, 0.01);
});
test('savings goal: deposits plus interest reach the goal', () => {
  const s = savingsGoal({ goal: 20000, initial: 2000, apyPct: 4, years: 3 });
  near(s.deposits + s.interest, 20000, 0.05);
  assert.equal(savingsGoal({ goal: 1000, initial: 5000, apyPct: 4, years: 1 }).monthly, 0);
});
test('FIRE: 25x spending and a known timeline', () => {
  const f = fire({ expenses: 40000, savings: 1000000, annualSavings: 0 });
  assert.equal(f.target, 1000000); assert.equal(f.months, 0);
  assert.equal(fire({ expenses: 40000, savings: 0, annualSavings: 0 }).years, null);
});
test('retirement plan: zero real return is plain arithmetic', () => {
  const r = retirementPlan({ age: 60, retireAge: 65, lifeExpectancy: 85, savings: 100000, monthly: 1000, returnPct: 3, retireReturnPct: 3, inflationPct: 3, income: 30000, otherIncome: 20000 });
  near(r.projected, 160000, 0.5); near(r.needed, 200000, 0.5); near(r.shortfall, 40000, 0.5); near(r.extraMonthly, 40000 / 60, 0.01);
  assert.equal(r.runsOutAge, 81);
});
test('dividends: no growth and no reinvesting pays yield in cash', () => {
  const d = dividends({ initial: 10000, yieldPct: 4, priceGrowthPct: 0, years: 2, drip: false });
  near(d.cash, 800, 0.01); assert.equal(d.value, 10000);
});

import { autoLoan } from '../src/finance.js';
test('auto loan: tax on price minus trade-in, negative equity rolled in', () => {
  const a = autoLoan({ price: 30000, downPayment: 0, tradeIn: 10000, tradeOwed: 12000, taxPct: 5, fees: 0, ratePct: 0, months: 60 });
  assert.equal(a.tax, 1000); assert.equal(a.loan, 33000); near(a.payment, 550, 0.01);
  assert.equal(autoLoan({ price: 30000, downPayment: 0, tradeIn: 10000, taxPct: 5, fees: 0, taxOnTradeIn: false }).tax, 1500);
});
