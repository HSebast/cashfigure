// Gap-filling calculators for Canada, the UK, Australia and the U.S.: income tax, FHSA, RESP, EI, UK inheritance tax,
// holiday pay, pro rata salary, maternity pay, Australian salary sacrifice, novated lease and U.S. estate tax.
// Pure functions, used in the browser and at build time. Figures: see the comments next to each constant.
import { calculateCanadaPaycheck } from './canada.js';
import { CA_FEDERAL } from './data/canada.js';
import { ukIncomeTax, nationalInsurance, calculateUkPay } from './uk.js';
import { incomeTax as auIncomeTax, lito, medicareLevy } from './australia.js';
import { grow, AU_SUPER, rrsp } from './intl.js';

const r2 = (n) => Math.round(n * 100) / 100;

// ---------- Canada: income tax ----------

/** Income tax (federal + provincial) on employment income, with CPP/EI shown separately. */
export function caIncomeTaxSummary({ province = 'ontario', income = 75000, rrspDeduction = 0 }) {
  const pct = income > 0 ? Math.min(100, rrspDeduction / income * 100) : 0;
  const r = calculateCanadaPaycheck({ province, salary: income, frequency: 'annual', pretaxPensionPct: pct });
  const a = r.annual;
  const tax = a.federal + a.provincial + (a.healthPremium || 0);
  const payroll = (a.cpp || 0) + (a.ei || 0) + (a.qpip || 0);
  return {
    income, federal: r2(a.federal), provincial: r2(a.provincial + (a.healthPremium || 0)), tax: r2(tax), payroll: r2(payroll),
    net: r2(a.net + (a.retirement || 0)), avgPct: income > 0 ? tax / income * 100 : 0, marginalPct: r.marginalCombined * 100,
    monthly: r2((income - tax - payroll) / 12),
  };
}

// ---------- Canada: FHSA ----------

// CRA: First Home Savings Account. $8,000 a year, $40,000 for life, unused room carries forward up to $8,000,
// participation ends after 15 years, or the end of the year you turn 71 (whichever is first).
export const FHSA = { annual: 8000, lifetime: 40000, carryMax: 8000, maxYears: 15 };

export function fhsa({ province = 'ontario', income = 75000, yearly = 8000, years = 5, returnPct = 5, balance = 0 }) {
  const per = Math.min(yearly, FHSA.annual);
  const plan = [];
  let total = 0;
  for (let y = 1; y <= Math.min(years, FHSA.maxYears); y++) {
    const c = Math.max(0, Math.min(per, FHSA.lifetime - total));
    plan.push(c); total += c;
  }
  // Same growth rules as the RRSP helper: contributions made during the year earn half a year.
  let bal = balance;
  const yearly2 = [];
  let paid = 0;
  plan.forEach((c, i) => { bal = bal * (1 + returnPct / 100) + c * (1 + returnPct / 200); paid += c; yearly2.push({ year: i + 1, balance: r2(bal), contributed: r2(paid) }); });
  const first = rrsp({ province, income, contribution: Math.min(per, income), years: 1, returnPct });
  return {
    perYear: per, overLimit: yearly > FHSA.annual, contributed: r2(total), balance: r2(bal), growth: r2(bal - balance - total),
    refund: first.refund, marginalPct: first.marginalPct, totalRefund: r2(first.refund * plan.filter((c) => c > 0).length),
    yearsToLimit: per > 0 ? Math.ceil(FHSA.lifetime / per) : 0, yearly: yearly2, years: plan.length,
  };
}

// ---------- Canada: RESP ----------

// CRA: Canada Education Savings Grant 20% of the first $2,500 contributed each year ($500), up to $1,000 a year using
// carry-forward room, $7,200 for life; $50,000 lifetime contribution limit per child; grants stop at the end of the
// year the child turns 17 (ages 16 and 17 need earlier contributions: $2,000 before age 15 or $100 a year for 4 years).
export const RESP = { rate: 0.20, base: 2500, perYear: 500, maxGrantYear: 1000, grantLife: 7200, lifetime: 50000, lastGrantAge: 17 };

