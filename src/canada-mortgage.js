// Canadian mortgage math: semi-annual compounding (Interest Act), CMHC insurance, minimum down payment,
// and land transfer tax by province. Pure functions, used in the browser and at build time.
import { CA_MORTGAGE, TRANSFER_TAX } from './data/canada-housing.js';

const r2 = (n) => Math.round(n * 100) / 100;

export const CA_PAYMENT_FREQUENCIES = {
  monthly: { label: 'Monthly', perYear: 12 },
  biweekly: { label: 'Every two weeks (bi-weekly)', perYear: 26 },
  accelerated: { label: 'Accelerated bi-weekly', perYear: 26 },
};

function bracketTax(value, brackets) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of brackets) {
    if (value <= lower) break;
    tax += (Math.min(value, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/**
 * Land transfer tax (or title fee) on a home purchase.
 * Returns { tax, municipal, rebate, total } where total is what the buyer pays after first-time rebates.
 */
export function landTransferTax({ province, price, firstTime = false, toronto = false }) {
  const t = TRANSFER_TAX[province];
  let tax = 0, rebate = 0, municipal = 0, municipalRebate = 0;
  switch (t.type) {
    case 'brackets': tax = bracketTax(price, t.brackets); break;
    case 'flat': tax = price * t.rate; break;
    case 'alberta': tax = 50 + 5 * Math.ceil(price / 5000); break;
    case 'saskatchewan': tax = price <= 500 ? 0 : price <= 6300 ? 25 : price * 0.004; break;
    case 'newfoundland': tax = 100 + 0.4 * Math.max(0, Math.ceil((price - 500) / 100)); break;
    case 'nwt': tax = price <= 1000000 ? Math.max(100, 2 * Math.ceil(price / 1000)) : 2000 + 1.5 * Math.ceil((price - 1000000) / 1000); break;
    default: tax = 0;
  }
  if (firstTime && t.firstTime) {
    const f = t.firstTime;
    if (f.exempt) rebate = tax;
    else if (f.refundMax) rebate = Math.min(tax, f.refundMax);
    else if (f.fullUpTo) {
      if (price <= f.fullUpTo) rebate = tax;
      else if (price <= f.flatUpTo) rebate = f.flat;
      else if (price < f.zeroAt) rebate = (f.flat * (f.zeroAt - price)) / (f.zeroAt - f.flatUpTo);
    }
  }
  if (toronto && t.toronto) {
    municipal = bracketTax(price, t.toronto.brackets);
    if (firstTime) municipalRebate = Math.min(municipal, t.toronto.firstTime.refundMax);
  }
  const total = tax - rebate + municipal - municipalRebate;
  return { tax: r2(tax), rebate: r2(rebate), municipal: r2(municipal), municipalRebate: r2(municipalRebate), total: r2(total), hasTax: t.type !== 'none' };
}

/** Minimum down payment for a price (5% / 10% rule up to $1.5M, 20% at or above it). */
export function minimumDown(price) {
  const m = CA_MORTGAGE.minDown;
  if (price >= CA_MORTGAGE.insuredPriceCap) return price * m.uninsuredRate;
  return Math.min(price, m.firstTier) * m.firstRate + Math.max(0, price - m.firstTier) * m.secondRate;
}

/** CMHC-style premium rate for a loan-to-value ratio, or 0 when no insurance is needed. */
export function premiumRate(ltv, years) {
  if (ltv <= 0.8) return 0;
  const row = CA_MORTGAGE.premiums.find(([max]) => ltv <= max + 1e-9);
  if (!row) return null; // more than 95% financed: not allowed
  return row[1] + (years > 25 ? CA_MORTGAGE.amortizationSurcharge : 0);
}

/** Periodic rate for a Canadian fixed-rate mortgage (rate compounded semi-annually, not in advance). */
export function periodicRate(ratePct, perYear) {
  return Math.pow(1 + ratePct / 200, 2 / perYear) - 1;
}

function level(principal, i, n) {
  if (principal <= 0 || n <= 0) return 0;
  return i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));
}

/** Pay a loan down with a fixed payment; returns periods used and total interest. */
function payDown(principal, i, payment) {
  let bal = principal, interest = 0, n = 0;
  while (bal > 0.005 && n < 5000) {
    const int = bal * i;
    if (payment <= int) return { periods: Infinity, interest: Infinity };
    interest += int;
    bal -= payment - int;
    n++;
  }
  return { periods: n, interest };
}

/**
 * Full Canadian mortgage estimate.
 * inputs: province, price, downPct, ratePct, years (amortization), frequency, firstTime, toronto,
 *         propertyTaxYear, condoMonthly
 */
export function canadaMortgage({ province = 'ontario', price = 0, downPct = 20, ratePct = CA_MORTGAGE.rate, years = 25, frequency = 'monthly', firstTime = false, toronto = false, propertyTaxYear = 0, condoMonthly = 0 }) {
  const down = price * (downPct / 100);
  const minDown = minimumDown(price);
  const base = Math.max(0, price - down);
  const ltv = price > 0 ? base / price : 0;
  const insured = ltv > 0.8;
  const pRate = premiumRate(ltv, years);
  const issues = [];
  if (down + 0.5 < minDown) issues.push('below-minimum');
  if (insured && price >= CA_MORTGAGE.insuredPriceCap) issues.push('over-cap');
  if (insured && years > 25) issues.push('thirty-insured');
  const premium = insured && pRate ? base * pRate : 0;
  const premiumTax = premium * (CA_MORTGAGE.premiumSalesTax[province] || 0);
  const loan = base + premium;

  const f = CA_PAYMENT_FREQUENCIES[frequency] || CA_PAYMENT_FREQUENCIES.monthly;
  const iMonthly = periodicRate(ratePct, 12);
  const monthlyPI = level(loan, iMonthly, years * 12);
  let payment, i;
  if (frequency === 'biweekly') { i = periodicRate(ratePct, 26); payment = level(loan, i, years * 26); }
  else if (frequency === 'accelerated') { i = periodicRate(ratePct, 26); payment = monthlyPI / 2; }
  else { i = iMonthly; payment = monthlyPI; }
  const run = payDown(loan, i, payment);

  const ltt = landTransferTax({ province, price, firstTime, toronto });
  const monthlyTotal = (payment * f.perYear) / 12 + propertyTaxYear / 12 + condoMonthly;
  return {
    price, down: r2(down), minDown: r2(minDown), loan: r2(loan), premium: r2(premium), premiumRate: pRate || 0,
    premiumTax: r2(premiumTax), insured, ltv,
    payment: r2(payment), perYear: f.perYear, monthlyPI: r2(monthlyPI),
    totalInterest: r2(run.interest), payoffYears: run.periods / f.perYear,
    ltt, cashToClose: r2(down + ltt.total + premiumTax),
    propertyTaxMonthly: r2(propertyTaxYear / 12), condoMonthly: r2(condoMonthly), monthlyTotal: r2(monthlyTotal),
    issues,
  };
}
