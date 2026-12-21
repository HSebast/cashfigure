import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { esIrpf, esNetPay, esSocialSecurity, esSelfEmployed, esItp, esMortgage, esSettlement, esSeverance, esUnemployment, loan, vat, eur0, eur2, esPct, mxIsr, mxNetPay, mxImss, mxAguinaldo, mxVacationDays, mxSeparation, mxPtu, mxMortgage, mxn0, mxn2, MX } from '../src/es-mx.js';
import { buildSpainPages } from '../src/content/spain.js';
import { buildMexicoPages } from '../src/content/mexico.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('España: Seguridad Social e IRPF 2026', () => {
  assert.equal(esSocialSecurity({ gross: 30000, year: 2026 }).total, 1950); // 6,50 %
  assert.equal(esSocialSecurity({ gross: 30000, year: 2026, temporary: true }).total, 1965);
  const top = esSocialSecurity({ gross: 80000, year: 2026 });
  near(top.ordinary, 5101.2 * 12 * 0.065); assert.ok(top.solidarity > 0 && top.solidarity < 50);
  const t = esIrpf({ gross: 30000, year: 2026 });
  assert.equal(t.reduction, 0); assert.equal(t.base, 26050); assert.equal(t.tax, 4926); assert.equal(t.marginal, 0.30);
  assert.equal(esIrpf({ gross: 17094, year: 2026 }).tax, 0); // SMI: no IRPF
  near(esIrpf({ gross: 20000, year: 2026 }).reduction, 1194.15);
  assert.ok(esIrpf({ gross: 30000, year: 2026, children: 2, under3: 1 }).tax < t.tax);
  assert.ok(esIrpf({ gross: 21000, year: 2027 }).tax < esIrpf({ gross: 21000, year: 2026 }).tax); // bigger SMI deduction in 2027
  const p = esNetPay({ gross: 30000, payments: 14, year: 2026 });
  assert.equal(p.net, 30000 - 1950 - 4926); near(p.monthly, 30000 / 14 - 1950 / 12 - 4926 / 14); near(p.extra, (30000 - 4926) / 14);
  near(esNetPay({ gross: 30000, payments: 12, year: 2026 }).monthly, (30000 - 1950 - 4926) / 12);
});

test('España: autónomos, ITP, hipoteca, finiquito, despido, paro, préstamo, IVA, formatos', () => {
  const a = esSelfEmployed({ income: 2500, expenses: 500 });
  assert.equal(a.net, 1860); assert.equal(a.tramo, 8); assert.equal(a.quota, 380.88);
  assert.equal(esSelfEmployed({ rendimiento: 500 }).tramo, 1); assert.equal(esSelfEmployed({ rendimiento: 9000 }).tramo, 15);
  assert.equal(esSelfEmployed({ rendimiento: 3000, flat: true }).quota, 80);
  assert.equal(esItp({ price: 250000, region: 'madrid' }).tax, 15000);
  assert.equal(esItp({ price: 700000, region: 'cataluna' }).tax, 71000); // 60.000 + 11.000
  assert.equal(esItp({ price: 200000, region: 'madrid', ratePct: 4 }).tax, 8000);
  const m = esMortgage({ price: 250000, savings: 70000, taxPct: 8, costs: 2000 });
  assert.equal(m.upfront, 22000); assert.equal(m.loan, 202000); assert.equal(m.ltvOk, false);
  assert.equal(esMortgage({ price: 200000, savings: 60000, taxPct: 8, costs: 2000 }).ltvOk, true);
  assert.equal(esSettlement({ gross: 36500, payments: 12, days: 10, holidays: 5, months: 3 }).total, 1500);
  near(esSettlement({ gross: 28000, payments: 14, days: 0, holidays: 0, months: 3 }).extras, 1000);
  const s = esSeverance({ gross: 36500, years: 5 });
  assert.equal(s.days, 165); assert.equal(s.pay, 16500);
  assert.equal(esSeverance({ gross: 36500, years: 30, type: 'objetivo' }).days, 360);
  assert.equal(esSeverance({ gross: 36500, years: 30 }).days, 720);
  assert.equal(esSeverance({ gross: 36500, years: 30, before2012: 20 }).days, 900); // 20 × 45 = 900 > 720: el tope pasa a ser lo generado antes de 2012
  assert.equal(esSeverance({ gross: 36500, years: 40, before2012: 30 }).days, 1260); // máximo 42 mensualidades
  const u = esUnemployment({ base: 1500, months: 36 });
  assert.equal(u.first, 1050); assert.equal(u.second, 900); assert.equal(u.days, 360);
  assert.equal(esUnemployment({ base: 3000 }).first, 1225); assert.equal(esUnemployment({ base: 3000, children: 2 }).first, 1575);
  assert.equal(esUnemployment({ base: 500, children: 1 }).first, 749);
  assert.equal(esUnemployment({ months: 10 }).days, 0); assert.equal(esUnemployment({ months: 80 }).days, 720);
  const l = loan({ amount: 10000, ratePct: 7, months: 60, feePct: 2 });
  near(l.payment, 198.01); assert.ok(l.effective > 7.9 && l.effective < 8.4);
  assert.deepEqual(vat({ amount: 121, mode: 'remove', rate: 21 }), { net: 100, tax: 21, gross: 121 });
  assert.equal(eur0(1234), '1.234\u00a0€'); assert.equal(eur2(-1234567.891), '-1.234.567,89\u00a0€'); assert.equal(esPct(0.164), '16,4\u00a0%');
});

