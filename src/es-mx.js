// Spain (/es/) and Mexico (/mx/), both in Spanish: official figures and the maths behind their calculators.
// Shared by the build (page tables) and the browser (calculators), so both always match.
//
// Sources:
// - Spain: Ley 35/2006 del IRPF (escala general estatal + autonómica de referencia 19/24/30/37/45/47 %, mínimo personal
//   5.550 €, mínimos por descendientes, gastos 2.000 €, reducción por rendimientos del trabajo del art. 20), deducción
//   para perceptores del SMI (591 € en 2026 hasta 17.094 €; 1.033,58 € en 2027 hasta 18.004 €, RDL 38/2026, baja 0,20 €
//   por euro), Orden de cotización 2026 (trabajador: 4,70 % contingencias comunes, 1,55 % desempleo indefinido / 1,60 %
//   temporal, 0,10 % FP, MEI 0,15 % en 2026 y 0,17 % en 2027; base máxima 5.101,20 €/mes; cuota de solidaridad),
//   RETA 2026 (tramos por rendimientos netos, 31,5 % con MEI), Estatuto de los Trabajadores (despido: 33 días por año,
//   45 antes del 12/02/2012, 20 días objetivo, 12 días fin de contrato), LGSS (paro: 70 % / 60 % / 50 % de la base
//   reguladora, topes con IPREM 600 €/mes), IVA 21/10/4 %, ITP por comunidad autónoma (tipo general).
// - Mexico: Anexo 8 RMF 2027 (tarifa mensual ISR art. 96), decreto del subsidio para el empleo 2027 (17.82 % de la UMA
//   mensual en enero, 17.13 % desde febrero, ingresos hasta $12,699.39), UMA 2026 ($117.31 diaria, $3,566.22 mensual), salario mínimo 2027 ($348.12
//   general, $462.91 zona libre de la frontera norte), LSS (cuotas obrero-patronales 2027, CEAV patronal progresiva),
//   LFT (aguinaldo 15 días, vacaciones dignas, prima vacacional 25 %, prima de antigüedad 12 días por año, indemnización
//   de 3 meses y 20 días por año, PTU 10 %), LISR art. 93 (exenciones de 30 UMA en aguinaldo y 15 UMA en prima y PTU), IVA 16 / 8 %.

const r2 = (n) => Math.round(n * 100) / 100;
const pos = (n) => Math.max(0, Number(n) || 0);

