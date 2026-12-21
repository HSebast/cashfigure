// Hong Kong (/hk/, English) and Denmark (/dk/, Danish): official figures and the maths behind their calculators.
// Shared by the build (page tables) and the browser (calculators), so both always match.
//
// Sources:
// - Hong Kong: Inland Revenue Ordinance (salaries tax progressive rates 2/6/10/14/17%, standard rate 15% and 16% on
//   net income above HK$5 million from 2024/25); allowances for 2025/26 and 2026/27 (Budget 2026-27, basic allowance
//   HK$145,000 from 2026/27); 100% tax reduction capped at HK$3,000 for 2025/26; MPF Schemes Ordinance (5%, relevant
//   income HK$7,100 to HK$30,000 a month, tax deduction up to HK$18,000); Employment Ordinance (severance and long
//   service payment: 2/3 of the last month's wages capped at 2/3 of HK$22,500 per year of service, HK$390,000 maximum);
//   Stamp Duty Ordinance Scale 2 (HK$100 up to HK$4 million, 6.5% above HK$100 million from Budget 2026-27);
//   two-tier profits tax (8.25%/16.5% corporations, 7.5%/15% unincorporated); property tax 15% with a 20% repairs allowance.
// - Denmark: Skatteministeriet/Skattestyrelsen satser 2026 and 2027 (AM-bidrag 8%, personfradrag, bundskat 12.01%,
//   mellemskat 7.5%, topskat 7.5%, toptopskat 5%, skatteloft 44.57%, beskæftigelsesfradrag 12.75%, jobfradrag 4.5%),
//   average kommuneskat (25.05% in 2026, 25.07% in 2027), ferieloven (12.5% feriepenge, 1% ferietillæg), moms 25%.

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

// ======================= Hong Kong =======================

export const HK = {
  years: {
    '2025/26': { basic: 132000, married: 264000, singleParent: 132000, child: 130000, childBirth: 260000, parent60: 50000, parent55: 25000, reduction: { pct: 1, cap: 3000 } },
    '2026/27': { basic: 145000, married: 290000, singleParent: 145000, child: 140000, childBirth: 280000, parent60: 55000, parent55: 27500, reduction: null },
  },
  year: '2026/27',
  bands: [[50000, 0.02], [100000, 0.06], [150000, 0.10], [200000, 0.14], [Infinity, 0.17]],
  standard: { rate: 0.15, high: 0.16, threshold: 5000000 },
  mpf: { rate: 0.05, min: 7100, max: 30000, deductionCap: 18000 },
  profits: { first: 2000000, corp: [0.0825, 0.165], unincorp: [0.075, 0.15] },
  severance: { wageCap: 22500, max: 390000, minSeverance: 2, minLsp: 5 },
  // [upper limit, rate]; marginal relief on the step up: 20% of the excess for the first band, 10% after.
  stamp: [[4000000, 0], [4500000, 0.015], [6000000, 0.0225], [9000000, 0.03], [20000000, 0.0375], [100000000, 0.0425], [Infinity, 0.065]],
  stampMin: 100,
  property: { rate: 0.15, repairs: 0.2 },
  mortgageRate: 3.5, ltv: 0.7, dsr: 0.5,
  loanFlatMonthly: 0.25,
};

export const hkYear = (y) => HK.years[y] || HK.years[HK.year];

/** Employee and employer mandatory MPF contributions for one month of relevant income. */
export function hkMpf(monthly) {
  const M = HK.mpf;
  const income = pos(monthly);
  const capped = Math.min(income, M.max);
  const ee = income < M.min ? 0 : r2(capped * M.rate);
  const er = r2(capped * M.rate);
  return { income, ee, er, total: r2(ee + er), yearlyEe: r2(ee * 12) };
}

export function hkStandardTax(netIncome) {
  const S = HK.standard;
  const n = pos(netIncome);
  return n <= S.threshold ? n * S.rate : S.threshold * S.rate + (n - S.threshold) * S.high;
}

/**
 * Salaries tax for one year of assessment. Allowances: basic or married (spouse with no taxable income),
 * single parent, children (newborns get the year-of-birth allowance) and dependent parents.
 */
