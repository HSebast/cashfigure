import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget, savingsChallenge, emergencyFund, electricity, evVsGas, socialSecurity, rmd, rothIra, withdrawal, convert, pipValue } from '../src/life.js';

test('Budget, challenge, emergency fund, electricity and EV', () => {
  assert.deepEqual([budget({ income: 5000 }).needs, budget({ income: 5000 }).wants, budget({ income: 5000 }).savings], [2500, 1500, 1000]);
  assert.equal(savingsChallenge({}).total, 1378);
  assert.equal(savingsChallenge({ reverse: true }).rows[0].amount, 52);
  assert.equal(emergencyFund({ expenses: 3000, months: 6, saved: 3000, monthly: 500 }).monthsToGoal, 30);
  assert.equal(electricity({ watts: 1000, hours: 1, ratePct: 20 }).day, 0.2);
  const e = evVsGas({ miles: 10000, mpg: 25, gasPrice: 4, miPerKwh: 4, ratePct: 20, chargeLossPct: 0 });
  assert.equal(e.gas, 1600); assert.equal(e.ev, 500);
});

test('Social Security follows the 2027 PIA formula and claiming-age rules', () => {
  // $48,240 a year = AIME $4,020: 0.9 × 1,340 + 0.32 × 2,680 = 2,063.60
  const r = socialSecurity({ salary: 48240 });
  assert.equal(r.pia, 2063);
  assert.equal(r.at62, Math.floor(2063.6 * 0.7));
  assert.equal(r.at70, Math.floor(2063.6 * 1.24));
  assert.equal(socialSecurity({ salary: 1e6 }).atFra, 4188);
});

test('RMD, Roth IRA and withdrawals', () => {
  assert.equal(rmd({ balance: 265000, age: 73 }).amount, 10000);
  const r = rothIra({ age: 64, retireAge: 65, balance: 0, yearly: 1000, returnPct: 10 });
  assert.equal(r.balance, 1100);
  assert.equal(withdrawal({ balance: 12000, monthly: 1000, returnPct: 0, inflationPct: 0 }).months, 12);
});

test('Currency conversion and pip value', () => {
  const rates = { USD: 1, EUR: 0.9, JPY: 150, GBP: 0.8 };
  assert.ok(Math.abs(convert({ amount: 90, from: 'EUR', to: 'USD', rates }).value - 100) < 1e-9);
  assert.equal(pipValue({ base: 'EUR', quote: 'USD', lots: 1, rates }).perPip, 10);
  assert.equal(pipValue({ base: 'USD', quote: 'JPY', lots: 1, rates }).perPip, 6.67);
});
