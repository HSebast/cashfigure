import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateUkPay, ukIncomeTax, nationalInsurance, personalAllowance, studentLoan, propertyTax, ukMortgage } from '../src/uk.js';

const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('Income tax in England, Wales and NI (2026/27)', () => {
  near(ukIncomeTax(12570), 0);
  near(ukIncomeTax(50000), 7486); // 20% of 37,430
  near(ukIncomeTax(50270), 7540);
  near(ukIncomeTax(100000), 27432); // 7,540 + 40% of 49,730
  near(personalAllowance(110000), 7570);
  near(personalAllowance(125140), 0);
  near(ukIncomeTax(150000), 53703); // 7,540 + 40% of 87,440 + 45% of 24,860
});

test('Scottish income tax bands', () => {
  // 19% of 3,967 + 20% of 12,989 + 21% of 14,136 + 42% of 6,338
  near(ukIncomeTax(50000, { scotland: true }), 8982.05);
  near(ukIncomeTax(16537, { scotland: true }), 753.73);
  // Advanced rate 45% to £125,140, top rate 48% above.
  const at = ukIncomeTax(125140, { scotland: true });
  near(ukIncomeTax(126140, { scotland: true }) - at, 480);
});

test('National Insurance and student loans', () => {
  near(nationalInsurance(12570), 0);
  near(nationalInsurance(30000), 1394.4);
  near(nationalInsurance(60000), 3016 + 194.6); // 8% of 37,700 + 2% of 9,730
  near(studentLoan(40000, 'plan2'), 0.09 * (40000 - 29385));
  near(studentLoan(30000, 'plan1'), 0.09 * (30000 - 26900));
  near(studentLoan(30000, 'plan4'), 0);
  near(studentLoan(30000, 'none', true), 0.06 * 9000);
});

test('Take-home pay with pension options', () => {
  const r = calculateUkPay({ salary: 35000, frequency: 'monthly' });
  near(r.annual.tax, 4486);
  near(r.annual.ni, 1794.4);
  near(r.annual.net, 28719.6);
  near(r.perCheck.net, 2393.3);
  // 5% net pay pension: taxed on 33,250, NI on 35,000.
  const p = calculateUkPay({ salary: 35000, pensionPct: 5, frequency: 'annual' });
  near(p.annual.tax, 4136);
  near(p.annual.ni, 1794.4);
  const s = calculateUkPay({ salary: 35000, pensionPct: 5, sacrifice: true, frequency: 'annual' });
  near(s.annual.ni, 1654.4);
  // Hourly: 37.5h at £12.71 + 2h overtime at time and a half.
  near(calculateUkPay({ mode: 'hourly', rate: 12.71, hoursPerWeek: 37.5, overtimeHours: 2, frequency: 'weekly' }).perCheck.gross, 12.71 * 40.5);
});

test('Stamp Duty Land Tax (England / NI)', () => {
  near(propertyTax({ nation: 'england', price: 300000 }).tax, 5000);
  near(propertyTax({ nation: 'england', price: 300000, firstTime: true }).tax, 0);
  near(propertyTax({ nation: 'england', price: 450000, firstTime: true }).tax, 7500);
  // Over £500,000 first-time buyer relief is lost.
  near(propertyTax({ nation: 'england', price: 550000, firstTime: true }).tax, 17500);
  near(propertyTax({ nation: 'northern-ireland', price: 300000, additional: true }).tax, 20000);
  near(propertyTax({ nation: 'england', price: 1000000 }).tax, 43750); // 2,500 + 33,750 + 7,500
});

test('LBTT (Scotland) and LTT (Wales)', () => {
  near(propertyTax({ nation: 'scotland', price: 300000 }).tax, 4600);
  near(propertyTax({ nation: 'scotland', price: 300000, firstTime: true }).tax, 4000);
  near(propertyTax({ nation: 'scotland', price: 300000, additional: true }).tax, 4600 + 24000);
  near(propertyTax({ nation: 'wales', price: 300000 }).tax, 4500);
  near(propertyTax({ nation: 'wales', price: 300000, firstTime: true }).tax, 4500);
  near(propertyTax({ nation: 'wales', price: 300000, additional: true }).tax, 19950);
});

test('Mortgage repayments', () => {
  const m = ukMortgage({ nation: 'england', price: 300000, depositPct: 10, ratePct: 5, years: 25 });
  near(m.payment, 1578.39);
  near(m.cashNeeded, 35000);
  near(ukMortgage({ nation: 'england', price: 300000, depositPct: 10, ratePct: 5, interestOnly: true }).payment, 1125);
});