export function hkSalariesTax({ income = 0, year = HK.year, married = false, singleParent = false, children = 0, newborns = 0, parents60 = 0, parents55 = 0, livingWith = false, mpf, deductions = 0 }) {
  const Y = hkYear(year);
  const gross = pos(income);
  const mpfDeduction = Math.min(HK.mpf.deductionCap, mpf === undefined ? hkMpf(gross / 12).ee * 12 : pos(mpf));
  const netIncome = Math.max(0, gross - mpfDeduction - pos(deductions));
  const kids = Math.max(0, Math.round(children)), born = Math.min(kids, Math.max(0, Math.round(newborns)));
  const mult = livingWith ? 2 : 1;
  const allowances = (married ? Y.married : Y.basic) + (singleParent && !married ? Y.singleParent : 0)
    + kids * Y.child + born * (Y.childBirth - Y.child)
    + Math.round(parents60) * Y.parent60 * mult + Math.round(parents55) * Y.parent55 * mult;
  const chargeable = Math.max(0, netIncome - allowances);
  const progressive = bands(chargeable, HK.bands);
  const standard = hkStandardTax(netIncome);
  const usesStandard = standard < progressive;
  const before = Math.min(progressive, standard);
  const reduction = Y.reduction ? Math.min(before * Y.reduction.pct, Y.reduction.cap) : 0;
  const tax = r2(before - reduction);
  const marginal = usesStandard ? (netIncome > HK.standard.threshold ? HK.standard.high : HK.standard.rate)
    : chargeable <= 0 ? 0 : (HK.bands.find(([u]) => chargeable <= u) || HK.bands[HK.bands.length - 1])[1];
  return {
    income: gross, mpfDeduction: r2(mpfDeduction), netIncome: r2(netIncome), allowances, chargeable: r2(chargeable),
    progressive: r2(progressive), standard: r2(standard), usesStandard, before: r2(before), reduction: r2(reduction), tax,
    monthly: r2(tax / 12), effectiveRate: gross ? tax / gross : 0, marginal,
  };
}

/** Monthly take-home pay: salary minus employee MPF, with the year's salaries tax set aside each month. */
export function hkPay({ monthly = 30000, doublePay = 1, bonus = 0, year = HK.year, married = false, children = 0 }) {
  const m = pos(monthly);
  const extra = pos(doublePay) * m + pos(bonus);
  const regular = hkMpf(m);
  // The 13th month and bonus are paid in one month on top of the salary, under the same monthly cap.
  const bonusMpf = r2(hkMpf(m + extra).ee - regular.ee);
  const mpfYear = r2(regular.ee * 12 + bonusMpf);
  const income = m * 12 + extra;
  const t = hkSalariesTax({ income, year, married, children, mpf: mpfYear });
  const monthlyNet = r2(m - regular.ee);
  const net = r2(income - mpfYear - t.tax);
  return { monthly: m, mpf: regular, mpfYear, income, tax: t, monthlyNet, monthlyAfterTax: r2(monthlyNet - t.tax / 12), net, effectiveRate: income ? (income - net) / income : 0 };
}

/** Ad valorem stamp duty, Scale 2 (all property since 28 February 2024), with marginal relief. Rounded up to HK$1. */
export function hkStampDuty(price) {
  const p = pos(price);
  const S = HK.stamp;
  const at = (v) => {
    if (v <= S[0][0]) return HK.stampMin;
    const i = S.findIndex(([u]) => v <= u);
    const lower = S[i - 1][0];
    const relief = at(lower) + (i === 1 ? 0.2 : 0.1) * (v - lower);
    return Math.min(v * S[i][1], relief);
  };
  const duty = p ? Math.ceil(at(p)) : 0;
  return { price: p, duty, rate: p ? duty / p : 0 };
}

export function hkMortgage({ price = 8000000, downPct = 30, ratePct = HK.mortgageRate, years = 30, income = 0 }) {
  const p = pos(price);
  const down = p * pos(downPct) / 100;
  const loan = Math.max(0, p - down);
  const n = Math.max(1, Math.round(years * 12));
  const payment = annuity(loan, ratePct, n);
  const stamp = hkStampDuty(p).duty;
  const dsr = income > 0 ? payment / income : 0;
  return {
    price: p, down: r2(down), loan: r2(loan), payment: r2(payment), totalInterest: r2(payment * n - loan), stamp,
    cash: r2(down + stamp), ltv: p ? loan / p : 0, ltvOk: p ? loan / p <= HK.ltv + 1e-9 : true,
    dsr, dsrOk: !income || dsr <= HK.dsr, incomeNeeded: r2(payment / HK.dsr),
  };
}

/** Severance payment or long service payment under the Employment Ordinance (monthly-rated employees). */
export function hkSeverance({ monthly = 30000, years = 5, months = 0, type = 'severance' }) {
  const S = HK.severance;
  const service = pos(years) + pos(months) / 12;
  const wage = Math.min(pos(monthly), S.wageCap) * 2 / 3;
  const raw = wage * service;
  const pay = r2(Math.min(raw, S.max));
  const minYears = type === 'lsp' ? S.minLsp : S.minSeverance;
  const eligible = service >= minYears;
  return { service, wage: r2(wage), pay: eligible ? pay : 0, uncapped: r2(raw), capped: raw > S.max, eligible, minYears };
}

