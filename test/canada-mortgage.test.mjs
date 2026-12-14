import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canadaMortgage, landTransferTax, minimumDown, premiumRate } from '../src/canada-mortgage.js';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('Semi-annual compounding: $400,000 at 5% over 25 years', () => {
  const m = canadaMortgage({ province: 'alberta', price: 500000, downPct: 20, ratePct: 5, years: 25 });
  // i = 1.025^(1/6) - 1 = 0.0041239155; payment = 400,000 i / (1 - (1+i)^-300) = 2,326.42
  near(m.payment, 2326.42);
  const acc = canadaMortgage({ province: 'alberta', price: 500000, downPct: 20, ratePct: 5, years: 25, frequency: 'accelerated' });
  near(acc.payment, 1163.21);
  assert.ok(acc.payoffYears < 22.5 && acc.payoffYears > 21, `accelerated payoff ${acc.payoffYears}`);
});

test('Minimum down payment and CMHC premium', () => {
  near(minimumDown(400000), 20000);
  near(minimumDown(600000), 35000);
  near(minimumDown(1400000), 115000);
  near(minimumDown(1600000), 320000);
  near(premiumRate(0.95, 25), 0.04);
  near(premiumRate(0.9, 25), 0.031);
  near(premiumRate(0.85, 30), 0.03);
  assert.equal(premiumRate(0.8, 25), 0);
  const m = canadaMortgage({ province: 'ontario', price: 500000, downPct: 5 });
  near(m.premium, 19000);
  near(m.loan, 494000);
  near(m.premiumTax, 1520); // 8% Ontario sales tax on the premium
});

test('Ontario and Toronto land transfer tax with first-time rebates', () => {
  near(landTransferTax({ province: 'ontario', price: 500000 }).total, 6475);
  near(landTransferTax({ province: 'ontario', price: 500000, firstTime: true }).total, 2475);
  near(landTransferTax({ province: 'ontario', price: 368000, firstTime: true }).total, 0, 5);
  near(landTransferTax({ province: 'ontario', price: 500000, toronto: true }).total, 12950);
  near(landTransferTax({ province: 'ontario', price: 500000, toronto: true, firstTime: true }).total, 4475);
  // Toronto luxury tiers from April 1, 2026: 3.5M -> provincial 76,475 + municipal 3M at old tiers 63,975... + 500k x 4.4%
  const t = landTransferTax({ province: 'ontario', price: 3500000, toronto: true });
  near(t.tax, 275 + 1950 + 2250 + 32000 + 37500);
  near(t.municipal, 275 + 1950 + 2250 + 32000 + 25000 + 22000);
});

test('B.C. property transfer tax and first-time exemption', () => {
  near(landTransferTax({ province: 'british-columbia', price: 500000 }).total, 8000);
  near(landTransferTax({ province: 'british-columbia', price: 500000, firstTime: true }).total, 0);
  near(landTransferTax({ province: 'british-columbia', price: 700000, firstTime: true }).total, 12000 - 8000);
  near(landTransferTax({ province: 'british-columbia', price: 850000, firstTime: true }).total, 15000 - 3200);
  near(landTransferTax({ province: 'british-columbia', price: 3500000 }).total, 2000 + 36000 + 30000 + 25000);
});

test('Other provinces', () => {
  near(landTransferTax({ province: 'quebec', price: 500000 }).total, 322 + 2582 + 2661);
  near(landTransferTax({ province: 'manitoba', price: 300000 }).total, 0 + 300 + 600 + 750 + 2000);
  near(landTransferTax({ province: 'alberta', price: 500000 }).total, 550);
  near(landTransferTax({ province: 'saskatchewan', price: 500000 }).total, 2000);
  near(landTransferTax({ province: 'new-brunswick', price: 300000 }).total, 3000);
  near(landTransferTax({ province: 'prince-edward-island', price: 300000, firstTime: true }).total, 0);
  near(landTransferTax({ province: 'newfoundland-and-labrador', price: 300000 }).total, 100 + 0.4 * 2995);
  near(landTransferTax({ province: 'northwest-territories', price: 450000 }).total, 900);
  assert.equal(landTransferTax({ province: 'yukon', price: 450000 }).hasTax, false);
});
