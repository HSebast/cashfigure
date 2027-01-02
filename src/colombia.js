// Colombia (/co/) rules, used by the build and by the browser.
// Update each January (minimum wage, transport aid, UVT). The Sunday surcharge changes by itself on 1 July 2027.
import { loan, compound, esNum } from './es-mx.js';

const pos = (n) => Math.max(0, Number(n) || 0);

export const CO = {
  year: 2027,
  sm: 1927746, aid: 294254, aidLimit: 2, // Decretos 1985 y 1986 de 2026; transport aid up to 2 minimum wages
  uvt: 55673, // Resolución DIAN 000045 de 2026
  // Worker's health rate on the whole base: [up to (minimum wages), %] (Ley 2646 de 2026, art. 25)
  health: [[3, 4], [4, 4.5], [10, 5.5], [20, 6], [Infinity, 6.5]],
  pension: 4,
  // Fondo de solidaridad pensional: [from (minimum wages), %] (Ley 100).
  // UPDATE on 1 April 2027 if the pension reform starts (Ley 2381): 4 -> 1.5, 7 -> 1.8, 11 -> 2.5, 19 -> 2.8, 20 -> 3.
  solidarity: [[0, 0], [4, 1], [16, 1.2], [17, 1.4], [18, 1.6], [19, 1.8], [20, 2]],
  baseCap: 25,
  // Retención, art. 383 ET (Ley 2646, art. 53), monthly: [from UVT, rate %, UVT added]
  tax: [[0, 0, 0], [65, 9, 0], [95, 19, 3], [150, 28, 13], [360, 33, 72], [640, 35, 164], [945, 37, 271], [2300, 39, 772]],
  exemptCap: 630 / 12, reliefCap: 1180 / 12, dependents: 32, interest: 100, medicine: 16, // UVT a month
  hours: 210, // 42 hours a week / 6 x 30
  vat: 19, mortgageRate: 12, loanRate: 24,
};

/** Sunday and holiday surcharge (Ley 2466 de 2025): 90% until 30 June 2027, 100% after. */
export const coSunday = (date = new Date()) => (date.toISOString().slice(0, 10) >= '2027-07-01' ? 100 : 90);
export const coAid = (monthly) => (pos(monthly) > 0 && pos(monthly) <= CO.aidLimit * CO.sm ? CO.aid : 0);

/** Worker's contributions. */
export function coContributions(monthly) {
  const base = Math.min(pos(monthly), CO.baseCap * CO.sm);
  const wages = base / CO.sm;
  const healthRate = CO.health.find(([to]) => wages <= to)[1];
  const solidarityRate = CO.solidarity.findLast(([from]) => wages >= from)[1];
  const health = base * healthRate / 100, pension = base * CO.pension / 100, solidarity = base * solidarityRate / 100;
  return { health, healthRate, pension, solidarity, solidarityRate, total: health + pension + solidarity };
}

/** Monthly retención en la fuente on wages, procedimiento 1. */
export function coTax({ monthly = 6000000, dependents = 'no', interest = 0, medicine = 0 }) {
  const gross = pos(monthly);
  const contributions = coContributions(gross);
  const net = gross - contributions.total;
  const deductions = (dependents === 'yes' ? Math.min(gross * 0.1, CO.dependents * CO.uvt) : 0) + Math.min(pos(interest), CO.interest * CO.uvt) + Math.min(pos(medicine), CO.medicine * CO.uvt);
  const exempt = Math.min(pos(net - deductions) * 0.25, CO.exemptCap * CO.uvt);
  const limit = Math.min(net * 0.4, CO.reliefCap * CO.uvt);
  const relief = Math.min(deductions + exempt, limit);
  const base = net - relief;
  const uvts = base / CO.uvt;
  const [from, rate, plus] = CO.tax.findLast(([f]) => uvts > f) || CO.tax[0];
  return { gross, contributions, net, deductions, exempt, relief, limited: deductions + exempt > limit, base, uvts, rate, tax: rate ? ((uvts - from) * rate / 100 + plus) * CO.uvt : 0 };
}

/** Take-home pay of an ordinary salary (not salario integral). */
export function coNetPay({ monthly = 2500000, transport = 'yes' }) {
  const gross = pos(monthly);
  const t = coTax({ monthly: gross });
  const aid = transport === 'yes' ? coAid(gross) : 0;
  const deductions = t.contributions.total + t.tax;
  const net = gross + aid - deductions;
  return { monthly: gross, aid, ...t.contributions, contributions: t.contributions.total, tax: t.tax, uvts: t.uvts, deductions, net, fortnight: net / 2, rate: gross ? deductions / gross : 0 };
}