export function resp({ age = 0, yearly = 2500, balance = 0, grantsSoFar = 0, contributedSoFar = 0, returnPct = 5 }) {
  const a = Math.min(17, Math.max(0, Math.floor(age)));
  let room = Math.max(0, (a + 1) * RESP.perYear - grantsSoFar); // unused grant room, counting the current year
  let grantsLife = grantsSoFar, contribLife = contributedSoFar;
  let bal = balance, contributed = 0, grants = 0;
  const rows = [];
  for (let y = a; y <= RESP.lastGrantAge; y++) {
    const c = Math.max(0, Math.min(yearly, RESP.lifetime - contribLife));
    const g = Math.max(0, Math.min(c * RESP.rate, RESP.maxGrantYear, room, RESP.grantLife - grantsLife));
    room -= g; room += y < RESP.lastGrantAge ? RESP.perYear : 0;
    contribLife += c; grantsLife += g; contributed += c; grants += g;
    bal = bal * (1 + returnPct / 100) + (c + g) * (1 + returnPct / 200);
    rows.push({ year: y - a + 1, age: y, contribution: r2(c), grant: r2(g), balance: r2(bal) });
  }
  const growth = bal - balance - contributed - grants;
  return { contributed: r2(contributed), grants: r2(grants), growth: r2(growth), balance: r2(bal), perYearGrant: RESP.perYear, rows, grantsTotal: r2(grantsLife), over: contribLife >= RESP.lifetime, yearsLeft: RESP.lastGrantAge - a + 1 };
}

// ---------- Canada: EI regular benefits ----------

// Service Canada: 55% of average insurable weekly earnings; maximum insurable earnings $70,800 in 2027 (CRA/ESDC),
// so the maximum weekly benefit is 0.55 x 70,800 / 52 = $748.85 (2026: $68,900 and $729). Weeks: 14 to 45.
export const EI = { rate: 0.55, maxInsurable: CA_FEDERAL[2027].ei.maxInsurable, minWeeks: 14, maxWeeks: 45, bestWeeks: [14, 22] };
EI.maxWeekly = Math.round(EI.maxInsurable * EI.rate / 52 * 100) / 100;

/** Weeks of regular benefits from the Service Canada table (insured hours by regional unemployment rate). */
export function eiWeeks(hours, ratePct) {
  const h = Math.floor(hours);
  if (h < 420) return 0;
  const base = h < 1400 ? 10 + Math.floor((h - 420) / 70) : 24 + Math.floor((h - 1400) / 35);
  const idx = ratePct <= 6 ? 0 : ratePct >= 16 ? 11 : Math.ceil(ratePct) - 6;
  const w = Math.min(EI.maxWeeks, base + 2 * idx);
  return w < EI.minWeeks ? 0 : w;
}

export function eiBenefit({ weeklyEarnings = 1200, hours = 1820, ratePct = 7 }) {
  const insurable = Math.min(weeklyEarnings, EI.maxInsurable / 52);
  const weekly = Math.min(insurable * EI.rate, EI.maxWeekly);
  const weeks = eiWeeks(hours, ratePct);
  return { weekly: r2(weekly), weeks, total: r2(weekly * weeks), monthly: r2(weekly * 52 / 12), capped: weeklyEarnings > EI.maxInsurable / 52, eligible: weeks > 0, replace: weeklyEarnings > 0 ? weekly / weeklyEarnings * 100 : 0 };
}

// ---------- UK: income tax ----------

