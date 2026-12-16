import test from 'node:test';
import assert from 'node:assert/strict';
import { fhsa, resp, eiBenefit, eiWeeks, EI, ukInheritanceTax, ukHolidayPay, proRataSalary, maternityPay, auIncomeTaxSummary, salarySacrifice, novatedLease, usEstateTax, ukIncomeTaxSummary, caIncomeTaxSummary } from '../src/gaps.js';

test('FHSA is capped at $8,000 a year and $40,000 for life', () => {
  const r = fhsa({ yearly: 12000, years: 10, returnPct: 0 });
  assert.equal(r.perYear, 8000);
  assert.equal(r.contributed, 40000);
  assert.equal(r.balance, 40000);
});

test('RESP: $2,500 a year from birth earns the $7,200 lifetime grant', () => {
  const r = resp({ age: 0, yearly: 2500, returnPct: 0 });
  assert.equal(r.grants, 7200);
  assert.equal(r.rows[0].grant, 500);
  assert.equal(resp({ age: 10, yearly: 2500, returnPct: 0 }).grants, 4000); // 8 years of room (ages 10-17), $500 each
});

test('EI weeks match the Service Canada table', () => {
  assert.equal(eiWeeks(1820, 7), 38);
  assert.equal(eiWeeks(700, 6), 14);
  assert.equal(eiWeeks(420, 13.5), 26);
  assert.equal(eiWeeks(1400, 12), 36);
  assert.equal(eiWeeks(1820, 11), 45);
  assert.equal(eiWeeks(500, 5), 0);
  const b = eiBenefit({ weeklyEarnings: 2000, hours: 1820, ratePct: 7 });
  assert.equal(b.weekly, EI.maxWeekly);
});

test('UK inheritance tax: nil-rate bands, spouse, charity and taper', () => {
  assert.equal(ukInheritanceTax({ estate: 500000, home: 300000 }).tax, 0);
  assert.equal(ukInheritanceTax({ estate: 1000000, home: 500000 }).tax, 200000);
  assert.equal(ukInheritanceTax({ estate: 1000000, spouse: 1000000 }).tax, 0);
  assert.equal(ukInheritanceTax({ estate: 4000000 }).rnrb, 0);
  const c = ukInheritanceTax({ estate: 1000000, charity: 150000 });
  assert.equal(c.rate, 0.36);
});

test('UK holiday pay, pro rata and maternity', () => {
  assert.equal(ukHolidayPay({ daysPerWeek: 5 }).days, 28);
  assert.equal(ukHolidayPay({ daysPerWeek: 3 }).days, 16.8);
  assert.equal(ukHolidayPay({ mode: 'irregular', hoursWorked: 1000, rate: 10 }).pay, 1207);
  assert.equal(proRataSalary({ fullSalary: 40000, fullHours: 37.5, hours: 22.5 }).salary, 24000);
  const m = maternityPay({ weekly: 600 });
  assert.equal(m.first, 540); assert.equal(m.later, 194.32);
  assert.equal(m.total, 540 * 6 + 194.32 * 33);
  assert.equal(maternityPay({ weekly: 100 }).eligible, false);
});

test('income tax summaries are consistent', () => {
  assert.equal(ukIncomeTaxSummary({ income: 45000 }).tax, 6486);
  assert.equal(ukIncomeTaxSummary({ income: 110000 }).marginalPct.toFixed(0), '60');
  assert.equal(auIncomeTaxSummary({ income: 90000 }).total, 19320);
  assert.ok(caIncomeTaxSummary({ income: 75000 }).tax > 12000);
});

test('Australian salary sacrifice and novated lease', () => {
  const s = salarySacrifice({ salary: 100000, sacrifice: 10000 });
  assert.equal(s.taxSaved, 3200); assert.equal(s.netSuper, 8500);
  assert.equal(salarySacrifice({ salary: 100000, sacrifice: 30000 }).used, 20500); // 32,500 cap less 12,000 guarantee
  const ev = novatedLease({ type: 'ev', price: 60000, start: 'before' });
  assert.equal(ev.ecm, 0);
  assert.ok(novatedLease({ type: 'ev', price: 60000, start: 'after' }).ecm === 0);
  assert.ok(novatedLease({ type: 'ev', price: 80000, start: 'after' }).ecm > 0);
  assert.ok(novatedLease({}).ecm === 9000);
});

test('U.S. estate tax', () => {
  assert.equal(usEstateTax({ estate: 15000000, year: 2026 }).tax, 0);
  assert.equal(usEstateTax({ estate: 20000000, year: 2026 }).tax, 2000000);
  assert.equal(usEstateTax({ estate: 20000000, year: 2027 }).tax, (20000000 - 15480000) * 0.4);
  assert.equal(usEstateTax({ estate: 20000000, spouseUnused: 5000000 }).tax, 0);
});
