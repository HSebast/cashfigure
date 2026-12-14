// Australian take-home pay, stamp duty and mortgage repayments. Pure functions, used in the browser and at build time.
import { AU_TAX, AU_YEAR, AU_FREQUENCIES } from './data/australia.js';
import { STAMP_DUTY, AU_MORTGAGE } from './data/australia-housing.js';

const r2 = (n) => Math.round(n * 100) / 100;

export function incomeTax(taxable, year = AU_YEAR) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of AU_TAX[year].brackets) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

export function lito(taxable, year = AU_YEAR) {
  const l = AU_TAX[year].lito;
  if (taxable <= l.t1) return l.max;
  if (taxable <= l.t2) return l.max - (taxable - l.t1) * l.r1;
  return Math.max(0, l.max - (l.t2 - l.t1) * l.r1 - (taxable - l.t2) * l.r2);
}

export function medicareLevy(taxable, year = AU_YEAR) {
  const m = AU_TAX[year].medicare;
  if (taxable <= m.lower) return 0;
  return Math.min(taxable * m.rate, (taxable - m.lower) * m.shadeIn);
}

export function helpRepayment(income, year = AU_YEAR) {
  const h = AU_TAX[year].help;
  if (income <= h.threshold) return 0;
  if (income <= h.t2) return (income - h.threshold) * h.r1;
  if (income <= h.t3) return h.base2 + (income - h.t2) * h.r2;
  return income * h.flatRate;
}

function marginalRate(taxable, year) {
  const d = 1;
  const f = (x) => incomeTax(x, year) - Math.min(incomeTax(x, year), lito(x, year)) + medicareLevy(x, year);
  return f(taxable + d) - f(taxable);
}

/**
 * Take-home pay for an Australian resident employee.
 * mode 'salary' (salary, superIncluded) or 'hourly' (rate, hoursPerWeek, overtimeHours at 1.5x).
 * Options: help (has a study loan), sacrificePct (extra pre-tax super), noTaxFree (tax-free threshold not claimed).
 */
export function calculateAustraliaPay({
  year = AU_YEAR, frequency = 'fortnightly', mode = 'salary', salary = 0, superIncluded = false,
  rate = 0, hoursPerWeek = 38, overtimeHours = 0, help = false, sacrificePct = 0,
}) {
  const t = AU_TAX[year];
  let gross;
  let ordinary;
  if (mode === 'hourly') {
    ordinary = rate * hoursPerWeek * 52;
    gross = ordinary + rate * 1.5 * overtimeHours * 52;
  } else {
    gross = superIncluded ? salary / (1 + t.superRate) : salary;
    ordinary = gross;
  }
  const superGuarantee = ordinary * t.superRate;
  const sacrifice = gross * Math.min(Math.max(sacrificePct, 0), 100) / 100;
  const taxable = Math.max(0, gross - sacrifice);
  const taxBefore = incomeTax(taxable, year);
  const offset = Math.min(taxBefore, lito(taxable, year));
  const tax = taxBefore - offset;
  const medicare = medicareLevy(taxable, year);
  const helpRepay = help ? helpRepayment(taxable + sacrifice, year) : 0;
  const net = gross - sacrifice - tax - medicare - helpRepay;
  const annual = { gross, tax, medicare, help: helpRepay, sacrifice, net, super: superGuarantee + sacrifice };
  const n = AU_FREQUENCIES[frequency].perYear;
  const perCheck = Object.fromEntries(Object.entries(annual).map(([k, v]) => [k, r2(v / n)]));
  for (const k of Object.keys(annual)) annual[k] = r2(annual[k]);
  return {
    annual, perCheck, taxable: r2(taxable), lito: r2(offset), superGuarantee: r2(superGuarantee),
    effectiveRate: gross ? (tax + medicare) / gross : 0,
    marginalRate: marginalRate(taxable, year),
  };
}

// ---------- stamp duty ----------

function bandDuty(value, bands, per100) {
  for (const [to, base, rate, over] of bands) {
    if (value <= to) {
      const excess = value - over;
      return base + rate * (per100 ? Math.ceil(excess / 100) * 100 : excess);
    }
  }
  return 0;
}