export function hkProfitsTax({ profit = 0, type = 'corp', year = HK.year, connected = false }) {
  const P = HK.profits;
  const [low, high] = type === 'unincorp' ? P.unincorp : P.corp;
  const pr = pos(profit);
  const before = connected ? pr * high : Math.min(pr, P.first) * low + Math.max(0, pr - P.first) * high;
  const Y = hkYear(year);
  const reduction = Y.reduction ? Math.min(before * Y.reduction.pct, Y.reduction.cap) : 0;
  const tax = r2(before - reduction);
  return { profit: pr, before: r2(before), reduction: r2(reduction), tax, effectiveRate: pr ? tax / pr : 0, saving: r2(pr * high - before) };
}

export function hkPropertyTax({ rent = 0, rates = 0, year = HK.year }) {
  const P = HK.property;
  const assessable = Math.max(0, pos(rent) - pos(rates));
  const repairs = assessable * P.repairs;
  const nav = assessable - repairs;
  const before = nav * P.rate;
  const Y = hkYear(year);
  const reduction = Y.reduction ? Math.min(before * Y.reduction.pct, Y.reduction.cap) : 0;
  return { assessable: r2(assessable), repairs: r2(repairs), nav: r2(nav), before: r2(before), reduction: r2(reduction), tax: r2(before - reduction), effectiveRate: rent ? (before - reduction) / rent : 0 };
}

/** HK personal loans are quoted as a monthly flat rate; the APR is the true yearly rate. */
export function hkPersonalLoan({ amount = 100000, flatMonthly = HK.loanFlatMonthly, months = 36, fee = 0 }) {
  const loan = pos(amount);
  const n = Math.max(1, Math.round(months));
  const interest = loan * pos(flatMonthly) / 100 * n;
  const payment = (loan + interest) / n;
  const received = Math.max(0, loan - pos(fee));
  let lo = 0, hi = 1;
  for (let k = 0; k < 80 && received > 0 && payment * n > received; k++) {
    const mid = (lo + hi) / 2;
    const pv = payment * (1 - Math.pow(1 + mid, -n)) / mid;
    if (pv > received) lo = mid; else hi = mid;
  }
  const monthlyRate = payment * n > received && received > 0 ? (lo + hi) / 2 : 0;
  const apr = (Math.pow(1 + monthlyRate, 12) - 1) * 100;
  return { loan, interest: r2(interest), payment: r2(payment), total: r2(loan + interest), apr, cost: r2(interest + pos(fee)) };
}

// ======================= Denmark =======================

export const DK = {
  years: {
    2026: { personfradrag: 54100, mellem: 641200, top: 777900, toptop: 2592700, bfMax: 63300, jobFrom: 235200, jobMax: 3100, kommune: 25.05 },
    2027: { personfradrag: 55700, mellem: 659900, top: 800500, toptop: 2668200, bfMax: 65200, jobFrom: 242100, jobMax: 3200, kommune: 25.07 },
  },
  am: 0.08, bund: 0.1201, mellemRate: 0.075, topRate: 0.075, toptopRate: 0.05, loft: 0.4457,
  bf: 0.1275, job: 0.045, kirke: 0.87,
  moms: 25, ferie: 12.5, ferietillaeg: 1, ferieDays: 25,
  mortgage: { rate: 4, bidrag: 0.75, bankRate: 6, ltv: 0.8, minDown: 0.05, fradrag: 0.33, fradragLow: 0.25, fradragLimit: 50000 },
};
export const DK_YEARS = Object.keys(DK.years).map(Number);
export const dkDefaultYear = (date = new Date()) => Math.min(Math.max(date.getFullYear(), DK_YEARS[0]), DK_YEARS[DK_YEARS.length - 1]);

/**
 * Danish income tax for a wage earner with no capital income. gross is the yearly salary before AM-bidrag;
 * pensionPct is the employee's own share to a labour-market pension (deducted before AM-bidrag).
 */
