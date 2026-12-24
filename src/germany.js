// Germany: wage tax (BMF Programmablaufplan 2026), social insurance, income tax, unemployment benefit, buying costs, annuity mortgage, capital gains.
// Pure functions, used by the browser and the build.
// Payroll from January 2027 still uses the 2026 wage tax program (BMF letter of 4 December 2026) until the 2027 income tax reform is passed.
// UPDATE when the BMF publishes the 2027 program: TARIFF, WAGE and `taxYear` below; and factor F once it is in the Bundesanzeiger.
const down = (x, d = 0) => Math.floor(x * 10 ** d + 1e-6) / 10 ** d;
const up = (x) => Math.ceil(x - 1e-6);
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

export const DE_YEAR = 2027;
export const DE = {
  2026: { taxYear: 2026, capHealth: 5812.5, capPension: 8450, privateFrom: 77400, childless: 0.6, minijob: 603, minWage: 13.9, factorF: 0.6619 },
  2027: { taxYear: 2026, capHealth: 6375, capPension: 8850, privateFrom: 84150, childless: 0.9, minijob: 633, minWage: 14.6, factorF: 0.7683 },
};
export const DE_RATES = { health: 14.6, extra: 2.9, care: 3.6, pension: 18.6, unemployment: 2.6, midijobTo: 2000 };
export const DE_STATES = {
  BW: ['Baden-Württemberg', 5, 8], BY: ['Bavaria', 3.5, 8], BE: ['Berlin', 6, 9], BB: ['Brandenburg', 6.5, 9], HB: ['Bremen', 5.5, 9], HH: ['Hamburg', 5.5, 9], HE: ['Hesse', 6, 9], MV: ['Mecklenburg-Vorpommern', 6, 9],
  NI: ['Lower Saxony', 5, 9], NW: ['North Rhine-Westphalia', 6.5, 9], RP: ['Rhineland-Palatinate', 5, 9], SL: ['Saarland', 6.5, 9], SN: ['Saxony', 5.5, 9], ST: ['Saxony-Anhalt', 5, 9], SH: ['Schleswig-Holstein', 6.5, 9], TH: ['Thuringia', 5, 9],
}; // name, property transfer tax %, church tax %
export const DE_TAX = { free: 12348, z2: 17799, z3: 69878, z4: 277825, soliFree: 20350, employee: 1230, lumpSum: 36, singleParent: 4260, child: 9756, childBenefit: 259 };
export const DE_CLASSES = { 1: 'Class 1: single, divorced or widowed', 2: 'Class 2: single parent', 3: 'Class 3: married, higher earner', 4: 'Class 4: married, similar pay', 5: 'Class 5: married, lower earner', 6: 'Class 6: second job' };

