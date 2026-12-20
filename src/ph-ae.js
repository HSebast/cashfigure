// Philippines (/ph/) and United Arab Emirates (/ae/): official figures and the maths behind their calculators.
// Shared by the build (page tables) and the browser (calculators), so both always match.
//
// Sources:
// - Philippines: BIR graduated income tax rates from 1 January 2023 (TRAIN law, RA 10963); SSS contribution schedule
//   from January 2025 (15%, MSC ₱5,000 to ₱35,000, RA 11199); PhilHealth premium 5% on ₱10,000 to ₱100,000; Pag-IBIG
//   (HDMF) 2% on up to ₱10,000; ₱90,000 exemption for 13th month pay and other benefits; Labor Code premium and
//   overtime rates (Arts. 87, 93, 94); separation pay (Arts. 298-299); retirement pay (RA 7641); 12% VAT;
//   NCR minimum wage ₱755 a day (Wage Order NCR-28, 26 September 2026); Pag-IBIG housing loan rates (June 2026).
// - UAE: Federal Decree-Law 33 of 2021 on labour relations (gratuity Art. 51, overtime Art. 19, annual leave Art. 29);
//   5% VAT; corporate tax (Federal Decree-Law 47 of 2022): 9% above AED 375,000 and small business relief until
//   31 December 2029; Central Bank mortgage rules (loan-to-value caps, 25-year term) and personal loan rules
//   (50% debt burden ratio, 20 times salary, 48 months); Dubai Land Department fees; base rate 3.90% (September 2026).