export function dkTax({ gross = 0, year = dkDefaultYear(), kommune, kirke = false, pensionPct = 0 }) {
  const Y = DK.years[year] || DK.years[dkDefaultYear()];
  const g = pos(gross);
  const pension = g * pos(pensionPct) / 100;
  const amBase = Math.max(0, g - pension);
  const am = amBase * DK.am;
  const pi = amBase - am; // personlig indkomst
  const bf = Math.min(amBase * DK.bf, Y.bfMax);
  const job = Math.min(Math.max(0, amBase - Y.jobFrom) * DK.job, Y.jobMax);
  const taxable = Math.max(0, pi - bf - job); // skattepligtig indkomst
  const k = (kommune === undefined || kommune === '' ? Y.kommune : Number(kommune)) / 100;
  const ki = kirke ? DK.kirke / 100 : 0;
  const kommuneskat = Math.max(0, taxable - Y.personfradrag) * k;
  const kirkeskat = Math.max(0, taxable - Y.personfradrag) * ki;
  const bundskat = Math.max(0, pi - Y.personfradrag) * DK.bund;
  // Skatteloft: kommuneskat + bundskat + mellemskat may not exceed 44.57%; topskat and toptopskat come on top.
  const mellemRate = Math.max(0, Math.min(DK.mellemRate, DK.loft - k - DK.bund));
  const mellemskat = Math.max(0, pi - Y.mellem) * mellemRate;
  const topskat = Math.max(0, pi - Y.top) * DK.topRate;
  const toptopskat = Math.max(0, pi - Y.toptop) * DK.toptopRate;
  const incomeTax = kommuneskat + kirkeskat + bundskat + mellemskat + topskat + toptopskat;
  const total = am + incomeTax;
  const net = amBase - total;
  return {
    year: Number(year) in DK.years ? Number(year) : dkDefaultYear(), gross: g, pension: r2(pension), amBase: r2(amBase), am: r2(am), pi: r2(pi), bf: r2(bf), job: r2(job), taxable: r2(taxable),
    personfradrag: Y.personfradrag, kommunePct: k * 100, kommuneskat: r2(kommuneskat), kirkeskat: r2(kirkeskat), bundskat: r2(bundskat),
    mellemskat: r2(mellemskat), topskat: r2(topskat), toptopskat: r2(toptopskat), incomeTax: r2(incomeTax), total: r2(total),
    net: r2(net), monthlyNet: r2(net / 12), averageRate: g ? total / g : 0,
  };
}

/** Marginal tax: share of the next 1,000 kr that goes to AM-bidrag and tax. */
export function dkMarginal(args) {
  const a = dkTax(args).total, b = dkTax({ ...args, gross: pos(args.gross) + 1000 }).total;
  return (b - a) / 1000;
}

/** Feriepenge: 12.5% of the year's pay for hourly staff, or salary during holiday plus 1% ferietillæg for salaried staff. */
export function dkHoliday({ monthly = 35000, type = 'ferietillaeg', months = 12, tillaegPct = DK.ferietillaeg }) {
  const base = pos(monthly) * Math.min(12, pos(months));
  const days = r2(DK.ferieDays * Math.min(12, pos(months)) / 12);
  if (type === 'feriepenge') {
    const pay = base * DK.ferie / 100;
    return { base, days, pay: r2(pay), perDay: days ? r2(pay / days) : 0, tillaeg: 0, rate: DK.ferie };
  }
  const tillaeg = base * pos(tillaegPct) / 100;
  return { base, days, pay: r2(tillaeg), perDay: days ? r2(tillaeg / days) : 0, tillaeg: r2(tillaeg), rate: pos(tillaegPct) };
}

/** Annuity loan with monthly payments; optional extra yearly fee rate (bidragssats) on the loan. */
export function dkLoan({ principal = 0, ratePct = 0, years = 10, feePct = 0, setupFee = 0 }) {
  const p = pos(principal);
  const n = Math.max(1, Math.round(years * 12));
  const payment = annuity(p, ratePct, n);
  const firstFee = p * pos(feePct) / 100 / 12;
  // Bidrag is charged on the remaining debt each month.
  let bal = p, fees = 0;
  const i = ratePct / 100 / 12;
  for (let k = 0; k < n; k++) { fees += bal * pos(feePct) / 100 / 12; bal -= payment - bal * i; }
  const interest = payment * n - p;
  const cost = interest + fees + pos(setupFee);
  // ÅOP: yearly rate that makes the payments (incl. first-month fee level) worth the amount paid out.
  const received = p - pos(setupFee);
  const pay = payment + firstFee;
  let lo = 0, hi = 1;
  for (let k = 0; k < 80 && received > 0 && pay * n > received; k++) {
    const mid = (lo + hi) / 2;
    const pv = pay * (1 - Math.pow(1 + mid, -n)) / mid;
    if (pv > received) lo = mid; else hi = mid;
  }
  const aop = received > 0 && pay * n > received ? (Math.pow(1 + (lo + hi) / 2, 12) - 1) * 100 : 0;
  return { principal: p, months: n, payment: r2(payment), firstFee: r2(firstFee), firstTotal: r2(payment + firstFee), interest: r2(interest), fees: r2(fees), cost: r2(cost), total: r2(p + cost), aop };
}

