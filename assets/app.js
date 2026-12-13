// Wires the pre-rendered calculator forms to the engine. No dependencies, no tracking.
import {
  calculatePaycheck, calculateBonus, salaryToHourly, hourlyToSalary,
  federalIncomeTax, overtimeDeduction, calculateSelfEmployment, federalData, FREQUENCIES, defaultYear, grossFromInputs,
} from './engine.js';
import { STATES } from './data/states.js';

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

const HANDLERS = { paycheck, bonus, convert, overtime, federal, selfemployment };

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
