// Wires the pre-rendered calculator forms to the engine. No dependencies, no tracking.
import {
  calculatePaycheck, calculateBonus, salaryToHourly, hourlyToSalary,
  federalIncomeTax, overtimeDeduction, calculateSelfEmployment, federalData, FREQUENCIES, defaultYear, grossFromInputs,
} from './engine.js';
import { STATES } from './data/states.js';
import { autoLoan, mortgage, amortize, compound, cardPayoff, cardPaymentFor, retirement, rentVsBuy } from './finance.js';
import { PROPERTY_TAX, US_PROPERTY_TAX } from './data/housing.js';
import { investment, retirementPlan, savingsGoal, cd, apyFromApr, simpleInterest, cagr, roi, dividends, fire } from './invest.js';
import { calculateCanadaPaycheck, CA_FREQUENCIES } from './canada.js';
import { PROVINCES } from './data/canada.js';
import { canadaMortgage, landTransferTax, CA_PAYMENT_FREQUENCIES } from './canada-mortgage.js';
import { fr0, fr2, frPct, QC_FREQ, QC_PAY_FREQ } from './fr.js';
import { norwayTax, norwayMarginal, holidayPay, norwayLoan, effectiveRate, borrowingCapacity, percent, nok0, nok2, noNum, noPct } from './norway.js';
import { NO_KPI, NO_LENDING } from './data/norway.js';
import { TRANSFER_TAX } from './data/canada-housing.js';
import { CA_LABOR, caOvertime } from './data/canada-labor.js';
import { calculateAustraliaPay, stampDuty, australiaMortgage, helpRepayment } from './australia.js';
import { AU_FREQUENCIES } from './data/australia.js';
import { STAMP_DUTY } from './data/australia-housing.js';
import { calculateUkPay, propertyTax, ukMortgage, studentLoan as ukStudentLoan } from './uk.js';
import { caSalesTax, caSalesTaxRate, addRemoveTax, carLoan, rrsp, tfsa, superBalance, ukPension, redundancyPay, UK_REDUNDANCY, ukCapitalGains, ukDividendTax, ukSelfEmployed, caCapitalGains, auCapitalGains } from './intl.js';
import { UK_FREQUENCIES, UK_NATIONS, PROPERTY_TAX as UK_PROPERTY_TAX } from './data/uk.js';
import { calculateIePay, ieMortgage } from './ireland.js';
import { IE_FREQUENCIES } from './data/ireland.js';
import { calculateNzPay, kiwisaver, nzMortgage, nzStudentLoan } from './nz.js';
import { NZ_FREQUENCIES } from './data/nz.js';
import { studentLoanPayoff, STUDENT_WRITE_OFF, amortization, extraPayment, refinance, affordFor, affordMultiple, dti, cardInterest, inflation, salesTax } from './tools.js';
import { SALES_TAX } from './data/sales-tax.js';
import { budget, savingsChallenge, emergencyFund, electricity, evVsGas, socialSecurity, rmd, rothIra, withdrawal, convert as fxConvert, pipValue } from './life.js';
import { inSalary, inCompare, zaPay, zaIncomeTax, sgPay, sgIncomeTax, sgCarLoan, nlPay, nlIncomeTax, nlBox2, nlBox3 } from './emerging.js';
import { taxRefund, capitalGains, homePropertyTax } from './ustax.js';
import { caIncomeTaxSummary, fhsa, resp, eiBenefit, ukIncomeTaxSummary, ukInheritanceTax, ukHolidayPay, proRataSalary, maternityPay, UK_SMP, auIncomeTaxSummary, salarySacrifice, novatedLease, usEstateTax, EI } from './gaps.js';
import { phPay, phIncomeTax, phSelfEmployed, ph13th, phContributions, phOvertime, phSeparation, phRetirement, flatLoan, aeGratuity, aeSalary, aeTransferCosts, aeMortgage, aePersonalLoan, aeCarLoan, aeCorporateTax, aeOvertime, aeLeave, zakat } from './ph-ae.js';
import { esNetPay, esIrpf, esSelfEmployed, esItp, esMortgage, esSettlement, esSeverance, esUnemployment, loan as esmxLoan, compound as esmxCompound, vat as esmxVat, eur0 as es0, eur2 as es2, esNum, esPct, mxNetPay, mxIsr, mxImss, mxAguinaldo, mxVacation, mxSeparation, mxPtu, mxMortgage, mxn0, mxn2, mxPct } from './es-mx.js';
import { coNetPay, coTax, coPrima, coCesantias, coSettlement, coOvertime, coLoan, coMortgage, coCompound, cop0, coPct } from './colombia.js';
import { clNetPay, clBonus, clSettlement, clOvertime, clMortgage, clp0, uf2, clPct, peNetPay, peTax, peBonus, peCts, peSettlement, peOvertime, peLoan, peMortgage, pen0, pen2, pePct } from './cl-pe.js';
import { dePay, deIncomeTax, deUnemployment, deBuying, deMortgage, deCapitalGains, DE } from './germany.js';
import { setTariffs, chPay, chWithholding, chFundProjection, ch3a, chMortgage, chUnemployment } from './switzerland.js';
import { HK, hkMpf, hkSalariesTax, hkPay, hkStampDuty, hkMortgage, hkSeverance, hkProfitsTax, hkPropertyTax, hkPersonalLoan, dkTax, dkMarginal, dkHoliday, dkLoan, dkMortgage, dkMoms, dkCompound, dkSavings, dkPercent, dkk0, dkk2, dkNum, dkPct } from './hk-dk.js';
import { sgCpfContribution, sgStampDuty, sgTdsr, sgHdbLoan, sgSrs, sip, lumpsum, ppf, fd, rd, inGst, hra, gratuity, epf, nps, ssy } from './asia.js';
import { auTaxReturn, medicareSurcharge, soleTraderTax, negativeGearing, mortgageOffset, personalLoan, auRedundancy, rentalYield, nzIncomeTaxSummary, secondaryTax, nzRedundancy, nzHolidayPay, nzTaxRefund, pieTax } from './oceania.js';
import { paypalFee, ebayFee, etsyFee, youtube, raise, freelanceRate, breakEven, cashFlowAnalysis } from './biz.js';

const usd = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (n) => (n * 100).toFixed(1) + '%';

function read(form) {
  const data = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; continue; }
    if (el.type === 'checkbox') { data[el.name] = el.checked; continue; }
    if (el.type === 'number') { const v = parseFloat(el.value); data[el.name] = Number.isFinite(v) && v >= 0 ? v : 0; continue; }
    data[el.name] = el.value;
  }
  if (data.year) data.year = Number(data.year);
  return data;
}

function out(root, key, value) {
  root.querySelectorAll(`[data-out="${key}"]`).forEach((el) => { el.textContent = value; });
}

function paycheck(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const st = STATES[d.state];
  const localWrap = form.querySelector('[data-local]');
  if (localWrap) {
    localWrap.hidden = !(st && st.localTax);
    if (localWrap.hidden) d.localRatePct = 0;
  }
  const r = calculatePaycheck(d);
  const per = r.perCheck, an = r.annual;
  out(results, 'freqLabel', d.frequency === 'annual' ? 'per year' : `per paycheck (${FREQUENCIES[d.frequency].label.toLowerCase()})`);
  out(results, 'netPer', usd(per.net));
  out(results, 'netAnnual', usd(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, usd(per[k])); out(results, 'annual.' + k, usd(an[k])); }
  results.querySelector('[data-row="state"]').hidden = !st || st.tax.type === 'none';
  for (const k of ['statePayroll', 'local', 'retirement', 'health', 'postTax']) results.querySelector(`[data-row="${k}"]`).hidden = !an[k];
  out(results, 'statePayrollLabel', r.statePayrollItems.map((i) => i.label).join(' + ') || 'State payroll taxes');
  out(results, 'effective', pct(r.effectiveRate));
  out(results, 'marginal', pct(r.marginalFederal));
  out(results, 'otNote', r.overtimeDeduction ? ` · Overtime deduction: ${usd0(r.overtimeDeduction)}` : '');
  const prov = results.querySelector('[data-out="provisional"]');
  prov.hidden = !r.stateProvisional;
  if (r.stateProvisional) prov.textContent = `${st.name} has not published its ${r.year} figures yet, so ${r.year - 1} state figures are used.`;
  const bar = results.querySelector('[data-out="bar"]');
  if (bar && an.gross > 0) {
    const parts = [['fed', an.federal], ['ss', an.socialSecurity], ['med', an.medicare], ['st', an.state], ['stp', an.statePayroll], ['loc', an.local], ['ret', an.retirement], ['hea', an.health], ['pt', an.postTax], ['net', Math.max(0, an.net)]];
    bar.innerHTML = parts.filter(([, v]) => v > 0).map(([c, v]) => `<span class="${c}" style="width:${(v / an.gross) * 100}%"></span>`).join('');
  }
}

function bonus(form, results) {
  const d = read(form);
  const r = calculateBonus(d);
  out(results, 'bonus', usd(r.bonus));
  for (const k of ['federal', 'socialSecurity', 'medicare', 'state']) out(results, k, usd(r[k]));
  out(results, 'net', usd(r.net)); out(results, 'net2', usd(r.net));
  const st = STATES[d.state];
  const how = {
    none: `${st.name} has no state income tax on wages.`,
    flat: `${st.name} withholds a flat rate on bonuses paid separately.`,
    fedShare: `${st.name} withholds a share of the federal withholding on bonuses.`,
    marginal: `${st.name} tax is the extra state tax the bonus adds at your salary.`,
  }[r.stateMethod] || '';
  out(results, 'stateMethod', how + (r.statePayroll ? ` Includes ${usd(r.statePayroll)} of state payroll premiums.` : ''));
}

function convert(form, results) {
  const d = read(form);
  const hours = d.hoursPerWeek, weeks = d.weeksPerYear;
  const hourly = form.dataset.direction === 'salary-to-hourly' ? salaryToHourly(d.salary, hours, weeks) : d.rate;
  const yearly = form.dataset.direction === 'salary-to-hourly' ? d.salary : hourlyToSalary(d.rate, hours, weeks);
  out(results, 'main', form.dataset.direction === 'salary-to-hourly' ? usd(hourly) : usd(yearly));
  out(results, 'hourly', usd(hourly));
  out(results, 'daily', usd(hourly * 8));
  out(results, 'weekly', usd(hourly * hours));
  out(results, 'biweekly', usd(yearly / 26));
  out(results, 'semimonthly', usd(yearly / 24));
  out(results, 'monthly', usd(yearly / 12));
  out(results, 'yearly', usd(yearly));
}

function overtime(form, results) {
  const d = read(form);
  const mult = parseFloat(d.overtimeMultiplier) || 1.5;
  const g = grossFromInputs({ mode: 'hourly', rate: d.rate, hoursPerWeek: d.hoursPerWeek, overtimeHours: d.overtimeHours, overtimeMultiplier: mult });
  const fed = federalData(d.year);
  const ded = overtimeDeduction(g.otPremium, g.annualGross, d.status, fed);
  const withDed = federalIncomeTax({ year: d.year, status: d.status, wages: g.annualGross, otPremium: g.otPremium, applyOvertimeDeduction: true });
  const without = federalIncomeTax({ year: d.year, status: d.status, wages: g.annualGross, otPremium: 0 });
  out(results, 'weekly', usd(g.annualGross / 52));
  out(results, 'otRate', usd(d.rate * mult));
  out(results, 'regularWeekly', usd(g.regular / 52));
  out(results, 'otWeekly', usd(g.overtime / 52));
  out(results, 'otYearly', usd(g.overtime));
  out(results, 'premium', usd(g.otPremium));
  out(results, 'deduction', usd(ded));
  out(results, 'saved', usd(without.tax - withDed.tax));
  // Take-home effect of the overtime: full paycheck with and without it (federal, FICA, state).
  const base = { year: d.year, state: d.state || 'texas', status: d.status, frequency: 'weekly', mode: 'hourly', rate: d.rate, hoursPerWeek: d.hoursPerWeek, overtimeMultiplier: mult };
  const withOt = calculatePaycheck({ ...base, overtimeHours: d.overtimeHours });
  const noOt = calculatePaycheck({ ...base, overtimeHours: 0 });
  const kept = (withOt.annual.net - noOt.annual.net) / 52;
  out(results, 'otNetWeekly', usd(kept));
  out(results, 'otKeepPct', pct(g.overtime > 0 ? kept / (g.overtime / 52) : 0));
  const st = STATES[base.state];
  out(results, 'otStateNote', st ? (st.tax.type === 'none' ? ` (${st.name} has no state income tax)` : ` after ${st.name} state tax`) : '');
}

function federal(form, results) {
  const d = read(form);
  const r = federalIncomeTax({ year: d.year, status: d.status, wages: d.income, children: d.children });
  out(results, 'income', usd(d.income));
  out(results, 'stdDed', '-' + usd(r.standardDeduction));
  out(results, 'taxable', usd(r.taxable));
  out(results, 'before', usd(r.before));
  out(results, 'credits', '-' + usd(r.credits));
  out(results, 'tax', usd(r.tax)); out(results, 'tax2', usd(r.tax));
  out(results, 'effective', pct(d.income > 0 ? r.tax / d.income : 0));
  out(results, 'marginal', pct(r.marginal));
}

function selfemployment(form, results) {
  const d = read(form);
  const r = calculateSelfEmployment(d);
  for (const k of ['seSocialSecurity', 'seMedicare', 'federal', 'state', 'keep', 'seTax', 'halfSE', 'qbi', 'quarterly']) out(results, k, usd(r[k]));
  out(results, 'total', usd(r.total)); out(results, 'total2', usd(r.total));
  out(results, 'setAside', pct(r.setAsidePct));
  const prov = results.querySelector('[data-out="provisional"]');
  prov.hidden = !r.stateProvisional;
  if (r.stateProvisional) prov.textContent = `${STATES[d.state].name} has not published its ${d.year} figures yet, so ${d.year - 1} state figures are used.`;
}

const months = (m) => (m >= 12 ? `${Math.floor(m / 12)} yr${Math.floor(m / 12) === 1 ? '' : 's'}${m % 12 ? ` ${m % 12} mo` : ''}` : `${m} months`);

function mortgageCalc(form, results) {
  const sel = form.querySelector('select[name="state"]');
  if (sel && form.dataset.lastState !== sel.value) {
    if (form.dataset.lastState !== undefined) {
      const t = sel.value ? PROPERTY_TAX[sel.value][0] : US_PROPERTY_TAX;
      form.querySelector('input[name="propertyTaxPct"]').value = (t * 100).toFixed(2);
    }
    form.dataset.lastState = sel.value;
  }
  const d = read(form);
  const m = mortgage({ ...d, years: Number(d.years) });
  for (const k of ['principalInterest', 'tax', 'insurance', 'pmi', 'hoa', 'loan', 'down', 'totalInterest']) out(results, k, usd(m[k]));
  out(results, 'total', usd(m.total)); out(results, 'total2', usd(m.total));
  out(results, 'payoff', months(m.months));
  const base = d.extraMonthly ? mortgage({ ...d, years: Number(d.years), extraMonthly: 0 }) : null;
  out(results, 'extraNote', base ? ` · Extra payments save ${usd0(base.totalInterest - m.totalInterest)} of interest` : '');
}

function loan(form, results) {
  const d = read(form);
  const a = amortize({ principal: d.principal, ratePct: d.ratePct, years: d.years, extraMonthly: d.extraMonthly });
  const b = amortize({ principal: d.principal, ratePct: d.ratePct, years: d.years });
  out(results, 'payment', usd(a.payment)); out(results, 'totalInterest', usd(a.totalInterest));
  out(results, 'totalPaid', usd(a.totalPaid)); out(results, 'months', String(a.months));
  out(results, 'saved', usd(b.totalInterest - a.totalInterest));
}

function autoLoanCalc(form, results) {
  const d = read(form);
  const r = autoLoan({ ...d, months: Number(d.months) });
  out(results, 'payment', usd(r.payment)); out(results, 'loan', usd0(r.loan)); out(results, 'payoff', months(r.months));
  out(results, 'tax', usd(r.tax)); out(results, 'totalInterest', usd(r.totalInterest)); out(results, 'totalCost', usd0(r.totalCost));
  const warn = results.querySelector('[data-out="warn"]');
  const neg = d.tradeOwed - d.tradeIn;
  warn.hidden = neg <= 0;
  if (neg > 0) warn.textContent = `You owe ${usd0(neg)} more on your trade-in than it is worth. That amount is added to the new loan.`;
}

function compoundCalc(form, results) {
  const d = read(form);
  const c = compound({ ...d, compounding: Number(d.compounding) });
  out(results, 'balance', usd(c.balance)); out(results, 'contributed', usd(c.contributed)); out(results, 'contributed2', usd(c.contributed));
  out(results, 'interest', usd(c.interest));
  const tb = results.querySelector('[data-out-html="schedule"]');
  const step = c.yearly.length > 20 ? 5 : 1;
  tb.innerHTML = c.yearly.filter((y) => y.year % step === 0 || y.year === c.yearly.length).map((y) => `<tr><td>${y.year}</td><td>${usd0(y.balance)}</td><td>${usd0(y.interest)}</td></tr>`).join('');
}

function card(form, results) {
  const d = read(form);
  const r = cardPayoff(d);
  const warn = results.querySelector('[data-out="warn"]');
  warn.hidden = !r.neverPaysOff;
  if (r.neverPaysOff) {
    warn.textContent = `This payment does not cover the monthly interest. Pay at least ${usd(r.minPayment)} a month to make progress.`;
    out(results, 'time', 'Never'); out(results, 'totalInterest', '-'); out(results, 'totalPaid', '-');
  } else {
    out(results, 'time', months(r.months)); out(results, 'totalInterest', usd(r.totalInterest)); out(results, 'totalPaid', usd(r.totalPaid));
  }
  const pf = cardPaymentFor({ balance: d.balance, aprPct: d.aprPct, months: Math.max(1, Math.round(d.months)) });
  out(results, 'paymentFor', usd(pf));
  out(results, 'interestFor', usd(pf * Math.max(1, Math.round(d.months)) - d.balance));
}

function retirementCalc(form, results) {
  const d = read(form);
  const r = retirement({ ...d, year: defaultYear() });
  out(results, 'balance', usd0(r.balance)); out(results, 'you', usd0(r.you)); out(results, 'employer', usd0(r.employer)); out(results, 'growth', usd0(r.growth));
  out(results, 'monthlyIncome', usd0(r.monthlyIncome4pct));
  out(results, 'real', usd0(r.balance / Math.pow(1.025, Math.max(0, d.retireAge - d.age))));
}

function rentbuy(form, results) {
  const d = read(form);
  const r = rentVsBuy(d);
  out(results, 'horizonLabel', `${d.horizon} years`);
  out(results, 'winner', r.winner === 'buy' ? 'Buying' : 'Renting');
  out(results, 'diff', `${r.winner === 'buy' ? 'Buying' : 'Renting'} leaves you about ${usd0(Math.abs(r.buyer - r.renter))} ahead`);
  out(results, 'buyer', usd0(r.buyer)); out(results, 'renter', usd0(r.renter));
  out(results, 'own', usd0(r.monthlyOwn + r.firstYearMaintenance));
  out(results, 'breakEven', r.breakEven ? `${r.breakEven} year${r.breakEven === 1 ? '' : 's'}` : `Not within ${d.horizon} years`);
}

function caPaycheck(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateCanadaPaycheck(d);
  const per = r.perCheck, an = r.annual;
  const p = PROVINCES[d.province];
  out(results, 'freqLabel', d.frequency === 'annual' ? 'per year' : `per paycheque (${CA_FREQUENCIES[d.frequency].label.toLowerCase()})`);
  out(results, 'netPer', usd(per.net));
  out(results, 'netAnnual', usd(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, usd(per[k])); out(results, 'annual.' + k, usd(an[k])); }
  out(results, 'provLabel', `${p ? p.name : 'Provincial'} income tax`);
  out(results, 'pensionLabel', r.pensionLabel);
  for (const k of ['healthPremium', 'qpip', 'retirement', 'postTax']) results.querySelector(`[data-row="${k}"]`).hidden = !an[k];
  out(results, 'effective', pct(r.effectiveRate));
  out(results, 'marginal', pct(r.marginalCombined));
  const bar = results.querySelector('[data-out="bar"]');
  if (bar && an.gross > 0) {
    const parts = [['fed', an.federal], ['st', an.provincial], ['stp', an.healthPremium], ['ss', an.cpp], ['med', an.ei], ['loc', an.qpip], ['ret', an.retirement], ['pt', an.postTax], ['net', Math.max(0, an.net)]];
    bar.innerHTML = parts.filter(([, v]) => v > 0).map(([c, v]) => `<span class="${c}" style="width:${(v / an.gross) * 100}%"></span>`).join('');
  }
}

function caMortgage(form, results) {
  const d = read(form);
  const tor = form.querySelector('[data-toronto]');
  if (tor) { tor.hidden = d.province !== 'ontario'; if (tor.hidden) d.toronto = false; }
  const m = canadaMortgage({ ...d, years: Number(d.years) });
  const f = CA_PAYMENT_FREQUENCIES[d.frequency];
  out(results, 'freqLabel', d.frequency === 'monthly' ? 'per month' : `${f.label.toLowerCase()}`);
  out(results, 'payment', usd(m.payment));
  out(results, 'loan', usd0(m.loan));
  out(results, 'years', `${d.years}-year`);
  out(results, 'down', usd(m.down));
  out(results, 'premium', `${usd(m.premium)} (${(m.premiumRate * 100).toFixed(2)}%)`);
  out(results, 'premiumTax', usd(m.premiumTax));
  const t = TRANSFER_TAX[d.province];
  out(results, 'lttLabel', t.name + (m.ltt.municipal ? ' (provincial + Toronto)' : ''));
  out(results, 'ltt', m.ltt.hasTax ? usd(m.ltt.total) : 'Small fee');
  out(results, 'cash', usd(m.cashToClose));
  out(results, 'monthlyTotal', usd(m.monthlyTotal));
  results.querySelector('[data-row="premium"]').hidden = !m.premium;
  results.querySelector('[data-row="premiumTax"]').hidden = !m.premiumTax;
  results.querySelector('[data-row="monthlyTotal"]').hidden = !(d.propertyTaxYear || d.condoMonthly);
  out(results, 'totalInterest', Number.isFinite(m.totalInterest) ? usd0(m.totalInterest) : '-');
  const saved = m.ltt.rebate + m.ltt.municipalRebate;
  out(results, 'lttNote', saved ? ` · First-time buyer rebate: ${usd0(saved)}` : '');
  const msgs = [];
  if (m.issues.includes('below-minimum')) msgs.push(`The minimum down payment for this price is ${usd0(m.minDown)}.`);
  if (m.issues.includes('over-cap')) msgs.push('Homes of $1.5 million or more need at least 20% down.');
  if (m.issues.includes('thirty-insured')) msgs.push('With less than 20% down, a 30-year amortization is only for first-time buyers and new builds.');
  const w = results.querySelector('[data-out="warn"]');
  w.hidden = !msgs.length; w.textContent = msgs.join(' ');
}