export function bands(amount, list) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of list) {
    if (amount <= lower) break;
    tax += (Math.min(amount, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

export function annuity(principal, ratePct, months) {
  const r = ratePct / 100 / 12;
  if (!months || principal <= 0) return 0;
  return r ? principal * r / (1 - Math.pow(1 + r, -months)) : principal / months;
}

/** Yearly effective rate (TAE / CAT) that makes `n` monthly payments worth `received` today. */
export function effectiveRate(received, payment, n) {
  if (!(received > 0) || !(payment * n > received)) return 0;
  let lo = 0, hi = 1;
  for (let k = 0; k < 100; k++) {
    const mid = (lo + hi) / 2;
    const pv = payment * (1 - Math.pow(1 + mid, -n)) / mid;
    if (pv > received) lo = mid; else hi = mid;
  }
  return (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100;
}

/** Monthly compounding with a monthly contribution; yearly rows for the table. */
export function compound({ principal = 0, monthly = 0, ratePct = 0, years = 10 }) {
  const n = Math.max(0, Math.round(years * 12));
  const i = ratePct / 100 / 12;
  let bal = pos(principal), contributed = pos(principal);
  const yearly = [];
  for (let k = 1; k <= n; k++) {
    bal = bal * (1 + i) + pos(monthly); contributed += pos(monthly);
    if (k % 12 === 0) yearly.push({ year: k / 12, balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed) });
  }
  return { balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed), yearly };
}

export function vat({ amount = 0, mode = 'add', rate = 21 }) {
  const a = pos(amount), r = pos(rate) / 100;
  const net = mode === 'add' ? a : a / (1 + r);
  const gross = mode === 'add' ? a * (1 + r) : a;
  return { net: r2(net), tax: r2(gross - net), gross: r2(gross) };
}

// ======================= España =======================

export const ES = {
  years: {
    2026: { smi: 17094, smiDeduction: 591, mei: 0.15, solidarity: [1.15, 1.25, 1.46], baseMax: 5101.20 },
    // 2027: SMI 18.004 € (RD 1013/2026) and the larger deduction of RDL 38/2026. Base máxima pending the Orden de cotización 2027.
    2027: { smi: 18004, smiDeduction: 1033.58, mei: 0.17, solidarity: [1.38, 1.50, 1.75], baseMax: 5101.20 },
  },
  ss: { cc: 4.70, unemployment: 1.55, unemploymentTemp: 1.60, fp: 0.10 },
  scale: [[12450, 0.19], [20200, 0.24], [35200, 0.30], [60000, 0.37], [300000, 0.45], [Infinity, 0.47]],
  personal: 5550, over65: 1150, over75: 1400,
  children: [2400, 2700, 4000, 4500], under3: 2800,
  expenses: 2000,
  smiDeductionSlope: 0.2,
  vat: { general: 21, reduced: 10, superReduced: 4 },
  // RETA 2026: [rendimiento neto mensual hasta, base mínima, base máxima]
  reta: [[670, 653.59, 718.94], [900, 718.95, 900], [1166.70, 849.67, 1166.70], [1300, 950.98, 1300], [1500, 960.78, 1500], [1700, 960.78, 1700],
    [1850, 1143.79, 1850], [2030, 1209.15, 2030], [2330, 1274.51, 2330], [2760, 1356.21, 2760], [3190, 1437.91, 3190], [3620, 1519.61, 3620],
    [4050, 1601.31, 4050], [6000, 1732.03, 5101.20], [Infinity, 1928.10, 5101.20]],
  retaRate: 31.5, flatRate: 80, retaExpenses: 7,
  iprem: 600,
  // ITP general (vivienda usada); Cataluña por tramos.
  itp: {
    andalucia: ['Andalucía', 7], aragon: ['Aragón', 8], asturias: ['Asturias', 8], baleares: ['Illes Balears', 8], canarias: ['Canarias', 6.5],
    cantabria: ['Cantabria', 10], 'castilla-la-mancha': ['Castilla-La Mancha', 9], 'castilla-y-leon': ['Castilla y León', 8],
    cataluna: ['Cataluña', [[600000, 0.10], [900000, 0.11], [1500000, 0.12], [Infinity, 0.13]]], valencia: ['Comunitat Valenciana', 9],
    extremadura: ['Extremadura', 8], galicia: ['Galicia', 10], madrid: ['Comunidad de Madrid', 6], murcia: ['Región de Murcia', 8],
    navarra: ['Navarra', 6], 'pais-vasco': ['País Vasco', 4], rioja: ['La Rioja', 7], ceuta: ['Ceuta y Melilla', 3],
  },
  mortgage: { rate: 3, ltv: 0.8, effort: 0.35, notary: 2000 },
};
export const ES_YEARS = Object.keys(ES.years).map(Number);
export const esDefaultYear = (date = new Date()) => Math.min(Math.max(date.getFullYear(), ES_YEARS[0]), ES_YEARS[ES_YEARS.length - 1]);
const esYear = (y) => ES.years[y] || ES.years[esDefaultYear()];

/** Reducción por obtención de rendimientos del trabajo (art. 20 LIRPF), on net work income before the 2.000 € of expenses. */
export function esWorkReduction(net) {
  if (net <= 14852) return 7302;
  if (net <= 17673.52) return 7302 - 1.75 * (net - 14852);
  if (net <= 19747.5) return 2364.34 - 1.14 * (net - 17673.52);
  return 0;
}

/** Employee social security for one year of salary. */
export function esSocialSecurity({ gross = 0, year = esDefaultYear(), temporary = false }) {
  const Y = esYear(year);
  const S = ES.ss;
  const g = pos(gross);
  const baseYear = Math.min(g, Y.baseMax * 12);
  const rate = S.cc + (temporary ? S.unemploymentTemp : S.unemployment) + S.fp + Y.mei;
  const ordinary = baseYear * rate / 100;
  // Cuota de solidaridad on pay above the base máxima: the worker pays one sixth of it.
  const excess = Math.max(0, g - Y.baseMax * 12), top = Y.baseMax * 12;
  const [a, b, c] = Y.solidarity;
  const solidarity = (Math.min(excess, top * 0.1) * a + Math.max(0, Math.min(excess, top * 0.5) - top * 0.1) * b + Math.max(0, excess - top * 0.5) * c) / 100 / 6;
  return { rate, ordinary: r2(ordinary), solidarity: r2(solidarity), total: r2(ordinary + solidarity) };
}

/**
 * IRPF on a year of salary, with the general scale (state + reference regional scale).
 * The result is the yearly tax, which is also what the payroll withholding aims for.
 */
export function esIrpf({ gross = 0, year = esDefaultYear(), temporary = false, children = 0, under3 = 0, age = 40 }) {
  const Y = esYear(year);
  const g = pos(gross);
  const ss = esSocialSecurity({ gross: g, year, temporary });
  const netWork = Math.max(0, g - ss.total); // rendimiento neto previo
  const reduction = Math.min(esWorkReduction(netWork), Math.max(0, netWork - ES.expenses));
  const base = Math.max(0, netWork - ES.expenses - reduction);
  const kids = Math.max(0, Math.round(children)), small = Math.min(kids, Math.max(0, Math.round(under3)));
  const minimum = ES.personal + (age >= 65 ? ES.over65 : 0) + (age >= 75 ? ES.over75 : 0)
    + Array.from({ length: kids }, (_, i) => ES.children[Math.min(i, 3)]).reduce((s, x) => s + x, 0) + small * ES.under3;
  const quota = Math.max(0, bands(base, ES.scale) - bands(Math.min(minimum, base), ES.scale));
  const smiDeduction = g <= Y.smi ? Y.smiDeduction : Math.max(0, Y.smiDeduction - ES.smiDeductionSlope * (g - Y.smi));
  const tax = r2(Math.max(0, quota - smiDeduction));
  const marginal = base <= minimum ? 0 : ES.scale.find(([u]) => base <= u)[1];
  return {
    gross: g, ss, netWork: r2(netWork), expenses: ES.expenses, reduction: r2(reduction), base: r2(base), minimum,
    quota: r2(quota), smiDeduction: r2(Math.min(quota, smiDeduction)), tax, rate: g ? tax / g : 0, marginal,
  };
}

/** Take-home pay in 12 or 14 payments. The two extra payments carry no social security (it is prorated monthly). */
export function esNetPay({ gross = 30000, payments = 14, ...rest }) {
  const t = esIrpf({ gross, ...rest });
  const n = Number(payments) === 12 ? 12 : 14;
  const perPayment = t.gross / n;
  const irpfPerPayment = t.tax / n;
  const ssMonth = t.ss.total / 12;
  const monthly = r2(perPayment - ssMonth - irpfPerPayment);
  const extra = n === 14 ? r2(perPayment - irpfPerPayment) : 0;
  const net = r2(t.gross - t.ss.total - t.tax);
  return { ...t, payments: n, perPayment: r2(perPayment), ssMonth: r2(ssMonth), irpfPerPayment: r2(irpfPerPayment), monthly, extra, net, monthly12: r2(net / 12), withholding: t.gross ? t.tax / t.gross : 0 };
}

/** Cuota de autónomos 2026 from monthly income and expenses (7% gastos de difícil justificación). */
export function esSelfEmployed({ income = 2500, expenses = 500, flat = false, rendimiento }) {
  const net = rendimiento === undefined ? Math.max(0, pos(income) - pos(expenses)) * (1 - ES.retaExpenses / 100) : pos(rendimiento);
  const i = ES.reta.findIndex(([u]) => net <= u);
  const [, min, max] = ES.reta[i];
  const quota = flat ? ES.flatRate : r2(min * ES.retaRate / 100);
  return { net: r2(net), tramo: i + 1, baseMin: min, baseMax: max, quota, quotaMax: r2(max * ES.retaRate / 100), yearly: r2(quota * 12), rate: ES.retaRate };
}

export function esItpRate(region, price) {
  const v = (ES.itp[region] || ES.itp.madrid)[1];
  return Array.isArray(v) ? (price ? bands(price, v) / price : v[0][1]) * 100 : v;
}
export function esItp({ price = 250000, region = 'madrid', ratePct = 0 }) {
  const p = pos(price);
  const rate = pos(ratePct) || esItpRate(region, p);
  const tax = r2(p * rate / 100);
  return { price: p, rate, tax, total: r2(p + tax) };
}

/** Mortgage with the money needed up front: down payment, purchase tax and notary/registry costs. */
export function esMortgage({ price = 250000, savings = 60000, ratePct = ES.mortgage.rate, years = 30, taxPct = 8, costs = ES.mortgage.notary, income = 0 }) {
  const p = pos(price);
  const tax = p * pos(taxPct) / 100;
  const upfront = tax + pos(costs);
  const down = Math.max(0, pos(savings) - upfront);
  const loan = Math.max(0, p - down);
  const n = Math.max(1, Math.round(years * 12));
  const payment = annuity(loan, ratePct, n);
  return {
    price: p, tax: r2(tax), costs: pos(costs), upfront: r2(upfront), down: r2(down), loan: r2(loan), payment: r2(payment),
    interest: r2(payment * n - loan), total: r2(payment * n + pos(savings)), ltv: p ? loan / p : 0, ltvOk: !p || loan / p <= ES.mortgage.ltv + 1e-9,
    minSavings: r2(p * (1 - ES.mortgage.ltv) + upfront), effort: income > 0 ? payment / income : 0, effortOk: !(income > 0) || payment / income <= ES.mortgage.effort,
  };
}

/** Personal loan: monthly payment, TAE with the opening fee. */
export function loan({ amount = 10000, ratePct = 7, months = 48, feePct = 0, vatOnInterest = 0 }) {
  const a = pos(amount);
  const n = Math.max(1, Math.round(months));
  const rate = ratePct * (1 + pos(vatOnInterest) / 100);
  const payment = annuity(a, rate, n);
  const fee = a * pos(feePct) / 100;
  const interest = payment * n - a;
  // TAE / CAT leave out VAT: compute on the rate before VAT.
  const base = annuity(a, ratePct, n);
  return { amount: a, months: n, payment: r2(payment), interest: r2(interest), fee: r2(fee), cost: r2(interest + fee), total: r2(a + interest + fee), effective: effectiveRate(a - fee, base, n) };
}

/** Finiquito: pending salary, unused holidays and the accrued part of the extra payments (all gross). */
export function esSettlement({ gross = 30000, payments = 14, days = 15, holidays = 10, months = 3 }) {
  const g = pos(gross);
  const daily = g / 365;
  const n = Number(payments) === 12 ? 12 : 14;
  const salary = daily * pos(days);
  const vacation = daily * pos(holidays);
  const extras = n === 14 ? (g / 14) * 2 / 12 * Math.min(12, pos(months)) : 0;
  return { daily: r2(daily), salary: r2(salary), vacation: r2(vacation), extras: r2(extras), total: r2(salary + vacation + extras) };
}

/** Indemnización por despido. Years before 12/02/2012 count 45 days in an unfair dismissal. */
export function esSeverance({ gross = 30000, years = 5, months = 0, type = 'improcedente', before2012 = 0 }) {
  const daily = pos(gross) / 365;
  const service = pos(years) + Math.min(11, pos(months)) / 12;
  const old = type === 'improcedente' ? Math.min(service, pos(before2012)) : 0;
  const perYear = { improcedente: 33, objetivo: 20, temporal: 12 }[type] || 33;
  let days = old * 45 + (service - old) * perYear;
  let capDays = type === 'objetivo' ? 360 : type === 'improcedente' ? 720 : Infinity;
  if (type === 'improcedente' && old > 0) capDays = Math.max(720, Math.min(old * 45, 1260));
  const capped = days > capDays;
  days = Math.min(days, capDays);
  return { daily: r2(daily), service, days: r2(days), perYear, pay: r2(days * daily), capped, capDays };
}

/** Prestación por desempleo (paro): amount from the base reguladora and duration from days contributed. */
export function esUnemployment({ base = 1800, children = 0, months = 24 }) {
  const b = pos(base);
  const ip = ES.iprem * 7 / 6;
  const kids = Math.min(2, Math.max(0, Math.round(children)));
  const max = ip * [1.75, 2, 2.25][kids];
  const min = ip * (kids ? 1.07 : 0.8);
  const at = (pct) => r2(Math.min(max, Math.max(min, b * pct)));
  const contributed = pos(months) * 30;
  const days = contributed < 360 ? 0 : Math.min(720, 120 + Math.floor((contributed - 360) / 180) * 60);
  const first = at(0.7), second = at(0.6), third = at(0.5);
  const total = r2((Math.min(days, 180) * first + Math.max(0, Math.min(days, 360) - 180) * second + Math.max(0, days - 360) * third) / 30);
  return { base: b, first, second, third, min: r2(min), max: r2(max), days, months: days / 30, total };
}

// Spanish number formats: "1.234,56 €" and "21 %". Grouping always (also for 4 digits), as banks and payslips do.
const group = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
const fmt = (n, d, thou, dec) => { const [i, f] = Math.abs(n).toFixed(d).split('.'); return (Number(n.toFixed(d)) < 0 ? '-' : '') + group(i, thou) + (f ? dec + f : ''); };
export const esNum = (n, d = 0) => fmt(n, d, '.', ',');
export const eur0 = (n) => esNum(Math.round(n)) + '\u00a0€';
export const eur2 = (n) => esNum(n, 2) + '\u00a0€';
/** n is a fraction (0.145) unless pctValue is true (14.5). */
export const esPct = (n, d = 1, pctValue = false) => esNum(pctValue ? n : n * 100, d) + '\u00a0%';

// ======================= México =======================

export const MX = {
  year: 2027,
  // UPDATE on 1 February 2027: INEGI publishes the new UMA around 8 January; then set uma, umaMonth, umaYear and subsidy.pct = 17.13.
  uma: 117.31, umaMonth: 3566.22, umaYear: 2026,
  sm: 348.12, smBorder: 462.91, // CONASAMI, DOF 21 December 2026
  // Tarifa mensual ISR 2027 (Anexo 8 RMF 2027, DOF 29 December 2026; same as 2026): [límite inferior, cuota fija, % sobre excedente]
  isr: [[0.01, 0, 1.92], [844.60, 16.22, 6.40], [7168.52, 420.95, 10.88], [12598.03, 1011.68, 16], [14644.65, 1339.14, 17.92], [17533.65, 1856.84, 21.36],
    [35362.84, 5665.16, 23.52], [55736.69, 10457.09, 30], [106410.51, 25659.23, 32], [141880.67, 37009.69, 34], [425642.00, 133488.54, 35]],
  subsidy: { pct: 17.82, limit: 12699.39 }, // January 2027: 17.82% of the 2026 UMA; 17.13% of the new UMA from February (DOF 28 December 2026)
  monthDays: 30.4,
  // IMSS 2027, cuota obrera (% del SBC) y patronal
  imss: {
    worker: { excess: 0.40, cash: 0.25, pensioners: 0.375, disability: 0.625, ceav: 1.125 },
    employer: { fixed: 20.40, excess: 1.10, cash: 0.70, pensioners: 1.05, disability: 1.75, retirement: 2, daycare: 1, infonavit: 5, risk: 0.54355 },
    // CEAV patronal 2027 por SBC: [hasta (veces UMA), %]; el primer renglón es 1 salario mínimo.
    ceav: [[1.5, 3.807], [2, 5.276], [2.5, 6.157], [3, 6.745], [3.5, 7.164], [4, 7.479], [Infinity, 8.603]], ceavSm: 3.150,
    cap: 25,
  },
  aguinaldoDays: 15, vacationPremium: 25,
  exempt: { aguinaldo: 30, premium: 15, ptu: 15, severance: 90 },
  vat: 16, vatBorder: 8,
  mortgage: { rate: 11, ltv: 0.9, effort: 0.3, closing: 6 },
};
export const MX_INTEGRATION = (365 + MX.aguinaldoDays + 12 * MX.vacationPremium / 100) / 365;

/** ISR de la tarifa mensual, before the employment subsidy. */
export function mxIsrRaw(income) {
  const m = pos(income);
  if (!m) return { tax: 0, lower: 0, fixed: 0, rate: 0, excess: 0, marginal: 0 };
  let row = MX.isr[0];
  for (const r of MX.isr) if (m >= r[0]) row = r;
  const [lower, fixed, rate] = row;
  const excess = m - lower;
  const marginal = excess * rate / 100;
  return { tax: r2(fixed + marginal), lower, fixed, rate, excess: r2(excess), marginal: r2(marginal) };
}

/** True when a month's pay is no more than the minimum wage (no ISR withheld, employer pays the IMSS share). */
export const mxOnMinimum = (monthly, border = false) => pos(monthly) > 0 && pos(monthly) <= (border ? MX.smBorder : MX.sm) * 30.42;

/** Monthly ISR withholding with the subsidio para el empleo (it can only lower the tax to zero). */
export function mxIsr({ income = 0, border = false }) {
  const raw = mxIsrRaw(income);
  if (mxOnMinimum(income, border)) return { ...raw, before: raw.tax, subsidy: 0, tax: 0, exemptMinimum: true, effective: 0 };
  const subsidyFull = pos(income) <= MX.subsidy.limit ? r2(MX.umaMonth * MX.subsidy.pct / 100) : 0;
  const subsidy = Math.min(subsidyFull, raw.tax);
  const tax = r2(raw.tax - subsidy);
  return { ...raw, before: raw.tax, subsidy: r2(subsidy), tax, rate: raw.rate, effective: income ? tax / income : 0 };
}

/** Employee IMSS contribution for one month, on the salario base de cotización (integrated daily wage). */
export function mxImss({ monthly = 15000, minimumWage = false, days = MX.monthDays, border = false }) {
  const I = MX.imss;
  const daily = pos(monthly) / 30;
  const sbc = Math.min(daily * MX_INTEGRATION, I.cap * MX.uma);
  const base = sbc * days;
  const excess = Math.max(0, sbc - 3 * MX.uma) * days;
  const w = I.worker;
  const worker = {
    excess: excess * w.excess / 100, cash: base * w.cash / 100, pensioners: base * w.pensioners / 100,
    disability: base * w.disability / 100, ceav: base * w.ceav / 100,
  };
  // The employer pays the worker's share for anyone on the minimum wage (art. 36 LSS).
  const onMinimum = minimumWage || mxOnMinimum(monthly, border);
  let workerTotal = Object.values(worker).reduce((s, x) => s + x, 0);
  const e = I.employer;
  const timesUma = sbc / MX.uma;
  const ceavRate = onMinimum ? I.ceavSm : I.ceav.find(([u]) => timesUma <= u)[1];
  const employer = {
    fixed: MX.uma * days * e.fixed / 100, excess: excess * e.excess / 100, cash: base * e.cash / 100, pensioners: base * e.pensioners / 100,
    disability: base * e.disability / 100, retirement: base * e.retirement / 100, ceav: base * ceavRate / 100, daycare: base * e.daycare / 100,
    risk: base * e.risk / 100, infonavit: base * e.infonavit / 100,
  };
  let employerTotal = Object.values(employer).reduce((s, x) => s + x, 0);
  if (onMinimum) { employerTotal += workerTotal; workerTotal = 0; }
  return { daily: r2(daily), sbc: r2(sbc), worker: Object.fromEntries(Object.entries(worker).map(([k, v]) => [k, r2(v)])), workerTotal: r2(workerTotal), employer: Object.fromEntries(Object.entries(employer).map(([k, v]) => [k, r2(v)])), employerTotal: r2(employerTotal), ceavRate, onMinimum };
}

/** Sueldo neto mensual: bruto menos ISR (con subsidio) y cuota obrera del IMSS. */
export function mxNetPay({ monthly = 15000, border = false }) {
  const m = pos(monthly);
  const isr = mxIsr({ income: m, border });
  const imss = mxImss({ monthly: m, border });
  const net = r2(m - isr.tax - imss.workerTotal);
  return { monthly: m, isr, imss, net, fortnight: r2(net / 2), yearly: r2(net * 12), deductions: r2(isr.tax + imss.workerTotal), rate: m ? (isr.tax + imss.workerTotal) / m : 0 };
}

/** Extra pay taxed by adding it to one month's salary (art. 96 LISR), after its exempt part. */
export function mxExtraTax(monthly, taxable) {
  return r2(Math.max(0, mxIsr({ income: pos(monthly) + pos(taxable) }).tax - mxIsr({ income: pos(monthly) }).tax));
}

export function mxAguinaldo({ monthly = 15000, days = MX.aguinaldoDays, worked = 365 }) {
  const daily = pos(monthly) / 30;
  const gross = r2(daily * pos(days) * Math.min(365, pos(worked)) / 365);
  const exempt = Math.min(gross, r2(MX.exempt.aguinaldo * MX.uma));
  const taxable = r2(gross - exempt);
  const isr = mxExtraTax(monthly, taxable);
  return { daily: r2(daily), gross, exempt, taxable, isr, net: r2(gross - isr) };
}

/** Vacation days under the 2023 reform: 12 the first year, +2 a year up to 20, then +2 every 5 years. */
export function mxVacationDays(years) {
  const y = Math.max(1, Math.floor(pos(years)) || 1);
  if (y <= 5) return 10 + 2 * y;
  return 20 + 2 * Math.ceil((y - 5) / 5);
}

export function mxVacation({ monthly = 15000, years = 1, premiumPct = MX.vacationPremium }) {
  const daily = pos(monthly) / 30;
  const days = mxVacationDays(years);
  const pay = r2(daily * days);
  const premium = r2(pay * pos(premiumPct) / 100);
  const exempt = Math.min(premium, r2(MX.exempt.premium * MX.uma));
  const isr = mxExtraTax(monthly, premium - exempt);
  return { daily: r2(daily), days, pay, premium, exempt, isr, net: r2(premium - isr) };
}

/**
 * Finiquito (any exit) and liquidación (dismissal without just cause): pending pay, proportional aguinaldo,
 * vacations and premium, plus, on dismissal, 3 months, 20 days a year (optional) and the prima de antigüedad.
 */
export function mxSeparation({ monthly = 15000, years = 3, daysSince = 120, worked = 200, pending = 0, vacationPending = 0, aguinaldoDays = MX.aguinaldoDays, premiumPct = MX.vacationPremium, type = 'renuncia', twentyDays = false, border = false }) {
  const daily = pos(monthly) / 30;
  const integrated = daily * MX_INTEGRATION;
  const fullYears = Math.floor(pos(years));
  const service = fullYears + Math.min(365, pos(daysSince)) / 365;
  const salary = daily * pos(pending);
  const aguinaldo = daily * pos(aguinaldoDays) * Math.min(365, pos(worked)) / 365;
  const vacDays = mxVacationDays(fullYears + 1) * Math.min(365, pos(daysSince)) / 365 + pos(vacationPending);
  const vacation = daily * vacDays;
  const premium = vacation * pos(premiumPct) / 100;
  const dismissal = type === 'despido';
  const smCap = 2 * (border ? MX.smBorder : MX.sm);
  const seniorityDue = dismissal || fullYears >= 15;
  const seniority = seniorityDue ? Math.min(daily, smCap) * 12 * service : 0;
  const threeMonths = dismissal ? integrated * 90 : 0;
  const twenty = dismissal && twentyDays ? integrated * 20 * service : 0;
  const finiquito = salary + aguinaldo + vacation + premium;
  const total = finiquito + seniority + threeMonths + twenty;
  return {
    daily: r2(daily), integrated: r2(integrated), service, salary: r2(salary), aguinaldo: r2(aguinaldo), vacDays: r2(vacDays), vacation: r2(vacation), premium: r2(premium),
    seniority: r2(seniority), threeMonths: r2(threeMonths), twenty: r2(twenty), finiquito: r2(finiquito), indemnity: r2(seniority + threeMonths + twenty), total: r2(total), seniorityDue,
  };
}

/** PTU: half by days worked, half by wages; capped at 3 months of salary or the 3-year average, whichever is higher. */
export function mxPtu({ profit = 5000000, totalDays = 7300, totalWages = 3000000, days = 365, monthly = 15000, average = 0 }) {
  const pool = pos(profit) * 0.10;
  const wage = pos(monthly) / 30 * Math.min(365, pos(days));
  const byDays = totalDays ? pool / 2 * pos(days) / pos(totalDays) : 0;
  const byWages = totalWages ? pool / 2 * wage / pos(totalWages) : 0;
  const raw = byDays + byWages;
  const cap = Math.max(pos(monthly) * 3, pos(average));
  const gross = Math.min(raw, cap);
  const exempt = Math.min(gross, MX.exempt.ptu * MX.uma);
  const isr = mxExtraTax(monthly, gross - exempt);
  return { pool: r2(pool), byDays: r2(byDays), byWages: r2(byWages), raw: r2(raw), cap: r2(cap), capped: raw > cap, gross: r2(gross), exempt: r2(exempt), isr, net: r2(gross - isr) };
}

export function mxMortgage({ price = 2500000, downPct = 10, ratePct = MX.mortgage.rate, years = 20, closingPct = MX.mortgage.closing }) {
  const p = pos(price);
  const down = p * pos(downPct) / 100;
  const amount = Math.max(0, p - down);
  const n = Math.max(1, Math.round(years * 12));
  const payment = annuity(amount, ratePct, n);
  const closing = p * pos(closingPct) / 100;
  return {
    price: p, down: r2(down), loan: r2(amount), payment: r2(payment), interest: r2(payment * n - amount), closing: r2(closing), cash: r2(down + closing),
    incomeNeeded: r2(payment / MX.mortgage.effort), ltvOk: !p || amount / p <= MX.mortgage.ltv + 1e-9,
  };
}

// Mexican number formats: "$1,234.56".
export const mxNum = (n, d = 0) => fmt(n, d, ',', '.');
export const mxn0 = (n) => (Math.round(n) < 0 ? '-$' : '$') + mxNum(Math.abs(Math.round(n)));
export const mxn2 = (n) => (n < 0 ? '-$' : '$') + mxNum(Math.abs(n), 2);
export const mxPct = (n, d = 1, pctValue = false) => mxNum(pctValue ? n : n * 100, d) + '\u00a0%';