const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function bands(amount, list) {
  let tax = 0, lower = 0;
  for (const [upper, rate] of list) {
    if (amount <= lower) break;
    tax += (Math.min(amount, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}
const marginal = (amount, list) => (list.find(([upper]) => amount <= upper) || list[list.length - 1])[1];

// Flat-rate (add-on) loans, the way UAE and Philippine banks quote car and personal loans.
export function flatLoan({ principal = 0, flatPct = 0, months = 60 }) {
  const loan = Math.max(0, principal);
  const n = Math.max(1, Math.round(months));
  const interest = loan * flatPct / 100 * n / 12;
  const payment = (loan + interest) / n;
  let lo = 0, hi = 1; // monthly rate that makes the payments worth the loan today
  for (let k = 0; k < 80 && loan > 0 && interest > 0; k++) {
    const mid = (lo + hi) / 2;
    const pv = payment * (1 - Math.pow(1 + mid, -n)) / mid;
    if (pv > loan) lo = mid; else hi = mid;
  }
  const apr = interest > 0 ? (lo + hi) / 2 * 12 * 100 : 0;
  return { loan, interest: r2(interest), payment: r2(payment), total: r2(loan + interest), apr };
}

export function annuity(principal, ratePct, months) {
  const r = ratePct / 100 / 12;
  if (!months) return 0;
  return r ? principal * r / (1 - Math.pow(1 + r, -months)) : principal / months;
}

// ======================= Philippines =======================

export const PH = {
  label: '2026', year: 2026,
  brackets: [[250000, 0], [400000, 0.15], [800000, 0.2], [2000000, 0.25], [8000000, 0.3], [Infinity, 0.35]],
  sss: { ee: 0.05, er: 0.10, min: 5000, max: 35000, step: 500, mpfFrom: 20000, ecLow: 10, ecHigh: 30, ecBreak: 15000 },
  philhealth: { rate: 0.05, floor: 10000, ceiling: 100000 },
  pagibig: { ee: 0.02, eeLow: 0.01, lowLimit: 1500, er: 0.02, maxSalary: 10000 },
  exempt13th: 90000,
  vat: 0.12,
  percentageTax: 0.03, eightPct: 0.08, eightPctLimit: 3000000, osd: 0.4,
  minWageNcr: 755, minWageOrder: 'Wage Order NCR-28, from 26 September 2026',
  homeRate: 7.5, pagibigRates: { socialized: 3, promo: 4.5, promoHigh: 5.75, regular3: 6.25 }, pagibigMax: 6000000,
  carFlat: 6, workDays: 261,
};

export function phSss(monthly) {
  const S = PH.sss;
  const msc = clamp(Math.round(monthly / S.step) * S.step, S.min, S.max);
  const ec = msc < S.ecBreak ? S.ecLow : S.ecHigh;
  const ee = r2(msc * S.ee), er = r2(msc * S.er);
  return { msc, ee, er, ec, total: r2(ee + er + ec), mpf: Math.max(0, msc - S.mpfFrom) };
}
export function phPhilhealth(monthly) {
  const P = PH.philhealth;
  const base = clamp(monthly, P.floor, P.ceiling);
  const total = r2(base * P.rate);
  return { base, total, ee: r2(total / 2), er: r2(total / 2) };
}
export function phPagibig(monthly) {
  const G = PH.pagibig;
  const base = Math.min(monthly, G.maxSalary);
  const ee = r2(base * (monthly <= G.lowLimit ? G.eeLow : G.ee));
  return { base, ee, er: r2(base * G.er), total: r2(ee + base * G.er) };
}
export function phContributions(monthly) {
  const sss = phSss(monthly), philhealth = phPhilhealth(monthly), pagibig = phPagibig(monthly);
  return { sss, philhealth, pagibig, employee: r2(sss.ee + philhealth.ee + pagibig.ee), employer: r2(sss.er + sss.ec + philhealth.er + pagibig.er) };
}
export const phTax = (taxable) => r2(bands(Math.max(0, taxable), PH.brackets));

// Take-home pay for an employee paid monthly. The 13th month pay and other bonuses are tax-free up to ₱90,000 together.
export function phPay({ monthly = 30000, allowance = 0, thirteenth = true, bonus = 0 }) {
  const c = phContributions(monthly);
  const regularTaxable = Math.max(0, (monthly - c.employee) * 12);
  const thirteenthPay = thirteenth ? monthly : 0;
  const bonuses = thirteenthPay + bonus;
  const taxableBonus = Math.max(0, bonuses - PH.exempt13th);
  const taxRegular = phTax(regularTaxable);
  const taxTotal = phTax(regularTaxable + taxableBonus);
  const monthlyTax = r2(taxRegular / 12);
  const monthlyNet = r2(monthly + allowance - c.employee - monthlyTax);
  const gross = monthly * 12 + allowance * 12 + bonuses;
  const net = r2(gross - c.employee * 12 - taxTotal);
  return {
    monthly, contributions: c, monthlyTax, monthlyNet, bonuses, bonusTax: r2(taxTotal - taxRegular), bonusNet: r2(bonuses - (taxTotal - taxRegular)),
    taxable: r2(regularTaxable + taxableBonus), annual: { gross, contributions: r2(c.employee * 12), tax: taxTotal, net },
    effectiveRate: gross ? (gross - net) / gross : 0, marginalRate: marginal(regularTaxable + taxableBonus, PH.brackets),
  };
}

export function phIncomeTax({ taxable = 0 }) {
  const t = phTax(taxable);
  return { tax: t, monthly: r2(t / 12), effectiveRate: taxable ? t / taxable : 0, marginalRate: marginal(Math.max(1, taxable), PH.brackets) };
}

// Self-employed and freelancers: 8% flat option vs graduated rates (itemized or 40% OSD) plus 3% percentage tax.
export function phSelfEmployed({ sales = 1000000, expenses = 0, mixed = false, compensationTaxable = 0 }) {
  const eligible = sales <= PH.eightPctLimit;
  const eight = r2(PH.eightPct * Math.max(0, sales - (mixed ? 0 : 250000)));
  const pctTax = r2(sales * PH.percentageTax);
  const osdIncome = sales * (1 - PH.osd);
  const itemIncome = Math.max(0, sales - expenses);
  const base = phTax(compensationTaxable);
  const osd = r2(phTax(compensationTaxable + osdIncome) - base + pctTax);
  const itemized = r2(phTax(compensationTaxable + itemIncome) - base + pctTax);
  const options = { eight: eligible ? eight : Infinity, osd, itemized };
  const best = Object.keys(options).reduce((a, b) => (options[b] < options[a] ? b : a));
  return { eligible, eight, osd, itemized, pctTax, best, bestTax: options[best], compensationTax: base };
}

// 13th month pay: one twelfth of the basic salary earned in the calendar year.
export function ph13th({ monthly = 25000, months = 12, unpaid = 0, otherBonus = 0 }) {
  const basicEarned = Math.max(0, monthly * clamp(months, 0, 12) - unpaid);
  const pay = r2(basicEarned / 12);
  const taxable = Math.max(0, pay + otherBonus - PH.exempt13th);
  return { basicEarned, pay, taxable: r2(taxable), exemptLeft: Math.max(0, PH.exempt13th - otherBonus - pay) };
}

// Overtime, rest day, holiday and night shift pay (Labor Code and DOLE handbook).
export const PH_DAYS = {
  ordinary: ['Ordinary working day', 1, 1.25],
  rest: ['Rest day or special non-working day', 1.3, 1.69],
  specialRest: ['Special non-working day on a rest day', 1.5, 1.95],
  regular: ['Regular holiday', 2, 2.6],
  regularRest: ['Regular holiday on a rest day', 2.6, 3.38],
  double: ['Double holiday', 3, 3.9],
};
export function phOvertime({ daily = 755, day = 'ordinary', hours = 8, otHours = 2, nightHours = 0 }) {
  const [, mult, otMult] = PH_DAYS[day] || PH_DAYS.ordinary;
  const hourly = daily / 8;
  const regular = r2(hourly * mult * Math.min(8, hours));
  const ot = r2(hourly * otMult * otHours);
  const night = r2(hourly * mult * 0.1 * nightHours);
  return { hourly: r2(hourly), regular, ot, night, total: r2(regular + ot + night), otRate: r2(hourly * otMult), mult, otMult };
}

// Separation pay (Labor Code Arts. 298-299). A part year of at least 6 months counts as a full year.
export const PH_CAUSES = {
  redundancy: ['Redundancy or labour-saving devices', 1],
  retrenchment: ['Retrenchment to prevent losses', 0.5],
  closure: ['Closure not due to serious losses', 0.5],
  disease: ['Disease', 0.5],
};
export function phSeparation({ monthly = 30000, years = 5, months = 0, cause = 'redundancy' }) {
  const [, perYear] = PH_CAUSES[cause] || PH_CAUSES.redundancy;
  const counted = Math.floor(years) + (months >= 6 ? 1 : 0);
  const pay = r2(Math.max(monthly, monthly * perYear * counted));
  return { counted, perYear, pay };
}

// Retirement pay under RA 7641: 22.5 days of pay per year of service (15 days + 5 days leave + 2.5 days of 13th month).
export function phRetirement({ monthly = 30000, years = 20, months = 0, age = 60, daysPerMonth = 26 }) {
  const daily = monthly / daysPerMonth;
  const counted = Math.floor(years) + (months >= 6 ? 1 : 0);
  const pay = r2(daily * 22.5 * counted);
  return { daily: r2(daily), counted, pay, eligible: age >= 60 && age <= 65 && counted >= 5, perYear: r2(daily * 22.5) };
}

// ======================= United Arab Emirates =======================

export const AE = {
  vat: 0.05, baseRate: 3.9, mortgageRate: 4.75, carFlat: 2.75, personalFlat: 5.5,
  ct: { rate: 0.09, threshold: 375000, sbrLimit: 3000000, sbrUntil: '31 December 2029' },
  ltv: { expat: [0.8, 0.7], national: [0.85, 0.75], second: { expat: 0.6, national: 0.65 }, offPlan: 0.5, split: 5000000 },
  maxYears: 25, dbr: 0.5, personalMultiple: 20, personalMonths: 48, carMax: 0.8, carMonths: 60,
  fees: {
    dubai: { transfer: 0.04, admin: 580, trusteeHigh: 4000, trusteeLow: 2000, trusteeSplit: 500000, mortgageReg: 0.0025, mortgageFix: 290 },
    abudhabi: { transfer: 0.02, admin: 0, trusteeHigh: 0, trusteeLow: 0, trusteeSplit: 0, mortgageReg: 0.001, mortgageFix: 0 },
  },
  agent: 0.02, bankFee: 0.01, valuation: 3000,
  nisabGrams: 85, zakatRate: 0.025, goldPrice: 500,
  gpssa: 0.11,
};

// End-of-service gratuity (Art. 51): 21 days of basic wage a year for the first 5 years, 30 days after,
// at least one year of service, capped at two years' wage. Daily wage = basic monthly wage / 30.
export function aeGratuity({ basic = 10000, years = 5, months = 0, days = 0 }) {
  const service = years + months / 12 + days / 365;
  const daily = basic / 30;
  if (service < 1) return { service, daily: r2(daily), first: 0, after: 0, gratuity: 0, capped: false, eligible: false };
  const first = daily * 21 * Math.min(5, service);
  const after = daily * 30 * Math.max(0, service - 5);
  const cap = basic * 24;
  const raw = first + after;
  return { service, daily: r2(daily), first: r2(first), after: r2(after), gratuity: r2(Math.min(raw, cap)), capped: raw > cap, eligible: true };
}

export function aeSalary({ basic = 10000, housing = 4000, transport = 1000, other = 0, pensionPct = 0 }) {
  const gross = basic + housing + transport + other;
  const pension = r2(gross * pensionPct / 100);
  const net = r2(gross - pension);
  const daily = basic / 30;
  return {
    gross, pension, net, annualNet: r2(net * 12), annualGross: gross * 12,
    daily: r2(daily), hourly: r2(daily / 8), grossDaily: r2(gross / 30),
    gratuityPerYear: r2(daily * 21), leavePay: r2((basic + housing) / 30 * 30),
  };
}

export function aeTransferCosts({ price = 2000000, loan = 0, emirate = 'dubai', agent = true }) {
  const F = AE.fees[emirate] || AE.fees.dubai;
  const transfer = r2(price * F.transfer);
  const trustee = F.trusteeSplit ? r2((price >= F.trusteeSplit ? F.trusteeHigh : F.trusteeLow) * (1 + AE.vat)) : 0;
  const mortgageReg = loan > 0 ? r2(loan * F.mortgageReg + F.mortgageFix) : 0;
  const agentFee = agent ? r2(price * AE.agent * (1 + AE.vat)) : 0;
  const bank = loan > 0 ? r2(loan * AE.bankFee * (1 + AE.vat)) : 0;
  const valuation = loan > 0 ? r2(AE.valuation * (1 + AE.vat)) : 0;
  const total = r2(transfer + F.admin + trustee + mortgageReg + agentFee + bank + valuation);
  return { transfer, admin: F.admin, trustee, mortgageReg, agentFee, bank, valuation, total };
}

export function aeMaxLtv({ price = 2000000, buyer = 'expat', property = 'first' }) {
  if (property === 'offplan') return AE.ltv.offPlan;
  if (property === 'second') return AE.ltv.second[buyer] || AE.ltv.second.expat;
  const [lo, hi] = AE.ltv[buyer] || AE.ltv.expat;
  return price <= AE.ltv.split ? lo : hi;
}

export function aeMortgage({ price = 2000000, downPct = 20, ratePct = AE.mortgageRate, years = 25, buyer = 'expat', property = 'first', emirate = 'dubai' }) {
  const loan = Math.max(0, price * (1 - downPct / 100));
  const n = Math.round(Math.min(AE.maxYears, years) * 12);
  const payment = r2(annuity(loan, ratePct, n));
  const totalInterest = r2(payment * n - loan);
  const maxLtv = aeMaxLtv({ price, buyer, property });
  const costs = aeTransferCosts({ price, loan, emirate });
  const down = price - loan;
  return { loan, payment, totalInterest, maxLtv, minDown: r2(price * (1 - maxLtv)), ltvOk: loan <= price * maxLtv + 0.01, costs, down, cashNeeded: r2(down + costs.total), incomeNeeded: r2(payment / AE.dbr) };
}

export function aePersonalLoan({ amount = 100000, flatPct = AE.personalFlat, months = 48, salary = 15000, otherDebts = 0 }) {
  const f = flatLoan({ principal: amount, flatPct, months });
  const dbr = salary ? (f.payment + otherDebts) / salary : 0;
  return { ...f, dbr, dbrOk: dbr <= AE.dbr, maxBySalary: salary * AE.personalMultiple, maxPayment: r2(Math.max(0, salary * AE.dbr - otherDebts)) };
}

export function aeCarLoan({ price = 120000, downPct = 20, flatPct = AE.carFlat, months = 60 }) {
  const f = flatLoan({ principal: price * (1 - downPct / 100), flatPct, months });
  return { ...f, down: r2(price * downPct / 100), downOk: downPct >= (1 - AE.carMax) * 100 - 1e-9 };
}

export function aeCorporateTax({ revenue = 5000000, profit = 1000000, sbr = true }) {
  const C = AE.ct;
  const sbrEligible = revenue <= C.sbrLimit;
  if (sbr && sbrEligible) return { tax: 0, sbrApplied: true, sbrEligible, taxable: profit, effectiveRate: 0 };
  const tax = r2(Math.max(0, profit - C.threshold) * C.rate);
  return { tax, sbrApplied: false, sbrEligible, taxable: profit, effectiveRate: profit > 0 ? tax / profit : 0 };
}

// Overtime (Art. 19): basic hourly wage + 25%, or + 50% between 10 pm and 4 am; work on the rest day + 50%.
export function aeOvertime({ basic = 6000, hours = 10, nightHours = 0, restHours = 0, hoursPerDay = 8 }) {
  const hourly = basic / 30 / hoursPerDay;
  const normal = r2(hourly * 1.25 * hours), night = r2(hourly * 1.5 * nightHours), rest = r2(hourly * 1.5 * restHours);
  return { hourly: r2(hourly), normal, night, rest, total: r2(normal + night + rest) };
}

// Annual leave (Art. 29): 30 days a year after one year, 2 days a month from 6 months. Leave pay is basic + housing;
// unused days paid out at the end of service use the basic wage.
export function aeLeave({ basic = 8000, housing = 3000, days = 30, serviceMonths = 12, unused = 0 }) {
  const entitlement = serviceMonths >= 12 ? 30 : serviceMonths >= 6 ? Math.floor(serviceMonths) * 2 : 0;
  const leavePay = r2((basic + housing) / 30 * days);
  const encash = r2(basic / 30 * unused);
  return { entitlement, leavePay, encash, perDay: r2((basic + housing) / 30) };
}

export function zakat({ cash = 0, gold = 0, investments = 0, receivables = 0, business = 0, debts = 0, goldPrice = AE.goldPrice }) {
  const wealth = cash + gold + investments + receivables + business;
  const net = Math.max(0, wealth - debts);
  const nisab = r2(AE.nisabGrams * goldPrice);
  const due = net >= nisab ? r2(net * AE.zakatRate) : 0;
  return { wealth, net, nisab, due, above: net >= nisab };
}
