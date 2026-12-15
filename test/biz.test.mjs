import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paypalFee, ebayFee, etsyFee, youtube, raise, freelanceRate, breakEven, npv, irr, payback, parseFlows } from '../src/biz.js';

test('PayPal fees both ways', () => {
  assert.equal(paypalFee({ amount: 100 }).fee, 3.98);
  assert.equal(paypalFee({ amount: 100, type: 'goods' }).fee, 2.99);
  assert.equal(paypalFee({ amount: 100, international: true }).fee, 5.48);
  const ask = paypalFee({ amount: 100, mode: 'ask' });
  assert.equal(paypalFee({ amount: ask.charge }).net, 100);
});

test('eBay and Etsy fees', () => {
  const e = ebayFee({ price: 100, shipping: 0, taxPct: 0 });
  assert.equal(e.fvf, 13.6); assert.equal(e.orderFee, 0.4);
  assert.equal(ebayFee({ price: 8 }).orderFee, 0.3);
  assert.equal(ebayFee({ price: 10000 }).fvf, 7500 * 0.136 + 2500 * 0.0235);
  assert.equal(ebayFee({ price: 200, category: 'sneakers' }).fees, 16);
  const t = etsyFee({ price: 100, shipping: 0, taxPct: 0 });
  assert.equal(t.fees, 0.2 + 6.5 + 3.25);
  assert.equal(etsyFee({ price: 1000, offsite: 'small' }).ads, 100);
});

test('YouTube, raise, freelance and break-even', () => {
  assert.equal(youtube({ dailyViews: 1000, rpm: 4 }).year, 1460);
  assert.equal(raise({ salary: 60000, raisePct: 5 }).newSalary, 63000);
  assert.equal(raise({ salary: 60000, newSalary: 64500, mode: 'amount' }).pct, 7.5);
  const f = freelanceRate({ income: 70000, expenses: 0, taxPct: 30, hoursWeek: 25, weeksOff: 12, profitPct: 0 });
  assert.equal(f.hourly, 100);
  assert.equal(breakEven({ fixed: 9000, price: 50, variable: 20 }).units, 300);
  assert.ok(breakEven({ fixed: 1000, price: 10, variable: 12 }).never);
});

test('NPV, IRR and payback', () => {
  const flows = parseFlows('3000, 4000; 4000 3500');
  assert.deepEqual(flows, [3000, 4000, 4000, 3500]);
  assert.equal(npv({ initial: 1000, ratePct: 10, flows: [1100] }), 0);
  assert.equal(irr({ initial: 1000, flows: [1100] }), 10);
  const r = irr({ initial: 10000, flows });
  assert.ok(Math.abs(npv({ initial: 10000, ratePct: r, flows })) < 2);
  assert.equal(payback({ initial: 10000, flows }), 2.75);
  assert.equal(irr({ initial: 1000, flows: [100, 100] }) < 0, true);
});