export function ukIncomeTaxSummary({ income = 45000, scotland = false, pension = 0 }) {
  const taxable = Math.max(0, income - pension);
  const tax = ukIncomeTax(taxable, { scotland });
  const ni = nationalInsurance(income);
  const f = (x) => ukIncomeTax(x, { scotland });
  return { taxable, tax: r2(tax), ni: r2(ni), net: r2(income - pension - tax - ni), afterTax: r2(income - pension - tax), avgPct: income > 0 ? tax / income * 100 : 0, marginalPct: (f(taxable + 1) - f(taxable)) * 100, monthly: r2((income - pension - tax) / 12) };
}

// ---------- UK: inheritance tax ----------

// HMRC: nil-rate band £325,000 and residence nil-rate band £175,000 (both frozen until 2031); RNRB tapers by £1 for
// every £2 the estate is over £2 million; 40% rate, 36% if at least 10% of the net estate goes to charity;
// transfers to a spouse or civil partner are exempt, and unused allowances can be transferred to a surviving partner.
export const UK_IHT = { nrb: 325000, rnrb: 175000, taper: 2000000, rate: 0.40, charityRate: 0.36, charityShare: 0.10, taperRelief: [[3, 0], [4, 0.2], [5, 0.4], [6, 0.6], [7, 0.8]] };

export function ukInheritanceTax({ estate = 600000, home = 0, spouse = 0, charity = 0, unusedNrbPct = 0, unusedRnrbPct = 0 }) {
  const e = Math.max(0, estate);
  const nrb = UK_IHT.nrb * (1 + Math.min(100, unusedNrbPct) / 100);
  const rnrbFull = UK_IHT.rnrb * (1 + Math.min(100, unusedRnrbPct) / 100);
  const reduction = Math.max(0, (e - UK_IHT.taper) / 2);
  const rnrbCap = Math.max(0, rnrbFull - reduction);
  const rnrb = Math.min(rnrbCap, Math.max(0, home - 0), Math.max(0, e - spouse - charity));
  const afterExempt = Math.max(0, e - spouse - charity);
  const baseline = Math.max(0, e - spouse - nrb);
  const reduced = charity > 0 && charity >= UK_IHT.charityShare * baseline;
  const rate = reduced ? UK_IHT.charityRate : UK_IHT.rate;
  const nrbUsed = Math.min(nrb, afterExempt);
  const taxable = Math.max(0, afterExempt - nrbUsed - rnrb);
  const tax = taxable * rate;
  return { estate: e, nrb: r2(nrb), rnrb: r2(rnrb), rnrbLost: r2(Math.max(0, rnrbFull - rnrbCap)), taxable: r2(taxable), rate, reduced, tax: r2(tax), effectivePct: e > 0 ? tax / e * 100 : 0, inherit: r2(e - tax - 0), threshold: r2(nrb + rnrb) };
}

// ---------- UK: holiday pay ----------

// gov.uk: 5.6 weeks of paid leave (28 days at most, bank holidays can count); irregular hours and part-year workers
// accrue 12.07% of hours worked.
export const UK_HOLIDAY = { weeks: 5.6, maxDays: 28, accrual: 0.1207 };

export function ukHolidayPay({ mode = 'regular', daysPerWeek = 5, hoursPerWeek = 37.5, rate = 15, hoursWorked = 1000, monthsWorked = 6, daysTaken = 0 }) {
  if (mode === 'irregular') {
    const hours = hoursWorked * UK_HOLIDAY.accrual;
    return { mode, hours: r2(hours), days: r2(hours / Math.max(1, hoursPerWeek / Math.max(1, daysPerWeek))), pay: r2(hours * rate), uplift: r2(hoursWorked * rate * UK_HOLIDAY.accrual) };
  }
  const days = Math.min(UK_HOLIDAY.maxDays, UK_HOLIDAY.weeks * daysPerWeek);
  const hours = UK_HOLIDAY.weeks * hoursPerWeek;
  const dayHours = hoursPerWeek / Math.max(0.5, daysPerWeek);
  if (mode === 'part-year') {
    const accrued = Math.round(days * Math.min(12, monthsWorked) / 12 * 2 + 0.4999) / 2; // rounded up to half a day
    const left = accrued - daysTaken;
    return { mode, days: r2(days), accrued, left: r2(left), dayPay: r2(dayHours * rate), pay: r2(Math.max(0, left) * dayHours * rate), hours: r2(accrued * dayHours) };
  }
  return { mode, days: r2(days), hours: r2(hours), dayPay: r2(dayHours * rate), pay: r2(hours * rate), weeklyPay: r2(hoursPerWeek * rate) };
}

