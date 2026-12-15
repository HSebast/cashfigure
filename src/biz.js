// Math for the seller fee (PayPal, eBay, Etsy), YouTube, raise, freelance rate, break-even, NPV and IRR calculators.
// Fee schedules live in data/fees.js. Shared by the build and the browser.
import { PAYPAL, EBAY, ETSY } from './data/fees.js';

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * PayPal fee on a payment. mode "receive": fee on an amount sent to you.
 * mode "ask": the amount to charge so that you receive `amount` after fees.
 */
export function paypalFee({ amount, type = 'checkout', international = false, mode = 'receive' }) {
  const t = PAYPAL.types[type] || PAYPAL.types.checkout;
  const pct = (t.pct + (international ? PAYPAL.internationalPct : 0)) / 100;
  const fixed = t.fixed ? PAYPAL.fixed : 0;
  if (mode === 'ask') {
    const charge = (amount + fixed) / (1 - pct);
    return { charge: r2(charge), fee: r2(charge - amount), net: r2(amount), ratePct: pct * 100, fixed };
  }
  const fee = amount > 0 ? amount * pct + fixed : 0;
  return { charge: r2(amount), fee: r2(fee), net: r2(amount - fee), ratePct: pct * 100, fixed };
}

/**
 * eBay selling fees (U.S.). The final value fee is charged on the total the buyer pays: item, shipping and sales tax.
 * The per-order fee is $0.30 for orders of $10 or less and $0.40 above.
 */
export function ebayFee({ price, shipping = 0, taxPct = 0, category = 'most', itemCost = 0, shippingCost = 0, promotedPct = 0, belowStandard = false, international = false }) {
  const c = EBAY.categories[category] || EBAY.categories.most;
  const total = (price + shipping) * (1 + taxPct / 100);
  let fvf = c.tiers ? tiered(total, c.tiers) : 0;
  let orderFee = total <= EBAY.orderFeeThreshold ? EBAY.orderFeeLow : EBAY.orderFeeHigh;
  if (c.flatFrom && price >= c.flatFrom) { fvf = total * c.flatPct / 100; orderFee = 0; }
  if (belowStandard) fvf *= 1 + EBAY.belowStandardPct / 100;
  const intl = international ? total * EBAY.internationalPct / 100 : 0;
  const promoted = (price + shipping) * promotedPct / 100;
  const fees = fvf + orderFee + intl + promoted;
  const revenue = price + shipping;
  const profit = revenue - fees - itemCost - shippingCost;
  return { total: r2(total), fvf: r2(fvf), orderFee: r2(orderFee), intl: r2(intl), promoted: r2(promoted), fees: r2(fees), profit: r2(profit), margin: revenue > 0 ? r2(profit / revenue * 100) : 0, feePct: revenue > 0 ? r2(fees / revenue * 100) : 0 };
}
function tiered(amount, tiers) {
  let fee = 0, prev = 0;
  for (const [upTo, pct] of tiers) {
    if (amount <= prev) break;
    fee += (Math.min(amount, upTo) - prev) * pct / 100;
    prev = upTo;
  }
  return fee;
}

/** Etsy fees (U.S. shop): listing, 6.5% transaction fee on item + shipping, payment processing on the total with tax, optional Offsite Ads. */
export function etsyFee({ price, shipping = 0, taxPct = 0, itemCost = 0, shippingCost = 0, offsite = 'none' }) {
  const sale = price + shipping;
  const listing = ETSY.listing;
  const transaction = sale * ETSY.transactionPct / 100;
  const processing = sale * (1 + taxPct / 100) * ETSY.processingPct / 100 + ETSY.processingFixed;
  const adsPct = offsite === 'small' ? ETSY.offsiteSmallPct : offsite === 'large' ? ETSY.offsiteLargePct : 0;
  const ads = Math.min(ETSY.offsiteCap, sale * adsPct / 100);
  const fees = listing + transaction + processing + ads;
  const profit = sale - fees - itemCost - shippingCost;
  return { listing, transaction: r2(transaction), processing: r2(processing), ads: r2(ads), fees: r2(fees), profit: r2(profit), margin: sale > 0 ? r2(profit / sale * 100) : 0, feePct: sale > 0 ? r2(fees / sale * 100) : 0 };
}