function caOvertimeCalc(form, results) {
  const d = read(form);
  const basis = d.basis === 'law' ? 'law' : 'custom';
  const o = caOvertime({ province: d.province, rate: d.rate, hoursPerWeek: d.hoursPerWeek, basis, multiplier: parseFloat(d.basis) || 1.5 });
  const base = caOvertime({ province: d.province, rate: d.rate, hoursPerWeek: Math.min(d.hoursPerWeek, CA_LABOR[d.province].ot.weekly), basis });
  const year = d.year || undefined;
  const net = (weekly) => calculateCanadaPaycheck({ year, province: d.province, frequency: 'weekly', mode: 'salary', salary: weekly * 52 }).perCheck.net;
  out(results, 'weekly', usd(o.weekly));
  out(results, 'otHours', String(o.otHours));
  out(results, 'otRate', usd(o.otRate));
  out(results, 'regularHours', String(o.regularHours));
  out(results, 'regularPay', usd(o.regularPay));
  out(results, 'otPay', usd(o.otPay));
  const n = net(o.weekly);
  out(results, 'net', usd(n));
  out(results, 'otNet', usd(n - net(base.weekly)));
  const l = CA_LABOR[d.province];
  const p = PROVINCES[d.province];
  out(results, 'rule', `${p.name}: weekly overtime after ${l.ot.weekly} hours${l.ot.daily ? ` (or ${l.ot.daily} hours in a day)` : ''}, at ${l.ot.basis === 'minimum' ? `at least 1.5× the minimum wage (${usd(1.5 * l.minWage)}), or your regular wage if higher` : '1.5× your regular wage'}. Daily overtime is not counted here.`);
}

const CONCESSION = { home: 'Owner-occupier concession', 'first-home': 'First home buyer concession' };

function auPay(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateAustraliaPay({ ...d, year: undefined });
  const per = r.perCheck, an = r.annual;
  out(results, 'freqLabel', d.frequency === 'annual' ? 'per year' : `per pay (${AU_FREQUENCIES[d.frequency].label.toLowerCase()})`);
  out(results, 'netPer', usd(per.net));
  out(results, 'netAnnual', usd(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, usd(per[k])); out(results, 'annual.' + k, usd(an[k])); }
  for (const k of ['help', 'sacrifice']) results.querySelector(`[data-row="${k}"]`).hidden = !an[k];
  out(results, 'effective', pct(r.effectiveRate));
  out(results, 'marginal', pct(r.marginalRate));
  out(results, 'litoNote', r.lito ? ` · Low income tax offset: ${usd0(r.lito)}` : '');
  const bar = results.querySelector('[data-out="bar"]');
  if (bar && an.gross > 0) {
    const parts = [['fed', an.tax], ['med', an.medicare], ['st', an.help], ['ret', an.sacrifice], ['net', Math.max(0, an.net)]];
    bar.innerHTML = parts.filter(([, v]) => v > 0).map(([c, v]) => `<span class="${c}" style="width:${(v / an.gross) * 100}%"></span>`).join('');
  }
}

function auDutyNote(state, firstHome) {
  const s = STAMP_DUTY[state];
  if (firstHome && !s.firstHome) return 'No first home buyer concession on existing homes here. ' + s.note;
  return s.note;
}

function auDuty(form, results) {
  const d = read(form);
  const s = STAMP_DUTY[d.state];
  const r = stampDuty(d);
  out(results, 'dutyName', s.name);
  out(results, 'duty', usd(r.duty));
  out(results, 'general', usd(r.general));
  out(results, 'sub', d.price ? `${((r.duty / d.price) * 100).toFixed(2)}% of the price` : '');
  results.querySelector('[data-row="saving"]').hidden = !r.saving;
  out(results, 'savingLabel', CONCESSION[r.concession] || 'Concession');
  out(results, 'saving', '-' + usd(r.saving));
  out(results, 'note', auDutyNote(d.state, d.firstHome));
}

function auMortgage(form, results) {
  const d = read(form);
  const m = australiaMortgage({ ...d, years: Number(d.years) });
  out(results, 'freqLabel', `per ${{ monthly: 'month', fortnightly: 'fortnight', weekly: 'week' }[d.frequency] || 'month'}`);
  out(results, 'payment', usd(m.payment));
  out(results, 'loan', usd0(m.loan));
  out(results, 'years', `${d.years} years`);
  out(results, 'deposit', usd(m.deposit));
  out(results, 'dutyName', STAMP_DUTY[d.state].name);
  out(results, 'duty', usd(m.duty.duty));
  out(results, 'cash', usd(m.cashNeeded));
  out(results, 'totalInterest', usd0(m.totalInterest));
  out(results, 'dutyNote', m.duty.saving ? ` · ${CONCESSION[m.duty.concession]}: ${usd0(m.duty.saving)} off the duty` : '');
  const w = results.querySelector('[data-out="warn"]');
  w.hidden = !m.lmiLikely;
  w.textContent = m.lmiLikely ? 'With less than a 20% deposit most lenders add lenders mortgage insurance (LMI), unless you qualify for the Home Guarantee Scheme.' : '';
}

function ukPay(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateUkPay({ ...d, year: undefined, overtimeRate: parseFloat(d.overtimeRate) || 1.5 });
  const per = r.perCheck, an = r.annual;
  const gbp = (n) => (n < 0 ? '-' : '') + '£' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  out(results, 'freqLabel', d.frequency === 'annual' ? 'per year' : `per pay (${UK_FREQUENCIES[d.frequency].label.toLowerCase()})`);
  out(results, 'netPer', gbp(per.net));
  out(results, 'netAnnual', gbp(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, gbp(per[k])); out(results, 'annual.' + k, gbp(an[k])); }
  for (const k of ['studentLoan', 'pension']) results.querySelector(`[data-row="${k}"]`).hidden = !an[k];
  out(results, 'taxLabel', d.scotland ? 'Income tax (Scottish rates)' : 'Income tax');
  out(results, 'effective', pct(r.effectiveRate));
  out(results, 'marginal', pct(r.marginalRate));
  out(results, 'paNote', r.allowance < 12570 ? ` · Personal allowance reduced to £${Math.round(r.allowance).toLocaleString('en-GB')}` : '');
  const bar = results.querySelector('[data-out="bar"]');
  if (bar && an.gross > 0) {
    const parts = [['fed', an.tax], ['ss', an.ni], ['st', an.studentLoan], ['ret', an.pension], ['net', Math.max(0, an.net)]];
    bar.innerHTML = parts.filter(([, v]) => v > 0).map(([c, v]) => `<span class="${c}" style="width:${(v / an.gross) * 100}%"></span>`).join('');
  }
}

const gbp2 = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gbp0 = (n) => '£' + Math.round(n).toLocaleString('en-GB');

function ukStamp(form, results) {
  const d = read(form);
  const t = UK_PROPERTY_TAX[UK_NATIONS[d.nation].tax];
  const r = propertyTax(d);
  out(results, 'taxName', t.name);
  out(results, 'tax', gbp2(r.tax));
  out(results, 'standard', gbp2(r.standard));
  out(results, 'sub', d.price ? `${((r.tax / d.price) * 100).toFixed(2)}% of the price` : '');
  results.querySelector('[data-row="saving"]').hidden = !r.saving;
  out(results, 'saving', '-' + gbp2(r.saving));
  results.querySelector('[data-row="surcharge"]').hidden = !r.surcharge;
  out(results, 'surcharge', '+' + gbp2(r.surcharge));
  out(results, 'surchargeLabel', d.nation === 'scotland' ? 'Additional Dwelling Supplement (8%)' : d.nation === 'wales' ? 'Higher residential rates' : 'Higher rates for additional dwellings (5%)');
  let note = t.note;
  if (d.firstTime && d.additional) note = 'First-time buyer relief does not apply when you buy an additional property. ' + note;
  else if (d.firstTime && !r.firstTimeApplied) note = (d.nation === 'wales' ? 'Wales has no first-time buyer relief. ' : t.firstTime && t.firstTime.maxPrice && d.price > t.firstTime.maxPrice ? `First-time buyer relief only applies up to ${gbp0(t.firstTime.maxPrice)}. ` : '') + note;
  out(results, 'note', note);
}

function ukMortgageCalc(form, results) {
  const d = read(form);
  const m = ukMortgage({ ...d, years: Number(d.years), interestOnly: d.type === 'interestOnly' });
  out(results, 'payment', gbp2(m.payment));
  out(results, 'loan', gbp0(m.loan));
  out(results, 'ltv', `${Math.round(m.ltv * 100)}%`);
  out(results, 'deposit', gbp2(m.deposit));
  out(results, 'taxName', UK_PROPERTY_TAX[UK_NATIONS[d.nation].tax].name);
  out(results, 'tax', gbp2(m.tax.tax));
  out(results, 'cash', gbp2(m.cashNeeded));
  out(results, 'totalInterest', gbp0(m.totalInterest));
  out(results, 'taxNote', m.tax.saving ? ` · First-time buyer relief: ${gbp0(m.tax.saving)}` : '');
}