// ---------- UK: pro rata salary ----------

export function proRataSalary({ fullSalary = 40000, fullHours = 37.5, hours = 22.5, weeks = 52, scotland = false }) {
  const factor = Math.min(1, hours / Math.max(0.1, fullHours)) * Math.min(52, weeks) / 52;
  const salary = fullSalary * factor;
  const pay = calculateUkPay({ salary, frequency: 'monthly', scotland });
  return { salary: r2(salary), factor, monthly: r2(salary / 12), weekly: r2(salary / 52), hourly: fullHours > 0 ? r2(fullSalary / 52 / fullHours) : 0, takeHome: r2(pay.annual.net), takeHomeMonthly: r2(pay.annual.net / 12), holidayDays: r2(Math.min(28, 5.6 * hours / Math.max(0.1, fullHours) * 5)) };
}

// ---------- UK: maternity pay ----------

// gov.uk 2026/27 (from 5 April 2026): SMP 90% of average weekly earnings for 6 weeks, then the lower of £194.32 and 90%
// for 33 weeks (39 weeks in all). Lower earnings limit £129 a week. Maternity Allowance: the same rate or 90% if lower.
export const UK_SMP = { flat: 194.32, lel: 129, firstWeeks: 6, laterWeeks: 33, since: '5 April 2026' };

export function maternityPay({ weekly = 600 }) {
  const first = weekly * 0.9;
  const later = Math.min(UK_SMP.flat, weekly * 0.9);
  const total = first * UK_SMP.firstWeeks + later * UK_SMP.laterWeeks;
  return { first: r2(first), later: r2(later), total: r2(total), firstTotal: r2(first * UK_SMP.firstWeeks), laterTotal: r2(later * UK_SMP.laterWeeks), eligible: weekly >= UK_SMP.lel, normal: r2(weekly * 39), gap: r2(weekly * 39 - total), allowance: r2(Math.min(UK_SMP.flat, weekly * 0.9) * 39), avgWeek: r2(total / 39) };
}

// ---------- Australia: income tax ----------

const auTotal = (ti) => Math.max(0, auIncomeTax(ti) - lito(ti)) + medicareLevy(ti);
export function auIncomeTaxSummary({ income = 90000 }) {
  const gross = auIncomeTax(income), offset = Math.min(gross, lito(income)), med = medicareLevy(income);
  const tax = gross - offset + med;
  return { income, tax: r2(gross - offset), medicare: r2(med), total: r2(tax), lito: r2(offset), net: r2(income - tax), avgPct: income > 0 ? tax / income * 100 : 0, marginalPct: (auTotal(income + 1) - auTotal(income)) * 100, monthly: r2((income - tax) / 12) };
}

// ---------- Australia: salary sacrifice ----------

export const AU_SACRIFICE = { cap: AU_SUPER.concessionalCap, tax: AU_SUPER.contributionsTax, div293: 250000, div293Extra: 0.15, sg: AU_SUPER.sg / 100 };

