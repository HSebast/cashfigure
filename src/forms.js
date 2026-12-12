// HTML generators for calculator forms. Used at build time; assets/app.js wires them up in the browser.
import { FREQUENCIES, FILING_STATUSES } from './engine.js';
import { STATES, STATE_LIST } from './data/states.js';
import { YEARS } from './data/federal.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function select(name, label, options, selected, extra = '') {
  const opts = Object.entries(options)
    .map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(selected) ? ' selected' : ''}>${esc(l)}</option>`)
    .join('');
  return `<label class="field"><span>${esc(label)}</span><select name="${name}"${extra}>${opts}</select></label>`;
}

function num(name, label, value, { step = 'any', min = 0, prefix = '', suffix = '', help = '' } = {}) {
  return `<label class="field"><span>${esc(label)}</span><div class="input${prefix ? ' has-prefix' : ''}${suffix ? ' has-suffix' : ''}">${prefix ? `<i>${prefix}</i>` : ''}<input type="number" inputmode="decimal" name="${name}" value="${value}" step="${step}" min="${min}">${suffix ? `<b>${suffix}</b>` : ''}</div>${help ? `<small>${esc(help)}</small>` : ''}</label>`;
}

const yearOptions = () => Object.fromEntries(YEARS.map((y) => [y, `${y}`]));

function resultsBlock() {
  return `<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per paycheck</span></span><strong data-out="netPer">$0</strong><span class="sub"><span data-out="netAnnual">$0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per paycheck</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i>Federal income tax</td><td data-out="per.federal"></td><td data-out="annual.federal"></td></tr>
      <tr class="tax"><td><i class="dot ss"></i>Social Security (6.2%)</td><td data-out="per.socialSecurity"></td><td data-out="annual.socialSecurity"></td></tr>
      <tr class="tax"><td><i class="dot med"></i>Medicare (1.45%)</td><td data-out="per.medicare"></td><td data-out="annual.medicare"></td></tr>
      <tr class="tax" data-row="state"><td><i class="dot st"></i>State income tax</td><td data-out="per.state"></td><td data-out="annual.state"></td></tr>
      <tr class="tax" data-row="local"><td><i class="dot loc"></i>Local income tax</td><td data-out="per.local"></td><td data-out="annual.local"></td></tr>
      <tr data-row="retirement"><td><i class="dot ret"></i>401(k) / retirement</td><td data-out="per.retirement"></td><td data-out="annual.retirement"></td></tr>
      <tr data-row="health"><td><i class="dot hea"></i>Health insurance (pre-tax)</td><td data-out="per.health"></td><td data-out="annual.health"></td></tr>
      <tr data-row="postTax"><td><i class="dot pt"></i>After-tax deductions</td><td data-out="per.postTax"></td><td data-out="annual.postTax"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
    </tbody>
  </table>
  <p class="meta">Effective tax rate: <b data-out="effective"></b> · Federal marginal rate: <b data-out="marginal"></b><span data-out="otNote"></span></p>
  <p class="meta warn" data-out="provisional" hidden></p>
</div>`;
}

/** Paycheck form. opts: { state (fixed slug or null), mode: 'salary'|'hourly', year } */
export function paycheckForm({ state = null, mode = 'salary', year }) {
  const st = state ? STATES[state] : null;
  const stateField = st
    ? `<input type="hidden" name="state" value="${st.slug}">`
    : select('state', 'State', Object.fromEntries(STATE_LIST.map((s) => [s.slug, s.name])), 'texas');
  const localField = `<div data-local ${st && st.localTax ? '' : 'hidden'}>${num('localRatePct', 'Local income tax rate', 0, { suffix: '%', step: '0.01', help: 'Ohio cities and school districts tax wages (Columbus and Cleveland: 2.5%). Leave 0 if none.' })}</div>`;
  return `<form class="calc" data-calc="paycheck" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Annual salary', 60000, { prefix: '$', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', 20, { prefix: '$', step: '0.01' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Regular hours per week', 40, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5', help: 'Paid at time-and-a-half.' })}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(FREQUENCIES).map(([k, v]) => [k, v.label])), 'biweekly')}
    ${select('status', 'Filing status', FILING_STATUSES, 'single')}
    ${stateField}
    ${select('year', 'Tax year', yearOptions(), year)}
  </div>
  <details class="more">
    <summary>Deductions, dependents &amp; more</summary>
    <div class="grid">
      ${num('children', 'Children under 17', 0, { step: '1' })}
      ${num('otherDependents', 'Other dependents', 0, { step: '1' })}
      ${num('pretax401kPct', '401(k) contribution', 0, { suffix: '%', step: '0.5' })}
      ${num('pretaxHealthPerCheck', 'Pre-tax health insurance per paycheck', 0, { prefix: '$', step: '1' })}
      ${num('postTaxPerCheck', 'After-tax deductions per paycheck', 0, { prefix: '$', step: '1' })}
      ${localField}
    </div>
    <label class="check"><input type="checkbox" name="applyOvertimeDeduction" checked> Apply the "no tax on overtime" deduction (2025–2028)</label>
  </details>
