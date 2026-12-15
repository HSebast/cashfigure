// Math for budget, savings challenge, emergency fund, electricity, EV vs. gas, Social Security, RMD, Roth IRA,
// retirement withdrawal, currency conversion and forex pip calculators. Shared by the build and the browser.
import { SOCIAL_SECURITY, RMD_TABLE } from './data/retirement.js';

const r2 = (n) => Math.round(n * 100) / 100;

/** 50/30/20 budget on monthly take-home pay, with optional actual spending to compare. */
export function budget({ income, needsPct = 50, wantsPct = 30, savePct = 20, needs = 0, wants = 0 }) {
  const t = { needs: income * needsPct / 100, wants: income * wantsPct / 100, savings: income * savePct / 100 };
  const left = income - needs - wants;
  return { needs: r2(t.needs), wants: r2(t.wants), savings: r2(t.savings), actualSavings: r2(left), actualSavePct: income > 0 ? r2(left / income * 100) : 0, needsOver: r2(needs - t.needs), wantsOver: r2(wants - t.wants), yearSavings: r2(t.savings * 12) };
}

/** 52-week money challenge: week n saves start + (n − 1) × step (or the reverse order). */
export function savingsChallenge({ start = 1, step = 1, weeks = 52, reverse = false }) {
  const list = Array.from({ length: weeks }, (_, k) => r2(start + k * step));
  if (reverse) list.reverse();
  let total = 0;
  const rows = list.map((amount, k) => { total += amount; return { week: k + 1, amount, total: r2(total) }; });
  return { total: r2(total), rows, biggest: Math.max(...list), monthlyAvg: r2(total / 12) };
}

/** Emergency fund target and how long it takes to get there. */
export function emergencyFund({ expenses, months = 6, saved = 0, monthly = 0 }) {
  const target = expenses * months;
  const gap = Math.max(0, target - saved);
  return { target: r2(target), gap: r2(gap), monthsToGoal: gap === 0 ? 0 : monthly > 0 ? Math.ceil(gap / monthly) : Infinity, covered: expenses > 0 ? r2(saved / expenses) : 0 };
}

/** Electricity cost of an appliance. */
export function electricity({ watts, hours = 1, days = 30, ratePct = 17, quantity = 1 }) {
  const kwhDay = watts * hours * quantity / 1000;
  const cents = ratePct / 100;
  return { kwhDay: r2(kwhDay), day: r2(kwhDay * cents), month: r2(kwhDay * days * cents), year: r2(kwhDay * 365 * cents), kwhYear: Math.round(kwhDay * 365) };
}

/** Yearly fuel cost of a gas car versus an electric car, and the years to recover a higher EV price. */
export function evVsGas({ miles = 12000, mpg = 30, gasPrice = 3.2, miPerKwh = 3.5, ratePct = 17, chargeLossPct = 10, priceDiff = 0, maintenanceSave = 0 }) {
  const gas = mpg > 0 ? miles / mpg * gasPrice : 0;
  const ev = miPerKwh > 0 ? miles / miPerKwh * (1 + chargeLossPct / 100) * ratePct / 100 : 0;
  const save = gas - ev + maintenanceSave;
  return { gas: r2(gas), ev: r2(ev), save: r2(save), gasPerMile: r2(miles ? gas / miles * 100 : 0), evPerMile: r2(miles ? ev / miles * 100 : 0), payback: priceDiff > 0 && save > 0 ? r2(priceDiff / save) : priceDiff > 0 ? null : 0 };
}

/**
 * Social Security retirement benefit estimate (today's dollars).
 * Assumes your average indexed earnings over your top 35 years equal today's salary (capped at the taxable maximum),
 * scaled down if you will have fewer than 35 years of work.
 */
export function socialSecurity({ salary, years = 35, claimAge = 67 }) {
  const S = SOCIAL_SECURITY;
  const aime = Math.min(salary, S.taxMax) / 12 * Math.min(35, Math.max(0, years)) / 35;
  const [b1, b2] = S.bendPoints;
  // Capped at the real maximum at full retirement age: a maximum earner's past (indexed) earnings were lower than today's cap.
  const pia = Math.min(S.maxAtFra, 0.9 * Math.min(aime, b1) + 0.32 * Math.max(0, Math.min(aime, b2) - b1) + 0.15 * Math.max(0, aime - b2));
  const at = (age) => {
    const m = Math.round((age - S.fra) * 12);
    const f = m < 0 ? 1 - (Math.min(-m, 36) * 5 / 9 + Math.max(0, -m - 36) * 5 / 12) / 100 : 1 + Math.min(m, (70 - S.fra) * 12) * 2 / 3 / 100;
    return Math.floor(pia * f);
  };
  return { aime: Math.floor(aime), pia: Math.floor(pia), benefit: at(claimAge), at62: at(62), atFra: at(S.fra), at70: at(70), breakEven6270: breakEvenAge(at(62), at(70)) };
}
function breakEvenAge(early, late) {
  if (late <= early) return null;
  // Total received from 62 vs. from 70: equal when early × (age − 62) = late × (age − 70).
  return r2((late * 70 - early * 62) / (late - early));
}