/** Danish home purchase: realkreditlån up to 80%, banklån for the rest above the down payment (min. 5%). */
export function dkMortgage({ price = 3000000, down = 150000, ratePct = DK.mortgage.rate, bidragPct = DK.mortgage.bidrag, bankRatePct = DK.mortgage.bankRate, years = 30, bankYears = 20 }) {
  const M = DK.mortgage;
  const p = pos(price);
  const d = Math.min(p, pos(down));
  const realkredit = Math.min(p * M.ltv, p - d);
  const bank = Math.max(0, p - d - realkredit);
  const rk = dkLoan({ principal: realkredit, ratePct, years, feePct: bidragPct });
  const bk = dkLoan({ principal: bank, ratePct: bankRatePct, years: bankYears });
  const monthly = r2(rk.firstTotal + bk.payment);
  // First-year interest and bidrag are deductible: about 33% of the first 50,000 kr a year, about 25% above.
  const firstYearInterest = realkredit * (ratePct + pos(bidragPct)) / 100 + bank * bankRatePct / 100;
  const fradrag = Math.min(firstYearInterest, M.fradragLimit) * M.fradrag + Math.max(0, firstYearInterest - M.fradragLimit) * M.fradragLow;
  return {
    price: p, down: d, downOk: d >= p * M.minDown - 1e-6, minDown: r2(p * M.minDown), realkredit: r2(realkredit), bank: r2(bank),
    rkPayment: rk.firstTotal, bankPayment: bk.payment, monthly, afterTax: r2(monthly - fradrag / 12), fradragMonth: r2(fradrag / 12),
    interest: r2(rk.interest + rk.fees + bk.interest), total: r2(rk.total + bk.total),
  };
}

export function dkMoms({ amount = 0, mode = 'add', rate = DK.moms }) {
  const a = pos(amount), r = pos(rate) / 100;
  const net = mode === 'add' ? a : a / (1 + r);
  const gross = mode === 'add' ? a * (1 + r) : a;
  return { net: r2(net), moms: r2(gross - net), gross: r2(gross) };
}

export function dkCompound({ principal = 0, monthly = 0, ratePct = 0, years = 10, taxPct = 0 }) {
  const n = Math.max(0, Math.round(years * 12));
  const i = ratePct * (1 - pos(taxPct) / 100) / 100 / 12;
  let bal = pos(principal), contributed = pos(principal);
  const yearly = [];
  for (let k = 1; k <= n; k++) {
    bal = bal * (1 + i) + pos(monthly); contributed += pos(monthly);
    if (k % 12 === 0) yearly.push({ year: k / 12, balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed) });
  }
  return { balance: r2(bal), contributed: r2(contributed), interest: r2(bal - contributed), yearly };
}

/** Monthly saving needed to reach a goal. */
export function dkSavings({ goal = 100000, saved = 0, years = 5, ratePct = 2 }) {
  const n = Math.max(1, Math.round(years * 12)), i = ratePct / 100 / 12;
  const grown = pos(saved) * Math.pow(1 + i, n);
  const need = Math.max(0, pos(goal) - grown);
  const monthly = i === 0 ? need / n : need * i / (Math.pow(1 + i, n) - 1);
  const contributed = pos(saved) + monthly * n;
  const balance = Math.max(pos(goal), grown);
  return { monthly: r2(monthly), contributed: r2(contributed), interest: r2(balance - contributed), balance: r2(balance) };
}

export function dkPercent({ mode = 'of', a = 0, b = 0 }) {
  if (mode === 'of') return a * b / 100;
  if (mode === 'share') return b ? a / b * 100 : 0;
  return a ? (b - a) / a * 100 : 0;
}

// Danish number formats: "1.234,56 kr." and "14,5 %".
const dkf = (n, d) => Math.abs(n).toLocaleString('da-DK', { minimumFractionDigits: d, maximumFractionDigits: d });
export const dkk0 = (n) => (Math.round(n) < 0 ? '-' : '') + dkf(Math.round(n), 0) + '\u00a0kr.';
export const dkk2 = (n) => (n < 0 ? '-' : '') + dkf(n, 2) + '\u00a0kr.';
export const dkNum = (n, d = 0) => (n < 0 ? '-' : '') + dkf(n, d);
/** n is a fraction (0.145) unless pctValue is true (14.5). */
export const dkPct = (n, d = 1, pctValue = false) => dkNum(pctValue ? n : n * 100, d) + '\u00a0%';