</form>
${resultsBlock()}`;
}

export function bonusForm({ year }) {
  return `<form class="calc" data-calc="bonus" novalidate>
  <div class="grid">
    ${num('bonus', 'Bonus amount', 5000, { prefix: '$', step: '100' })}
    ${num('ytdWages', 'Wages earned so far this year', 50000, { prefix: '$', step: '100', help: 'Used for the Social Security limit.' })}
    ${select('state', 'State', Object.fromEntries(STATE_LIST.map((s) => [s.slug, s.name])), 'texas')}
    ${select('year', 'Tax year', yearOptions(), year)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Bonus after taxes</span><strong data-out="net">$0</strong><span class="sub">out of <span data-out="bonus">$0</span></span></div>
  <table class="breakdown"><tbody>
    <tr class="tax"><td><i class="dot fed"></i>Federal withholding (22% flat)</td><td data-out="federal"></td></tr>
    <tr class="tax"><td><i class="dot ss"></i>Social Security</td><td data-out="socialSecurity"></td></tr>
    <tr class="tax"><td><i class="dot med"></i>Medicare</td><td data-out="medicare"></td></tr>
    <tr class="tax"><td><i class="dot st"></i>State withholding</td><td data-out="state"></td></tr>
    <tr class="net"><td><i class="dot net"></i>You keep</td><td data-out="net2"></td></tr>
  </tbody></table>
</div>`;
}

export function convertForm({ direction }) {
  const salaryFirst = direction === 'salary-to-hourly';
  const main = salaryFirst
    ? num('salary', 'Annual salary', 60000, { prefix: '$', step: '100' })
    : num('rate', 'Hourly rate', 25, { prefix: '$', step: '0.01' });
  return `<form class="calc" data-calc="convert" data-direction="${direction}" novalidate>
  <div class="grid">
    ${main}
    ${num('hoursPerWeek', 'Hours per week', 40, { step: '0.5' })}
    ${num('weeksPerYear', 'Paid weeks per year', 52, { step: '1', help: '52 if you get paid vacation; fewer if unpaid time off.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">${salaryFirst ? 'Hourly rate' : 'Annual salary'}</span><strong data-out="main">$0</strong></div>
  <table class="breakdown"><tbody>
    <tr><td>Hourly</td><td data-out="hourly"></td></tr>
    <tr><td>Daily (8 hours)</td><td data-out="daily"></td></tr>
    <tr><td>Weekly</td><td data-out="weekly"></td></tr>
    <tr><td>Every two weeks</td><td data-out="biweekly"></td></tr>
    <tr><td>Twice a month</td><td data-out="semimonthly"></td></tr>
    <tr><td>Monthly</td><td data-out="monthly"></td></tr>
    <tr class="net"><td>Yearly</td><td data-out="yearly"></td></tr>
  </tbody></table>
</div>`;
}

export function overtimeForm({ year }) {
  return `<form class="calc" data-calc="overtime" novalidate>
  <div class="grid">
    ${num('rate', 'Regular hourly rate', 20, { prefix: '$', step: '0.01' })}
    ${num('hoursPerWeek', 'Regular hours per week', 40, { step: '0.5' })}
    ${num('overtimeHours', 'Overtime hours per week', 10, { step: '0.5' })}
    ${select('overtimeMultiplier', 'Overtime rate', { 1.5: 'Time and a half (1.5×)', 2: 'Double time (2×)' }, 1.5)}
    ${select('status', 'Filing status', FILING_STATUSES, 'single')}
    ${select('year', 'Tax year', yearOptions(), year)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Weekly gross pay with overtime</span><strong data-out="weekly">$0</strong><span class="sub">Overtime rate: <span data-out="otRate"></span>/hour</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Regular pay per week</td><td data-out="regularWeekly"></td></tr>
    <tr><td>Overtime pay per week</td><td data-out="otWeekly"></td></tr>
    <tr><td>Overtime pay per year (52 weeks)</td><td data-out="otYearly"></td></tr>
    <tr><td>Overtime "premium" per year (the extra half)</td><td data-out="premium"></td></tr>
    <tr><td>"No tax on overtime" deduction</td><td data-out="deduction"></td></tr>
    <tr class="net"><td>Estimated federal tax saved by the deduction</td><td data-out="saved"></td></tr>
  </tbody></table>
  <p class="meta">Assumes overtime is worked every week of the year and no other income. The deduction lowers federal income tax only, not Social Security, Medicare or state tax.</p>
</div>`;
}

export function federalForm({ year }) {
  return `<form class="calc" data-calc="federal" novalidate>
  <div class="grid">
    ${num('income', 'Wages / income for the year', 75000, { prefix: '$', step: '100' })}
    ${select('status', 'Filing status', FILING_STATUSES, 'single')}
    ${num('children', 'Children under 17', 0, { step: '1' })}
    ${select('year', 'Tax year', yearOptions(), year)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Estimated federal income tax</span><strong data-out="tax">$0</strong><span class="sub">Effective rate <span data-out="effective"></span> · Marginal rate <span data-out="marginal"></span></span></div>
  <table class="breakdown"><tbody>
    <tr><td>Income</td><td data-out="income"></td></tr>
    <tr><td>Standard deduction</td><td data-out="stdDed"></td></tr>
    <tr><td>Taxable income</td><td data-out="taxable"></td></tr>
    <tr><td>Tax before credits</td><td data-out="before"></td></tr>
    <tr><td>Child tax credit</td><td data-out="credits"></td></tr>
    <tr class="net"><td>Federal income tax</td><td data-out="tax2"></td></tr>
  </tbody></table>
</div>`;
}
