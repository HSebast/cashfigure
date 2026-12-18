// Norway math (build and browser): wage-earner income tax, holiday pay, borrowing capacity, loans, effective rate.
// Also Norwegian number formats: "1 234,56 kr" and "14,5 %" with a non-breaking space (U+00A0), as nb-NO writes them.
import { NO_TAX, NO_LENDING, NO_HOLIDAY, NO_G } from './data/norway.js';

const r2 = (n) => Math.round(n * 100) / 100;
const fmt = (n, d) => Math.abs(n).toLocaleString('nb-NO', { minimumFractionDigits: d, maximumFractionDigits: d });
export const nok0 = (n) => (Math.round(n) < 0 ? '-' : '') + fmt(Math.round(n), 0) + '\u00a0kr';
export const nok2 = (n) => (n < 0 ? '-' : '') + fmt(n, 2) + '\u00a0kr';
export const noNum = (n, d = 0) => (n < 0 ? '-' : '') + fmt(n, d);
/** Percentage with a decimal comma. n is a fraction (0.145) unless pctValue is true (14.5). */
export const noPct = (n, d = 1, pctValue = false) => noNum(pctValue ? n : n * 100, d) + '\u00a0%';

/** Income tax on wage income for one year (no other income or deductions). */
export function norwayTax({ income, year }) {
  const t = NO_TAX[year] || NO_TAX[Object.keys(NO_TAX).pop()];
  const gross = Math.max(0, income || 0);
  const minDeduction = Math.min(gross * t.minDeduction.rate, t.minDeduction.max);
  const ordinaryIncome = Math.max(0, gross - minDeduction - t.personalAllowance);
  const ordinary = ordinaryIncome * t.ordinaryRate;
  let bracket = 0;
  const steps = t.bracket.map(([from, rate], i) => {
    const to = i + 1 < t.bracket.length ? t.bracket[i + 1][0] : Infinity;
    const amount = Math.max(0, Math.min(gross, to) - from) * rate;
    bracket += amount;
    return { from, to, rate, amount: r2(amount) };
  });
  const ins = t.insurance;
  const insurance = gross <= ins.floor ? 0 : Math.min(gross * ins.rate, (gross - ins.floor) * ins.phaseIn);
  const total = ordinary + bracket + insurance;
  return {
    gross, minDeduction: r2(minDeduction), personalAllowance: t.personalAllowance, ordinaryIncome: r2(ordinaryIncome),
    ordinary: r2(ordinary), bracket: r2(bracket), steps, insurance: r2(insurance), total: r2(total), net: r2(gross - total),
    monthlyNet: r2((gross - total) / 12), averageRate: gross ? total / gross : 0,
  };
}

/** Marginal tax rate: tax on the next 1 000 kr. */
export function norwayMarginal({ income, year }) {
  const a = norwayTax({ income, year }).total, b = norwayTax({ income: income + 1000, year }).total;
  return (b - a) / 1000;
}

/** Holiday pay (feriepenger) on last year's pay. Over 60: 2.3 points more, the extra counted on pay up to 6 G. */
export function holidayPay({ base, fiveWeeks = false, over60 = false, g = NO_G }) {
  const rate = fiveWeeks ? NO_HOLIDAY.fiveWeeks : NO_HOLIDAY.legal;
  const ordinary = (Math.max(0, base) * rate) / 100;
  const extra = over60 ? (Math.min(Math.max(0, base), NO_HOLIDAY.over60CapG * g) * NO_HOLIDAY.over60Extra) / 100 : 0;
  return { rate, ordinary: r2(ordinary), extra: r2(extra), total: r2(ordinary + extra), totalRate: base > 0 ? (ordinary + extra) / base : 0 };
}

const annuityPayment = (principal, ratePct, months) => {
  if (principal <= 0 || months <= 0) return 0;
  const i = ratePct / 100 / 12;
  return i === 0 ? principal / months : (principal * i) / (1 - Math.pow(1 + i, -months));
};

/** Annuity or serial loan with monthly payments, an optional monthly fee and extra repayment. */
export function norwayLoan({ principal, ratePct, years, type = 'annuity', fee = 0, extra = 0 }) {
  const months = Math.max(1, Math.round(years * 12));
  const i = ratePct / 100 / 12;
  const base = annuityPayment(principal, ratePct, months);
  const fixedPrincipal = principal / months;
  let bal = principal, interest = 0, fees = 0, m = 0, first = 0, last = 0;
  const yearly = [];
  let yInt = 0, yPrin = 0;
  while (bal > 0.005 && m < 1200) {
    const int = bal * i;
    const prin = Math.min(bal, (type === 'serial' ? fixedPrincipal : base - int) + extra);
    const pay = int + prin + fee;
    if (m === 0) first = pay;
    last = pay;
    bal -= prin; interest += int; fees += fee; m++; yInt += int; yPrin += prin;
    if (m % 12 === 0 || bal <= 0.005) { yearly.push({ year: Math.ceil(m / 12), interest: r2(yInt), principal: r2(yPrin), balance: r2(Math.max(0, bal)) }); yInt = 0; yPrin = 0; }
  }
  return { payment: r2(first), lastPayment: r2(last), months: m, totalInterest: r2(interest), totalFees: r2(fees), totalPaid: r2(principal + interest + fees), yearly };
}

/** Effective annual rate (effektiv rente) from the amount paid out and the monthly payments, by bisection. */
export function effectiveRate({ principal, ratePct, years, setupFee = 0, monthlyFee = 0 }) {
  const months = Math.max(1, Math.round(years * 12));
  const pay = annuityPayment(principal, ratePct, months) + monthlyFee;
  const paidOut = principal - setupFee;
  if (paidOut <= 0 || pay <= 0) return 0;
  const pv = (eff) => { const j = Math.pow(1 + eff, 1 / 12) - 1; return j === 0 ? pay * months : (pay * (1 - Math.pow(1 + j, -months))) / j; };
  let lo = 0, hi = 5;
  if (pv(0) <= paidOut) return 0;
  for (let k = 0; k < 100; k++) { const mid = (lo + hi) / 2; if (pv(mid) > paidOut) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** How much the bank may lend under utlånsforskriften: 5 x income, 10 % egenkapital and the stress test. */
export function borrowingCapacity({ income, debt = 0, equity = 0, ratePct, years = 30 }) {
  const byIncome = Math.max(0, income * NO_LENDING.debtToIncome - debt);
  const byEquity = (equity / (1 - NO_LENDING.maxLtv)) * NO_LENDING.maxLtv;
  const stressRate = Math.max(ratePct + NO_LENDING.stressAdd, NO_LENDING.stressMin);
  const loan = Math.max(0, Math.floor(Math.min(byIncome, byEquity) / 1000) * 1000);
  const price = loan + equity;
  const payment = annuityPayment(loan, ratePct, years * 12);
  const stressPayment = annuityPayment(loan + debt, stressRate, years * 12);
  return { byIncome: r2(byIncome), byEquity: r2(byEquity), loan, price, limit: byIncome <= byEquity ? 'income' : 'equity', payment: r2(payment), stressRate, stressPayment: r2(stressPayment) };
}

/** The three everyday percentage questions. */
export function percent({ mode, a, b }) {
  if (mode === 'of') return (a / 100) * b; // a % av b
  if (mode === 'share') return b ? (a / b) * 100 : 0; // a er hvor mange prosent av b
  return a ? ((b - a) / a) * 100 : 0; // endring fra a til b
}