const withAid = (monthly) => pos(monthly) + coAid(monthly);
const days = (n, max = 360) => Math.min(max, pos(n));

/** Prima de servicios: 30 days of pay a year, in two halves. */
export function coPrima({ monthly = 2500000, worked = 180 }) {
  const pay = withAid(monthly);
  return { monthly: pos(monthly), aid: coAid(monthly), pay, total: pay * days(worked, 180) / 360 };
}

/** Cesantías (one month a year) and their 12% yearly interest. */
export function coCesantias({ monthly = 2500000, worked = 360 }) {
  const pay = withAid(monthly), d = days(worked);
  const fund = pay * d / 360;
  const interest = fund * 0.12 * d / 360;
  return { monthly: pos(monthly), aid: coAid(monthly), pay, fund, interest, total: fund + interest };
}

/** Indemnización, art. 64 CST, open-ended contract ended without just cause. */
export function coSeverance({ monthly = 2500000, years = 2, months = 0 }) {
  const m = pos(monthly), t = Math.floor(pos(years)) + Math.min(11, pos(months)) / 12;
  const [first, next] = m < 10 * CO.sm ? [30, 20] : [20, 15];
  const d = t > 0 ? first + Math.max(0, t - 1) * next : 0;
  return { days: d, pay: m / 30 * d };
}

/** Liquidación at the end of a job: pending pay, prima, cesantías, interest, holidays and severance. */
export function coSettlement({ monthly = 2500000, pending = 0, yearDays = 120, halfDays = 120, holidayDays = 120, reason = 'renuncia', years = 2, months = 0 }) {
  const c = coCesantias({ monthly, worked: yearDays });
  const prima = coPrima({ monthly, worked: halfDays }).total;
  const salary = withAid(monthly) / 30 * Math.min(30, pos(pending));
  const holidays = pos(monthly) * pos(holidayDays) / 720;
  const s = reason === 'despido' ? coSeverance({ monthly, years, months }) : { days: 0, pay: 0 };
  return { aid: coAid(monthly), salary, prima, fund: c.fund, interest: c.interest, holidays, severance: s.pay, severanceDays: s.days, total: salary + prima + c.total + holidays + s.pay };
}

/** Overtime and surcharges for a 42-hour week. Every field is a number of hours. */
export function coOvertime({ monthly = CO.sm, day = 0, night = 0, nightShift = 0, sunday = 0, sundayDay = 0, sundayNight = 0, rate = coSunday() }) {
  const hour = pos(monthly) / CO.hours, r = Number(rate);
  const value = { day: hour * 1.25, night: hour * 1.75, nightShift: hour * 0.35, sunday: hour * r / 100, sundayDay: hour * (1.25 + r / 100), sundayNight: hour * (1.75 + r / 100) };
  const n = { day, night, nightShift, sunday, sundayDay, sundayNight };
  const pay = Object.fromEntries(Object.keys(n).map((k) => [k, value[k] * pos(n[k])]));
  return { hour, value, pay, total: Object.values(pay).reduce((a, b) => a + b, 0) };
}

/** Colombian lenders quote the effective yearly rate (E.A.). */
export const eaToNominal = (ea) => 1200 * ((1 + pos(ea) / 100) ** (1 / 12) - 1);
export const coLoan = ({ amount = 10000000, ea = CO.loanRate, months = 36, feePct = 0 }) => loan({ amount: pos(amount), ratePct: eaToNominal(ea), months: Math.max(1, pos(months)), feePct: pos(feePct) });
export function coMortgage({ price = 250000000, downPct = 30, ea = CO.mortgageRate, years = 20 }) {
  const down = pos(price) * Math.min(100, pos(downPct)) / 100;
  const amount = pos(price) - down;
  const r = coLoan({ amount, ea, months: Math.max(1, pos(years)) * 12 });
  return { down, loan: amount, payment: r.payment, interest: r.interest, income: r.payment / 0.3 };
}
export const coCompound = ({ ea = 9, ...o }) => compound({ ...o, ratePct: eaToNominal(ea) });

export const cop0 = (n) => { const v = Math.round(n); return (v < 0 ? '-$' : '$') + esNum(Math.abs(v)); };
export const coPct = (n, d = 1, pctValue = false) => esNum(pctValue ? n : n * 100, d) + '\u00a0%';