function ntDuty(value) {
  if (value <= 525000) { const v = value / 1000; return 0.06571441 * v * v + 15 * v; }
  if (value < 3000000) return value * 0.0495;
  if (value < 5000000) return value * 0.0575;
  return value * 0.0595;
}

/** General duty (no concessions) or the owner-occupier rate where a state has one. */
function baseDuty(state, price, ownerOccupier) {
  const s = STAMP_DUTY[state];
  if (s.formula === 'nt') return ntDuty(price);
  const home = ownerOccupier && s.home && price <= s.home.upTo;
  let d = bandDuty(price, home ? s.home.bands : s.bands, s.per100);
  if (s.min) d = Math.max(s.min, d);
  return d;
}

/**
 * Stamp (transfer) duty on a home. Returns { general, duty, saving, concession } where duty is what you pay.
 * ownerOccupier: you will live in the home. firstHome: first home buyer (implies owner-occupier).
 */
export function stampDuty({ state, price, ownerOccupier = true, firstHome = false }) {
  const s = STAMP_DUTY[state];
  const occ = ownerOccupier || firstHome;
  const general = baseDuty(state, price, false);
  let duty = baseDuty(state, price, occ);
  let concession = occ && duty < general ? 'home' : null;
  const f = firstHome ? s.firstHome : null;
  if (f) {
    let fh = duty;
    if (f.type === 'exempt') fh = 0;
    else if (f.type === 'nsw') {
      if (price <= f.exemptUpTo) fh = 0;
      else if (price < f.concessionTo) fh = (price - f.exemptUpTo) * baseDuty(state, f.concessionTo, false) / (f.concessionTo - f.exemptUpTo);
    } else if (f.type === 'taper') {
      if (price <= f.exemptUpTo) fh = 0;
      else if (price <= f.concessionTo) fh = duty * (price - f.exemptUpTo) / (f.concessionTo - f.exemptUpTo);
    } else if (f.type === 'rate') {
      if (price <= f.exemptUpTo) fh = 0;
      else if (price <= f.concessionTo) fh = Math.min(duty, f.rate * Math.ceil((price - f.exemptUpTo) / 100) * 100);
    } else if (f.type === 'qld') {
      const deduction = price < 710000 ? 17350 : price < 800000 ? 17350 - 1735 * Math.floor((price - 700000) / 10000) : 0;
      fh = Math.max(0, duty - deduction);
    }
    if (fh < duty) { duty = fh; concession = 'first-home'; }
  }
  return { general: r2(general), duty: r2(duty), saving: r2(general - duty), concession };
}

// ---------- mortgage ----------

export const AU_PAYMENT_FREQUENCIES = {
  monthly: { label: 'Monthly', perYear: 12 },
  fortnightly: { label: 'Fortnightly', perYear: 26 },
  weekly: { label: 'Weekly', perYear: 52 },
};

export function repayment(loan, ratePct, years, perYear = 12) {
  const n = years * perYear;
  const i = ratePct / 100 / perYear;
  if (loan <= 0) return 0;
  return i === 0 ? loan / n : (loan * i) / (1 - Math.pow(1 + i, -n));
}

export function australiaMortgage({
  state, price, depositPct = 20, ratePct = AU_MORTGAGE.rate, years = 30, frequency = 'monthly',
  firstHome = false, ownerOccupier = true,
}) {
  const f = AU_PAYMENT_FREQUENCIES[frequency] || AU_PAYMENT_FREQUENCIES.monthly;
  const deposit = price * depositPct / 100;
  const loan = Math.max(0, price - deposit);
  const payment = repayment(loan, ratePct, years, f.perYear);
  const duty = stampDuty({ state, price, ownerOccupier, firstHome });
  const total = payment * years * f.perYear;
  return {
    deposit: r2(deposit), loan: r2(loan), payment: r2(payment),
    monthlyEquivalent: r2(payment * f.perYear / 12),
    duty, cashNeeded: r2(deposit + duty.duty),
    totalInterest: r2(total - loan),
    lmiLikely: depositPct < AU_MORTGAGE.lmiFrom * 100 && loan > 0,
  };
}