test('México: ISR 2026, subsidio, IMSS y sueldo neto', () => {
  const r = mxIsr({ income: 20000 });
  assert.equal(r.lower, 17533.65); near(r.tax, 1856.84 + (20000 - 17533.65) * 0.2136); assert.equal(r.subsidy, 0);
  const low = mxIsr({ income: 11000 });
  near(low.subsidy, 535.64); near(low.tax, 420.95 + (11000 - 7168.52) * 0.1088 - 535.64);
  assert.equal(mxIsr({ income: 9500 }).tax, 0); // salario mínimo: sin retención
  const sm = mxNetPay({ monthly: 9500 });
  assert.equal(sm.imss.workerTotal, 0); assert.equal(sm.net, 9500);
  const i = mxImss({ monthly: 15000 });
  near(i.sbc, 500 * 1.049315, 0.01); near(i.workerTotal, i.sbc * 30.4 * 0.02375 + (i.sbc - 3 * MX.uma) * 30.4 * 0.004, 0.05); assert.equal(i.ceavRate, 7.513); assert.equal(mxImss({ monthly: 12000 }).ceavRate, 6.613);
  assert.ok(i.employerTotal > 3000 && i.employerTotal < 5000);
  assert.equal(mxImss({ monthly: 1000000 }).sbc, r2(25 * MX.uma));
  const n = mxNetPay({ monthly: 15000 });
  near(n.net, 15000 - n.isr.tax - n.imss.workerTotal); near(n.fortnight * 2, n.net);
});
const r2 = (x) => Math.round(x * 100) / 100;

test('México: aguinaldo, vacaciones, finiquito, liquidación, PTU, crédito, formatos', () => {
  const a = mxAguinaldo({ monthly: 15000 });
  assert.equal(a.gross, 7500); assert.equal(a.exempt, 3519.3); assert.ok(a.isr > 0 && a.isr < 1000);
  assert.equal(mxAguinaldo({ monthly: 15000, worked: 73 }).gross, 1500);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 21].map(mxVacationDays), [12, 14, 16, 18, 20, 22, 22, 24, 24, 26, 28]);
  const f = mxSeparation({ monthly: 15000, years: 3, daysSince: 73, worked: 73, pending: 10 });
  assert.equal(f.salary, 5000); assert.equal(f.aguinaldo, 1500); near(f.vacation, 500 * 18 * 0.2); near(f.premium, f.vacation * 0.25); assert.equal(f.indemnity, 0);
  const d = mxSeparation({ monthly: 15000, years: 3, daysSince: 0, worked: 0, type: 'despido', twentyDays: true });
  near(d.threeMonths, 500 * 383 / 365 * 90); near(d.twenty, 500 * 383 / 365 * 60); near(d.seniority, Math.min(500, 2 * MX.sm) * 36);
  assert.ok(mxSeparation({ monthly: 15000, years: 15, daysSince: 0, worked: 0 }).seniority > 0);
  const p = mxPtu({ profit: 1000000, totalDays: 3650, totalWages: 1825000, days: 365, monthly: 15000 });
  assert.equal(p.pool, 100000); assert.equal(p.byDays, 5000); assert.equal(p.byWages, 5000); assert.equal(p.gross, 10000);
  assert.equal(mxPtu({ profit: 100000000, totalDays: 365, totalWages: 182500, days: 365, monthly: 15000 }).gross, 45000);
  const m = mxMortgage({ price: 2000000, downPct: 10, ratePct: 11, years: 20 });
  assert.equal(m.loan, 1800000); near(m.payment, 18579.29, 1); assert.equal(m.cash, 200000 + 120000);
  const l = loan({ amount: 50000, ratePct: 30, months: 24, vatOnInterest: 16 });
  assert.ok(l.payment > loan({ amount: 50000, ratePct: 30, months: 24 }).payment); near(l.effective, 34.49, 0.2);
  assert.equal(mxn0(1234567.4), '$1,234,567'); assert.equal(mxn2(-1234.5), '-$1,234.50');
});

test('España y México: páginas en español, sin números rotos, enlazadas en el sitemap', () => {
  const es = buildSpainPages(), mx = buildMexicoPages();
  const all = [...es, ...mx];
  assert.equal(es.length, 11); assert.equal(mx.length, 12);
  assert.equal(new Set(all.map((p) => p.path)).size, all.length);
  assert.equal(new Set(all.map((p) => p.title)).size, all.length);
  for (const p of all) {
    assert.ok(p.h1 && p.calc && p.description.length > 80 && p.title.length <= 70, p.path);
    assert.ok(!/NaN|undefined|Infinity/.test(p.body + p.description + p.calc + JSON.stringify(p.faq)), p.path);
    assert.match(p.path, p.region === 'es' ? /^\/es\/calculadora-/ : /^\/mx\/calculadora-/);
  }
  // Each country keeps its own vocabulary and currency.
  for (const p of es) assert.ok(!/\$|enganche|quincena|aguinaldo/.test(p.title + p.description + p.body), p.path);
  for (const p of mx) assert.ok(!/€|nómina|paga extra|IRPF/.test(p.title + p.description + p.body), p.path);
  let xml = '';
  try { xml = readFileSync('dist/sitemap.xml', 'utf8'); } catch { return; }
  for (const p of all) assert.ok(xml.includes(`https://cashfigure.com${p.path}<`), p.path);
  const html = readFileSync(`dist${es[0].path}index.html`, 'utf8');
  assert.match(html, /<html lang="es-ES"/); assert.match(html, /hreflang="es-MX"/);
});

test('browser script parses (no duplicate names between country modules)', async () => {
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, ['--check', 'assets/app.js']);
});
