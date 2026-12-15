import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addRemoveTax, caSalesTax, carLoan, tfsaRoom, redundancyPay, rrsp } from '../src/intl.js';

test('VAT, GST and Canadian sales tax', () => {
  assert.deepEqual(addRemoveTax(100, 20), { net: 100, tax: 20, gross: 120 });
  assert.equal(addRemoveTax(110, 10, 'remove').tax, 10);
  assert.equal(caSalesTax({ amount: 100, province: 'ontario' }).gross, 113);
  assert.equal(caSalesTax({ amount: 100, province: 'quebec' }).pst, 9.98);
});

test('Car loan payment matches the standard annuity formula', () => {
  const r = carLoan({ price: 20000, ratePct: 6, months: 60 });
  assert.ok(Math.abs(r.payment - 386.66) < 0.01);
  assert.ok(carLoan({ price: 20000, ratePct: 6, months: 60, balloonPct: 30 }).payment < r.payment);
});

test('TFSA room and statutory redundancy pay', () => {
  assert.equal(tfsaRoom({ birthYear: 1980 }).total, 116500);
  assert.equal(redundancyPay({ age: 45, years: 10, weeklyPay: 700 }).pay, 8400);
  assert.equal(redundancyPay({ age: 61, years: 25, weeklyPay: 2000 }).pay, 751 * 30);
  assert.equal(redundancyPay({ age: 30, years: 1, weeklyPay: 500 }).eligible, false);
});

test('RRSP refund is close to the marginal rate', () => {
  const r = rrsp({ province: 'alberta', income: 100000, contribution: 1000 });
  assert.ok(Math.abs(r.refund - 305) < 2); // 20.5% federal + 10% Alberta
});