/** YouTube earnings from views and RPM (revenue per 1,000 views, after YouTube's share). */
export function youtube({ dailyViews = 0, rpm = 3, shortsDaily = 0, shortsRpm = 0.07 }) {
  const day = dailyViews / 1000 * rpm + shortsDaily / 1000 * shortsRpm;
  return { day: r2(day), month: r2(day * 30.4), year: r2(day * 365) };
}

/** Pay raise: new pay and the increase, from a raise percentage or a new salary. */
export function raise({ salary, raisePct = 0, newSalary = 0, mode = 'percent', periods = 26 }) {
  const next = mode === 'amount' ? newSalary : salary * (1 + raisePct / 100);
  const inc = next - salary;
  return { newSalary: r2(next), increase: r2(inc), pct: salary > 0 ? r2(inc / salary * 100) : 0, perMonth: r2(inc / 12), perCheck: r2(inc / periods), perHour: r2(inc / 2080), newHourly: r2(next / 2080) };
}

/**
 * Freelance rate: the hourly rate that covers a target income, business costs and taxes
 * with the hours you can actually bill.
 */
export function freelanceRate({ income, expenses = 0, taxPct = 30, hoursWeek = 30, weeksOff = 6, profitPct = 0 }) {
  const weeks = Math.max(1, 52 - weeksOff);
  const hours = hoursWeek * weeks;
  const beforeTax = income / (1 - taxPct / 100);
  const revenue = (beforeTax + expenses) * (1 + profitPct / 100);
  const hourly = hours > 0 ? revenue / hours : 0;
  return { revenue: r2(revenue), hours: Math.round(hours), hourly: r2(hourly), day: r2(hourly * 8), week: r2(hourly * hoursWeek), month: r2(revenue / 12), employeeEquivalent: r2(hourly * hours / 2080) };
}

/** Break-even point in units and sales. */
export function breakEven({ fixed, price, variable, targetProfit = 0 }) {
  const margin = price - variable;
  if (margin <= 0) return { units: Infinity, revenue: Infinity, margin: r2(margin), marginPct: price > 0 ? r2(margin / price * 100) : 0, targetUnits: Infinity, never: true };
  const units = fixed / margin;
  return { units: Math.ceil(units), revenue: r2(Math.ceil(units) * price), margin: r2(margin), marginPct: r2(margin / price * 100), targetUnits: Math.ceil((fixed + targetProfit) / margin), never: false };
}

/** Parse "1000, 2000; 3000" into numbers (negatives allowed). */
export function parseFlows(text) {
  return String(text || '').split(/[,;\s]+/).map((x) => parseFloat(x.replace(/[^0-9.-]/g, ''))).filter((x) => Number.isFinite(x));
}

/** Net present value. flows[0] is year 1; the initial investment is paid now (year 0). */
export function npv({ initial = 0, ratePct = 0, flows = [] }) {
  const r = ratePct / 100;
  return r2(-initial + flows.reduce((s, cf, k) => s + cf / Math.pow(1 + r, k + 1), 0)) || 0;
}

/** Internal rate of return (bisection on NPV = 0). Returns null when the flows never change sign. */
export function irr({ initial = 0, flows = [] }) {
  const f = (rate) => -initial + flows.reduce((s, cf, k) => s + cf / Math.pow(1 + rate, k + 1), 0);
  let lo = -0.99, hi = 10;
  if (f(lo) * f(hi) > 0) return null;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid;
  }
  return r2((lo + hi) / 2 * 100);
}

/** Years until the cash flows repay the initial investment (with a fraction of the final year). */
export function payback({ initial = 0, flows = [] }) {
  let left = initial;
  for (let k = 0; k < flows.length; k++) {
    if (flows[k] >= left) return r2(k + (flows[k] > 0 ? left / flows[k] : 0));
    left -= flows[k];
  }
  return null;
}

export function cashFlowAnalysis({ initial, ratePct, flows }) {
  const list = Array.isArray(flows) ? flows : parseFlows(flows);
  return { npv: npv({ initial, ratePct, flows: list }), irr: irr({ initial, flows: list }), payback: payback({ initial, flows: list }), total: r2(list.reduce((s, x) => s + x, 0) - initial), years: list.length };
}