// ---------- investing and savings ----------
const pct2 = (n) => (Number.isFinite(n) ? n.toFixed(2) : '0.00') + '%';
function scheduleRows(results, list, cells) {
  const tb = results.querySelector('[data-out-html="schedule"]');
  const step = list.length > 20 ? 5 : 1;
  tb.innerHTML = list.filter((y) => y.year % step === 0 || y.year === list.length).map((y) => `<tr>${cells(y).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('');
}
function investmentCalc(form, results) {
  const d = read(form);
  const r = investment(d);
  out(results, 'balance', usd0(r.balance)); out(results, 'real', usd0(r.real));
  out(results, 'initial', usd0(d.initial)); out(results, 'contribs', usd0(r.contributed - d.initial)); out(results, 'growth', usd0(r.growth));
  scheduleRows(results, r.yearly, (y) => [y.year, usd0(y.balance), usd0(y.contributed), usd0(y.growth)]);
}
function retirePlanCalc(form, results) {
  const d = read(form);
  const r = retirementPlan(d);
  out(results, 'projected', usd0(r.projected)); out(results, 'nominal', usd0(r.nominal));
  out(results, 'needed', usd0(r.needed)); out(results, 'gap', usd0(r.gap));
  out(results, 'lastsTo', r.runsOutAge === null ? 'For life' : r.runsOutAge >= d.lifeExpectancy ? `${d.lifeExpectancy}+ (beyond your plan)` : String(r.runsOutAge));
  out(results, 'verdictLabel', r.onTrack ? 'On track. Surplus' : 'Shortfall');
  out(results, 'verdict', usd0(r.onTrack ? r.surplus : r.shortfall));
  out(results, 'extraMonthly', usd0(r.extraMonthly));
}
function savingsCalc(form, results) {
  const d = read(form);
  const r = savingsGoal(d);
  out(results, 'monthly', r.reachedAlready ? '$0 (interest gets you there)' : usd(r.monthly)); out(results, 'months', String(r.months));
  out(results, 'deposits', usd0(r.deposits)); out(results, 'interest', usd0(r.interest));
}
function cdCalc(form, results) {
  const d = read(form);
  const r = cd({ ...d, months: Number(d.months) });
  out(results, 'balance', usd(r.balance)); out(results, 'interest', usd(r.interest)); out(results, 'interest2', usd(r.interest));
  out(results, 'penalty', usd(d.deposit * (Math.pow(1 + d.apyPct / 100, 90 / 365) - 1)));
}
function apyCalc(form, results) {
  const d = read(form);
  const a = apyFromApr(d.aprPct, d.n === 'inf' ? Infinity : Number(d.n));
  out(results, 'apy', pct2(a)); out(results, 'interest', usd(d.deposit * a / 100));
}
function simpleCalc(form, results) {
  const r = simpleInterest(read(form));
  out(results, 'interest', usd(r.interest)); out(results, 'total', usd(r.total));
  out(results, 'compoundInterest', usd(r.compoundInterest)); out(results, 'difference', usd(r.difference));
}
function roiCalc(form, results) {
  const r = roi(read(form));
  out(results, 'roi', pct2(r.roiPct)); out(results, 'gain', usd(r.gain));
  out(results, 'annual', r.annualPct === null ? 'Enter the years' : pct2(r.annualPct));
}
function cagrCalc(form, results) {
  const d = read(form);
  out(results, 'cagr', pct2(cagr(d))); out(results, 'total', pct2(d.start > 0 ? (d.end / d.start - 1) * 100 : 0));
}
function dividendCalc(form, results) {
  const r = dividends(read(form));
  out(results, 'annualIncome', usd0(r.annualIncome)); out(results, 'monthlyIncome', usd0(r.monthlyIncome));
  out(results, 'value', usd0(r.value)); out(results, 'contributed', usd0(r.contributed)); out(results, 'totalDividends', usd0(r.totalDividends)); out(results, 'cash', usd0(r.cash));
  scheduleRows(results, r.yearly, (y) => [y.year, usd0(y.value), usd0(y.dividends)]);
}
function fireCalc(form, results) {
  const d = read(form);
  const r = fire(d);
  out(results, 'target', usd0(r.target)); out(results, 'progress', pct(r.progressPct / 100));
  out(results, 'years', r.years === null ? 'More than 100 years' : r.years === 0 ? 'You are there' : `${r.years.toFixed(1)} years`);
  out(results, 'lean', usd0(fire({ ...d, expenses: d.expenses * 0.7 }).target));
  out(results, 'fat', usd0(fire({ ...d, expenses: d.expenses * 1.5 }).target));
}

// ---------- Canada, Australia and UK tools ----------
const money2 = (sym, loc) => (n) => (n < 0 ? '-' : '') + sym + Math.abs(n).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = (sym, loc) => (n) => sym + Math.round(n).toLocaleString(loc);
const cad = money2('$', 'en-CA'), cad0 = money0('$', 'en-CA'), aud2 = money2('$', 'en-AU'), aud00 = money0('$', 'en-AU'), gbp2x = money2('£', 'en-GB'), gbp0x = money0('£', 'en-GB');
function setWarn(results, text) { const w = results.querySelector('[data-out="warn"]'); if (!w) return; w.hidden = !text; w.textContent = text || ''; }
function caSalesCalc(form, results) {
  const d = read(form);
  const r = caSalesTax(d);
  out(results, 'grossLabel', d.mode === 'add' ? 'Total with tax' : 'Price before tax');
  out(results, 'headline', cad(d.mode === 'add' ? r.gross : r.net));
  out(results, 'rate', `${r.rate}%`);
  out(results, 'net', cad(r.net)); out(results, 'tax', cad(r.tax)); out(results, 'gross', cad(r.gross));
  out(results, 'gstLabel', r.hst ? `HST (${r.rate}%)` : 'GST (5%)'); out(results, 'gst', cad(r.gst));
  out(results, 'pstLabel', r.pstName || 'Provincial tax'); out(results, 'pst', r.hst ? 'Included in HST' : cad(r.pst));
}
const vatCalc = (fmt) => (form, results) => {
  const d = read(form);
  const r = addRemoveTax(d.amount, Number(d.rate), d.mode);
  out(results, 'grossLabel', d.mode === 'add' ? 'Total including tax' : 'Amount excluding tax');
  out(results, 'headline', fmt(d.mode === 'add' ? r.gross : r.net));
  out(results, 'net', fmt(r.net)); out(results, 'tax', fmt(r.tax)); out(results, 'gross', fmt(r.gross));
};
const carCalc = (fmt, fmt0) => (form, results) => {
  const d = read(form);
  const taxPct = d.province ? caSalesTaxRate(d.province) : 0;
  const r = carLoan({ ...d, months: Number(d.months), taxPct });
  out(results, 'payment', fmt(r.payment)); out(results, 'loan', fmt0(r.loan));
  out(results, 'tax', fmt(r.tax)); out(results, 'taxRate', `${taxPct}%`); out(results, 'balloon', fmt0(r.balloon));
  out(results, 'totalInterest', fmt(r.totalInterest)); out(results, 'totalCost', fmt0(r.totalCost));
};
function rrspCalc(form, results) {
  const d = read(form);
  const r = rrsp(d);
  out(results, 'refund', cad0(r.refund)); out(results, 'refundPct', `${r.refundPct.toFixed(0)}%`); out(results, 'marginal', `${r.marginalPct.toFixed(1)}%`);
  out(results, 'limit', cad0(r.limit)); out(results, 'balance', cad0(r.balance)); out(results, 'contributed', cad0(r.contributed));
  setWarn(results, r.over > 0 ? `Your contribution is ${cad0(r.over)} above 18% of this income. Check your unused room from past years on your Notice of Assessment.` : '');
  scheduleRows(results, r.yearly, (y) => [y.year, cad0(y.balance), cad0(y.contributed)]);
}
function tfsaCalc(form, results) {
  const d = read(form);
  const r = tfsa(d);
  out(results, 'room', cad0(r.room)); out(results, 'start', String(r.start)); out(results, 'total', cad0(r.total));
  out(results, 'balance', cad0(r.balance)); out(results, 'contributed', cad0(r.contributed)); out(results, 'growth', cad0(r.growth));
  setWarn(results, r.over > 0 ? `You may have over-contributed by ${cad0(r.over)}. The CRA charges 1% a month on the excess.` : '');
  scheduleRows(results, r.yearly, (y) => [y.year, cad0(y.balance), cad0(y.contributed)]);
}
function superCalc(form, results) {
  const r = superBalance(read(form));
  out(results, 'today', aud00(r.today)); out(results, 'balance', aud00(r.balance));
  out(results, 'concessional', aud00(r.concessional)); out(results, 'drawdown', aud00(r.drawdown)); out(results, 'years', String(r.years));
  setWarn(results, r.overCap > 0 ? `Your before-tax contributions are ${aud00(r.overCap)} over the $32,500 concessional cap. The excess is taxed at your marginal rate.` : '');
  scheduleRows(results, r.yearly, (y) => [y.year, aud00(y.balance), aud00(y.contributed)]);
}
function ukPensionCalc(form, results) {
  const r = ukPension(read(form));
  out(results, 'today', gbp0x(r.today)); out(results, 'balance', gbp0x(r.balance));
  out(results, 'employee', gbp0x(r.employee)); out(results, 'relief', gbp0x(r.relief)); out(results, 'employer', gbp0x(r.employer));
  out(results, 'lumpSum', gbp0x(r.lumpSum)); out(results, 'income', gbp0x(r.income)); out(results, 'state', gbp0x(r.state)); out(results, 'totalIncome', gbp0x(r.income + r.state));
  scheduleRows(results, r.yearly, (y) => [y.year, gbp0x(y.balance), gbp0x(y.contributed)]);
}
function redundancyCalc(form, results) {
  const d = read(form);
  const r = redundancyPay(d);
  out(results, 'pay', gbp2x(r.pay)); out(results, 'weeks', String(r.weeks)); out(results, 'week', gbp2x(r.week)); out(results, 'week2', gbp2x(r.week));
  out(results, 'cap', gbp0x(r.cap)); out(results, 'counted', String(r.counted)); out(results, 'taxFree', gbp2x(Math.min(r.pay, UK_REDUNDANCY.taxFree)));
  setWarn(results, r.eligible ? '' : 'You need at least 2 full years of continuous service to get statutory redundancy pay. Check your contract for any enhanced scheme.');
}

const compoundIntl = (fmt, fmt0) => (form, results) => {
  const d = read(form);
  const c = compound({ ...d, compounding: Number(d.compounding) });
  out(results, 'balance', fmt(c.balance)); out(results, 'contributed', fmt(c.contributed)); out(results, 'contributed2', fmt(c.contributed)); out(results, 'interest', fmt(c.interest));
  scheduleRows(results, c.yearly, (y) => [y.year, fmt0(y.balance), fmt0(y.interest)]);
};
const pct1x = (n) => `${n.toFixed(1)}%`;
function caCgtCalc(form, results) { const r = caCapitalGains(read(form)); out(results, 'tax', cad0(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'taxableGain', cad0(r.taxableGain)); out(results, 'net', cad0(r.net)); }
function auCgtCalc(form, results) { const r = auCapitalGains(read(form)); out(results, 'tax', aud00(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'netGain', aud00(r.netGain)); out(results, 'net', aud00(r.net)); }
function ukCgtCalc(form, results) { const r = ukCapitalGains(read(form)); out(results, 'tax', gbp2x(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'taxable', gbp0x(r.taxable)); out(results, 'atBasic', gbp0x(r.atBasic)); out(results, 'atHigher', gbp0x(r.atHigher)); out(results, 'keep', gbp0x(r.net - r.tax)); }
function ukDivCalc(form, results) { const r = ukDividendTax(read(form)); out(results, 'tax', gbp2x(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'allowance', gbp0x(r.allowance)); out(results, 'pa', gbp0x(r.taxFreeByPa)); out(results, 'basic', gbp0x(r.slice.basic)); out(results, 'higher', gbp0x(r.slice.higher)); out(results, 'additional', gbp0x(r.slice.additional)); out(results, 'net', gbp0x(r.net)); }
function ukSeCalc(form, results) { const r = ukSelfEmployed(read(form)); out(results, 'net', gbp0x(r.net)); out(results, 'monthly', gbp0x(r.monthly)); out(results, 'setAside', pct1x(r.setAside)); out(results, 'profit', gbp0x(r.profit)); out(results, 'tax', gbp2x(r.tax)); out(results, 'class4', gbp2x(r.class4)); out(results, 'class2', gbp2x(r.class2)); out(results, 'total', gbp2x(r.total)); }


// ---------- Ireland and New Zealand ----------
const eur2 = money2('€', 'en-IE'), eur0 = money0('€', 'en-IE'), nzd2 = money2('$', 'en-NZ'), nzd0 = money0('$', 'en-NZ');
function payBar(results, parts, gross) {
  const bar = results.querySelector('[data-out="bar"]');
  if (bar && gross > 0) bar.innerHTML = parts.filter(([, v]) => v > 0).map(([c, v]) => `<span class="${c}" style="width:${(v / gross) * 100}%"></span>`).join('');
}
function payOut(results, d, r, freqs, fmt) {
  const per = r.perCheck, an = r.annual;
  out(results, 'freqLabel', d.frequency === 'annual' ? 'per year' : `per ${({ weekly: 'week', fortnightly: 'fortnight', monthly: 'month' })[d.frequency] || freqs[d.frequency].label.toLowerCase()}`);
  out(results, 'netPer', fmt(per.net)); out(results, 'netAnnual', fmt(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, fmt(per[k])); out(results, 'annual.' + k, fmt(an[k])); }
  for (const el of results.querySelectorAll('[data-row]')) el.hidden = !an[el.dataset.row];
  out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
function iePay(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateIePay({ ...d, year: Number(d.taxYear), overtimeRate: parseFloat(d.overtimeRate) || 1.5 });
  payOut(results, d, r, IE_FREQUENCIES, eur2);
  const an = r.annual;
  payBar(results, [['fed', an.tax], ['st', an.usc], ['ss', an.prsi], ['ret', an.pension], ['net', Math.max(0, an.net)]], an.gross);
}
function nzPay(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateNzPay({ ...d, year: undefined, kiwisaverPct: Number(d.kiwisaverPct), overtimeRate: parseFloat(d.overtimeRate) || 1.5 });
  payOut(results, d, r, NZ_FREQUENCIES, nzd2);
  out(results, 'employerNote', r.employer.gross ? ` · Your employer adds ${nzd0(r.employer.net)} a year to KiwiSaver (after ESCT)` : '');
  const an = r.annual;
  payBar(results, [['fed', an.tax], ['ss', an.acc], ['ret', an.kiwisaver], ['st', an.studentLoan], ['net', Math.max(0, an.net)]], an.gross);
}
function ieMortgageCalc(form, results) {
  const d = read(form);
  const r = ieMortgage({ ...d, years: Number(d.years) });
  out(results, 'payment', eur2(r.payment)); out(results, 'loan', eur0(r.loan)); out(results, 'ltv', pct(r.ltv));
  out(results, 'deposit', eur0(r.deposit)); out(results, 'stampDuty', eur0(r.stampDuty)); out(results, 'cash', eur0(r.cashNeeded));
  out(results, 'totalInterest', eur0(r.totalInterest));
  const warn = [];
  if (r.ltv > 0.9 + 1e-9) warn.push('Central Bank rules usually need a deposit of at least 10%.');
  if (r.maxLoan && r.loan > r.maxLoan) warn.push(`This loan is above the Central Bank limit of ${d.firstTime ? 4 : 3.5}× income (${eur0(r.maxLoan)}). Banks can allow it only as an exception.`);
  else if (r.maxLoan) warn.push(`You can borrow up to about ${eur0(r.maxLoan)} under the Central Bank income limit.`);
  setWarn(results, warn.join(' '));
}
function nzMortgageCalc(form, results) {
  const d = read(form);
  const r = nzMortgage({ ...d, years: Number(d.years) });
  out(results, 'freqLabel', `per ${({ weekly: 'week', fortnightly: 'fortnight', monthly: 'month' })[d.frequency]}`);
  out(results, 'payment', nzd2(r.payment)); out(results, 'loan', nzd0(r.loan)); out(results, 'ltv', pct(r.ltv));
  out(results, 'deposit', nzd0(r.deposit)); out(results, 'monthly', nzd0(r.payment * r.perYear / 12)); out(results, 'totalInterest', nzd0(r.totalInterest));
}
function kiwisaverCalc(form, results) {
  const d = read(form);
  const r = kiwisaver({ ...d, employeePct: Number(d.employeePct), returnPct: Number(d.returnPct) });
  out(results, 'retireAge', String(d.retireAge)); out(results, 'balance', nzd0(r.balance)); out(results, 'today', nzd0(r.today));
  out(results, 'contributed', nzd0(r.contributed)); out(results, 'employer', nzd0(r.employer)); out(results, 'government', nzd0(r.government));
  out(results, 'growth', nzd0(r.growth)); out(results, 'govThisYear', nzd2(r.govThisYear));
  scheduleRows(results, r.yearly, (y) => [y.year, nzd0(y.balance), nzd0(y.contributed)]);
}

// ---------- amortization, affordability, refinance, DTI, card interest, inflation, sales tax ----------
const CUR = { usd: ['$', 'en-US'], cad: ['$', 'en-CA'], aud: ['$', 'en-AU'], gbp: ['£', 'en-GB'], eur: ['€', 'en-IE'], nzd: ['$', 'en-NZ'], inr: ['₹', 'en-IN'], zar: ['R', 'en-GB'], sgd: ['$', 'en-SG'], php: ['₱', 'en-PH'], aed: ['AED ', 'en-US'], hkd: ['HK$', 'en-HK'] };
const fmtFor = (cur) => { const [s, l] = CUR[cur] || CUR.usd; return [money2(s, l), money0(s, l)]; };
function amortCalc(form, results) {
  const d = read(form); const [f2, f0] = fmtFor(d.cur);
  const a = amortization(d);
  const b = d.extraMonthly ? amortization({ ...d, extraMonthly: 0 }) : a;
  out(results, 'payment', f2(a.payment)); out(results, 'payoff', months(a.months));
  out(results, 'totalInterest', f2(a.totalInterest)); out(results, 'totalPaid', f2(a.totalPaid));
  out(results, 'saved', f2(b.totalInterest - a.totalInterest));
  results.querySelector('[data-out-html="schedule"]').innerHTML = a.yearly.map((y) => `<tr><td>${y.year}</td><td>${f0(y.principal)}</td><td>${f0(y.interest)}</td><td>${f0(y.balance)}</td></tr>`).join('');
  const mt = results.querySelector('[data-out-html="monthly"]');
  const fill = () => { mt.innerHTML = a.monthly.map((m) => `<tr><td>${m.month}</td><td>${f2(m.payment)}</td><td>${f2(m.principal)}</td><td>${f2(m.interest)}</td><td>${f2(m.balance)}</td></tr>`).join(''); };
  const det = mt.closest('details');
  if (det.open) fill(); else { mt.innerHTML = ''; det.ontoggle = () => { if (det.open) fill(); }; }
}
function affordCalc(form, results) {
  const d = read(form); const [f2, f0] = fmtFor(d.cur);
  const r = affordFor(d.country, d);
  out(results, 'price', f0(r.price)); out(results, 'loan', f0(r.loan)); out(results, 'payment', f0(r.payment));
  for (const k of ['budget', 'frontLimit', 'backLimit', 'extras', 'testPayment', 'premium']) out(results, k, f2(Math.max(0, r[k] || 0)));
  if (r.testRate) out(results, 'testRate', `${r.testRate.toFixed(2)}%`);
  setWarn(results, r.price <= d.down ? 'Your other debts use up the payment lenders allow, so the loan would be zero. Pay down debts or raise income to qualify.' : '');
}
function affordMultipleCalc(form, results) {
  const d = read(form); const [f2, f0] = fmtFor(d.cur);
  const r = affordMultiple({ ...d, multiple: Number(d.multiple) });
  out(results, 'price', f0(r.price)); out(results, 'loan', f0(r.loan)); out(results, 'payment', f0(r.payment));
  out(results, 'payment2', f2(r.payment)); out(results, 'stressPayment', f2(r.stressPayment));
  out(results, 'depositPct', r.price > 0 ? `${(d.deposit / r.price * 100).toFixed(1)}%` : '0%');
}
function refinanceCalc(form, results) {
  const d = read(form); const [f2] = fmtFor(d.cur);
  const r = refinance({ ...d, newYears: Number(d.newYears) });
  out(results, 'monthlySavings', f2(r.monthlySavings));
  out(results, 'breakEven', r.breakEven === null ? 'never (the payment does not go down)' : r.breakEven === 0 ? 'right away' : months(r.breakEven));
  for (const k of ['oldPayment', 'newPayment', 'oldInterest', 'newInterest', 'lifetimeSavings']) out(results, k, f2(r[k]));
  setWarn(results, r.lifetimeSavings < 0 && r.monthlySavings > 0 ? 'The payment drops, but you pay more interest in total because the new loan runs longer.' : '');
}
function extraCalc(form, results) {
  const d = read(form); const [f2] = fmtFor(d.cur);
  const r = extraPayment(d);
  out(results, 'interestSaved', f2(r.interestSaved)); out(results, 'timeSaved', r.monthsSaved ? months(r.monthsSaved) : '0 months');
  out(results, 'payment', f2(r.payment)); out(results, 'basePayoff', months(r.baseMonths)); out(results, 'payoff', months(r.months));
  out(results, 'baseInterest', f2(r.baseInterest)); out(results, 'interest', f2(r.interest));
}
const DTI_TEXT = { good: 'Good: 36% or less is what most lenders like to see.', ok: 'OK: most lenders accept up to 43% for a mortgage.', high: 'High: only some loan programs accept up to 50%.', 'very-high': 'Very high: above 50% most lenders will say no.' };
function dtiCalc(form, results) {
  const d = read(form); const [f2] = fmtFor(d.cur);
  const r = dti(d);
  out(results, 'back', `${r.back.toFixed(1)}%`); out(results, 'front', `${r.front.toFixed(1)}%`); out(results, 'verdict', DTI_TEXT[r.rating]);
  for (const k of ['gross', 'total']) out(results, k, f2(r[k]));
  out(results, 'room36', r.room36 >= 0 ? f2(r.room36) : `over by ${f2(-r.room36)}`); out(results, 'room43', r.room43 >= 0 ? f2(r.room43) : `over by ${f2(-r.room43)}`);
}
function cardInterestCalc(form, results) {
  const d = read(form); const [f2] = fmtFor(d.cur);
  const r = cardInterest(d);
  out(results, 'thisMonth', f2(r.thisMonth)); out(results, 'daily', `${r.daily.toFixed(4)}%`); out(results, 'perYear', f2(r.perYear)); out(results, 'firstPayment', f2(r.firstPayment));
  out(results, 'time', r.never ? 'Never' : months(r.months)); out(results, 'totalInterest', r.never ? '-' : f2(r.totalInterest));
  setWarn(results, r.never ? 'This payment does not cover the monthly interest, so the balance never goes down.' : '');
}
function inflationCalc(form, results) {
  const d = read(form); const [f2] = fmtFor(d.cur);
  const r = inflation({ amount: d.amount, from: Number(d.from), to: Number(d.to), country: d.country });
  if (!r) return;
  out(results, 'value', f2(r.value)); out(results, 'change', `${r.change > 0 ? '+' : ''}${r.change.toFixed(1)}%`);
  out(results, 'yearly', `${r.yearly.toFixed(2)}%`); out(results, 'years', String(r.years));
  out(results, 'sentence', `${f2(d.amount)} in ${d.from} buys the same as ${f2(r.value)} in ${d.to}`);
}
function salesTaxCalc(form, results) {
  const sel = form.querySelector('select[name="state"]');
  if (sel && form.dataset.lastState !== sel.value) {
    if (form.dataset.lastState !== undefined && sel.value) { const t = SALES_TAX[sel.value]; form.querySelector('input[name="ratePct"]').value = +(t[0] + t[1]).toFixed(3); }
    form.dataset.lastState = sel.value;
  }
  const d = read(form);
  const r = salesTax(d);
  out(results, 'tax', usd(r.tax)); out(results, 'tax2', usd(r.tax)); out(results, 'gross', usd(r.gross)); out(results, 'gross2', usd(r.gross)); out(results, 'net', usd(r.net));
}

// ---------- seller fees, YouTube, raise, freelance, break-even, NPV/IRR ----------
function paypalCalc(form, results) {
  const d = read(form);
  const r = paypalFee(d);
  out(results, 'fee', usd(r.fee)); out(results, 'fee2', usd(r.fee)); out(results, 'charge', usd(r.charge)); out(results, 'net', usd(r.net));
  out(results, 'rate', `${r.ratePct.toFixed(2)}%${r.fixed ? ` + ${usd(r.fixed)}` : ''}`);
  out(results, 'sentence', d.mode === 'ask' ? `Ask for ${usd(r.charge)} to receive ${usd(r.net)}` : `You receive ${usd(r.net)}`);
}
function sellerOut(results, r, keys) {
  out(results, 'profit', usd(r.profit)); out(results, 'fees', usd(r.fees)); out(results, 'fees2', usd(r.fees));
  out(results, 'feePct', `${r.feePct.toFixed(1)}%`); out(results, 'margin', `${r.margin.toFixed(1)}%`);
  for (const k of keys) out(results, k, usd(r[k]));
}
function ebayCalc(form, results) { sellerOut(results, ebayFee(read(form)), ['fvf', 'orderFee', 'intl', 'promoted']); }
function etsyCalc(form, results) { sellerOut(results, etsyFee(read(form)), ['listing', 'transaction', 'processing', 'ads']); }
function youtubeCalc(form, results) {
  const r = youtube(read(form));
  out(results, 'day', usd(r.day)); out(results, 'month', usd0(r.month)); out(results, 'month2', usd(r.month)); out(results, 'year', usd0(r.year)); out(results, 'year2', usd(r.year));
}
function raiseCalc(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = raise({ ...d, periods: Number(d.periods) });
  out(results, 'newSalary', usd(r.newSalary)); out(results, 'increase', usd(r.increase)); out(results, 'pct', `${r.pct.toFixed(2)}%`);
  for (const k of ['perMonth', 'perCheck', 'perHour', 'newHourly']) out(results, k, usd(r[k]));
  setWarn(results, d.mode === 'percent' && d.raisePct > 0 && d.raisePct < 3 ? 'Prices have been rising about 3% a year, so a raise below that is a pay cut in real terms.' : '');
}
function freelanceCalc(form, results) {
  const r = freelanceRate(read(form));
  out(results, 'hourly', usd(r.hourly)); out(results, 'hours', r.hours.toLocaleString('en-US'));
  for (const k of ['day', 'revenue', 'week', 'month']) out(results, k, usd0(r[k]));
}
function breakEvenCalc(form, results) {
  const r = breakEven(read(form));
  setWarn(results, r.never ? 'The price does not cover the variable cost per unit, so you never break even. Raise the price or cut costs.' : '');
  out(results, 'units', r.never ? 'Never' : r.units.toLocaleString('en-US')); out(results, 'revenue', r.never ? '-' : usd0(r.revenue));
  out(results, 'margin', usd(r.margin)); out(results, 'marginPct', `${r.marginPct.toFixed(1)}%`); out(results, 'targetUnits', r.never ? '-' : r.targetUnits.toLocaleString('en-US'));
}
function cashFlowCalc(form, results) {
  const d = read(form);
  const r = cashFlowAnalysis(d);
  out(results, 'npv', usd(r.npv)); out(results, 'irr', r.irr === null ? 'n/a' : `${r.irr.toFixed(2)}%`);
  out(results, 'payback', r.payback === null ? 'Not within these years' : `${r.payback.toFixed(1)} years`); out(results, 'total', usd(r.total));
  out(results, 'verdict', r.npv >= 0 ? `Positive NPV: the project beats a ${d.ratePct}% return` : `Negative NPV: the project earns less than ${d.ratePct}%`);
}

// ---------- budget, retirement, currency ----------
const yrsMo = (m) => months(m);
function budgetCalc(form, results) {
  const d = read(form);
  const parts = String(d.split || '50/30/20').split('/').map(Number);
  const two = parts.length === 2;
  const r = budget({ ...d, needsPct: parts[0], wantsPct: two ? 0 : parts[1], savePct: parts[parts.length - 1] });
  out(results, 'savings', usd0(r.savings)); out(results, 'savings2', usd0(r.savings)); out(results, 'yearSavings', usd0(r.yearSavings));
  out(results, 'needsT', two ? `${usd0(r.needs)} (needs and wants together)` : usd0(r.needs)); out(results, 'wantsT', two ? 'Included above' : usd0(r.wants));
  out(results, 'actual', d.needs || d.wants ? `With your current spending you save ${usd0(r.actualSavings)} a month (${r.actualSavePct.toFixed(0)}% of take-home pay).${r.needsOver > 0 && !two ? ` Needs are ${usd0(r.needsOver)} over the target.` : ''}${r.wantsOver > 0 && !two ? ` Wants are ${usd0(r.wantsOver)} over the target.` : ''}` : '');
}
function challengeCalc(form, results) {
  const d = read(form);
  const r = savingsChallenge({ ...d, weeks: Math.min(104, Math.max(1, Math.round(d.weeks))) });
  out(results, 'total', usd0(r.total)); out(results, 'biggest', usd0(r.biggest)); out(results, 'monthlyAvg', usd0(r.monthlyAvg));
  results.querySelector('[data-out-html="schedule"]').innerHTML = r.rows.map((w) => `<tr><td>${w.week}</td><td>${usd(w.amount)}</td><td>${usd(w.total)}</td></tr>`).join('');
}
function emergencyCalc(form, results) {
  const d = read(form);
  const r = emergencyFund({ ...d, months: Number(d.months) });
  out(results, 'target', usd0(r.target)); out(results, 'gap', usd0(r.gap)); out(results, 'covered', `${r.covered.toFixed(1)} months`);
  out(results, 'time', r.monthsToGoal === 0 ? 'Done: your fund is full' : r.monthsToGoal === Infinity ? 'Set a monthly amount' : yrsMo(r.monthsToGoal));
}
function electricityCalc(form, results) {
  const sel = form.querySelector('select[name="preset"]');
  if (sel && sel.value && form.dataset.lastPreset !== sel.value) form.querySelector('input[name="watts"]').value = sel.value;
  if (sel) form.dataset.lastPreset = sel.value;
  const r = electricity(read(form));
  out(results, 'month', usd(r.month)); out(results, 'year', usd0(r.year)); out(results, 'day', usd(r.day));
  out(results, 'kwhDay', `${r.kwhDay} kWh`); out(results, 'kwhYear', `${r.kwhYear.toLocaleString('en-US')} kWh`);
}
function evCalc(form, results) {
  const r = evVsGas(read(form));
  out(results, 'save', usd0(r.save)); out(results, 'gas', usd0(r.gas)); out(results, 'ev', usd0(r.ev));
  out(results, 'gasPerMile', `${r.gasPerMile.toFixed(1)}¢`); out(results, 'evPerMile', `${r.evPerMile.toFixed(1)}¢`);
  out(results, 'payback', r.payback === null ? 'never at these prices' : r.payback === 0 ? 'no time (no extra price)' : `${r.payback.toFixed(1)} years`);
}
function socsecCalc(form, results) {
  const d = read(form);
  const r = socialSecurity({ ...d, claimAge: Number(d.claimAge) });
  out(results, 'benefit', usd0(r.benefit)); out(results, 'at62', usd0(r.at62)); out(results, 'atFra', usd0(r.atFra)); out(results, 'at70', usd0(r.at70)); out(results, 'aime', usd0(r.aime));
  out(results, 'breakEven', r.breakEven6270 ? `age ${Math.ceil(r.breakEven6270)}` : '-');
}
function rmdCalc(form, results) {
  const d = read(form);
  const r = rmd({ ...d, age: Math.round(d.age) });
  out(results, 'amount', usd0(r.amount)); out(results, 'factor', String(r.factor)); out(results, 'pct', `${r.pct.toFixed(2)}%`);
  results.querySelector('[data-out-html="schedule"]').innerHTML = r.rows.map((y) => `<tr><td>${y.age}</td><td>${usd0(y.balance)}</td><td>${y.factor}</td><td>${usd0(y.rmd)}</td></tr>`).join('');
  setWarn(results, d.age < 73 ? 'RMDs start at age 73 (75 if you were born in 1960 or later). The amounts shown are for when they begin.' : '');
}
function rothCalc(form, results) {
  const d = read(form);
  const r = rothIra(d);
  out(results, 'balance', usd0(r.balance)); out(results, 'contributed', usd0(r.contributed)); out(results, 'growth', usd0(r.growth)); out(results, 'taxable', usd0(r.taxable)); out(results, 'advantage', usd0(r.advantage));
  setWarn(results, d.yearly > 8600 ? 'That is above the yearly IRA contribution limit.' : '');
}
function withdrawalCalc(form, results) {
  const r = withdrawal(read(form));
  out(results, 'lasts', r.months === Infinity ? '60+ years' : months(r.months));
  out(results, 'sub', r.months === Infinity ? 'Returns keep up with your withdrawals' : `You withdraw ${usd0(r.total)} in total`);
  out(results, 'safe30', `${usd0(r.safe30)} a month`); out(results, 'rule4', `${usd0(r.rule4)} a month`);
  results.querySelector('[data-out-html="schedule"]').innerHTML = r.rows.filter((y) => y.year % 5 === 0 || y.year === 1 || y.balance === 0).map((y) => `<tr><td>${y.year}</td><td>${usd0(y.monthly)}</td><td>${usd0(y.balance)}</td></tr>`).join('');
}
let FX = null;
const fxRates = () => (FX ||= JSON.parse(document.getElementById('fx-data').textContent)).rates;
const fmtCur = (n, code) => { const d = Math.abs(n) >= 1 ? 2 : 4; return `${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: d })} ${code}`; };
function fxCalc(form, results) {
  const btn = form.querySelector('[data-swap]');
  if (btn && !btn.dataset.wired) { btn.dataset.wired = '1'; btn.addEventListener('click', () => { const f = form.elements.from, t = form.elements.to; [f.value, t.value] = [t.value, f.value]; fxCalc(form, results); }); }
  const d = read(form);
  const r = fxConvert({ ...d, rates: fxRates() });
  out(results, 'label', `${fmtCur(d.amount, d.from)} =`); out(results, 'value', fmtCur(r.value, d.to));
  out(results, 'rate', `1 ${d.from} = ${r.rate.toPrecision(5)} ${d.to} · 1 ${d.to} = ${r.inverse.toPrecision(5)} ${d.from}`);
}
function pipCalc(form, results) {
  const d = read(form);
  const [base, quote] = d.pair.split('/');
  const r = pipValue({ base, quote, lots: d.lots, pips: d.pips, account: d.account, rates: fxRates() });
  out(results, 'perPip', fmtCur(r.perPip, d.account)); out(results, 'total', fmtCur(r.total, d.account)); out(results, 'pipsLabel', `${d.pips} pips`);
  out(results, 'note', `1 pip = ${r.pipSize} ${quote} on ${r.units.toLocaleString('en-US')} units of ${base}. Current ${d.pair} rate used: ${r.price.toPrecision(5)}.`);
}

function studentCalc(form, results) {
  const d = read(form); const [f2, f0] = fmtFor(d.cur);
  const repayFor = d.country === 'uk' ? (inc) => ukStudentLoan(inc, d.plan === 'postgrad' ? null : d.plan, d.plan === 'postgrad')
    : d.country === 'au' ? (inc) => helpRepayment(inc) : (inc) => nzStudentLoan(inc);
  const r = studentLoanPayoff({ ...d, repayFor, writeOffYears: d.country === 'uk' ? STUDENT_WRITE_OFF[d.plan] : 0 });
  out(results, 'yearly', f0(r.firstYear)); out(results, 'monthly', f2(r.firstYear / 12));
  out(results, 'outcome', r.cleared ? `paid off in ${r.years} years` : r.writtenOff > 0 && d.country === 'uk' ? `${f0(r.writtenOff)} written off after ${r.years} years` : 'not repaid within 60 years');
  out(results, 'totalPaid', f0(r.totalPaid)); out(results, 'writtenOff', f0(r.writtenOff)); out(results, 'years', String(r.years));
  const step = r.rows.length > 20 ? 5 : 1;
  results.querySelector('[data-out-html="schedule"]').innerHTML = r.rows.filter((y) => y.year % step === 0 || y.year === 1 || y.year === r.rows.length).map((y) => `<tr><td>${y.year}</td><td>${f0(y.income)}</td><td>${f0(y.repaid)}</td><td>${f0(y.balance)}</td></tr>`).join('');
}

// ---------- India, South Africa, Singapore ----------
const inr0 = money0('₹', 'en-IN'), zar2 = money2('R', 'en-GB'), zar0 = money0('R', 'en-GB'), sgd2 = money2('$', 'en-SG'), sgd0 = money0('$', 'en-SG');
function perYear(results, r, fmt) {
  for (const k of Object.keys(r.annual)) { out(results, 'per.' + k, fmt(r.perCheck[k])); out(results, 'annual.' + k, fmt(r.annual[k])); }
  for (const el of results.querySelectorAll('[data-row]')) el.hidden = !r.annual[el.dataset.row];
  out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
const inDed = (d) => ({ c80: d.c80, hra: d.hra, homeInterest: d.homeInterest, d80: d.d80, nps: d.nps });
function inPayCalc(form, results) {
  const d = read(form);
  const r = inSalary({ ...d, ...inDed(d) });
  out(results, 'netPer', inr0(r.perCheck.net)); out(results, 'netAnnual', inr0(r.annual.net));
  perYear(results, r, inr0);
  const other = inSalary({ ...d, ...inDed(d), regime: d.regime === 'new' ? 'old' : 'new' });
  const diff = r.annual.net - other.annual.net;
  out(results, 'regimeNote', Math.abs(diff) < 1 ? ' · Both regimes give the same' : ` · The ${diff > 0 ? d.regime : (d.regime === 'new' ? 'old' : 'new')} regime is better by ${inr0(Math.abs(diff))} a year`);
  payBar(results, [['fed', r.annual.tax], ['ret', r.annual.pf], ['st', r.annual.professionalTax], ['net', Math.max(0, r.annual.net)]], r.annual.gross);
}
function inTaxCalc(form, results) {
  const d = read(form);
  const c = inCompare({ income: d.income, age: d.age, salaried: d.salaried, ...inDed(d) });
  for (const k of ['new', 'old']) for (const f of ['std', 'deductions', 'taxable', 'base', 'rebate', 'surcharge', 'cess', 'total']) out(results, `${k}.${f}`, inr0(c[k][f]));
  const best = c[c.better];
  out(results, 'betterLabel', `${c.better} regime`); out(results, 'best', inr0(best.total));
  out(results, 'saving', c.saving >= 1 ? `You save ${inr0(c.saving)} compared with the ${c.better === 'new' ? 'old' : 'new'} regime` : 'Both regimes give the same tax');
  out(results, 'monthly', inr0(best.total / 12)); out(results, 'effective', pct(best.effectiveRate));
}
function zaPayCalc(form, results) {
  const d = read(form);
  const r = zaPay(d);
  out(results, 'netPer', zar2(r.perCheck.net)); out(results, 'netAnnual', zar0(r.annual.net));
  perYear(results, r, zar2);
  payBar(results, [['fed', r.annual.tax], ['ss', r.annual.uif], ['ret', r.annual.retirement], ['net', Math.max(0, r.annual.net)]], r.annual.gross);
}
function zaTaxCalc(form, results) {
  const r = zaIncomeTax(read(form));
  for (const k of ['retireDeduction', 'taxable', 'gross', 'rebate', 'medical', 'total']) out(results, k, zar0(r[k]));
  out(results, 'monthly', zar0(r.total / 12)); out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
function sgPayCalc(form, results) {
  const d = read(form);
  const r = sgPay(d);
  out(results, 'monthlyNet', sgd2(r.monthlyAfterCpf)); out(results, 'netAnnual', sgd0(r.annual.net));
  perYear(results, r, sgd2);
  out(results, 'employerNote', r.cpf.employer ? ` · Your employer adds ${sgd0(r.cpf.employer)} a year to your CPF` : '');
  payBar(results, [['ret', r.annual.cpf], ['fed', r.annual.tax], ['net', Math.max(0, r.annual.net)]], r.annual.gross);
}
function sgTaxCalc(form, results) {
  const r = sgIncomeTax(read(form));
  out(results, 'relief', sgd0(r.relief)); out(results, 'chargeable', sgd0(r.chargeable)); out(results, 'total', sgd2(r.total));
  out(results, 'monthly', sgd2(r.total / 12)); out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
function sgCarCalc(form, results) {
  const d = read(form);
  const r = sgCarLoan({ ...d, years: Number(d.years) });
  out(results, 'payment', sgd2(r.payment)); out(results, 'loan', sgd0(r.loan)); out(results, 'eir', `${r.eir.toFixed(2)}%`);
  out(results, 'down', sgd0(d.price - r.loan)); out(results, 'interest', sgd0(r.interest)); out(results, 'total', sgd0(r.total));
}

// ---------- tax refund, capital gains, property tax ----------
function refundCalc(form, results) {
  const d = read(form);
  const r = taxRefund({ ...d, eitcKids: Number(d.eitcKids) });
  const owed = r.refund < 0;
  out(results, 'label', owed ? 'Estimated federal tax owed' : 'Estimated federal refund');
  out(results, 'refund', usd(Math.abs(r.refund))); out(results, 'refund2', usd(Math.abs(r.refund)));
  out(results, 'resultLabel', owed ? 'Amount you owe' : 'Refund');
  out(results, 'sentence', owed ? 'Your withholding and credits are less than your tax.' : 'Your withholding and credits are more than your tax.');
  out(results, 'agi', usd(r.agi)); out(results, 'deduction', '-' + usd(r.deduction)); out(results, 'taxable', usd(r.taxable));
  out(results, 'before', usd(r.before)); out(results, 'ctc', '-' + usd(r.ctc)); out(results, 'tax', usd(r.tax));
  out(results, 'payments', usd(r.payments)); out(results, 'eitc', usd(r.eitc)); out(results, 'actc', usd(r.actc)); out(results, 'other', usd(r.otherCredits));
  out(results, 'marginal', pct(r.marginal));
  setWarn(results, d.status === 'single' && d.eitcKids === '0' && d.wages > 0 && r.eitc > 0 ? 'The earned income credit with no children requires being age 25 to 64.' : '');
}
function capGainsCalc(form, results) {
  const d = read(form);
  const r = capitalGains({ year: d.year, status: d.status, income: d.income, basis: d.basis, sale: d.sale, longTerm: d.term === 'long', state: d.state, homeSale: d.homeSale });
  out(results, 'total', usd(r.total)); out(results, 'total2', usd(r.total));
  out(results, 'gain', usd(r.gain)); out(results, 'gain2', usd(r.gain)); out(results, 'exclusion', '-' + usd(r.exclusion)); out(results, 'taxableGain', usd(r.taxableGain));
  out(results, 'federal', usd(r.federal)); out(results, 'niit', usd(r.niit)); out(results, 'stateTax', usd(r.state)); out(results, 'net', usd(r.net));
  out(results, 'effective', pct(r.effective));
  out(results, 'rate', r.longTerm ? `Long-term: ${usd0(r.zeroPart)} at 0%, ${usd0(r.fifteenPart)} at 15%, ${usd0(r.twentyPart)} at 20%.` : 'Short-term gains are taxed at your ordinary income tax rates.');
  setWarn(results, r.gain < 0 ? `A loss of ${usd0(-r.gain)}: no capital gains tax. You can use it to offset other gains, or deduct up to $3,000 a year against other income.` : '');
}
function propTaxCalc(form, results) {
  const sel = form.querySelector('select[name="state"]');
  if (sel && form.dataset.lastState !== sel.value) {
    if (form.dataset.lastState !== undefined) {
      const t = sel.value ? PROPERTY_TAX[sel.value][0] : US_PROPERTY_TAX;
      form.querySelector('input[name="ratePct"]').value = (t * 100).toFixed(2);
    }
    form.dataset.lastState = sel.value;
  }
  const d = read(form);
  const r = homePropertyTax({ value: d.value, ratePct: d.ratePct, exemption: d.exemption, usRatePct: US_PROPERTY_TAX * 100 });
  out(results, 'year', usd(r.year)); out(results, 'month', usd(r.month)); out(results, 'month2', usd(r.month));
  out(results, 'taxable', usd(r.taxable)); out(results, 'tenYears', usd0(r.tenYears));
  out(results, 'vsUs', r.vsUs >= 0 ? `${usd(r.vsUs)} more per year` : `${usd(-r.vsUs)} less per year`);
}

function nlPayCalc(form, results) {
  const d = read(form);
  const r = nlPay({ gross: d.gross, ruling: d.ruling, young: d.young, pensionPct: d.pensionPct });
  out(results, 'netPer', eur0(r.perCheck.net)); out(results, 'netAnnual', eur0(r.annual.net));
  perYear(results, r, eur0);
  const base = d.ruling !== 'none' ? nlPay({ gross: d.gross, ruling: 'none', pensionPct: d.pensionPct }) : null;
  out(results, 'rulingNote', base ? (r.annual.allowance > 0 ? ` · The ruling adds ${eur0(r.perCheck.net - base.perCheck.net)} a month` : ' · Your salary is below the ruling’s salary norm, so it gives nothing') : '');
  payBar(results, [['fed', r.annual.tax], ['ret', r.annual.pension], ['net', Math.max(0, r.annual.net)]], r.annual.gross);
}
function nlTaxCalc(form, results) {
  const d = read(form);
  const r = nlIncomeTax({ income: d.income, mortgageInterest: d.mortgageInterest });
  for (const k of ['taxable', 'bracketTax', 'ahk', 'ak', 'total']) out(results, k, eur0(r[k]));
  out(results, 'monthly', eur0(r.total / 12)); out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
function nlBox2Calc(form, results) {
  const d = read(form);
  const r = nlBox2({ income: d.income, partner: d.partner });
  out(results, 'low', eur0(r.low)); out(results, 'high', eur0(r.high)); out(results, 'total', eur0(r.total)); out(results, 'effective', pct(r.effectiveRate));
}
function nlBox3Calc(form, results) {
  const d = read(form);
  const r = nlBox3({ savings: d.savings, other: d.other, debts: d.debts, partner: d.partner });
  for (const k of ['base', 'exempt', 'deemed', 'taxableReturn', 'total']) out(results, k, eur0(r[k]));
  out(results, 'effective', pct(r.effectiveRate));
}


// ---------- Quebec in French (/qc/) ----------
function qcPayCalc(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const r = calculateCanadaPaycheck({ ...d, province: 'quebec' });
  const per = r.perCheck, an = r.annual;
  out(results, 'freqLabel', d.frequency === 'annual' ? 'par année' : `par paie (${QC_FREQ[d.frequency]})`);
  out(results, 'netPer', fr2(per.net)); out(results, 'netAnnual', fr2(an.net));
  for (const k of Object.keys(an)) { out(results, 'per.' + k, fr2(per[k])); out(results, 'annual.' + k, fr2(an[k])); }
  for (const k of ['retirement', 'postTax']) results.querySelector(`[data-row="${k}"]`).hidden = !an[k];
  out(results, 'effective', frPct(r.effectiveRate)); out(results, 'marginal', frPct(r.marginalCombined));
  payBar(results, [['fed', an.federal], ['st', an.provincial], ['ss', an.cpp], ['med', an.ei], ['loc', an.qpip], ['ret', an.retirement], ['pt', an.postTax], ['net', Math.max(0, an.net)]], an.gross);
}
function qcTaxCalc(form, results) {
  const d = read(form);
  const r = calculateCanadaPaycheck({ year: d.year, province: 'quebec', frequency: 'annual', mode: 'salary', salary: d.income, pretaxPensionPct: d.pretaxPensionPct });
  const a = r.annual, tax = a.federal + a.provincial, contrib = a.cpp + a.ei + a.qpip;
  out(results, 'total', fr0(tax)); out(results, 'monthly', fr0(tax / 12)); out(results, 'effective', frPct(d.income ? tax / d.income : 0));
  out(results, 'taxable', fr0(r.taxable)); out(results, 'federal', fr0(a.federal)); out(results, 'provincial', fr0(a.provincial));
  out(results, 'contrib', fr0(contrib)); out(results, 'net', fr0(a.net + a.retirement));
  out(results, 'marginal', frPct(r.marginalCombined));
}
function qcMortgageCalc(form, results) {
  const d = read(form);
  const m = canadaMortgage({ ...d, province: 'quebec', years: Number(d.years) });
  out(results, 'freqLabel', QC_PAY_FREQ[d.frequency] ? `(${QC_PAY_FREQ[d.frequency]})` : '');
  out(results, 'payment', fr2(m.payment)); out(results, 'loan', fr0(m.loan)); out(results, 'years', `${d.years} ans`);
  out(results, 'down', fr2(m.down)); out(results, 'premium', `${fr2(m.premium)} (${frPct(m.premiumRate, 2)})`);
  out(results, 'ltt', fr2(m.ltt.total)); out(results, 'premiumTax', fr2(m.premiumTax)); out(results, 'cash', fr2(m.cashToClose));
  out(results, 'monthlyTotal', fr2(m.monthlyTotal));
  results.querySelector('[data-row="premium"]').hidden = !m.premium;
  results.querySelector('[data-row="premiumTax"]').hidden = !m.premiumTax;
  results.querySelector('[data-row="monthlyTotal"]').hidden = !(d.propertyTaxYear || d.condoMonthly);
  out(results, 'totalInterest', Number.isFinite(m.totalInterest) ? fr0(m.totalInterest) : '-');
  const msgs = [];
  if (m.issues.includes('below-minimum')) msgs.push(`La mise de fonds minimale pour ce prix est de ${fr0(m.minDown)}.`);
  if (m.issues.includes('over-cap')) msgs.push('Les propriétés de 1,5 million de dollars ou plus exigent une mise de fonds d’au moins 20 %.');
  if (m.issues.includes('thirty-insured')) msgs.push('Avec moins de 20 % de mise de fonds, l’amortissement de 30 ans est réservé aux premiers acheteurs et aux constructions neuves.');
  setWarn(results, msgs.join(' '));
}
function qcWelcomeCalc(form, results) {
  const d = read(form);
  const t = landTransferTax({ province: 'quebec', price: d.price });
  const b = TRANSFER_TAX.quebec.brackets;
  const part = (lo, hi) => Math.max(0, Math.min(d.price, hi) - lo);
  out(results, 'b1', fr2(part(0, b[0][0]) * b[0][1])); out(results, 'b2', fr2(part(b[0][0], b[1][0]) * b[1][1])); out(results, 'b3', fr2(part(b[1][0], Infinity) * b[2][1]));
  out(results, 'total', fr2(t.total)); out(results, 'effective', frPct(d.price ? t.total / d.price : 0, 2));
}
function qcCarCalc(form, results) {
  const d = read(form);
  const r = carLoan({ ...d, months: Number(d.months), taxPct: 14.975 });
  out(results, 'payment', fr2(r.payment)); out(results, 'loan', fr0(r.loan)); out(results, 'tax', fr2(r.tax));
  out(results, 'totalInterest', fr2(r.totalInterest)); out(results, 'totalCost', fr0(r.totalCost));
}
function qcCompoundCalc(form, results) {
  const d = read(form);
  const c = compound({ ...d, compounding: Number(d.compounding) });
  out(results, 'balance', fr2(c.balance)); out(results, 'contributed', fr2(c.contributed)); out(results, 'contributed2', fr2(c.contributed)); out(results, 'interest', fr2(c.interest));
  scheduleRows(results, c.yearly, (y) => [y.year, fr0(y.balance), fr0(y.interest)]);
}
function qcSalesCalc(form, results) {
  const d = read(form);
  const r = addRemoveTax(d.amount, 14.975, d.mode);
  out(results, 'grossLabel', d.mode === 'add' ? 'Total avec taxes' : 'Prix avant taxes');
  out(results, 'headline', fr2(d.mode === 'add' ? r.gross : r.net));
  out(results, 'net', fr2(r.net)); out(results, 'gst', fr2(r.net * 0.05)); out(results, 'qst', fr2(r.net * 0.09975)); out(results, 'tax', fr2(r.tax)); out(results, 'gross', fr2(r.gross));
}


// ---------- gap-filling calculators: income tax (CA/UK/AU), FHSA, RESP, EI, IHT, holiday, pro rata, maternity, salary sacrifice, novated lease, estate tax ----------
const caIncomeTaxCalc = (form, results) => {
  const r = caIncomeTaxSummary(read(form));
  out(results, 'tax', cad0(r.tax)); out(results, 'avg', pct1x(r.avgPct)); out(results, 'marginal', pct1x(r.marginalPct));
  out(results, 'federal', cad0(r.federal)); out(results, 'provincial', cad0(r.provincial)); out(results, 'payroll', cad0(r.payroll)); out(results, 'net', cad0(r.net)); out(results, 'monthly', cad0(r.monthly));
};
const fhsaCalc = (form, results) => {
  const d = read(form);
  const r = fhsa(d);
  out(results, 'balance', cad0(r.balance)); out(results, 'years', String(r.years)); out(results, 'contributed', cad0(r.contributed)); out(results, 'growth', cad0(r.growth));
  out(results, 'refund', cad0(r.refund)); out(results, 'marginal', pct1x(r.marginalPct)); out(results, 'totalRefund', cad0(r.totalRefund));
  scheduleRows(results, r.yearly, (y) => [y.year, cad0(y.balance), cad0(y.contributed)]);
  setWarn(results, r.overLimit ? 'The yearly limit is $8,000. The calculator uses $8,000.' : (d.years > 15 ? 'An FHSA can stay open for 15 years.' : ''));
};
const respCalc = (form, results) => {
  const r = resp(read(form));
  out(results, 'balance', cad0(r.balance)); out(results, 'grants', cad0(r.grants)); out(results, 'contributed', cad0(r.contributed)); out(results, 'growth', cad0(r.growth));
  scheduleRows(results, r.rows, (y) => [y.age, cad0(y.contribution), cad0(y.grant), cad0(y.balance)]);
  setWarn(results, r.over ? 'You reached the $50,000 lifetime contribution limit per child.' : '');
};
const eiCalc = (form, results) => {
  const r = eiBenefit(read(form));
  out(results, 'weekly', cad(r.weekly)); out(results, 'weeks', String(r.weeks)); out(results, 'total', cad0(r.total)); out(results, 'monthly', cad0(r.monthly)); out(results, 'replace', pct1x(r.replace));
  setWarn(results, !r.eligible ? 'With these hours and this regional rate you may not qualify. Check the hours Service Canada requires for your region.' : (r.capped ? `Your earnings are above the insurable maximum of ${cad0(EI.maxInsurable)} a year, so the benefit is capped.` : ''));
};
const ukIncomeTaxCalc = (form, results) => {
  const r = ukIncomeTaxSummary(read(form));
  out(results, 'tax', gbp2x(r.tax)); out(results, 'avg', pct1x(r.avgPct)); out(results, 'marginal', pct1x(r.marginalPct)); out(results, 'ni', gbp2x(r.ni)); out(results, 'net', gbp2x(r.net)); out(results, 'monthly', gbp2x(r.net / 12));
};
const ukIhtCalc = (form, results) => {
  const d = read(form);
  const r = ukInheritanceTax(d);
  out(results, 'tax', gbp0x(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'rate', (r.rate * 100).toFixed(0) + '%');
  out(results, 'nrb', gbp0x(r.nrb)); out(results, 'rnrb', gbp0x(r.rnrb)); out(results, 'threshold', gbp0x(r.threshold)); out(results, 'taxable', gbp0x(r.taxable)); out(results, 'inherit', gbp0x(r.inherit));
  setWarn(results, d.spouse + d.charity > d.estate ? 'Gifts to a spouse and charity are more than the estate value.' : (r.rnrbLost > 0 ? `The estate is over £2 million, so the residence nil-rate band is reduced by ${gbp0x(r.rnrbLost)}.` : ''));
};
const ukHolidayCalc = (form, results) => {
  const d = read(form);
  const r = ukHolidayPay(d);
  const part = d.mode === 'part-year';
  out(results, 'pay', gbp2x(r.pay)); out(results, 'hours', String(r.hours));
  out(results, 'days', String(part ? r.accrued : r.days)); out(results, 'dayPay', gbp2x(r.dayPay || 0));
  out(results, 'entitlement', d.mode === 'irregular' ? `${r.hours} hours (12.07% of hours worked)` : part ? `${r.accrued} days accrued, ${r.left} left` : `${r.days} days (5.6 weeks)`);
  setWarn(results, part && r.left < 0 ? 'You have taken more than you have accrued so far.' : '');
};
const proRataCalc = (form, results) => {
  const r = proRataSalary(read(form));
  out(results, 'salary', gbp0x(r.salary)); out(results, 'monthly', gbp0x(r.monthly)); out(results, 'factor', pct1x(r.factor * 100)); out(results, 'weekly', gbp2x(r.weekly)); out(results, 'hourly', gbp2x(r.hourly));
  out(results, 'takeHome', gbp0x(r.takeHome)); out(results, 'takeHomeMonthly', gbp0x(r.takeHomeMonthly));
};
const maternityCalc = (form, results) => {
  const d = read(form);
  const r = maternityPay(d);
  out(results, 'total', gbp0x(r.total)); out(results, 'avgWeek', gbp2x(r.avgWeek)); out(results, 'first', gbp2x(r.first)); out(results, 'later', gbp2x(r.later));
  out(results, 'firstTotal', gbp0x(r.firstTotal)); out(results, 'laterTotal', gbp0x(r.laterTotal)); out(results, 'normal', gbp0x(r.normal)); out(results, 'gap', gbp0x(r.gap));
  setWarn(results, !r.eligible ? `You earn less than the lower earnings limit of ${gbp0x(UK_SMP.lel)} a week, so you may not get SMP. You may get Maternity Allowance instead.` : '');
};
const auIncomeTaxCalc = (form, results) => {
  const r = auIncomeTaxSummary(read(form));
  out(results, 'total', aud00(r.total)); out(results, 'avg', pct1x(r.avgPct)); out(results, 'marginal', pct1x(r.marginalPct));
  out(results, 'tax', aud00(r.tax)); out(results, 'medicare', aud00(r.medicare)); out(results, 'lito', aud00(r.lito)); out(results, 'net', aud00(r.net)); out(results, 'monthly', aud00(r.monthly));
};
const auSacrificeCalc = (form, results) => {
  const r = salarySacrifice(read(form));
  out(results, 'netSuper', aud00(r.netSuper)); out(results, 'takeHomeDrop', aud00(r.takeHomeDrop)); out(results, 'taxSaved', aud00(r.taxSaved)); out(results, 'contribTax', aud00(r.contribTax));
  out(results, 'sg', aud00(r.sg)); out(results, 'room', aud00(r.room)); out(results, 'benefit', aud00(r.benefit));
  setWarn(results, r.over > 0 ? `${aud00(r.over)} is over your concessional cap. The calculator only counts what fits under the cap.` : (r.div293 ? 'Your income plus super is over $250,000, so Division 293 adds 15% tax to the contribution.' : ''));
};
const auNovatedCalc = (form, results) => {
  const d = read(form);
  const r = novatedLease({ ...d, years: Number(d.years) });
  out(results, 'taxSaved', aud00(r.taxSaved)); out(results, 'totalSaved', aud00(r.totalSaved)); out(results, 'preTax', aud00(r.preTax)); out(results, 'payment', aud00(r.payment));
  out(results, 'annual', aud00(r.annual)); out(results, 'ecm', aud00(r.ecm)); out(results, 'netCost', aud00(r.netCost)); out(results, 'perFortnight', aud00(r.perFortnight)); out(results, 'residual', aud00(r.residual));
  setWarn(results, d.type === 'ev' && d.price > 91661 ? 'This price is over the luxury car tax threshold ($91,661), so the electric car FBT exemption does not apply.' : '');
};
const usEstateCalc = (form, results) => {
  const d = read(form);
  const r = usEstateTax({ ...d, year: Number(d.year) });
  out(results, 'tax', usd0(r.tax)); out(results, 'effective', pct1x(r.effectivePct)); out(results, 'exemption', usd0(r.exemption)); out(results, 'shield', usd0(r.shield)); out(results, 'taxableEstate', usd0(r.taxableEstate)); out(results, 'over', usd0(r.over)); out(results, 'heirs', usd0(r.heirs));
};

// ---------- Australia and New Zealand: tax return, MLS, sole trader, negative gearing, offset, personal loan, redundancy, rental yield, NZ tax pages ----------
const yes = (v) => v === 'yes';
const signed = (fmt) => (n) => (n < 0 ? '-' : '') + fmt(Math.abs(n));
const auReturnCalc = (form, results) => {
  const d = read(form);
  const r = auTaxReturn({ ...d, privateCover: yes(d.privateCover), help: yes(d.help) });
  out(results, 'label', r.owe ? 'Estimated tax to pay' : 'Estimated refund'); out(results, 'refund', aud00(Math.abs(r.refund)));
  out(results, 'payable', aud00(r.payable)); out(results, 'taxable', aud00(r.taxable)); out(results, 'tax', aud00(r.tax)); out(results, 'lito', aud00(r.lito));
  out(results, 'medicare', aud00(r.medicare)); out(results, 'mls', aud00(r.mls)); out(results, 'help', aud00(r.help)); out(results, 'deductionSaving', aud00(r.deductionSaving));
  setWarn(results, r.mls > 0 ? 'Without private hospital cover you pay the Medicare levy surcharge at this income.' : '');
};
const auMlsCalc = (form, results) => {
  const d = read(form);
  const r = medicareSurcharge({ ...d, family: d.family === 'family' });
  out(results, 'total', aud00(r.total)); out(results, 'rate', `${(r.rate * 100).toFixed(2)}%`); out(results, 'tierLabel', r.tier ? `tier ${r.tier}` : 'base tier, no surcharge');
  out(results, 'surcharge', aud00(r.surcharge)); out(results, 'partner', aud00(r.partner)); out(results, 'threshold', aud00(r.thresholds[0])); out(results, 'saving', aud00(Math.max(0, r.saving)));
  setWarn(results, r.tier === 0 ? `You are under the threshold by ${aud00(r.headroom)}. No surcharge.` : r.cheaper ? 'A basic hospital policy costs less than the surcharge.' : 'The surcharge costs less than the policy price you entered.');
};
const auSoleCalc = (form, results) => {
  const d = read(form);
  const r = soleTraderTax({ ...d, smallBusiness: yes(d.smallBusiness) });
  out(results, 'onBusiness', aud00(r.onBusiness)); out(results, 'setAside', pct1x(r.setAside)); out(results, 'quarterly', aud00(r.quarterly));
  out(results, 'incomeTax', aud00(r.incomeTax)); out(results, 'medicare', aud00(r.medicare)); out(results, 'sbito', aud00(r.sbito)); out(results, 'total', aud00(r.total)); out(results, 'net', aud00(r.net));
};
const auGearingCalc = (form, results) => {
  const r = negativeGearing(read(form));
  const s = signed(aud00);
  out(results, 'taxSaved', s(r.taxSaved)); out(results, 'marginal', pct1x(r.marginalPct)); out(results, 'rent', aud00(r.rent)); out(results, 'cash', s(r.cash)); out(results, 'net', s(r.net)); out(results, 'afterTax', s(r.afterTax)); out(results, 'weekly', s(r.weekly));
  setWarn(results, r.negative ? '' : 'The property makes a profit for tax, so it is positively geared: you pay tax on the profit instead of saving tax.');
};
const yrsMths = (m) => `${Math.floor(m / 12)} years ${m % 12} months`;
const auOffsetCalc = (form, results) => {
  const r = mortgageOffset(read(form));
  out(results, 'saved', aud00(r.saved)); out(results, 'timeSaved', yrsMths(r.monthsSaved)); out(results, 'payment', aud2(r.payment)); out(results, 'interest', aud00(r.interest)); out(results, 'interestWith', aud00(r.interestWith)); out(results, 'firstYear', aud00(r.firstYear));
};
const FREQ_LABEL = { weekly: 'per week', fortnightly: 'per fortnight', monthly: 'per month' };
const auPersonalCalc = (form, results) => {
  const d = read(form);
  const r = personalLoan({ ...d, months: Number(d.months) });
  out(results, 'freqLabel', FREQ_LABEL[d.frequency] || 'per month'); out(results, 'perPeriod', aud2(r.perPeriod)); out(results, 'realRate', pct2(r.realRatePct));
  out(results, 'payment', aud2(r.payment)); out(results, 'totalInterest', aud00(r.totalInterest)); out(results, 'fees', aud00(r.fees)); out(results, 'totalRepaid', aud00(r.totalRepaid));
};
const auRedundancyCalc = (form, results) => {
  const d = read(form);
  const r = auRedundancy({ ...d, age60: yes(d.age60) });
  out(results, 'net', aud00(r.net)); out(results, 'weeks', String(r.weeks)); out(results, 'tax', aud00(r.tax)); out(results, 'nes', aud00(r.nes)); out(results, 'total', aud00(r.total));
  out(results, 'taxFreeLimit', aud00(r.taxFreeLimit)); out(results, 'taxFree', aud00(r.taxFree)); out(results, 'etp', aud00(r.etp));
  setWarn(results, r.weeks === 0 && !d.payout ? 'Under 1 year of service there is no minimum redundancy pay.' : r.belowNes ? 'The amount offered is less than the legal minimum for your years of service.' : '');
};
const yieldCalc = (m2, m0) => (form, results) => {
  const r = rentalYield(read(form));
  out(results, 'netPct', pct2(r.netPct)); out(results, 'grossPct', pct2(r.grossPct)); out(results, 'gross', m0(r.gross)); out(results, 'collected', m0(r.collected)); out(results, 'net', signed(m0)(r.net)); out(results, 'monthly', signed(m0)(r.monthly)); out(results, 'rentFor5', m0(r.rentFor5));
};
const nzTaxCalc = (form, results) => {
  const d = read(form);
  const r = nzIncomeTaxSummary({ ...d, ietcEligible: yes(d.ietcEligible) });
  out(results, 'tax', nzd2(r.tax)); out(results, 'avg', pct1x(r.avgPct)); out(results, 'marginal', pct1x(r.marginalPct)); out(results, 'acc', nzd2(r.acc)); out(results, 'ietc', nzd2(r.ietc)); out(results, 'total', nzd2(r.total)); out(results, 'net', nzd2(r.net)); out(results, 'monthly', nzd2(r.monthly));
  const tb = results.querySelector('[data-out-html="schedule"]');
  if (tb) tb.innerHTML = r.bands.map((b) => `<tr><td>${nzd0(b.from)} – ${b.to === Infinity ? 'over' : nzd0(b.to)}</td><td>${(b.rate * 100).toFixed(1)}%</td><td>${nzd0(b.slice)}</td><td>${nzd2(b.tax)}</td></tr>`).join('');
};
const nzSecondaryCalc = (form, results) => {
  const r = secondaryTax(read(form));
  out(results, 'best', r.best); out(results, 'total', nzd0(r.total)); out(results, 'code', r.code); out(results, 'rateWithAcc', `${r.rateWithAcc.toFixed(2)}%`);
  out(results, 'secondTax', nzd0(r.secondTax)); out(results, 'secondNet', nzd0(r.secondNet)); out(results, 'owed', nzd0(r.owed));
  out(results, 'diffLabel', r.diff >= 0 ? 'Over-deducted (refund after 31 March)' : 'Under-deducted (tax to pay)'); out(results, 'diff', nzd0(Math.abs(r.diff)));
  setWarn(results, r.code !== r.best ? `For your total income the right code is ${r.best}.` : '');
};
const nzRedundancyCalc = (form, results) => {
  const r = nzRedundancy(read(form));
  out(results, 'net', nzd0(r.net)); out(results, 'weeks', String(r.weeks)); out(results, 'rate', `${(r.rate * 100).toFixed(1)}%`); out(results, 'total', nzd0(r.total)); out(results, 'weekly', nzd2(r.weekly)); out(results, 'tax', nzd0(r.tax)); out(results, 'yearEnd', nzd0(r.yearEnd));
};
const nzHolidayCalc = (form, results) => {
  const r = nzHolidayPay(read(form));
  out(results, 'pay', nzd2(r.pay)); out(results, 'weeklyRate', nzd2(r.weeklyRate)); out(results, 'basis', r.usesAwe ? 'average weekly earnings (higher)' : 'ordinary weekly pay (higher)');
  out(results, 'awe', nzd2(r.awe)); out(results, 'daily', nzd2(r.daily || r.weeklyRate / 5)); out(results, 'untaken', nzd2(r.untaken || 0)); out(results, 'accrued', nzd2(r.accrued || 0));
};
const nzRefundCalc = (form, results) => {
  const d = read(form);
  const r2x = nzTaxRefund({ ...d, ietcEligible: yes(d.ietcEligible) });
  out(results, 'label', r2x.owe ? 'Estimated tax to pay' : 'Estimated refund'); out(results, 'refund', nzd0(Math.abs(r2x.refund))); out(results, 'owed', nzd0(r2x.owed)); out(results, 'income', nzd0(r2x.income));
  out(results, 'deducted', nzd0(r2x.deducted)); out(results, 'ietc', nzd0(r2x.ietc)); out(results, 'donation', nzd0(r2x.donation));
};
const nzPieCalc = (form, results) => {
  const r = pieTax(read(form));
  out(results, 'pir', `${(r.pir * 100).toFixed(1)}%`); out(results, 'tax', nzd2(r.tax)); out(results, 'correct', nzd2(r.correct)); out(results, 'marginal', nzd2(r.marginal)); out(results, 'saved', nzd2(Math.max(0, r.saved))); out(results, 'net', nzd2(r.net));
  setWarn(results, r.tooHigh ? `Your fund uses a rate that is too high: you lose ${nzd2(r.extra)} a year that is not refunded.` : r.tooLow ? `Your fund uses a rate that is too low: Inland Revenue will ask for ${nzd2(r.shortfall)} more.` : '');
};

// ---------- Singapore and India: CPF, stamp duty, TDSR, HDB loan, SRS; SIP, lumpsum, PPF, FD, RD, GST, HRA, gratuity, EPF, NPS, SSY ----------
const inr2 = money2('₹', 'en-IN');
const sgCpfCalc = (form, results) => {
  const d = read(form);
  const r = sgCpfContribution({ ...d, year: Number(d.cpfYear) });
  out(results, 'total', sgd0(r.monthly.total)); out(results, 'employee', sgd0(r.monthly.employee)); out(results, 'employer', sgd0(r.monthly.employer));
  out(results, 'rates', `${+r.ratesPct[1].toFixed(1)}% + ${+r.ratesPct[0].toFixed(1)}% = ${+r.ratesPct[2].toFixed(1)}%`);
  out(results, 'takeHome', sgd2(r.monthly.takeHome)); out(results, 'oa', sgd2(r.monthly.oa)); out(results, 'sa', sgd2(r.monthly.sa)); out(results, 'ma', sgd2(r.monthly.ma));
  out(results, 'saLabel', r.retirementAccount ? 'Retirement Account (RA)' : 'Special Account (SA)');
  out(results, 'bonusCpf', sgd0(r.bonusCpf.total)); out(results, 'annualTotal', sgd0(r.annual.total)); out(results, 'annualEmployee', sgd0(r.annual.employee));
  setWarn(results, d.monthly > 0 && d.monthly <= 750 ? 'Lower, graduated rates apply to wages of $750 a month or less; this estimate uses the full rates.' : r.capped ? `Part of your pay is above the CPF ceilings (${sgd0(8000)} a month, ${sgd0(102000)} a year): no CPF is due on that part.` : '');
};
const sgStampCalc = (form, results) => {
  const d = read(form);
  const r = sgStampDuty({ ...d, count: Number(d.count) });
  out(results, 'total', sgd0(r.total)); out(results, 'pct', pct2(r.pctOfPrice)); out(results, 'bsd', sgd0(r.bsd)); out(results, 'absd', sgd0(r.absd)); out(results, 'absdRate', `${r.absdRate * 100}%`);
  setWarn(results, d.buyer === 'citizen' && Number(d.count) === 1 ? 'No ABSD on a citizen’s first home.' : '');
};
const sgTdsrCalc = (form, results) => {
  const r = sgTdsr(read(form));
  out(results, 'maxLoan', sgd0(r.maxLoan)); out(results, 'stress', `${r.stress}%`); out(results, 'limitedBy', r.limitedBy); out(results, 'maxPayment', sgd0(r.maxPayment));
  out(results, 'tdsrRoom', sgd0(r.tdsrRoom)); out(results, 'msrRoom', r.msrRoom === null ? 'Not applicable' : sgd0(r.msrRoom)); out(results, 'actualPayment', sgd0(r.actualPayment)); out(results, 'priceAt75', sgd0(r.priceAt75));
  setWarn(results, r.maxPayment <= 0 ? 'Your other debts already use up the 55% limit.' : '');
};
const sgHdbCalc = (form, results) => {
  const r = sgHdbLoan(read(form));
  out(results, 'payment', sgd2(r.payment)); out(results, 'loan', sgd0(r.loan)); out(results, 'msr', pct1x(r.msrPct)); out(results, 'downpayment', sgd0(r.downpayment));
  out(results, 'totalInterest', sgd0(r.totalInterest)); out(results, 'totalPaid', sgd0(r.totalPaid)); out(results, 'incomeNeeded', sgd0(r.incomeNeeded));
  setWarn(results, r.withinMsr ? '' : `The instalment is over 30% of your income. You need at least ${sgd0(r.incomeNeeded)} a month, a smaller loan or a longer tenure.`);
};
const sgSrsCalc = (form, results) => {
  const r = sgSrs(read(form));
  out(results, 'saving', sgd2(r.saving)); out(results, 'savingPct', pct1x(r.savingPct)); out(results, 'cap', sgd0(r.cap)); out(results, 'taxBefore', sgd2(r.taxBefore)); out(results, 'taxAfter', sgd2(r.taxAfter)); out(results, 'used', sgd0(r.used)); out(results, 'marginal', pct1x(r.marginalPct));
  setWarn(results, r.overCap ? `Only ${sgd0(r.cap)} a year gets tax relief.` : r.reliefCapHit ? 'Your reliefs reach the $80,000 yearly cap, so part of the top-up saves no tax.' : '');
};
const growthCalc = (fn) => (form, results) => {
  const r = fn(read(form));
  out(results, 'value', inr0(r.value)); out(results, 'invested', inr0(r.invested)); out(results, 'returns', inr0(r.returns));
  if (r.multiple !== undefined) out(results, 'multiple', `${r.multiple.toFixed(2)}×`);
  scheduleRows(results, r.yearly, (y) => [y.year, inr0(y.invested), inr0(y.value)]);
};
const inPpfCalc = (form, results) => {
  const d = read(form);
  const r = ppf({ ...d, years: Number(d.years) });
  out(results, 'value', inr0(r.value)); out(results, 'invested', inr0(r.invested)); out(results, 'interest', inr0(r.interest));
  scheduleRows(results, r.yearly, (y) => [y.year, inr0(y.deposit), inr0(y.balance)]);
  setWarn(results, r.overMax ? 'PPF deposits are limited to ₹1,50,000 a financial year; the calculator uses that.' : '');
};
const inFdCalc = (form, results) => {
  const d = read(form);
  const r = fd({ ...d, senior: yes(d.senior) });
  out(results, 'value', inr0(r.value)); out(results, 'interest', inr0(r.interest)); out(results, 'yield', pct2(r.effectiveYield)); out(results, 'perYear', inr0(r.perYear));
  setWarn(results, r.tds ? `Interest is over ${inr0(r.tdsLimit)} a year, so the bank deducts 10% TDS unless you submit Form 15G/15H.` : '');
};
const inRdCalc = (form, results) => { const r = rd(read(form)); out(results, 'value', inr0(r.value)); out(results, 'invested', inr0(r.invested)); out(results, 'interest', inr0(r.interest)); };
const inGstCalc = (form, results) => {
  const d = read(form);
  const r = inGst({ ...d, rate: Number(d.rate) });
  out(results, 'grossLabel', d.mode === 'add' ? 'Total including GST' : 'Price before GST'); out(results, 'headline', inr2(d.mode === 'add' ? r.gross : r.net));
  out(results, 'net', inr2(r.net)); out(results, 'cgst', inr2(r.cgst)); out(results, 'sgst', inr2(r.sgst)); out(results, 'tax', inr2(r.tax)); out(results, 'gross', inr2(r.gross));
};
const inHraCalc = (form, results) => {
  const d = read(form);
  const r = hra({ ...d, metro: yes(d.metro) });
  out(results, 'exempt', inr0(r.annual.exempt)); out(results, 'taxable', inr0(r.annual.taxable)); out(results, 'which', r.which);
  out(results, 'actual', inr0(r.limits.actual)); out(results, 'rentMinus', inr0(r.limits.rentMinus)); out(results, 'pctSalary', inr0(r.limits.pctSalary)); out(results, 'exemptMonthly', inr0(r.monthly.exempt));
};
const inGratuityCalc = (form, results) => {
  const d = read(form);
  const r = gratuity({ ...d, covered: yes(d.covered), fixedTerm: yes(d.fixedTerm) });
  out(results, 'amount', inr0(r.amount)); out(results, 'counted', String(r.counted)); out(results, 'perYear', inr0(r.perYear)); out(results, 'taxFree', inr0(r.taxFree)); out(results, 'taxable', inr0(r.taxable));
  setWarn(results, r.eligible ? '' : yes(d.fixedTerm) ? 'Fixed-term employees need at least 1 year of service.' : 'Gratuity is paid after 5 years of continuous service (earlier only on death or disability).');
};
const inEpfCalc = (form, results) => {
  const r = epf(read(form));
  out(results, 'value', inr0(r.value)); out(results, 'interest', inr0(r.interest)); out(results, 'employee', inr0(r.monthly.employee)); out(results, 'employer', inr0(r.monthly.employer)); out(results, 'eps', inr0(r.monthly.eps));
  out(results, 'employeeTotal', inr0(r.employeeTotal)); out(results, 'employerTotal', inr0(r.employerTotal));
  scheduleRows(results, r.yearly, (y) => [y.year, y.age, inr0(y.balance)]);
};
const inNpsCalc = (form, results) => {
  const r = nps(read(form));
  out(results, 'corpus', inr0(r.corpus)); out(results, 'invested', inr0(r.invested)); out(results, 'returns', inr0(r.returns)); out(results, 'lumpSum', inr0(r.lumpSum)); out(results, 'annuity', inr0(r.annuity)); out(results, 'pension', inr0(r.pension));
  setWarn(results, r.full ? 'The corpus is ₹8 lakh or less, so you can withdraw all of it.' : r.raisedToMin ? 'At least 20% must buy an annuity; the calculator uses 20%.' : '');
};
const inSsyCalc = (form, results) => {
  const r = ssy(read(form));
  out(results, 'value', inr0(r.value)); out(results, 'maturityYear', String(r.maturityYear)); out(results, 'maturityAge', String(r.maturityAge)); out(results, 'invested', inr0(r.invested)); out(results, 'interest', inr0(r.interest));
  scheduleRows(results, r.yearly, (y) => [y.year, inr0(y.deposit), inr0(y.balance)]);
  setWarn(results, !r.eligible ? 'The account must be opened before your daughter turns 10.' : r.overMax ? 'Deposits are limited to ₹1,50,000 a financial year; the calculator uses that.' : '');
};


// ---------- Norway in Norwegian (/no/) ----------
function noPayCalc(form, results) {
  const d = read(form);
  form.querySelectorAll('[data-mode]').forEach((el) => { el.hidden = el.dataset.mode !== d.mode; });
  const income = d.mode === 'hourly' ? d.rate * d.hoursPerWeek * 52 : d.salary;
  const r = norwayTax({ income, year: d.year });
  const vals = { gross: r.gross, ordinary: r.ordinary, bracket: r.bracket, insurance: r.insurance, total: r.total, net: r.net };
  for (const [k, v] of Object.entries(vals)) { out(results, 'm.' + k, nok0(v / 12)); out(results, 'y.' + k, nok0(v)); }
  out(results, 'netMonth', nok0(r.monthlyNet)); out(results, 'netYear', nok0(r.net));
  out(results, 'average', noPct(r.averageRate)); out(results, 'marginal', noPct(norwayMarginal({ income, year: d.year })));
}
function noTaxCalc(form, results) {
  const d = read(form);
  const r = norwayTax({ income: d.income, year: d.year });
  out(results, 'total', nok0(r.total)); out(results, 'total2', nok0(r.total)); out(results, 'monthly', nok0(r.total / 12)); out(results, 'average', noPct(r.averageRate));
  for (const k of ['minDeduction', 'personalAllowance', 'ordinaryIncome', 'ordinary', 'bracket', 'insurance', 'net']) out(results, k, nok0(r[k]));
  out(results, 'marginal', noPct(norwayMarginal({ income: d.income, year: d.year })));
}
function noMortgageCalc(form, results) {
  const d = read(form);
  const loan = Math.max(0, d.price - d.equity);
  const r = norwayLoan({ principal: loan, ratePct: d.ratePct, years: Number(d.years), type: d.type, fee: d.fee });
  out(results, 'payment', nok0(r.payment)); out(results, 'loan', nok0(loan)); out(results, 'loan2', nok0(loan));
  out(results, 'equityShare', `${nok0(d.equity)} (${noPct(d.price ? d.equity / d.price : 0)})`);
  out(results, 'first', nok0(r.payment)); out(results, 'last', nok0(r.lastPayment));
  out(results, 'interest', nok0(r.totalInterest)); out(results, 'fees', nok0(r.totalFees)); out(results, 'total', nok0(r.totalPaid));
  setWarn(results, d.price && d.equity / d.price < 1 - NO_LENDING.maxLtv ? `Egenkapitalen er under 10 %. Du trenger minst ${nok0(d.price * (1 - NO_LENDING.maxLtv))} for denne boligen.` : '');
}
function noAffordCalc(form, results) {
  const d = read(form);
  const r = borrowingCapacity({ income: d.income, debt: d.debt, equity: d.equity, ratePct: d.ratePct });
  out(results, 'loan', nok0(r.loan)); out(results, 'price', nok0(r.price));
  out(results, 'byIncome', nok0(r.byIncome)); out(results, 'byEquity', nok0(r.byEquity)); out(results, 'payment', nok0(r.payment));
  out(results, 'stressRate', noPct(r.stressRate, 1, true)); out(results, 'stressPayment', nok0(r.stressPayment));
  out(results, 'limit', r.limit === 'income' ? 'Inntekten begrenser lånet: samlet gjeld kan ikke være mer enn 5 ganger årsinntekten.' : 'Egenkapitalen begrenser lånet: du må ha minst 10 % av kjøpesummen.');
}
const noTime = (m) => { const y = Math.floor(m / 12), mo = m % 12; return [y ? `${y} år` : '', mo ? `${mo} mnd` : ''].filter(Boolean).join(' ') || '0 mnd'; };
function noLoanCalc(form, results) {
  const d = read(form);
  const r = norwayLoan({ principal: d.principal, ratePct: d.ratePct, years: d.years, type: d.type, extra: d.extra });
  const plain = norwayLoan({ principal: d.principal, ratePct: d.ratePct, years: d.years, type: d.type });
  out(results, 'payment', nok0(r.payment)); out(results, 'interest', nok0(r.totalInterest)); out(results, 'total', nok0(r.totalPaid));
  out(results, 'time', noTime(r.months)); out(results, 'saved', nok0(plain.totalInterest - r.totalInterest));
}
function noCarCalc(form, results) {
  const d = read(form);
  const loan = Math.max(0, d.price - d.equity - d.tradeIn);
  const years = Number(d.years);
  const r = norwayLoan({ principal: loan, ratePct: d.ratePct, years, fee: d.fee });
  out(results, 'payment', nok0(r.payment)); out(results, 'loan', nok0(loan));
  out(results, 'effective', noPct(effectiveRate({ principal: loan, ratePct: d.ratePct, years, setupFee: d.setupFee, monthlyFee: d.fee }), 2));
  out(results, 'interest', nok0(r.totalInterest)); out(results, 'fees', nok0(r.totalFees + d.setupFee)); out(results, 'total', nok0(r.totalPaid + d.setupFee));
  const share = d.price ? (d.equity + d.tradeIn) / d.price : 0;
  setWarn(results, d.price && share < 0.35 ? 'Mange banker krever rundt 35 % egenkapital for billån. Med mindre egenkapital kan renten bli høyere.' : '');
}
function noConsumerCalc(form, results) {
  const d = read(form);
  const years = Number(d.years);
  const r = norwayLoan({ principal: d.principal, ratePct: d.ratePct, years, fee: d.fee });
  out(results, 'payment', nok0(r.payment));
  out(results, 'effective', noPct(effectiveRate({ principal: d.principal, ratePct: d.ratePct, years, setupFee: d.setupFee, monthlyFee: d.fee }), 2));
  out(results, 'interest', nok0(r.totalInterest)); out(results, 'fees', nok0(r.totalFees + d.setupFee));
  out(results, 'cost', nok0(r.totalInterest + r.totalFees + d.setupFee)); out(results, 'total', nok0(r.totalPaid + d.setupFee));
}
function noCompoundCalc(form, results) {
  const d = read(form);
  const c = compound({ ...d, compounding: Number(d.compounding) });
  out(results, 'balance', nok0(c.balance)); out(results, 'contributed', nok0(c.contributed)); out(results, 'contributed2', nok0(c.contributed)); out(results, 'interest', nok0(c.interest));
  scheduleRows(results, c.yearly, (y) => [y.year, nok0(y.balance), nok0(y.interest)]);
}
function noSavingsCalc(form, results) {
  const d = read(form);
  const n = Math.max(1, Math.round(d.years * 12)), i = d.ratePct / 100 / 12;
  const need = Math.max(0, d.goal - d.saved * Math.pow(1 + i, n));
  const monthly = i === 0 ? need / n : (need * i) / (Math.pow(1 + i, n) - 1);
  const contributed = d.saved + monthly * n;
  out(results, 'monthly', nok0(monthly)); out(results, 'goal', nok0(d.goal));
  out(results, 'contributed', nok0(contributed)); out(results, 'interest', nok0(Math.max(d.goal, d.saved * Math.pow(1 + i, n)) - contributed)); out(results, 'balance', nok0(Math.max(d.goal, d.saved * Math.pow(1 + i, n))));
}
function noFundCalc(form, results) {
  const d = read(form);
  const c = compound({ principal: d.principal, monthly: d.monthly, ratePct: d.ratePct - d.feePct, years: d.years, compounding: 12 });
  const free = compound({ principal: d.principal, monthly: d.monthly, ratePct: d.ratePct, years: d.years, compounding: 12 });
  out(results, 'balance', nok0(c.balance)); out(results, 'contributed', nok0(c.contributed)); out(results, 'interest', nok0(c.interest));
  out(results, 'cost', nok0(free.balance - c.balance)); out(results, 'noFee', nok0(free.balance));
  scheduleRows(results, c.yearly, (y) => [y.year, nok0(y.balance), nok0(y.interest)]);
}
function noInflationCalc(form, results) {
  const d = read(form);
  const a = NO_KPI[d.from], b = NO_KPI[d.to];
  const value = (d.amount * b) / a, yrs = Math.abs(d.to - d.from);
  out(results, 'value', nok0(value));
  out(results, 'desc', `${nok0(d.amount)} i ${d.from} tilsvarer ${nok0(value)} i ${d.to}`);
  out(results, 'change', noPct(b / a - 1));
  out(results, 'yearly', yrs ? noPct(Math.pow(Math.max(a, b) / Math.min(a, b), 1 / yrs) - 1) : '-');
  out(results, 'kpi', `${noNum(a, 1)} → ${noNum(b, 1)}`);
}
function noPensionCalc(form, results) {
  const d = read(form);
  const yearsLeft = Math.max(0, Math.round(d.retireAge - d.age));
  const c = compound({ principal: d.saved, monthly: d.monthly, ratePct: d.ratePct, years: yearsLeft, compounding: 12 });
  const n = Math.max(1, Math.round(d.payoutYears * 12)), i = d.ratePct / 100 / 12;
  const payout = i === 0 ? c.balance / n : (c.balance * i) / (1 - Math.pow(1 + i, -n));
  out(results, 'balance', nok0(c.balance)); out(results, 'payout', nok0(payout));
  out(results, 'contributed', nok0(c.contributed)); out(results, 'interest', nok0(c.interest)); out(results, 'yearsLeft', `${yearsLeft} år`);
}
function noPercentCalc(form, results) {
  const d = read(form);
  const v = percent({ mode: d.mode, a: d.a, b: d.b });
  const n = (x) => noNum(x, Number.isInteger(x) ? 0 : 2);
  if (d.mode === 'of') { out(results, 'label', 'Svar'); out(results, 'answer', n(v)); out(results, 'sentence', `${n(d.a)} % av ${n(d.b)} er ${n(v)}`); }
  else if (d.mode === 'share') { out(results, 'label', 'Andel'); out(results, 'answer', noPct(v, 2, true)); out(results, 'sentence', `${n(d.a)} er ${noPct(v, 2, true)} av ${n(d.b)}`); }
  else { out(results, 'label', v >= 0 ? 'Økning' : 'Nedgang'); out(results, 'answer', noPct(v, 2, true)); out(results, 'sentence', `Fra ${n(d.a)} til ${n(d.b)}`); }
}
function noHolidayCalc(form, results) {
  const d = read(form);
  const r = holidayPay({ base: d.base, fiveWeeks: d.rate === '12', over60: d.over60 });
  out(results, 'total', nok0(r.total)); out(results, 'ordinary', nok0(r.ordinary)); out(results, 'extra', nok0(r.extra));
  out(results, 'rate', noPct(r.totalRate, 1));
  results.querySelector('[data-row="extra"]').hidden = !d.over60;
}

// ---------- Philippines and UAE ----------
const php2 = money2('₱', 'en-PH'), php0 = money0('₱', 'en-PH'), aed2 = money2('AED ', 'en-US'), aed0 = money0('AED ', 'en-US');
function phPayCalc(form, results) {
  const d = read(form);
  const r = phPay({ monthly: d.monthly, allowance: d.allowance, thirteenth: d.thirteenth !== 'no', bonus: d.bonus });
  const c = r.contributions;
  out(results, 'monthlyNet', php2(r.monthlyNet)); out(results, 'monthlyNet2', php2(r.monthlyNet)); out(results, 'annualNet', php0(r.annual.net));
  out(results, 'monthly', php2(d.monthly)); out(results, 'sss', php2(c.sss.ee)); out(results, 'philhealth', php2(c.philhealth.ee)); out(results, 'pagibig', php2(c.pagibig.ee));
  out(results, 'tax', php2(r.monthlyTax)); out(results, 'bonusNet', php2(r.bonusNet)); out(results, 'annualTax', php0(r.annual.tax));
  out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate));
}
function phTaxCalc(form, results) {
  const d = read(form); const r = phIncomeTax(d);
  out(results, 'tax', php2(r.tax)); out(results, 'monthly', php2(r.monthly)); out(results, 'effective', pct(r.effectiveRate)); out(results, 'marginal', pct(r.marginalRate)); out(results, 'after', php2(d.taxable - r.tax));
}
const PH_OPT = { eight: '8% flat rate', osd: 'graduated rates with 40% OSD', itemized: 'graduated rates with itemized deductions' };
function phEightCalc(form, results) {
  const d = read(form);
  const r = phSelfEmployed({ sales: d.sales, expenses: d.expenses, mixed: d.mixed === 'yes', compensationTaxable: d.mixed === 'yes' ? d.compensation : 0 });
  out(results, 'bestTax', php2(r.bestTax)); out(results, 'best', PH_OPT[r.best]);
  out(results, 'eight', r.eligible ? php2(r.eight) : 'Not available above ₱3M'); out(results, 'osd', php2(r.osd)); out(results, 'itemized', php2(r.itemized)); out(results, 'comp', php2(r.compensationTax));
  const w = results.querySelector('[data-out="warn"]');
  if (w) { w.hidden = r.eligible; w.textContent = r.eligible ? '' : 'Above ₱3 million of gross receipts you must register for VAT and the 8% option is not available.'; }
}
function ph13Calc(form, results) {
  const r = ph13th(read(form));
  out(results, 'pay', php2(r.pay)); out(results, 'basicEarned', php0(r.basicEarned)); out(results, 'taxable', php2(r.taxable)); out(results, 'exemptLeft', php2(r.exemptLeft));
}
function phContribCalc(form, results) {
  const d = read(form); const c = phContributions(d.monthly); const f = c[d.focus] || c.sss;
  out(results, 'focusEe', php2(f.ee)); out(results, 'focusEr', php2(d.focus === 'sss' ? f.er + f.ec : f.er));
  out(results, 'sss.ee', php2(c.sss.ee)); out(results, 'sss.er', php2(c.sss.er + c.sss.ec)); out(results, 'sss.msc', php0(c.sss.msc));
  out(results, 'philhealth.ee', php2(c.philhealth.ee)); out(results, 'philhealth.er', php2(c.philhealth.er));
  out(results, 'pagibig.ee', php2(c.pagibig.ee)); out(results, 'pagibig.er', php2(c.pagibig.er)); out(results, 'employee', php2(c.employee));
}
function phOvertimeCalc(form, results) {
  const r = phOvertime(read(form));
  out(results, 'total', php2(r.total)); out(results, 'total2', php2(r.total)); out(results, 'hourly', php2(r.hourly)); out(results, 'regular', php2(r.regular)); out(results, 'ot', php2(r.ot)); out(results, 'night', php2(r.night));
}
function phSeparationCalc(form, results) {
  const r = phSeparation(read(form));
  out(results, 'pay', php2(r.pay)); out(results, 'counted', String(r.counted)); out(results, 'perYear', r.perYear === 1 ? 'one month' : 'half a month');
}
function phRetirementCalc(form, results) {
  const d = read(form); const r = phRetirement({ ...d, daysPerMonth: Number(d.daysPerMonth) });
  out(results, 'pay', php2(r.pay)); out(results, 'daily', php2(r.daily)); out(results, 'counted', String(r.counted)); out(results, 'perYear', php2(r.perYear));
  const w = results.querySelector('[data-out="warn"]');
  if (w) { w.hidden = r.eligible; w.textContent = r.eligible ? '' : 'RA 7641 retirement pay needs at least 5 years of service and retirement between 60 and 65 (unless a company plan or CBA says otherwise).'; }
}
const flatOut = (results, r, fmt) => { out(results, 'payment', fmt(r.payment)); out(results, 'loan', fmt(r.loan)); out(results, 'apr', `${r.apr.toFixed(2)}%`); out(results, 'interest', fmt(r.interest)); out(results, 'total', fmt(r.total)); };
function phCarCalc(form, results) {
  const d = read(form); const r = flatLoan({ principal: d.price * (1 - d.downPct / 100), flatPct: d.flatPct, months: Number(d.months) });
  flatOut(results, r, php2); out(results, 'down', php0(d.price * d.downPct / 100));
}
const warnBox = (results, show, text) => { const w = results.querySelector('[data-out="warn"]'); if (w) { w.hidden = !show; w.textContent = show ? text : ''; } };
function aeGratuityCalc(form, results) {
  const r = aeGratuity(read(form));
  out(results, 'gratuity', aed2(r.gratuity)); out(results, 'daily', aed2(r.daily)); out(results, 'first', aed2(r.first)); out(results, 'after', aed2(r.after));
  warnBox(results, !r.eligible || r.capped, !r.eligible ? 'Gratuity is due only after one year of continuous service.' : 'Capped at two years of basic salary.');
}
function aeSalaryCalc(form, results) {
  const d = read(form); const r = aeSalary({ ...d, pensionPct: Number(d.pensionPct) });
  for (const k of ['net', 'gross', 'pension', 'daily', 'hourly', 'gratuityPerYear', 'leavePay']) out(results, k, aed2(r[k]));
  out(results, 'annualNet', aed0(r.annualNet));
}
const costOut = (results, c) => { for (const k of ['transfer', 'admin', 'trustee', 'mortgageReg', 'bank', 'valuation', 'agentFee']) out(results, k, aed0(c[k])); out(results, 'costTotal', aed0(c.total)); out(results, 'transfer2', aed0(c.transfer)); };
function aeMortgageCalc(form, results) {
  const d = read(form); const r = aeMortgage(d);
  out(results, 'payment', aed2(r.payment)); out(results, 'loan', aed0(r.loan)); out(results, 'totalInterest', aed0(r.totalInterest));
  out(results, 'minDown', aed0(r.minDown)); out(results, 'down', aed0(r.down)); out(results, 'cashNeeded', aed0(r.cashNeeded)); out(results, 'incomeNeeded', aed0(r.incomeNeeded));
  costOut(results, r.costs);
  warnBox(results, !r.ltvOk || d.years > 25, !r.ltvOk ? `Central Bank rules need at least ${Math.round((1 - r.maxLtv) * 100)}% down for this purchase (${aed0(r.minDown)}).` : 'UAE mortgages run for at most 25 years; the payment uses 25.');
}
function aeDldCalc(form, results) {
  const d = read(form); costOut(results, aeTransferCosts({ ...d, agent: d.agent !== 'no' }));
}
function aeCarCalc(form, results) {
  const d = read(form); const r = aeCarLoan({ ...d, months: Number(d.months) });
  flatOut(results, r, aed2); out(results, 'down', aed0(r.down));
  warnBox(results, !r.downOk, 'Central Bank rules require a down payment of at least 20% of the price.');
}
function aePersonalCalc(form, results) {
  const d = read(form); const r = aePersonalLoan({ ...d, months: Number(d.months) });
  flatOut(results, r, aed2); out(results, 'dbr', pct(r.dbr)); out(results, 'maxBySalary', aed0(r.maxBySalary)); out(results, 'maxPayment', aed0(r.maxPayment));
  warnBox(results, !r.dbrOk || d.amount > r.maxBySalary, !r.dbrOk ? 'Your loan payments would be above 50% of your salary, the Central Bank limit.' : 'The loan is above 20 times your monthly salary, the Central Bank limit.');
}
function aeCtCalc(form, results) {
  const d = read(form); const r = aeCorporateTax({ ...d, sbr: d.sbr !== 'no' });
  out(results, 'tax', aed0(r.tax)); out(results, 'effective', pct(r.effectiveRate));
  warnBox(results, r.sbrApplied || (d.sbr !== 'no' && !r.sbrEligible), r.sbrApplied ? 'Small business relief applies: you are treated as having no taxable income (you still file a return).' : 'Revenue above AED 3 million: small business relief is not available.');
}
function aeOvertimeCalc(form, results) {
  const r = aeOvertime(read(form));
  for (const k of ['total', 'hourly', 'normal', 'night', 'rest']) out(results, k, aed2(r[k]));
}
function aeLeaveCalc(form, results) {
  const r = aeLeave(read(form));
  out(results, 'leavePay', aed2(r.leavePay)); out(results, 'perDay', aed2(r.perDay)); out(results, 'entitlement', String(r.entitlement)); out(results, 'encash', aed2(r.encash));
}
function aeZakatCalc(form, results) {
  const r = zakat(read(form));
  out(results, 'due', aed2(r.due)); out(results, 'nisab', aed0(r.nisab)); out(results, 'wealth', aed0(r.wealth)); out(results, 'netWealth', aed0(r.net));
  warnBox(results, !r.above, 'Your net wealth is below the nisab, so no zakat is due.');
}

// ---------- Hong Kong ----------
const hkd2 = money2('HK$', 'en-HK'), hkd0 = money0('HK$', 'en-HK');
function hkTaxCalc(form, results) {
  const d = read(form);
  const r = hkSalariesTax({ ...d, year: form.elements.year.value, married: d.married === 'yes', livingWith: !!d.livingWith });
  out(results, 'tax', hkd0(r.tax)); out(results, 'tax2', hkd0(r.tax)); out(results, 'monthly', hkd0(r.monthly)); out(results, 'effective', pct(r.effectiveRate));
  for (const k of ['netIncome', 'allowances', 'chargeable', 'progressive', 'standard', 'reduction']) out(results, k, hkd0(r[k]));
  out(results, 'mpf', hkd0(r.mpfDeduction)); out(results, 'marginal', `${(r.marginal * 100).toFixed(0)}%`);
  out(results, 'method', r.usesStandard ? 'The standard rate is lower, so it applies.' : 'Progressive rates apply (lower than the standard rate).');
}
function hkPayCalc(form, results) {
  const d = read(form);
  const r = hkPay({ ...d, doublePay: Number(d.doublePay), year: form.elements.year.value, married: d.married === 'yes' });
  out(results, 'monthlyNet', hkd0(r.monthlyNet)); out(results, 'monthlyNet2', hkd2(r.monthlyNet)); out(results, 'afterTax', hkd0(r.monthlyAfterTax));
  out(results, 'monthly', hkd2(r.monthly)); out(results, 'mpf', hkd2(r.mpf.ee)); out(results, 'tax', hkd0(r.tax.tax)); out(results, 'taxMonth', hkd0(r.tax.tax / 12));
  out(results, 'net', hkd0(r.net)); out(results, 'effective', pct(r.effectiveRate)); out(results, 'er', hkd0(r.mpf.er));
}
function hkMpfCalc(form, results) {
  const d = read(form); const m = hkMpf(d.monthly);
  const yearsLeft = Math.max(0, Math.round(65 - d.age));
  let bal = d.balance, inc = d.monthly; const i = d.ratePct / 100 / 12;
  for (let y = 0; y < yearsLeft; y++) { const c = hkMpf(inc).total + d.voluntary; for (let k = 0; k < 12; k++) bal = bal * (1 + i) + c; inc *= 1 + d.raisePct / 100; }
  out(results, 'total', hkd0(m.total)); out(results, 'ee', hkd0(m.ee)); out(results, 'er', hkd0(m.er)); out(results, 'ee2', hkd0(m.ee)); out(results, 'er2', hkd0(m.er));
  out(results, 'deduction', hkd0(Math.min(HK.mpf.deductionCap, m.ee * 12))); out(results, 'yearsLeft', String(yearsLeft)); out(results, 'balance65', hkd0(bal));
}
function hkStampCalc(form, results) {
  const s = hkStampDuty(read(form).price);
  out(results, 'duty', hkd0(s.duty)); out(results, 'duty2', hkd0(s.duty)); out(results, 'rate', `${(s.rate * 100).toFixed(2)}%`); out(results, 'price', hkd0(s.price)); out(results, 'total', hkd0(s.price + s.duty));
}
function hkMortgageCalc(form, results) {
  const d = read(form); const r = hkMortgage({ ...d, years: Number(d.years) });
  for (const k of ['payment', 'loan', 'down', 'stamp', 'cash', 'incomeNeeded']) out(results, k, hkd0(r[k]));
  out(results, 'interest', hkd0(r.totalInterest)); out(results, 'dsr', d.income ? pct(r.dsr) : '-');
  setWarn(results, !r.ltvOk ? 'Banks lend up to 70% of value for most homes; a smaller down payment needs mortgage insurance (MIP).' : !r.dsrOk ? 'Your instalment is above 50% of income, the HKMA debt servicing limit.' : '');
}
const hkSevCalc = (type) => (form, results) => {
  const r = hkSeverance({ ...read(form), type });
  out(results, 'pay', hkd0(r.pay)); out(results, 'pay2', hkd0(r.pay)); out(results, 'wage', hkd0(r.wage)); out(results, 'wage2', hkd0(r.wage));
  out(results, 'service', r.service.toFixed(2)); out(results, 'uncapped', hkd0(r.uncapped));
  setWarn(results, !r.eligible ? `You need at least ${r.minYears} years of service.` : r.capped ? 'Capped at HK$390,000.' : '');
};
function hkProfitsCalc(form, results) {
  const d = read(form); const r = hkProfitsTax({ ...d, year: form.elements.year.value, connected: d.connected === 'yes' });
  out(results, 'tax', hkd0(r.tax)); out(results, 'tax2', hkd0(r.tax)); out(results, 'before', hkd0(r.before)); out(results, 'reduction', hkd0(r.reduction)); out(results, 'saving', hkd0(r.saving)); out(results, 'effective', `${(r.effectiveRate * 100).toFixed(2)}%`);
}
function hkPropertyCalc(form, results) {
  const d = read(form); const r = hkPropertyTax({ ...d, year: form.elements.year.value });
  for (const k of ['assessable', 'repairs', 'nav', 'before', 'reduction', 'tax']) out(results, k, hkd0(r[k]));
  out(results, 'tax2', hkd0(r.tax)); out(results, 'effective', pct(r.effectiveRate));
}
function hkLoanCalc(form, results) {
  const d = read(form); const r = hkPersonalLoan({ ...d, months: Number(d.months) });
  out(results, 'payment', hkd2(r.payment)); out(results, 'apr', `${r.apr.toFixed(2)}%`); out(results, 'interest', hkd0(r.interest)); out(results, 'cost', hkd0(r.cost)); out(results, 'total', hkd0(r.total));
}

// ---------- Denmark in Danish (/dk/) ----------
function dkTaxArgs(form) {
  const d = read(form);
  return { gross: d.monthly * 12, year: d.year, kommune: d.kommune, kirke: d.kirke === 'yes', pensionPct: d.pensionPct };
}
function dkPayCalc(form, results) {
  const a = dkTaxArgs(form); const r = dkTax(a);
  out(results, 'netMonth', dkk0(r.monthlyNet)); out(results, 'netYear', dkk0(r.net));
  for (const k of ['gross', 'pension', 'am', 'kommuneskat', 'kirkeskat', 'bundskat', 'mellemskat', 'topskat', 'toptopskat', 'net']) { out(results, 'm.' + k, dkk0(r[k] / 12)); out(results, 'y.' + k, dkk0(r[k])); }
  out(results, 'average', dkPct(r.averageRate)); out(results, 'marginal', dkPct(dkMarginal(a)));
}
function dkTaxCalc(form, results) {
  const a = dkTaxArgs(form); const r = dkTax(a);
  out(results, 'total', dkk0(r.total)); out(results, 'total2', dkk0(r.total)); out(results, 'monthly', dkk0(r.total / 12)); out(results, 'average', dkPct(r.averageRate));
  for (const k of ['am', 'pi', 'bf', 'job', 'taxable', 'personfradrag', 'kommuneskat', 'kirkeskat', 'bundskat', 'mellemskat', 'topskat', 'toptopskat', 'net']) out(results, k, dkk0(r[k]));
  out(results, 'marginal', dkPct(dkMarginal(a)));
}
function dkMortgageCalc(form, results) {
  const d = read(form); const r = dkMortgage({ ...d, years: Number(d.years), bankYears: Number(d.bankYears) });
  out(results, 'monthly', dkk0(r.monthly)); out(results, 'afterTax', dkk0(r.afterTax)); out(results, 'fradrag', dkk0(r.fradragMonth));
  for (const k of ['realkredit', 'bank', 'rkPayment', 'bankPayment', 'interest', 'total']) out(results, k, dkk0(r[k]));
  setWarn(results, r.downOk ? '' : `Udbetalingen skal være mindst 5 % af købsprisen (${dkk0(r.minDown)}).`);
}
const dkLoanOut = (results, r) => {
  out(results, 'payment', dkk0(r.payment)); out(results, 'aop', dkPct(r.aop, 2, true)); out(results, 'loan', dkk0(r.principal));
  for (const k of ['interest', 'fees', 'cost', 'total']) out(results, k, dkk0(r[k]));
};
function dkLoanCalc(form, results) {
  const d = read(form); const r = dkLoan(d); dkLoanOut(results, r);
  setWarn(results, r.aop > 25 ? 'ÅOP er over 25 %, som er loftet for forbrugslån i Danmark.' : '');
}
function dkCarCalc(form, results) {
  const d = read(form); const r = dkLoan({ ...d, principal: Math.max(0, d.price - d.down) }); dkLoanOut(results, r);
  setWarn(results, d.price && d.down < d.price * 0.2 ? 'Ved køb af bil på kredit skal udbetalingen som hovedregel være mindst 20 %.' : '');
}
function dkCompoundCalc(form, results) {
  const c = dkCompound(read(form));
  out(results, 'balance', dkk0(c.balance)); out(results, 'contributed', dkk0(c.contributed)); out(results, 'contributed2', dkk0(c.contributed)); out(results, 'interest', dkk0(c.interest));
  scheduleRows(results, c.yearly, (y) => [y.year, dkk0(y.balance), dkk0(y.interest)]);
}
function dkSavingsCalc(form, results) {
  const d = read(form); const r = dkSavings(d);
  out(results, 'monthly', dkk0(r.monthly)); out(results, 'goal', dkk0(d.goal)); out(results, 'contributed', dkk0(r.contributed)); out(results, 'interest', dkk0(r.interest)); out(results, 'balance', dkk0(r.balance));
}
function dkHolidayCalc(form, results) {
  const r = dkHoliday(read(form));
  out(results, 'pay', dkk0(r.pay)); out(results, 'pay2', dkk0(r.pay)); out(results, 'days', dkNum(r.days, 1)); out(results, 'base', dkk0(r.base)); out(results, 'rate', dkPct(r.rate, 2, true)); out(results, 'perDay', dkk0(r.perDay));
}
function dkVatCalc(form, results) {
  const d = read(form); const r = dkMoms(d);
  out(results, 'label', d.mode === 'add' ? 'Pris inkl. moms' : 'Pris ekskl. moms'); out(results, 'headline', dkk2(d.mode === 'add' ? r.gross : r.net));
  out(results, 'net', dkk2(r.net)); out(results, 'moms', dkk2(r.moms)); out(results, 'gross', dkk2(r.gross));
}
function dkPercentCalc(form, results) {
  const d = read(form); const v = dkPercent(d);
  const n = (x) => dkNum(x, Number.isInteger(x) ? 0 : 2);
  if (d.mode === 'of') { out(results, 'label', 'Svar'); out(results, 'answer', n(v)); out(results, 'sentence', `${n(d.a)} % af ${n(d.b)} er ${n(v)}`); }
  else if (d.mode === 'share') { out(results, 'label', 'Andel'); out(results, 'answer', dkPct(v, 2, true)); out(results, 'sentence', `${n(d.a)} er ${dkPct(v, 2, true)} af ${n(d.b)}`); }
  else { out(results, 'label', v >= 0 ? 'Stigning' : 'Fald'); out(results, 'answer', dkPct(v, 2, true)); out(results, 'sentence', `Fra ${n(d.a)} til ${n(d.b)}`); }
}

// ---------- España (/es/) y México (/mx/), en español ----------
const outAll = (results, r, keys, f) => { for (const k of keys) out(results, k, f(r[k])); };
function esPayCalc(form, results) {
  const d = read(form);
  const r = esNetPay({ gross: d.gross, payments: Number(d.payments), year: Number(d.year), temporary: d.contract === 'temporal', children: d.children, under3: d.under3 });
  outAll(results, r, ['monthly', 'perPayment', 'ssMonth', 'irpfPerPayment', 'net', 'tax'], es2);
  out(results, 'monthly', es0(r.monthly)); out(results, 'extra', r.payments === 14 ? es2(r.extra) : 'Prorrateadas');
  out(results, 'extraText', r.payments === 14 ? `Pagas extra de ${es0(r.extra)} netos` : `${es0(r.net)} netos al año`);
  out(results, 'withholding', esPct(r.withholding, 2)); out(results, 'ss', es0(r.ss.total));
}
function esIrpfCalc(form, results) {
  const d = read(form);
  const r = esIrpf({ gross: d.gross, year: Number(d.year), temporary: d.contract === 'temporal', children: d.children, under3: d.under3, age: d.age });
  outAll(results, r, ['gross', 'netWork', 'expenses', 'reduction', 'base', 'minimum', 'quota', 'smiDeduction'], es2);
  out(results, 'tax', es0(r.tax)); out(results, 'tax2', es2(r.tax)); out(results, 'ss', es2(r.ss.total)); out(results, 'rate', esPct(r.rate, 2));
  out(results, 'marginal', esPct(r.marginal, 0)); out(results, 'monthly', es2(r.tax / 12));
}
function esSelfCalc(form, results) {
  const d = read(form); const r = esSelfEmployed({ ...d, flat: d.flat === 'yes' });
  out(results, 'quota', es2(r.quota)); out(results, 'tramo', String(r.tramo)); out(results, 'yearly', es0(r.yearly));
  outAll(results, r, ['net', 'baseMin', 'baseMax', 'quotaMax'], es2);
}
function esMortgageCalc(form, results) {
  const d = read(form); const r = esMortgage({ ...d, years: Number(d.years) });
  out(results, 'payment', es2(r.payment)); out(results, 'loan', es0(r.loan)); out(results, 'loan2', es0(r.loan));
  outAll(results, r, ['tax', 'costs', 'down', 'interest', 'total'], es0);
  out(results, 'ltv', esPct(r.ltv, 0)); out(results, 'effort', d.income ? esPct(r.effort, 0) : '-');
  setWarn(results, !r.ltvOk ? `Los bancos suelen financiar hasta el 80 %. Necesitarías unos ${es0(r.minSavings)} de ahorros para la entrada y los gastos.` : !r.effortOk ? 'La cuota supera el 35 % de tus ingresos: muchos bancos no la aprobarán.' : '');
}
function esItpCalc(form, results) {
  const r = esItp(read(form));
  out(results, 'tax', es0(r.tax)); out(results, 'tax2', es2(r.tax)); out(results, 'rate', esPct(r.rate, 2, true)); out(results, 'price', es2(r.price)); out(results, 'total', es2(r.total));
}
function esSettlementCalc(form, results) {
  const d = read(form); const r = esSettlement({ ...d, payments: Number(d.payments) });
  out(results, 'total', es0(r.total)); out(results, 'total2', es2(r.total)); outAll(results, r, ['daily', 'salary', 'vacation', 'extras'], es2);
}
function esSeveranceCalc(form, results) {
  const r = esSeverance(read(form));
  out(results, 'pay', es0(r.pay)); out(results, 'pay2', es2(r.pay)); out(results, 'daily', es2(r.daily)); out(results, 'perYear', String(r.perYear));
  out(results, 'days', esNum(r.days, 1)); out(results, 'days2', esNum(r.days, 2));
  setWarn(results, r.capped ? `Se aplica el tope de ${esNum(r.capDays)} días de salario.` : '');
}
function esUnemploymentCalc(form, results) {
  const d = read(form); const r = esUnemployment({ ...d, children: Number(d.children) });
  outAll(results, r, ['first', 'second', 'third', 'min', 'max'], es2); out(results, 'total', es0(r.total));
  out(results, 'duration', r.days ? `${esNum(r.months)} meses` : '0 meses');
  setWarn(results, r.days ? '' : 'Necesitas al menos 12 meses (360 días) cotizados en los últimos 6 años para cobrar el paro.');
}
const vatEsMx = (f, labels) => (form, results) => {
  const d = read(form); const r = esmxVat({ ...d, rate: Number(d.rate) });
  out(results, 'label', d.mode === 'add' ? labels[0] : labels[1]); out(results, 'headline', f(d.mode === 'add' ? r.gross : r.net));
  out(results, 'net', f(r.net)); out(results, 'tax', f(r.tax)); out(results, 'gross', f(r.gross));
};
const loanEsMx = (f, pct) => (form, results) => {
  const d = read(form); const r = esmxLoan({ ...d, vatOnInterest: Number(d.vatOnInterest || 0) });
  out(results, 'payment', f(r.payment)); out(results, 'effective', pct(r.effective, 2, true));
  for (const k of ['interest', 'fee', 'cost', 'total']) out(results, k, f(r[k]));
};
const compoundEsMx = (f) => (form, results) => {
  const c = esmxCompound(read(form));
  out(results, 'balance', f(c.balance)); out(results, 'contributed', f(c.contributed)); out(results, 'contributed2', f(c.contributed)); out(results, 'interest', f(c.interest));
  scheduleRows(results, c.yearly, (y) => [y.year, f(y.balance), f(y.interest)]);
};
const border = (d) => d.border === 'yes';
function mxPayCalc(form, results) {
  const d = read(form); const r = mxNetPay({ monthly: d.monthly, border: border(d) });
  out(results, 'net', mxn2(r.net)); out(results, 'net2', mxn2(r.net)); out(results, 'fortnight', mxn2(r.fortnight)); out(results, 'monthly', mxn2(r.monthly));
  out(results, 'before', mxn2(r.isr.before)); out(results, 'subsidy', mxn2(r.isr.subsidy)); out(results, 'isr', mxn2(r.isr.tax)); out(results, 'imss', mxn2(r.imss.workerTotal));
  out(results, 'rate', mxPct(r.rate)); out(results, 'yearly', mxn0(r.yearly));
}
function mxIsrCalc(form, results) {
  const r = mxIsr(read(form));
  for (const k of ['lower', 'excess', 'marginal', 'fixed', 'before', 'subsidy']) out(results, k, mxn2(r[k]));
  out(results, 'tax', mxn2(r.tax)); out(results, 'tax2', mxn2(r.tax)); out(results, 'rate', mxPct(r.rate, 2, true)); out(results, 'effective', mxPct(r.effective, 2));
  setWarn(results, r.exemptMinimum ? 'Con el salario mínimo no se retiene ISR.' : '');
}
function mxImssCalc(form, results) {
  const d = read(form); const r = mxImss({ monthly: d.monthly, border: border(d) });
  out(results, 'workerTotal', mxn2(r.workerTotal)); out(results, 'workerTotal2', mxn2(r.workerTotal)); out(results, 'employerTotal', mxn2(r.employerTotal)); out(results, 'employerTotal2', mxn2(r.employerTotal));
  out(results, 'daily', mxn2(r.daily)); out(results, 'sbc', mxn2(r.sbc));
  for (const [k, v] of Object.entries(r.worker)) out(results, 'w.' + k, mxn2(r.onMinimum ? 0 : v));
  for (const [k, v] of Object.entries(r.employer)) out(results, 'e.' + k, mxn2(v));
  setWarn(results, r.onMinimum ? 'Con el salario mínimo, el patrón paga también la cuota del trabajador.' : '');
}
function mxAguinaldoCalc(form, results) {
  const r = mxAguinaldo(read(form));
  out(results, 'gross', mxn2(r.gross)); out(results, 'net', mxn2(r.net)); out(results, 'net2', mxn2(r.net));
  for (const k of ['daily', 'exempt', 'taxable', 'isr']) out(results, k, mxn2(r[k]));
}
function mxVacationCalc(form, results) {
  const r = mxVacation(read(form));
  out(results, 'days', `${r.days} días`); out(results, 'premium', mxn2(r.premium)); out(results, 'premium2', mxn2(r.premium));
  for (const k of ['daily', 'pay', 'exempt', 'isr', 'net']) out(results, k, mxn2(r[k]));
}
const mxSepCalc = (fixedType) => (form, results) => {
  const d = read(form);
  const r = mxSeparation({ ...d, type: fixedType || d.type, twentyDays: d.twentyDays === 'yes' });
  for (const k of ['daily', 'integrated', 'salary', 'aguinaldo', 'vacation', 'premium', 'finiquito', 'threeMonths', 'twenty', 'seniority', 'indemnity']) out(results, k, mxn2(r[k]));
  out(results, 'total', mxn0(r.total)); out(results, 'total2', mxn2(r.total)); out(results, 'finiquito2', mxn2(r.finiquito)); out(results, 'vacDays', r.vacDays.toFixed(2));
  setWarn(results, !fixedType && d.type === 'renuncia' && !r.seniorityDue ? 'Al renunciar, la prima de antigüedad solo se paga con 15 años o más.' : '');
};
function mxPtuCalc(form, results) {
  const r = mxPtu(read(form));
  for (const k of ['gross', 'net', 'pool', 'byDays', 'byWages', 'cap', 'exempt', 'isr']) out(results, k, mxn2(r[k]));
  out(results, 'net2', mxn2(r.net));
  setWarn(results, r.capped ? `Tu PTU sería de ${mxn2(r.raw)}, pero se aplica el tope.` : '');
}
function mxMortgageCalc(form, results) {
  const d = read(form); const r = mxMortgage({ ...d, years: Number(d.years) });
  for (const k of ['payment', 'incomeNeeded', 'down', 'loan', 'closing', 'cash', 'interest']) out(results, k, mxn2(r[k]));
  setWarn(results, r.ltvOk ? '' : 'Los bancos suelen pedir al menos 10 % de enganche.');
}

// ---------- Chile (/cl/) y Perú (/pe/), en español ----------
function clPayCalc(form, results) {
  const r = clNetPay(read(form));
  outAll(results, r, ['net', 'monthly', 'pension', 'health', 'afc', 'yearly', 'employer'], clp0);
  out(results, 'net2', clp0(r.net)); out(results, 'tax', clp0(r.tax.tax)); out(results, 'rate', clPct(r.rate));
}
function clTaxCalc(form, results) {
  const r = clNetPay(read(form)); const t = r.tax;
  out(results, 'tax', clp0(t.tax)); out(results, 'tax2', clp0(t.tax)); out(results, 'rate', clPct(t.rate, 1, true)); out(results, 'monthly', clp0(r.monthly));
  out(results, 'contributions', clp0(r.pension + r.health + r.afc)); out(results, 'base', clp0(t.base)); out(results, 'rebate', clp0(t.rebate)); out(results, 'effective', clPct(r.monthly ? t.tax / r.monthly : 0, 2));
}
function clBonusCalc(form, results) {
  const r = clBonus(read(form)); outAll(results, r, ['bonus', 'yearly', 'base', 'quarter', 'cap', 'gross'], clp0);
  setWarn(results, r.capped ? 'El 25 % supera el tope, así que recibes el tope mensual.' : '');
}
function clSettlementCalc(form, results) {
  const r = clSettlement(read(form)); outAll(results, r, ['total', 'severance', 'noticePay', 'holidays', 'salary'], clp0); out(results, 'total2', clp0(r.total));
  setWarn(results, r.capped ? 'Se aplica el tope de 90 UF al sueldo.' : r.topYears ? 'Se aplica el tope de 11 años.' : '');
}
function clOvertimeCalc(form, results) {
  const r = clOvertime(read(form)); outAll(results, r, ['pay', 'extra', 'hour'], clp0); out(results, 'extra2', clp0(r.extra)); out(results, 'factor', esNum(r.factor, 7));
}
function clLoanCalc(form, results) {
  const d = read(form); const r = esmxLoan({ ...d, ratePct: d.monthlyRate * 12 });
  outAll(results, r, ['payment', 'interest', 'fee', 'cost', 'total'], clp0); out(results, 'effective', clPct(r.effective, 1, true));
}
function clMortgageCalc(form, results) {
  const d = read(form); const r = clMortgage({ ...d, years: Number(d.years) });
  outAll(results, r, ['pesos', 'downPesos', 'income'], clp0); outAll(results, r, ['payment', 'down', 'loan', 'interest'], uf2);
}
function pePayCalc(form, results) {
  const r = peNetPay(read(form)); outAll(results, r, ['net', 'fortnight', 'monthly', 'essalud'], pen2); outAll(results, r.pension, ['fund', 'fee', 'insurance'], pen2);
  out(results, 'net2', pen2(r.net)); out(results, 'tax', pen2(r.tax.monthly)); out(results, 'rate', pePct(r.rate));
}
function peTaxCalc(form, results) {
  const d = read(form); const r = peTax({ ...d, pays: Number(d.pays) }); outAll(results, r, ['monthly', 'tax', 'gross', 'exempt', 'base'], pen2);
  out(results, 'tax2', pen2(r.tax)); out(results, 'marginal', pePct(r.marginal, 0, true)); setWarn(results, r.tax ? '' : 'Ganas menos de 7 UIT al año: no pagas renta de quinta.');
}
const peAll = (fn, keys) => (form, results) => outAll(results, fn(read(form)), keys, pen2);
function peSettlementCalc(form, results) {
  const r = peSettlement(read(form)); outAll(results, r, ['total', 'cts', 'bonus', 'extra', 'holidays', 'severance'], pen2); out(results, 'total2', pen2(r.total));
  setWarn(results, r.capped ? 'La indemnización llega al tope de 12 sueldos.' : '');
}
function peLoanCalc(form, results) {
  const r = peLoan(read(form)); outAll(results, r, ['payment', 'interest', 'fee', 'cost', 'total'], pen2); out(results, 'effective', pePct(r.effective, 1, true));
}
const peMortgageCalc = (form, results) => { const d = read(form); outAll(results, peMortgage({ ...d, years: Number(d.years) }), ['payment', 'income', 'down', 'loan', 'interest'], pen0); };

// ---------- Germany (/de/) ----------
// Writes every number of `r` that the results show; keys in `rates` are fractions shown as a percentage.
const outMoney = (results, r, fmt, rates = []) => {
  for (const el of results.querySelectorAll('[data-out]')) { const v = r[el.dataset.out.replace(/2$/, '')]; if (typeof v === 'number') el.textContent = rates.includes(el.dataset.out) ? `${(v * 100).toFixed(1)}%` : fmt(v); }
};
function dePayCalc(form, results) {
  const d = read(form); const r = dePay({ ...d, year: d.payYear });
  outMoney(results, r, eur2, ['rate']);
  setWarn(results, r.kind === 'minijob' ? 'This is a minijob: only the pension contribution comes off.' : r.kind === 'midijob' ? 'This is a midijob: you pay reduced social insurance up to €2,000 a month.' : r.yearly > DE[d.payYear].privateFrom ? 'At this salary you may also choose private health insurance, which this calculator does not include.' : '');
}
function deTaxCalc(form, results) { const d = read(form); outMoney(results, deIncomeTax({ ...d, married: d.married === 'yes', church: Number(d.church) }), eur0, ['rate', 'marginal']); }
function deMinijobCalc(form, results) {
  const d = read(form); const gross = d.monthly || d.hourly * d.hours * 13 / 3;
  const r = dePay({ gross, period: 'month', taxClass: d.taxClass, children: d.children, year: d.payYear });
  if (r.kind === 'minijob' && d.optOut) { r.net += r.pension; r.pension = 0; r.rate = 0; }
  outMoney(results, { ...r, healthCare: r.health + r.care }, eur2);
  out(results, 'kindLabel', { minijob: 'Minijob', midijob: 'Midijob', regular: 'Regular job (over €2,000)' }[r.kind]); out(results, 'keep', pct(1 - r.rate));
}
function deAlgCalc(form, results) {
  const d = read(form); const r = deUnemployment({ ...d, taxClass: Number(d.taxClass), child: d.child === 'yes', year: d.payYear });
  outMoney(results, r, eur2, ['rate']); out(results, 'duration', String(r.duration));
  setWarn(results, !r.duration ? 'You need at least 12 months of insurance to get this benefit.' : r.capped ? 'Your pay is above the ceiling, so the benefit is the maximum.' : '');
}
function deBuyingCalc(form, results) { outMoney(results, deBuying(read(form)), eur0, ['rate']); }
function deMortgageCalc(form, results) {
  const d = read(form); const r = deMortgage({ ...d, fixedYears: Number(d.fixedYears) });
  outMoney(results, r, eur0, ['ltv']); out(results, 'payment', eur2(r.payment)); out(results, 'years', r.years ? r.years.toFixed(1) : 'Never: raise the repayment');
  scheduleRows(results, r.yearly, (y) => [y.year, eur0(y.interest), eur0(y.balance)]);
  setWarn(results, r.ltv > 1 ? '' : r.ltv > 0.9 ? 'Few banks lend more than 90% of the price, and the rate is higher.' : '');
}
function deGainsCalc(form, results) { const d = read(form); outMoney(results, deCapitalGains({ ...d, married: d.married === 'yes', church: Number(d.church) }), eur2, ['rate']); }

// ---------- Switzerland (/ch/) ----------
const chf2 = money2('CHF ', 'en-US'), chf0 = money0('CHF ', 'en-US');
// The cantonal tariffs are a large file, so only the forms that need them load it.
let chTariffs = null;
const withTariffs = (fn) => (form, results) => {
  chTariffs ??= import('./ch-tariffs.js').then((m) => setTariffs(m.CH_TARIFFS));
  chTariffs.then(() => fn(form, results)).catch((e) => console.error(e));
};
const chPayCalc = withTariffs((form, results) => {
  const d = read(form); const r = chPay({ ...d, payments: Number(d.payments) });
  outMoney(results, r, chf2, ['rate', 'taxRate']); out(results, 'code', r.code); out(results, 'taxRate', `${(r.taxRate * 100).toFixed(2)}%`);
  setWarn(results, [d.payments === '13' ? `With 13 payments, each one is about ${chf0(r.perPayment)}.` : '', d.family === 'parent' && !d.children ? 'Enter at least one child to use the single parent tariff.' : '', d.gross > 120000 ? 'Above CHF 120,000 you must also file a tax return, so the final tax depends on your town.' : ''].filter(Boolean).join(' '));
});
const chWithholdingCalc = withTariffs((form, results) => { const r = chWithholding(read(form)); outMoney(results, r, chf2); out(results, 'code', r.code); out(results, 'rate', `${(r.rate * 100).toFixed(2)}%`); });
function chFundCalc(form, results) {
  const r = chFundProjection(read(form)); outMoney(results, { ...r, employeeMonth: r.employee / 12 }, chf0, ['rate']); out(results, 'employeeMonth', chf2(r.employee / 12));
  scheduleRows(results, r.yearly.map((y, i) => ({ ...y, age: y.year, year: i + 1 })), (y) => [y.age, chf0(y.balance)]);
}
const ch3aCalc = withTariffs((form, results) => {
  const d = read(form); const r = ch3a({ ...d, years: Math.min(60, Math.floor(d.years)), fund: d.fund === 'yes' });
  outMoney(results, r, chf0, ['rate']); scheduleRows(results, r.yearly, (y) => [y.year, chf0(y.balance), chf0(y.saved)]);
  setWarn(results, d.deposit > r.max ? `The most you can deduct is ${chf0(r.max)} a year.` : '');
});
function chMortgageCalc(form, results) {
  const d = read(form); const r = chMortgage(d); outMoney(results, r, chf0, ['ltv', 'burden']);
  setWarn(results, r.affordable ? 'This passes the usual bank test.' : [d.own < d.price * 0.2 ? 'You need own funds of at least 20% of the price.' : '', r.burden > 1 / 3 + 1e-6 || !d.income ? 'Your income is below what banks normally ask for this loan.' : ''].filter(Boolean).join(' '));
}
function chAlvCalc(form, results) {
  const d = read(form); const r = chUnemployment({ ...d, children: d.children === 'yes' }); outMoney(results, r, chf2, ['rate']);
  out(results, 'days', String(r.days)); out(results, 'duration', r.duration.toFixed(1)); setWarn(results, !r.days ? 'You need at least 12 months of contributions in the last two years.' : r.capped ? 'Your salary is above the insured maximum of CHF 12,350 a month.' : '');
}

// ---------- Colombia (/co/), en español ----------
const coAll = (fn, keys) => (form, results) => outAll(results, fn(read(form)), keys, cop0);
function coPayCalc(form, results) {
  const r = coNetPay(read(form)); outAll(results, r, ['net', 'fortnight', 'monthly', 'aid', 'health', 'pension', 'solidarity', 'tax'], cop0);
  out(results, 'net2', cop0(r.net)); out(results, 'healthRate', coPct(r.healthRate, 1, true)); out(results, 'rate', coPct(r.rate));
}
function coTaxCalc(form, results) {
  const r = coTax(read(form)); outAll(results, r, ['tax', 'gross', 'deductions', 'exempt', 'base'], cop0);
  out(results, 'contributions', cop0(r.contributions.total)); out(results, 'uvts', `${esNum(r.uvts, 2)} UVT`); out(results, 'rate', coPct(r.rate, 0, true));
  setWarn(results, !r.tax ? 'Tu base no pasa de 65 UVT: no hay retención.' : r.limited ? 'Tus deducciones y la parte exenta llegan al tope del 40 % o de 1.180 UVT al año.' : '');
}
function coSettlementCalc(form, results) {
  const r = coSettlement(read(form)); outAll(results, r, ['total', 'salary', 'prima', 'fund', 'interest', 'holidays', 'severance', 'aid'], cop0); out(results, 'total2', cop0(r.total));
}
function coOvertimeCalc(form, results) {
  const r = coOvertime(read(form)); out(results, 'total', cop0(r.total)); out(results, 'hour', cop0(r.hour));
  for (const [k, v] of Object.entries(r.pay)) out(results, 'p.' + k, cop0(v));
}
function coLoanCalc(form, results) {
  const r = coLoan(read(form)); outAll(results, r, ['payment', 'interest', 'fee', 'cost', 'total'], cop0); out(results, 'effective', coPct(r.effective, 1, true));
}
const coMortgageCalc = (form, results) => { const d = read(form); outAll(results, coMortgage({ ...d, years: Number(d.years) }), ['payment', 'income', 'down', 'loan', 'interest'], cop0); };
function coCompoundCalc(form, results) {
  const c = coCompound(read(form)); outAll(results, c, ['balance', 'contributed', 'interest'], cop0); out(results, 'contributed2', cop0(c.contributed));
  scheduleRows(results, c.yearly, (y) => [y.year, cop0(y.balance), cop0(y.interest)]);
}

const HANDLERS = { 'co-pay': coPayCalc, 'co-tax': coTaxCalc, 'co-liquidacion': coSettlementCalc, 'co-prima': coAll(coPrima, ['total', 'monthly', 'aid', 'pay']), 'co-cesantias': coAll(coCesantias, ['fund', 'interest', 'monthly', 'aid', 'pay', 'total']), 'co-overtime': coOvertimeCalc, 'co-iva': vatEsMx(cop0, ['Total con IVA', 'Base sin IVA']), 'co-loan': coLoanCalc, 'co-mortgage': coMortgageCalc, 'co-compound': coCompoundCalc, 'ch-pay': chPayCalc, 'ch-withholding': chWithholdingCalc, 'ch-fund': chFundCalc, 'ch-3a': ch3aCalc, 'ch-mortgage': chMortgageCalc, 'ch-alv': chAlvCalc, 'ch-vat': vatEsMx(chf2, ['Price with VAT', 'Price without VAT']), 'ch-car': carCalc(chf2, chf0), 'compound-chf': compoundIntl(chf2, chf0), 'de-pay': dePayCalc, 'de-tax': deTaxCalc, 'de-minijob': deMinijobCalc, 'de-alg': deAlgCalc, 'de-buying': deBuyingCalc, 'de-mortgage': deMortgageCalc, 'de-gains': deGainsCalc, 'de-vat': vatEsMx(eur2, ['Price with VAT', 'Price without VAT']), 'de-car': carCalc(eur2, eur0), 'cl-pay': clPayCalc, 'cl-tax': clTaxCalc, 'cl-bonus': clBonusCalc, 'cl-finiquito': clSettlementCalc, 'cl-overtime': clOvertimeCalc, 'cl-iva': vatEsMx(clp0, ['Total con IVA', 'Neto sin IVA']), 'cl-loan': clLoanCalc, 'cl-mortgage': clMortgageCalc, 'cl-compound': compoundEsMx(clp0), 'pe-pay': pePayCalc, 'pe-tax': peTaxCalc, 'pe-bonus': peAll(peBonus, ['total', 'pay', 'bonus', 'extra']), 'pe-cts': peAll(peCts, ['total', 'pay', 'sixth', 'base', 'byMonths', 'byDays']), 'pe-liquidacion': peSettlementCalc, 'pe-overtime': peAll(peOvertime, ['total', 'hour', 'hour25', 'hour35', 'pay25', 'pay35']), 'pe-igv': vatEsMx(pen2, ['Precio con IGV', 'Valor sin IGV']), 'pe-loan': peLoanCalc, 'pe-mortgage': peMortgageCalc, 'pe-compound': compoundEsMx(pen0), 'es-pay': esPayCalc, 'es-irpf': esIrpfCalc, 'es-autonomos': esSelfCalc, 'es-mortgage': esMortgageCalc, 'es-itp': esItpCalc, 'es-finiquito': esSettlementCalc, 'es-despido': esSeveranceCalc, 'es-paro': esUnemploymentCalc, 'es-iva': vatEsMx(es2, ['Precio con IVA', 'Precio sin IVA']), 'es-loan': loanEsMx(es2, esPct), 'es-compound': compoundEsMx(es0), 'mx-pay': mxPayCalc, 'mx-isr': mxIsrCalc, 'mx-imss': mxImssCalc, 'mx-aguinaldo': mxAguinaldoCalc, 'mx-vacaciones': mxVacationCalc, 'mx-finiquito': mxSepCalc(null), 'mx-liquidacion': mxSepCalc('despido'), 'mx-ptu': mxPtuCalc, 'mx-iva': vatEsMx(mxn2, ['Total con IVA', 'Subtotal sin IVA']), 'mx-loan': loanEsMx(mxn2, mxPct), 'mx-mortgage': mxMortgageCalc, 'mx-compound': compoundEsMx(mxn0), 'hk-tax': hkTaxCalc, 'hk-pay': hkPayCalc, 'hk-mpf': hkMpfCalc, 'hk-stamp': hkStampCalc, 'hk-mortgage': hkMortgageCalc, 'hk-severance': hkSevCalc('severance'), 'hk-lsp': hkSevCalc('lsp'), 'hk-profits': hkProfitsCalc, 'hk-property': hkPropertyCalc, 'hk-loan': hkLoanCalc, 'compound-hkd': compoundIntl(hkd2, hkd0), 'dk-pay': dkPayCalc, 'dk-tax': dkTaxCalc, 'dk-mortgage': dkMortgageCalc, 'dk-loan': dkLoanCalc, 'dk-car': dkCarCalc, 'dk-compound': dkCompoundCalc, 'dk-savings': dkSavingsCalc, 'dk-holiday': dkHolidayCalc, 'dk-vat': dkVatCalc, 'dk-percent': dkPercentCalc, 'ph-pay': phPayCalc, 'ph-tax': phTaxCalc, 'ph-eight': phEightCalc, 'ph-13th': ph13Calc, 'ph-contrib': phContribCalc, 'ph-overtime': phOvertimeCalc, 'ph-separation': phSeparationCalc, 'ph-retirement': phRetirementCalc, 'ph-vat': vatCalc(php2), 'ph-car': phCarCalc, 'compound-php': compoundIntl(php2, php0), 'ae-gratuity': aeGratuityCalc, 'ae-salary': aeSalaryCalc, 'ae-vat': vatCalc(aed2), 'ae-mortgage': aeMortgageCalc, 'ae-dld': aeDldCalc, 'ae-car': aeCarCalc, 'ae-personal': aePersonalCalc, 'ae-ct': aeCtCalc, 'ae-overtime': aeOvertimeCalc, 'ae-leave': aeLeaveCalc, 'ae-zakat': aeZakatCalc, 'compound-aed': compoundIntl(aed2, aed0), 'no-pay': noPayCalc, 'no-tax': noTaxCalc, 'no-mortgage': noMortgageCalc, 'no-afford': noAffordCalc, 'no-loan': noLoanCalc, 'no-car': noCarCalc, 'no-consumer': noConsumerCalc, 'no-compound': noCompoundCalc, 'no-savings': noSavingsCalc, 'no-fund': noFundCalc, 'no-inflation': noInflationCalc, 'no-pension': noPensionCalc, 'no-percent': noPercentCalc, 'no-holiday': noHolidayCalc, 'sg-cpf': sgCpfCalc, 'sg-gst': vatCalc(sgd2), 'sg-stamp': sgStampCalc, 'sg-tdsr': sgTdsrCalc, 'sg-hdb': sgHdbCalc, 'sg-srs': sgSrsCalc, 'in-sip': growthCalc(sip), 'in-lump': growthCalc(lumpsum), 'in-ppf': inPpfCalc, 'in-fd': inFdCalc, 'in-rd': inRdCalc, 'in-gst': inGstCalc, 'in-hra': inHraCalc, 'in-gratuity': inGratuityCalc, 'in-epf': inEpfCalc, 'in-nps': inNpsCalc, 'in-ssy': inSsyCalc, 'au-return': auReturnCalc, 'au-mls': auMlsCalc, 'au-sole': auSoleCalc, 'au-gearing': auGearingCalc, 'au-offset': auOffsetCalc, 'au-personal': auPersonalCalc, 'au-redundancy': auRedundancyCalc, 'au-yield': yieldCalc(aud2, aud00), 'nz-yield': yieldCalc(nzd2, nzd0), 'nz-tax': nzTaxCalc, 'nz-secondary': nzSecondaryCalc, 'nz-redundancy': nzRedundancyCalc, 'nz-holiday': nzHolidayCalc, 'nz-refund': nzRefundCalc, 'nz-pie': nzPieCalc, 'ca-income-tax': caIncomeTaxCalc, 'ca-fhsa': fhsaCalc, 'ca-resp': respCalc, 'ca-ei': eiCalc, 'uk-income-tax': ukIncomeTaxCalc, 'uk-iht': ukIhtCalc, 'uk-holiday': ukHolidayCalc, 'uk-prorata': proRataCalc, 'uk-maternity': maternityCalc, 'au-income-tax': auIncomeTaxCalc, 'au-sacrifice': auSacrificeCalc, 'au-novated': auNovatedCalc, 'us-estate': usEstateCalc, 'qc-pay': qcPayCalc, 'qc-tax': qcTaxCalc, 'qc-mortgage': qcMortgageCalc, 'qc-welcome': qcWelcomeCalc, 'qc-car': qcCarCalc, 'qc-compound': qcCompoundCalc, 'qc-sales': qcSalesCalc, 'nl-pay': nlPayCalc, 'nl-tax': nlTaxCalc, 'nl-box2': nlBox2Calc, 'nl-box3': nlBox3Calc, 'nl-vat': vatCalc(eur2), 'nl-car': carCalc(eur2, eur0), refund: refundCalc, capgains: capGainsCalc, proptax: propTaxCalc, 'in-pay': inPayCalc, 'in-tax': inTaxCalc, 'za-pay': zaPayCalc, 'za-tax': zaTaxCalc, 'sg-pay': sgPayCalc, 'sg-tax': sgTaxCalc, 'sg-car': sgCarCalc, 'za-car': carCalc(zar2, zar0), 'compound-inr': compoundIntl(inr0, inr0), 'compound-zar': compoundIntl(zar2, zar0), 'compound-sgd': compoundIntl(sgd2, sgd0), student: studentCalc, budget: budgetCalc, challenge: challengeCalc, emergency: emergencyCalc, electricity: electricityCalc, ev: evCalc, socsec: socsecCalc, rmd: rmdCalc, roth: rothCalc, withdrawal: withdrawalCalc, fx: fxCalc, pip: pipCalc, paypal: paypalCalc, ebay: ebayCalc, etsy: etsyCalc, youtube: youtubeCalc, raise: raiseCalc, freelance: freelanceCalc, breakeven: breakEvenCalc, cashflow: cashFlowCalc, amort: amortCalc, afford: affordCalc, 'afford-multiple': affordMultipleCalc, refinance: refinanceCalc, extra: extraCalc, dti: dtiCalc, 'card-interest': cardInterestCalc, inflation: inflationCalc, 'sales-tax': salesTaxCalc, investment: investmentCalc, retireplan: retirePlanCalc, savings: savingsCalc, cd: cdCalc, apy: apyCalc, simple: simpleCalc, roi: roiCalc, cagr: cagrCalc, dividend: dividendCalc, fire: fireCalc, 'ca-sales': caSalesCalc, 'uk-vat': vatCalc(gbp2x), 'au-gst': vatCalc(aud2), 'ca-car': carCalc(cad, cad0), 'au-car': carCalc(aud2, aud00), 'uk-car': carCalc(gbp2x, gbp0x), 'ca-rrsp': rrspCalc, 'ca-tfsa': tfsaCalc, 'au-super': superCalc, 'uk-pension': ukPensionCalc, 'uk-redundancy': redundancyCalc, 'compound-cad': compoundIntl(cad, cad0), 'compound-aud': compoundIntl(aud2, aud00), 'compound-gbp': compoundIntl(gbp2x, gbp0x), 'ca-cgt': caCgtCalc, 'au-cgt': auCgtCalc, 'uk-cgt': ukCgtCalc, 'uk-dividend': ukDivCalc, 'uk-se': ukSeCalc, 'uk-pay': ukPay, 'ie-pay': iePay, 'nz-pay': nzPay, 'ie-mortgage': ieMortgageCalc, 'nz-mortgage': nzMortgageCalc, 'nz-kiwisaver': kiwisaverCalc, 'ie-vat': vatCalc(eur2), 'nz-gst': vatCalc(nzd2), 'ie-car': carCalc(eur2, eur0), 'nz-car': carCalc(nzd2, nzd0), 'compound-eur': compoundIntl(eur2, eur0), 'compound-nzd': compoundIntl(nzd2, nzd0), 'uk-stamp': ukStamp, 'uk-mortgage': ukMortgageCalc, 'au-pay': auPay, 'au-duty': auDuty, 'au-mortgage': auMortgage, 'ca-overtime': caOvertimeCalc, 'ca-mortgage': caMortgage, 'ca-paycheck': caPaycheck, paycheck, bonus, convert, overtime, federal, selfemployment, mortgage: mortgageCalc, autoloan: autoLoanCalc, loan, compound: compoundCalc, card, retirement: retirementCalc, rentbuy };

for (const form of document.querySelectorAll('form.calc')) {
  const results = form.nextElementSibling;
  const run = HANDLERS[form.dataset.calc];
  // Default the tax year to the current calendar year when we have its data.
  const yearSel = form.querySelector('select[name="year"]');
  if (yearSel && !form.dataset.touched) {
    const y = String(defaultYear());
    if ([...yearSel.options].some((o) => o.value === y)) yearSel.value = y;
  }
  const go = () => { try { run(form, results); } catch (e) { console.error(e); } };
  form.addEventListener('input', go);
  form.addEventListener('change', go);
  form.addEventListener('submit', (e) => e.preventDefault());
  go();
}