export function salarySacrifice({ salary = 100000, sacrifice = 10000, carryForward = 0 }) {
  const sg = salary * AU_SACRIFICE.sg;
  const cap = AU_SACRIFICE.cap + carryForward;
  const room = Math.max(0, cap - sg);
  const used = Math.min(sacrifice, room, salary);
  const before = auTotal(salary), after = auTotal(salary - used);
  const taxSaved = before - after;
  const div293 = salary + sg + used > AU_SACRIFICE.div293;
  const contribTax = used * (AU_SACRIFICE.tax + (div293 ? AU_SACRIFICE.div293Extra : 0));
  const netSuper = used - contribTax;
  return { sg: r2(sg), cap, room: r2(room), used: r2(used), over: r2(Math.max(0, sacrifice - used)), taxSaved: r2(taxSaved), contribTax: r2(contribTax), netSuper: r2(netSuper), takeHomeDrop: r2(used - taxSaved), benefit: r2(netSuper - (used - taxSaved)), perPay: r2((used - taxSaved) / 26), div293, marginalPct: used > 0 ? taxSaved / used * 100 : 0 };
}

// ---------- Australia: novated lease ----------

// ATO: statutory formula 20% of the car's base value; residual value to leave at the end: 65.63% after 1 year,
// 56.25% (2), 46.88% (3), 37.5% (4), 28.13% (5). Electric cars: full FBT exemption while below the luxury car tax
// threshold ($91,661 fuel-efficient, 2026-27) until 31 March 2027; from 1 April 2027 only up to $75,000 (above that a
// 25% FBT discount up to the threshold).
export const NOVATED = { residual: { 1: 0.6563, 2: 0.5625, 3: 0.4688, 4: 0.375, 5: 0.2813 }, statutory: 0.20, lct: 91661, evCap: 75000, evDiscount: 0.25 };

export function novatedLease({ salary = 110000, price = 45000, years = 3, ratePct = 8, running = 6000, type = 'petrol', start = 'before' }) {
  const n = years * 12, i = ratePct / 100 / 12;
  const residual = price * NOVATED.residual[years];
  const pay = i ? (price - residual / Math.pow(1 + i, n)) * i / (1 - Math.pow(1 + i, -n)) : (price - residual) / n;
  const finance = pay * 12, annual = finance + running;
  let fbtFactor = 1; // share of the statutory FBT that still applies
  if (type === 'ev') {
    if (price > NOVATED.lct) fbtFactor = 1;
    else if (start === 'before') fbtFactor = 0;
    else fbtFactor = price <= NOVATED.evCap ? 0 : 1 - NOVATED.evDiscount;
  }
  const ecm = price * NOVATED.statutory * fbtFactor; // employee contribution (after tax) that wipes out the FBT
  const preTax = Math.max(0, annual - ecm);
  const saved = auTotal(salary) - auTotal(Math.max(0, salary - preTax));
  return { payment: r2(pay), finance: r2(finance), running, annual: r2(annual), residual: r2(residual), ecm: r2(ecm), preTax: r2(preTax), taxSaved: r2(saved), totalSaved: r2(saved * years), netCost: r2(annual - saved), perFortnight: r2((annual - saved) / 26), monthlyLease: r2(annual / 12), fbtFactor, marginalPct: preTax > 0 ? saved / preTax * 100 : 0, exempt: fbtFactor === 0 };
}

// ---------- U.S.: estate tax ----------

// IRS Rev. Proc. 2025-32 (2026: $15,000,000) and Rev. Proc. 2026-35 (2027: $15,480,000); top rate 40%, which applies to
// everything above the exemption because the exemption is far above the $1,000,000 top-bracket start.
export const US_ESTATE = { 2026: 15000000, 2027: 15480000, rate: 0.40 };

export function usEstateTax({ estate = 20000000, year = 2026, giftsUsed = 0, spouseUnused = 0, deductions = 0 }) {
  const exemption = US_ESTATE[year] || US_ESTATE[2026];
  const taxableEstate = Math.max(0, estate - deductions);
  const shield = Math.max(0, exemption + spouseUnused - giftsUsed);
  const over = Math.max(0, taxableEstate - shield);
  const tax = over * US_ESTATE.rate;
  return { exemption, shield: r2(shield), taxableEstate: r2(taxableEstate), over: r2(over), tax: r2(tax), effectivePct: estate > 0 ? tax / estate * 100 : 0, heirs: r2(estate - tax) };
}