/** Required minimum distribution for the year, using the IRS Uniform Lifetime Table. */
export function rmd({ balance, age, ratePct = 5, years = 10 }) {
  const factor = RMD_TABLE[Math.min(Math.max(age, 72), 120)];
  const rows = [];
  let bal = balance;
  for (let k = 0; k < years && age + k <= 120; k++) {
    const f = RMD_TABLE[Math.min(age + k, 120)];
    const d = bal / f;
    rows.push({ age: age + k, balance: r2(bal), factor: f, rmd: r2(d) });
    bal = (bal - d) * (1 + ratePct / 100);
  }
  return { factor, amount: r2(balance / factor), pct: r2(100 / factor), rows };
}

/** Roth IRA growth: tax-free balance at retirement, and what the same savings would net in a taxable account. */
export function rothIra({ age = 30, retireAge = 65, balance = 0, yearly = 7500, returnPct = 7, taxPct = 15 }) {
  const years = Math.max(0, Math.round(retireAge - age));
  let roth = balance, taxable = balance, basis = balance, contributed = balance;
  const rows = [];
  for (let k = 1; k <= years; k++) {
    roth = (roth + yearly) * (1 + returnPct / 100);
    taxable = (taxable + yearly) * (1 + returnPct / 100 * (1 - taxPct / 100 * 0.5)); // about half of the return is taxed each year (dividends, turnover)
    basis += yearly; contributed += yearly;
    rows.push({ year: k, age: age + k, balance: r2(roth) });
  }
  const afterTax = taxable - Math.max(0, taxable - basis) * taxPct / 100;
  return { balance: r2(roth), contributed: r2(contributed), growth: r2(roth - contributed), taxable: r2(afterTax), advantage: r2(roth - afterTax), rows };
}

/** How long savings last with monthly withdrawals that rise with inflation. */
export function withdrawal({ balance, monthly, returnPct = 5, inflationPct = 3, maxYears = 60 }) {
  let bal = balance, draw = monthly, m = 0, total = 0;
  const rows = [];
  const i = Math.pow(1 + returnPct / 100, 1 / 12) - 1;
  while (bal > 0 && m < maxYears * 12) {
    bal = bal * (1 + i) - draw; total += draw; m++;
    if (m % 12 === 0) { rows.push({ year: m / 12, balance: r2(Math.max(0, bal)), monthly: r2(draw) }); draw *= 1 + inflationPct / 100; }
  }
  const lasts = bal > 0 ? Infinity : m;
  // Highest starting monthly withdrawal that lasts 30 years.
  let lo = 0, hi = balance / 12;
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2;
    let b = balance, d = mid;
    for (let n = 1; n <= 360 && b > 0; n++) { b = b * (1 + i) - d; if (n % 12 === 0) d *= 1 + inflationPct / 100; }
    if (b > 0) lo = mid; else hi = mid;
  }
  return { months: lasts, total: r2(total), safe30: r2(lo), rule4: r2(balance * 0.04 / 12), rows };
}

/** Convert between currencies with rates quoted per 1 USD. */
export function convert({ amount, from, to, rates }) {
  const rate = rates[to] / rates[from];
  return { value: amount * rate, rate, inverse: 1 / rate };
}

/** Forex pip value for a pair like EUR/USD, in the account currency (rates per 1 USD). */
export function pipValue({ base, quote, lots = 1, pips = 10, account = 'USD', rates }) {
  const pipSize = quote === 'JPY' ? 0.01 : 0.0001;
  const units = lots * 100000;
  const inQuote = pipSize * units; // value of one pip in the quote currency
  const perPip = inQuote * rates[account] / rates[quote];
  return { pipSize, units, perPip: r2(perPip), total: r2(perPip * pips), price: rates[quote] / rates[base] };
}