/** Income tax on taxable income, basic table, §32a EStG 2026. */
export function deTariff(x) {
  x = down(Math.max(0, x));
  if (x <= DE_TAX.free) return 0;
  if (x <= DE_TAX.z2) { const y = (x - DE_TAX.free) / 10000; return down((914.51 * y + 1400) * y); }
  if (x <= DE_TAX.z3) { const z = (x - DE_TAX.z2) / 10000; return down((173.1 * z + 2397) * z + 1034.87); }
  if (x <= DE_TAX.z4) return down(0.42 * x - 11135.63);
  return down(0.45 * x - 19470.38);
}
export function deSoli(tax, split = 1) {
  const free = DE_TAX.soliFree * split;
  return tax <= free ? 0 : Math.min(down(tax * 0.055, 2), down((tax - free) * 0.119, 2));
}
/** Classes 5 and 6 (§39b (2) sentence 7 EStG). */
function tax56(x) {
  const base = (z) => Math.max(down(z * 0.14), 2 * (deTariff(down(z * 1.25)) - deTariff(down(z * 0.75))));
  const [w1, w2, w3] = [14071, 34939, 222260];
  if (x > w2) return x > w3 ? down(down(base(w2) + (w3 - w2) * 0.42) + (x - w3) * 0.45) : down(base(w2) + (x - w2) * 0.42);
  if (x > w1) return Math.min(base(x), down(base(w1) + (x - w1) * 0.42));
  return base(x);
}
/** Yearly wage tax, solidarity surcharge and church tax base for a yearly gross wage, statutory insurance (PAP 2026). */
export function deWageTax({ gross, taxClass = 1, children = 0, childless = children === 0, extra = DE_RATES.extra, saxony = false }) {
  taxClass = Number(taxClass);
  const [capR, capK] = [101400, 69750];
  const care = (saxony ? 0.023 : 0.018) + (childless ? 0.006 : -0.0025 * Math.min(4, Math.max(0, children - 1)));
  const pension = down(Math.min(gross, capR) * 0.093, 2);
  const health = down(Math.min(gross, capK) * (0.07 + extra / 200 + care), 2);
  let provision = up(health + pension);
  if (taxClass !== 6) provision = Math.max(provision, up(pension + Math.min(1900, down(down(Math.min(gross, capR) * 0.013, 2) + health, 2))));
  const allowance = taxClass === 6 ? 0 : Math.min(DE_TAX.employee, up(gross)) + DE_TAX.lumpSum + (taxClass === 2 ? DE_TAX.singleParent : 0);
  const split = taxClass === 3 ? 2 : 1;
  const taxOn = (free) => {
    const zve = gross - allowance - free - provision;
    const x = zve < 1 ? 0 : down(zve / split);
    return taxClass >= 5 ? tax56(x) : deTariff(x) * split;
  };
  const tax = taxOn(0);
  const childAllowance = taxClass >= 5 ? 0 : children * (taxClass <= 2 ? DE_TAX.child / 2 : taxClass === 3 ? DE_TAX.child : DE_TAX.child / 2);
  const surchargeBase = childAllowance ? taxOn(childAllowance) : tax;
  return { tax, soli: deSoli(surchargeBase, split), churchBase: surchargeBase, provision, taxable: Math.max(0, gross - allowance - provision) };
}
/** Employee social insurance for one month, with the reduced midijob base. */
export function deSocial({ monthly, year = DE_YEAR, children = 0, childless = children === 0, extra = DE_RATES.extra, saxony = false, optOut = false }) {
  const Y = DE[year], R = DE_RATES;
  if (monthly <= Y.minijob) { const pension = optOut ? 0 : r2(monthly * 0.036); return { kind: 'minijob', health: 0, care: 0, pension, unemployment: 0, total: pension }; }
  const midi = monthly <= R.midijobTo;
  const G = Y.minijob, T = R.midijobTo;
  const own = midi ? T / (T - G) * (monthly - G) : monthly;
  const full = midi ? Y.factorF * G + (T / (T - G) - G / (T - G) * Y.factorF) * (monthly - G) : monthly;
  const k = Math.min(own, Y.capHealth), p = Math.min(own, Y.capPension);
  const careRate = R.care / 2 + (saxony ? 0.5 : 0) - 0.25 * (childless ? 0 : Math.min(4, Math.max(0, children - 1)));
  const s = { kind: midi ? 'midijob' : 'regular', health: r2(k * (R.health + extra) / 200), care: r2(k * careRate / 100 + (childless ? Math.min(full, Y.capHealth) * Y.childless / 100 : 0)), pension: r2(p * R.pension / 200), unemployment: r2(p * R.unemployment / 200) };
  s.total = r2(s.health + s.care + s.pension + s.unemployment);
  return s;
}
export function dePay({ gross = 60000, period = 'year', year = DE_YEAR, taxClass = 1, children = 0, state = 'BE', church = false, extra = DE_RATES.extra, over23 = true }) {
  year = Number(year); children = Math.floor(children);
  const monthly = period === 'month' ? gross : gross / 12;
  const saxony = state === 'SN', childless = children === 0 && over23;
  const social = deSocial({ monthly, year, children, childless, extra, saxony });
  const mini = social.kind === 'minijob';
  const w = mini ? { tax: 0, soli: 0, churchBase: 0, taxable: 0 } : deWageTax({ gross: down(monthly * 12, 2), taxClass, children, childless, extra, saxony });
  const tax = down(w.tax / 12, 2), soli = down(w.soli / 12, 2);
  const churchTax = church && !mini ? down(down(w.churchBase / 12, 2) * DE_STATES[state][2] / 100, 2) : 0;
  const taxes = r2(tax + soli + churchTax), net = r2(monthly - taxes - social.total);
  return { monthly, yearly: monthly * 12, kind: social.kind, tax, soli, churchTax, taxes, health: social.health, care: social.care, pension: social.pension, unemployment: social.unemployment, social: social.total, deductions: r2(taxes + social.total), net, netYear: r2(net * 12), rate: monthly ? 1 - net / monthly : 0 };
}
/** Yearly income tax on taxable income (after deductions). */
export function deIncomeTax({ income = 50000, married = false, church = 0 }) {
  const split = married ? 2 : 1;
  const tax = deTariff(income / split) * split, soli = deSoli(tax, split), churchTax = r2(tax * church / 100);
  const total = r2(tax + soli + churchTax);
  return { income, tax, soli, churchTax, total, net: income - total, monthly: total / 12, rate: income ? total / income : 0, marginal: Math.max(0, deTariff((income + 1000 * split) / split) - deTariff(income / split)) / 1000 };
}
/** Arbeitslosengeld I: 60% (67% with a child) of the flat-rate net, per calendar day (§§149-154 SGB III). */
export function deUnemployment({ gross = 60000, taxClass = 1, child = false, year = DE_YEAR, months = 24, age = 35 }) {
  const cap = DE[year].capPension * 12;
  const base = Math.min(gross, cap), daily = r2(base / 365);
  const w = deWageTax({ gross: r2(daily * 365), taxClass: taxClass === 2 && !child ? 1 : taxClass, childless: false });
  const dailyNet = r2(daily - r2(daily * 0.2) - down(w.tax / 365, 2) - down(w.soli / 365, 2));
  const rate = child ? 0.67 : 0.6, benefitDaily = r2(dailyNet * rate);
  const steps = [[12, 6], [16, 8], [20, 10], [24, 12]];
  let duration = 0;
  for (const [m, d] of steps) if (months >= m) duration = d;
  if (age >= 50 && months >= 30) duration = 15;
  if (age >= 55 && months >= 36) duration = 18;
  if (age >= 58 && months >= 48) duration = 24;
  return { benefit: r2(benefitDaily * 30), benefitDaily, daily, dailyNet, flatNet: r2(dailyNet * 30), rate, duration, total: r2(benefitDaily * 30 * duration), capped: gross > cap };
}
export function deBuying({ price = 400000, state = 'BE', notaryPct = 2, agentPct = 3.57 }) {
  const taxPct = DE_STATES[state][1];
  const transfer = r2(price * taxPct / 100), notary = r2(price * notaryPct / 100), agent = r2(price * agentPct / 100);
  const costs = r2(transfer + notary + agent);
  return { price, taxPct, transfer, notary, agent, costs, total: price + costs, rate: price ? costs / price : 0 };
}
/** German annuity loan: fixed monthly payment = (interest + initial repayment) / 12; balance left when the fixed rate ends. */
export function deMortgage({ price = 400000, down: own = 100000, ratePct = 3.9, repayPct = 2, fixedYears = 10 }) {
  const loan = Math.max(0, price - own), payment = loan * (ratePct + repayPct) / 1200, i = ratePct / 1200;
  let bal = loan, interestFixed = 0, left = loan, months = 0, interestAll = 0;
  const yearly = [];
  while (bal > 0.005 && months < 1200) {
    const int = bal * i, princ = Math.min(bal, payment - int);
    if (princ <= 0) break;
    bal -= princ; months++; interestAll += int;
    if (months <= fixedYears * 12) { interestFixed += int; left = Math.max(0, bal); }
    if (months % 12 === 0 && months <= fixedYears * 12) yearly.push({ year: months / 12, interest: interestFixed, balance: Math.max(0, bal) });
  }
  const paidOff = bal <= 0.005;
  return { loan, payment, interestFixed, left, years: paidOff ? months / 12 : null, interestAll, yearly, ltv: price ? loan / price : 0 };
}
/** Flat tax on investment income (Abgeltungsteuer), with the saver's allowance and the 30% exemption of equity funds. */
export function deCapitalGains({ gain = 5000, married = false, fund = 'stock', church = 0, used = 0 }) {
  const exempt = fund === 'equity' ? gain * 0.3 : fund === 'mixed' ? gain * 0.15 : 0;
  const allowance = Math.min(Math.max(0, (married ? 2000 : 1000) - used), gain - exempt);
  const taxable = Math.max(0, gain - exempt - allowance);
  const tax = r2(taxable / (4 + church / 100)), soli = down(tax * 0.055, 2), churchTax = down(tax * church / 100, 2);
  const total = r2(tax + soli + churchTax);
  return { gain, exempt, allowance, taxable, tax, soli, churchTax, total, net: r2(gain - total), rate: gain ? total / gain : 0 };
}
