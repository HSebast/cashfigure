// United Kingdom section (/uk/): take-home pay (with Scottish income tax), hourly pay, "salary after tax" pages,
// and Stamp Duty / LBTT / LTT and mortgage calculators for each nation. Numbers come from the browser engine (src/uk.js).
import { UK_TAX, UK_YEAR, UK_FREQUENCIES, UK_NATIONS, UK_NATION_LIST, PROPERTY_TAX, UK_MORTGAGE, UK_SOURCES } from '../data/uk.js';
import { calculateUkPay, propertyTax, ukMortgage, monthlyRepayment } from '../uk.js';
import { select, num } from '../forms.js';
import { hourlyRateLinks, scotlandSalaryLinks, SCOTLAND_AMOUNTS, UK_SCOTLAND_SALARY } from '../data/hourly-rates.js';

export const UK_PAY = '/uk/take-home-pay-calculator/';
export const UK_HOURLY = '/uk/hourly-pay-calculator/';
export const UK_SALARY = '/uk/salary-after-tax/';
export const UK_STAMP = '/uk/stamp-duty-calculator/';
export const UK_MORTGAGE_BASE = '/uk/mortgage-calculator/';

const gbp0 = (n) => '£' + Math.round(n).toLocaleString('en-GB');
const gbp = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const T = UK_TAX[UK_YEAR];
const LABEL = T.label;
const pay = (o) => calculateUkPay({ year: UK_YEAR, ...o });

export const UK_SALARY_AMOUNTS = [20000, 22000, 24000, 25000, 26000, 27000, 28000, 30000, 32000, 33000, 35000, 36000, 37000, 38000, 40000, 42000, 45000, 48000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 110000, 120000, 125000, 130000, 150000, 200000];

// ---------- take-home pay ----------

export function ukPayForm({ mode = 'salary', salary = 35000, rate = 15, scotland = false } = {}) {
  const plans = { none: 'None', plan1: 'Plan 1', plan2: 'Plan 2', plan4: 'Plan 4 (Scotland)', plan5: 'Plan 5' };
  return `<form class="calc" data-calc="uk-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Annual salary', salary, { prefix: '£', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', rate, { prefix: '£', step: '0.01', help: `National Living Wage: ${gbp(T.minWage.nlw)} an hour from ${T.minWage.since} (age 21+).` })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Hours per week', 37.5, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${select('overtimeRate', 'Overtime paid at', { 1: 'Normal rate', 1.5: 'Time and a half', 2: 'Double time' }, 1.5)}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(UK_FREQUENCIES).map(([k, v]) => [k, v.label])), 'monthly')}
    ${select('plan', 'Student loan', plans, 'none')}
  </div>
  <label class="check"><input type="checkbox" name="scotland"${scotland ? ' checked' : ''}> I live in Scotland (Scottish income tax)</label>
  <details class="more">
    <summary>Pension &amp; postgraduate loan</summary>
    <div class="grid">
      ${num('pensionPct', 'Pension contribution', 0, { suffix: '%', step: '0.5', help: 'Workplace pensions usually take 5% of pay. Taken before income tax.' })}
    </div>
    <label class="check"><input type="checkbox" name="sacrifice"> My pension is salary sacrifice (also saves National Insurance)</label>
    <label class="check"><input type="checkbox" name="postgrad"> I have a Postgraduate Loan</label>
  </details>
  <input type="hidden" name="year" value="${UK_YEAR}">
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per month</span></span><strong data-out="netPer">£0</strong><span class="sub"><span data-out="netAnnual">£0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per pay</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i><span data-out="taxLabel">Income tax</span></td><td data-out="per.tax"></td><td data-out="annual.tax"></td></tr>
      <tr class="tax"><td><i class="dot ss"></i>National Insurance</td><td data-out="per.ni"></td><td data-out="annual.ni"></td></tr>
      <tr class="tax" data-row="studentLoan"><td><i class="dot st"></i>Student loan</td><td data-out="per.studentLoan"></td><td data-out="annual.studentLoan"></td></tr>
      <tr data-row="pension"><td><i class="dot ret"></i>Pension</td><td data-out="per.pension"></td><td data-out="annual.pension"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
    </tbody>
  </table>
  <p class="meta">Average rate (tax + NI): <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b><span data-out="paNote"></span></p>
</div>`;
}

function bandTable(scotland) {
  const pa = T.personalAllowance;
  // Band limits are on taxable income; shown here as gross income with the full personal allowance.
  // The top band starts at £125,140 of taxable income, where the allowance is already gone.
  const gross = (u) => (u >= 125140 ? u : u + pa);
  let lower = pa;
  const rows = [`<tr><td>Up to ${gbp0(pa)} (personal allowance)</td><td>0%</td></tr>`];
  for (const [upper, rate] of scotland ? T.scotland : T.ruk) {
    const label = upper === Infinity ? `Over ${gbp0(lower)}` : `${gbp0(lower + 1)} – ${gbp0(gross(upper))}`;
    rows.push(`<tr><td>${label}</td><td>${Math.round(rate * 100)}%</td></tr>`);
    lower = gross(upper);
  }
  return table(['Income (standard tax code)', 'Rate'], rows.join('')) + `<p class="note">${scotland ? 'Scottish income tax bands' : 'Income tax bands in England, Wales and Northern Ireland'} for ${LABEL}. The personal allowance falls by £1 for every £2 earned over £100,000, so it is gone at £125,140.</p>`;
}

function salaryRows(amounts) {
  return amounts.map((s) => {
    const e = pay({ salary: s, frequency: 'annual' });
    const sc = pay({ salary: s, scotland: true, frequency: 'annual' });
    return `<tr><td><a href="${UK_SALARY}${s}/">${gbp0(s)}</a></td><td>${gbp0(e.annual.tax)}</td><td>${gbp0(e.annual.ni)}</td><td><b>${gbp0(e.annual.net / 12)}</b></td><td>${gbp0(sc.annual.net / 12)}</td></tr>`;
  }).join('');
}
const salaryTable = (amounts) => table(['Salary', 'Income tax', 'National Insurance', 'Take-home / month', 'In Scotland / month'], salaryRows(amounts));

const payFaq = (scotland) => {
  const a = pay({ salary: 35000, scotland, frequency: 'monthly' });
  const b = pay({ salary: 50000, scotland: !scotland, frequency: 'annual' });
  const c = pay({ salary: 50000, scotland, frequency: 'annual' });
  return [
    { q: `How much is £35,000 after tax${scotland ? ' in Scotland' : ''}?`, a: `In ${LABEL} a £35,000 salary leaves ${gbp0(a.annual.net)} a year, or ${gbp0(a.perCheck.net)} a month, after ${gbp0(a.annual.tax)} income tax and ${gbp0(a.annual.ni)} National Insurance${scotland ? ' with Scottish rates' : ''}. No student loan or pension included.` },
    { q: 'How is Scottish income tax different?', a: `Scotland has six bands (19%, 20%, 21%, 42%, 45% and 48%) instead of three. Lower earners pay slightly less than in England, but from about £33,500 Scottish taxpayers pay more: on £50,000 the difference is ${gbp0(Math.abs((scotland ? c : b).annual.tax - (scotland ? b : c).annual.tax))} a year. National Insurance is the same everywhere in the UK.` },
    { q: 'How much National Insurance do I pay?', a: `Employees pay 8% on earnings between ${gbp0(T.ni.pt)} and ${gbp0(T.ni.uel)} a year, and 2% on anything above. Over State Pension age you pay none.` },
    { q: 'When do I repay my student loan?', a: `You repay 9% of income over your plan’s threshold: ${Object.values(T.studentLoans).map((p) => `${p.label} ${gbp0(p.threshold)}`).join(', ')}. Postgraduate Loans take 6% over ${gbp0(T.postgrad.threshold)}. Repayments are taken through payroll with your tax.` },
    { q: 'What tax code does this use?', a: 'The standard code 1257L, which gives the full £12,570 personal allowance. If your payslip shows a different code (for example because of company benefits or a second job), your tax will differ.' },
  ];
};

function payHub() {
  const ex = pay({ salary: 35000, frequency: 'monthly' });
  return {
    path: UK_PAY,
    title: `Take-Home Pay Calculator UK ${LABEL} – Salary After Tax & NI`,
    h1: 'UK take-home pay calculator',
    description: `Free UK salary calculator for ${LABEL}. See your take-home pay after income tax, National Insurance, student loan and pension, with Scottish tax rates. £35,000 is about ${gbp0(ex.perCheck.net)} a month.`,
    lead: `Enter your salary or hourly rate to see your monthly and weekly take-home pay after income tax, National Insurance, student loan and pension, using the ${LABEL} rates for England, Wales, Northern Ireland and Scotland.`,
    calc: ukPayForm(),
    body: `<section><h2>Take-home pay by salary (${LABEL})</h2>${salaryTable([20000, 25000, 30000, 35000, 40000, 50000, 60000, 80000, 100000])}
<p class="note">Standard tax code 1257L, no student loan or pension. See <a href="${UK_SALARY}">every salary from ${gbp0(UK_SALARY_AMOUNTS[0])} to ${gbp0(UK_SALARY_AMOUNTS.at(-1))}</a>.</p></section>
<section><h2>Income tax bands ${LABEL}</h2>${bandTable(false)}<p>Living in Scotland? Use the <a href="${UK_PAY}scotland/">Scottish take-home pay calculator</a>.</p></section>
<section><h2>How your pay is calculated</h2><ol class="steps">
<li><b>Gross pay.</b> Your salary, or hourly rate × hours × 52 weeks plus overtime.</li>
<li><b>Pension.</b> Workplace pension contributions are taken before income tax (and before National Insurance if they are salary sacrifice).</li>
<li><b>Income tax.</b> The first ${gbp0(T.personalAllowance)} is tax-free; then 20%, 40% and 45% (Scotland 19% to 48%).</li>
<li><b>National Insurance.</b> 8% between ${gbp0(T.ni.pt)} and ${gbp0(T.ni.uel)}, 2% above.</li>
<li><b>Student loan.</b> 9% over your plan’s threshold, plus 6% for a Postgraduate Loan.</li></ol></section>
<section><h2>More UK calculators</h2><ul class="link-grid"><li><a href="${UK_HOURLY}">Hourly pay calculator</a></li><li><a href="${UK_SALARY}">Salary after tax table</a></li><li><a href="${UK_STAMP}">Stamp Duty calculator</a></li><li><a href="${UK_MORTGAGE_BASE}">Mortgage calculator</a></li></ul></section>`,
    faq: payFaq(false),
    crumbs: [['United Kingdom', null]],
  };
}

function scotlandPayPage() {
  const ex = pay({ salary: 35000, scotland: true, frequency: 'monthly' });
  return {
    path: `${UK_PAY}scotland/`,
    title: `Scottish Tax Calculator ${LABEL} – Take-Home Pay in Scotland`,
    h1: 'Scottish take-home pay calculator',
    description: `Work out your take-home pay in Scotland with the ${LABEL} Scottish income tax bands (19% to 48%), National Insurance and student loan. £35,000 is about ${gbp0(ex.perCheck.net)} a month.`,
    lead: `Scottish taxpayers have their own income tax bands. Enter your salary to see your take-home pay after Scottish income tax, National Insurance, student loan and pension.`,
    calc: ukPayForm({ scotland: true }),
    body: `<section><h2>Scottish income tax bands ${LABEL}</h2>${bandTable(true)}</section>
<section><h2>Take-home pay in Scotland vs England</h2>${salaryTable([20000, 25000, 30000, 35000, 40000, 50000, 60000, 80000, 100000])}
<p class="note">You pay Scottish income tax if your main home is in Scotland, wherever your employer is. Your tax code starts with S.</p></section>`,
    faq: payFaq(true),
    crumbs: [['United Kingdom', UK_PAY], ['Scotland', null]],
  };
}

function hourlyRows() {
  return [T.minWage.nlw, 14, 15, 17.5, 20, 25, 30].map((rate) => {
    const r = pay({ mode: 'hourly', rate, hoursPerWeek: 37.5, frequency: 'weekly' });
    return `<tr><td>${gbp(rate)}</td><td>${gbp0(rate * 37.5)}</td><td><b>${gbp0(r.perCheck.net)}</b></td><td>${gbp0(r.annual.net / 12)}</td></tr>`;
  }).join('');
}

function hourlyPage() {
  const mw = pay({ mode: 'hourly', rate: T.minWage.nlw, hoursPerWeek: 37.5, frequency: 'weekly' });
  const r15 = pay({ mode: 'hourly', rate: 15, hoursPerWeek: 37.5, frequency: 'weekly' });
  return {
    path: UK_HOURLY,
    title: `Hourly Pay Calculator UK ${LABEL} – Hourly Rate After Tax`,
    h1: 'UK hourly pay calculator',
    description: `Free UK hourly wage calculator. Enter your hourly rate and hours to see weekly and monthly take-home pay after tax and National Insurance. £15 an hour for 37.5 hours is about ${gbp0(r15.perCheck.net)} a week.`,
    lead: 'Enter your hourly rate, weekly hours and any overtime to see your take-home pay per week or month after income tax and National Insurance.',
    calc: ukPayForm({ mode: 'hourly' }),
    body: `<section><h2>Hourly rate after tax (37.5-hour week)</h2>${table(['Hourly rate', 'Gross per week', 'Take-home per week', 'Take-home per month'], hourlyRows())}
<p class="note">${LABEL}, England, Wales and Northern Ireland rates, tax code 1257L, no student loan or pension.</p></section>
<section><h2>Minimum wage ${LABEL}</h2>${table(['Age group', 'Hourly rate'], `<tr><td>21 and over (National Living Wage)</td><td>${gbp(T.minWage.nlw)}</td></tr><tr><td>18 to 20</td><td>${gbp(T.minWage.age18to20)}</td></tr><tr><td>16 and 17</td><td>${gbp(T.minWage.under18)}</td></tr><tr><td>Apprentices</td><td>${gbp(T.minWage.apprentice)}</td></tr>`)}
<p>Rates from ${T.minWage.since}. Full-time on the National Living Wage (37.5 hours) takes home about ${gbp0(mw.perCheck.net)} a week.</p></section>
<section><h2>Overtime pay in the UK</h2><p>There is no legal right to extra pay for overtime in the UK: your contract decides whether overtime is paid at your normal rate, time and a half or double time. Your average pay for all hours worked must not fall below the minimum wage. Choose your overtime rate in the calculator above.</p></section>
${hourlyRateLinks('uk')}`,
    faq: [
      { q: 'How much is £15 an hour after tax?', a: `Working 37.5 hours a week, £15 an hour is ${gbp0(15 * 37.5)} a week or ${gbp0(15 * 37.5 * 52)} a year before tax. After income tax and National Insurance you take home about ${gbp0(r15.perCheck.net)} a week in ${LABEL}.` },
      { q: 'How much is the National Living Wage after tax?', a: `At ${gbp(T.minWage.nlw)} an hour for 37.5 hours you earn ${gbp0(T.minWage.nlw * 37.5)} a week before tax and about ${gbp0(mw.perCheck.net)} after tax and National Insurance.` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Hourly pay', null]],
  };
}

function salaryHub() {
  return {
    path: UK_SALARY,
    title: `Salary After Tax UK ${LABEL} – Take-Home Pay Table`,
    h1: 'Salary after tax in the UK',
    description: `Take-home pay for every salary from ${gbp0(UK_SALARY_AMOUNTS[0])} to ${gbp0(UK_SALARY_AMOUNTS.at(-1))} in ${LABEL}: income tax, National Insurance and monthly take-home pay in England and Scotland.`,
    lead: `How much you keep from your salary after income tax and National Insurance, with the ${LABEL} rates. Pick a salary for the full breakdown.`,
    calc: ukPayForm(),
    body: `<section><h2>Salary after tax table (${LABEL})</h2>${salaryTable(UK_SALARY_AMOUNTS)}
<p class="note">Tax code 1257L, no student loan or pension. England, Wales and Northern Ireland share the same rates.</p></section>
${scotlandSalaryLinks()}`,
    faq: payFaq(false).slice(0, 3),
    crumbs: [['United Kingdom', UK_PAY], ['Salary after tax', null]],
  };
}

function salaryPage(amount) {
  const r = pay({ salary: amount, frequency: 'annual' });
  const sc = pay({ salary: amount, scotland: true, frequency: 'annual' });
  const p2 = pay({ salary: amount, plan: 'plan2', frequency: 'annual' });
  const pen = pay({ salary: amount, pensionPct: 5, frequency: 'annual' });
  const i = UK_SALARY_AMOUNTS.indexOf(amount);
  const k = gbp0(amount);
  const rows = [['Year', 1], ['Month', 12], ['Week', 52]].map(([l, d]) => `<tr><td>${l}</td><td>${gbp(r.annual.gross / d)}</td><td>${gbp(r.annual.tax / d)}</td><td>${gbp(r.annual.ni / d)}</td><td><b>${gbp(r.annual.net / d)}</b></td></tr>`).join('');
  return {
    path: `${UK_SALARY}${amount}/`,
    title: `${k} After Tax UK (${LABEL}) – Take-Home Pay`,
    h1: `${k} after tax in the UK`,
    description: `On a ${k} salary you take home ${gbp0(r.annual.net)} a year in ${LABEL}, or ${gbp0(r.annual.net / 12)} a month, after ${gbp0(r.annual.tax)} income tax and ${gbp0(r.annual.ni)} National Insurance.`,
    lead: `A ${k} salary leaves you ${gbp0(r.annual.net / 12)} a month after tax and National Insurance in ${LABEL}. Here is the breakdown, plus what changes in Scotland, with a student loan or with a pension.`,
    calc: ukPayForm({ salary: amount }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Period', 'Gross', 'Income tax', 'National Insurance', 'Take-home'], rows)}
<p class="note">England, Wales and Northern Ireland, tax code 1257L. Average rate ${pct1(r.effectiveRate)}; marginal rate on your next pound ${pct1(r.marginalRate)}.${r.allowance < T.personalAllowance ? ` Your personal allowance is reduced to ${gbp0(r.allowance)}.` : ''}</p></section>
<section><h2>Scotland, student loan and pension</h2><ul>
<li><b>In <a href="${SCOTLAND_AMOUNTS.includes(amount) ? `${UK_SCOTLAND_SALARY}${amount}/` : `${UK_PAY}scotland/`}">Scotland</a>:</b> ${gbp0(sc.annual.net)} a year (${gbp0(sc.annual.net / 12)} a month), ${sc.annual.net >= r.annual.net ? `${gbp0(sc.annual.net - r.annual.net)} more` : `${gbp0(r.annual.net - sc.annual.net)} less`} than in England.</li>
<li><b>With a Plan 2 student loan:</b> ${p2.annual.studentLoan ? `${gbp0(p2.annual.studentLoan)} a year in repayments, leaving ${gbp0(p2.annual.net / 12)} a month.` : `nothing to repay, because ${k} is below the ${gbp0(T.studentLoans.plan2.threshold)} threshold.`}</li>
<li><b>With a 5% workplace pension:</b> ${gbp0(pen.annual.pension)} goes into your pension and you take home ${gbp0(pen.annual.net / 12)} a month.</li></ul></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${UK_SALARY_AMOUNTS.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== amount).map((a) => `<li><a href="${UK_SALARY}${a}/">${gbp0(a)} after tax</a></li>`).join('')}<li><a href="${UK_SALARY}">All salaries</a></li></ul></section>
<section><h2>More UK calculators</h2><ul class="link-grid"><li><a href="${UK_PAY}">Take-home pay calculator</a></li><li><a href="${UK_PAY}scotland/">Scottish tax calculator</a></li><li><a href="${UK_HOURLY}">Hourly pay calculator</a></li><li><a href="${UK_MORTGAGE_BASE}">How much can I borrow?</a></li><li><a href="${UK_STAMP}">Stamp Duty calculator</a></li></ul></section>`,
    faq: [
      { q: `How much is ${k} after tax per month?`, a: `About ${gbp0(r.annual.net / 12)} a month (${gbp0(r.annual.net / 52)} a week) in England, Wales and Northern Ireland, and ${gbp0(sc.annual.net / 12)} a month in Scotland, in ${LABEL}.` },
      { q: `How much tax do I pay on ${k}?`, a: `${gbp0(r.annual.tax)} income tax and ${gbp0(r.annual.ni)} National Insurance, ${gbp0(r.annual.tax + r.annual.ni)} in total (${pct1(r.effectiveRate)} of your salary).` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Salary after tax', UK_SALARY], [k, null]],
  };
}

// ---------- stamp duty ----------

const nationSelect = (fixed) => fixed
  ? `<input type="hidden" name="nation" value="${fixed}">`
  : select('nation', 'Where is the property?', Object.fromEntries(UK_NATION_LIST.map((n) => [n.slug, n.name])), 'england');

export function ukStampForm({ nation = null } = {}) {
  return `<form class="calc" data-calc="uk-stamp" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 300000, { prefix: '£', step: '1000' })}
    ${nationSelect(nation)}
  </div>
  <label class="check"><input type="checkbox" name="firstTime"> First-time buyer</label>
  <label class="check"><input type="checkbox" name="additional"> Additional property (second home or buy-to-let)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label" data-out="taxName">Stamp Duty</span><strong data-out="tax">£0</strong><span class="sub" data-out="sub"></span></div>
  <table class="breakdown"><tbody>
    <tr><td>At standard rates</td><td data-out="standard"></td></tr>
    <tr data-row="saving"><td>First-time buyer relief</td><td data-out="saving"></td></tr>
    <tr data-row="surcharge"><td data-out="surchargeLabel">Additional property surcharge</td><td data-out="surcharge"></td></tr>
    <tr class="net"><td>Total to pay</td><td data-out="tax"></td></tr>
  </tbody></table>
  <p class="meta" data-out="note"></p>
</div>`;
}

const STAMP_PRICES = [150000, 250000, 300000, 400000, 500000, 750000, 1000000];

function stampRows(slug) {
  return STAMP_PRICES.map((price) => {
    const s = propertyTax({ nation: slug, price });
    const f = propertyTax({ nation: slug, price, firstTime: true });
    const a = propertyTax({ nation: slug, price, additional: true });
    return `<tr><td>${gbp0(price)}</td><td>${gbp0(s.tax)}</td><td>${gbp0(f.tax)}</td><td>${gbp0(a.tax)}</td></tr>`;
  }).join('');
}

function bandsList(bands) {
  let lower = 0;
  return bands.map(([upper, rate]) => {
    const t = `<tr><td>${lower === 0 ? `Up to ${gbp0(upper)}` : upper === Infinity ? `Over ${gbp0(lower)}` : `${gbp0(lower + 1)} – ${gbp0(upper)}`}</td><td>${+(rate * 100).toFixed(1)}%</td></tr>`;
    lower = upper;
    return t;
  }).join('');
}

const nationLinks = (base, suffix) => `<ul class="link-grid">${UK_NATION_LIST.map((n) => `<li><a href="${base}${n.slug}/">${esc(n.name)} ${suffix(n)}</a></li>`).join('')}</ul>`;
const taxOf = (n) => PROPERTY_TAX[n.tax];

function stampPage(n) {
  const t = taxOf(n);
  const s300 = propertyTax({ nation: n.slug, price: 300000 });
  const f300 = propertyTax({ nation: n.slug, price: 300000, firstTime: true });
  return {
    path: `${UK_STAMP}${n.slug}/`,
    title: `${n.slug === 'scotland' ? 'LBTT Calculator Scotland' : n.slug === 'wales' ? 'LTT Calculator Wales' : `Stamp Duty Calculator ${n.name}`} ${LABEL} – ${t.name}`,
    h1: `${n.name} ${n.tax === 'sdlt' ? 'Stamp Duty' : t.short} calculator`,
    description: `Work out ${t.name} on a home in ${n.name}, for first-time buyers, home movers and additional properties. A £300,000 home costs ${gbp0(s300.tax)}${f300.tax < s300.tax ? `, or ${gbp0(f300.tax)} for a first-time buyer` : ''}.`,
    lead: `Enter the price to see the ${t.name} you pay on a home in ${n.name}, including first-time buyer relief and the surcharge on additional properties.`,
    calc: ukStampForm({ nation: n.slug }),
    body: `<section><h2>${esc(t.name)} rates</h2><p>${esc(t.note)}</p>${table(['Price band', 'Rate'], bandsList(t.bands))}</section>
<section><h2>${esc(t.short)} on common prices</h2>${table(['Price', 'Home mover', 'First-time buyer', 'Additional property'], stampRows(n.slug))}
<p class="note">Rates from ${esc(t.office)} in force in December 2026.</p></section>
<section><h2>Mortgage repayments</h2><p>See your monthly repayments and the total cash you need, deposit plus ${esc(t.short)}, with the <a href="${UK_MORTGAGE_BASE}${n.slug}/">${esc(n.name)} mortgage calculator</a>.</p></section>
<section><h2>Other nations</h2>${nationLinks(UK_STAMP, (x) => `${taxOf(x).short} calculator`)}</section>`,
    faq: [
      { q: `How much is ${t.short} on a £300,000 house in ${n.name}?`, a: `${gbp0(s300.tax)} for a home mover${f300.tax < s300.tax ? ` and ${gbp0(f300.tax)} for a first-time buyer` : ''}. ${t.note}` },
      { q: `When do I pay ${t.short}?`, a: `Your solicitor or conveyancer files the return and pays the tax for you within ${n.tax === 'sdlt' ? '14' : '30'} days of completion. You need the money on top of your deposit.` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Stamp Duty', UK_STAMP], [n.name, null]],
  };
}

function stampHub() {
  const rows = UK_NATION_LIST.map((n) => {
    const s = propertyTax({ nation: n.slug, price: 300000 });
    const f = propertyTax({ nation: n.slug, price: 300000, firstTime: true });
    const a = propertyTax({ nation: n.slug, price: 300000, additional: true });
    return `<tr><td><a href="${UK_STAMP}${n.slug}/">${esc(n.name)}</a> (${esc(taxOf(n).short)})</td><td>${gbp0(s.tax)}</td><td>${gbp0(f.tax)}</td><td>${gbp0(a.tax)}</td></tr>`;
  }).join('');
  return {
    path: UK_STAMP,
    title: `Stamp Duty Calculator ${LABEL} – England, Scotland, Wales & NI`,
    h1: 'UK Stamp Duty calculator',
    description: 'Free Stamp Duty calculator for England and Northern Ireland, with Scotland’s LBTT and Wales’s LTT. Includes first-time buyer relief and the additional property surcharge.',
    lead: 'Choose where the property is and enter the price to see the Stamp Duty, LBTT or LTT you will pay, including first-time buyer relief.',
    calc: ukStampForm(),
    body: `<section><h2>Tax on a £300,000 home across the UK</h2>${table(['Nation', 'Home mover', 'First-time buyer', 'Additional property'], rows)}</section>
<section><h2>Calculators by nation</h2>${nationLinks(UK_STAMP, (x) => `${taxOf(x).short} calculator`)}</section>`,
    faq: [
      { q: 'Do first-time buyers pay Stamp Duty?', a: 'In England and Northern Ireland first-time buyers pay nothing up to £300,000 and 5% on the part between £300,000 and £500,000; above £500,000 normal rates apply. In Scotland the LBTT nil band rises to £175,000. Wales has no first-time buyer relief, but no one pays LTT up to £225,000.' },
      { q: 'Is Stamp Duty the same in Scotland and Wales?', a: 'No. Scotland has Land and Buildings Transaction Tax (LBTT) and Wales has Land Transaction Tax (LTT), each with their own bands and surcharges. Stamp Duty Land Tax applies only in England and Northern Ireland.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Stamp Duty', null]],
  };
}

// ---------- mortgage ----------

export function ukMortgageForm({ nation = null } = {}) {
  return `<form class="calc" data-calc="uk-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 300000, { prefix: '£', step: '1000' })}
    ${num('depositPct', 'Deposit', 10, { suffix: '%', step: '1', help: 'Most lenders need at least 5% to 10%.' })}
    ${num('ratePct', 'Interest rate', UK_MORTGAGE.rate, { suffix: '%', step: '0.01', help: `Default is ${UK_MORTGAGE.rateSource}.` })}
    ${select('years', 'Mortgage term', { 25: '25 years', 30: '30 years', 35: '35 years', 20: '20 years', 15: '15 years' }, 25)}
    ${select('type', 'Type', { repayment: 'Repayment', interestOnly: 'Interest only' }, 'repayment')}
    ${nationSelect(nation)}
  </div>
  <label class="check"><input type="checkbox" name="firstTime"> First-time buyer</label>
  <label class="check"><input type="checkbox" name="additional"> Additional property (second home or buy-to-let)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly repayment</span><strong data-out="payment">£0</strong><span class="sub">Mortgage <span data-out="loan"></span> · <span data-out="ltv"></span> loan to value</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Deposit</td><td data-out="deposit"></td></tr>
    <tr><td data-out="taxName">Stamp Duty</td><td data-out="tax"></td></tr>
    <tr class="net"><td>Cash needed (deposit + tax)</td><td data-out="cash"></td></tr>
  </tbody></table>
  <p class="meta">Total interest over the term: <b data-out="totalInterest"></b><span data-out="taxNote"></span></p>
</div>`;
}

function borrowRows() {
  return [30000, 40000, 50000, 70000, 100000].map((salary) => {
    const loan = salary * 4.5;
    const net = pay({ salary, frequency: 'monthly' }).perCheck.net;
    const m = monthlyRepayment(loan, UK_MORTGAGE.rate, 25);
    return `<tr><td>${gbp0(salary)}</td><td>${gbp0(net)}</td><td><b>${gbp0(loan)}</b></td><td>${gbp0(m)}</td></tr>`;
  }).join('');
}

function mortgageRows(slug) {
  return [200000, 250000, 300000, 400000, 500000].map((price) => {
    const m = ukMortgage({ nation: slug, price, depositPct: 10 });
    const f = ukMortgage({ nation: slug, price, depositPct: 10, firstTime: true });
    return `<tr><td>${gbp0(price)}</td><td>${gbp0(m.payment)}</td><td>${gbp0(m.tax.tax)}</td><td>${gbp0(m.cashNeeded)}</td><td>${gbp0(f.cashNeeded)}</td></tr>`;
  }).join('');
}

const borrowTable = () => table(['Salary', 'Take-home / month', 'Typical maximum (4.5× salary)', 'Repayment on that loan'], borrowRows()) +
  `<p class="note">Most lenders lend up to about 4.5 times your income (more for some professions and high earners) after checking your spending. Repayments over 25 years at ${UK_MORTGAGE.rate}%.</p>`;

function mortgagePage(n) {
  const t = taxOf(n);
  const m = ukMortgage({ nation: n.slug, price: 300000, depositPct: 10 });
  return {
    path: `${UK_MORTGAGE_BASE}${n.slug}/`,
    title: `Mortgage Calculator ${n.name} ${LABEL} – Repayments & ${t.short}`,
    h1: `${n.name} mortgage calculator`,
    description: `Free mortgage calculator for ${n.name}. A £300,000 home with a 10% deposit costs about ${gbp0(m.payment)} a month at ${UK_MORTGAGE.rate}% over 25 years, plus ${gbp0(m.tax.tax)} ${t.short}.`,
    lead: `See your monthly mortgage repayments in ${n.name} and the cash you need up front: your deposit plus ${t.name}.`,
    calc: ukMortgageForm({ nation: n.slug }),
    body: `<section><h2>Repayments and upfront costs in ${esc(n.name)}</h2>${table(['Price', 'Monthly repayment', t.short, 'Cash needed', 'First-time buyer cash'], mortgageRows(n.slug))}
<p class="note">10% deposit, 25-year repayment mortgage at ${UK_MORTGAGE.rate}% (${esc(UK_MORTGAGE.rateSource)}). Legal fees, surveys and lender fees are extra.</p></section>
<section><h2>How much can I borrow?</h2>${borrowTable()}</section>
<section><h2>${esc(t.name)}</h2><p>${esc(t.note)} See the full table in the <a href="${UK_STAMP}${n.slug}/">${esc(n.name)} ${esc(t.short)} calculator</a>.</p></section>
<section><h2>Other nations</h2>${nationLinks(UK_MORTGAGE_BASE, () => 'mortgage calculator')}</section>`,
    faq: [
      { q: `What are the repayments on a £300,000 house in ${n.name}?`, a: `With a 10% deposit (${gbp0(m.deposit)}) and a ${UK_MORTGAGE.rate}% rate over 25 years, about ${gbp0(m.payment)} a month. Add ${gbp0(m.tax.tax)} ${t.short} for a home mover, so ${gbp0(m.cashNeeded)} in cash before fees.` },
      { q: 'Should I choose a repayment or interest-only mortgage?', a: 'A repayment mortgage pays off the loan by the end of the term. Interest-only is cheaper each month, but you still owe the whole loan at the end and need a plan to repay it; most lenders only offer it with a large deposit.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Mortgage calculator', UK_MORTGAGE_BASE], [n.name, null]],
  };
}

function mortgageHub() {
  const m = ukMortgage({ nation: 'england', price: 300000, depositPct: 10 });
  return {
    path: UK_MORTGAGE_BASE,
    title: `Mortgage Calculator UK ${LABEL} – Monthly Repayments & Stamp Duty`,
    h1: 'UK mortgage calculator',
    description: `Free UK mortgage repayment calculator with Stamp Duty, LBTT and LTT. £270,000 over 25 years at ${UK_MORTGAGE.rate}% is about ${gbp0(m.payment)} a month.`,
    lead: 'Work out your monthly mortgage repayments and the cash you need up front, deposit plus Stamp Duty, anywhere in the UK.',
    calc: ukMortgageForm(),
    body: `<section><h2>How much can I borrow?</h2>${borrowTable()}</section>
<section><h2>Mortgage calculators by nation</h2>${nationLinks(UK_MORTGAGE_BASE, () => 'mortgage calculator')}</section>`,
    faq: [
      { q: 'How are mortgage repayments calculated?', a: 'Interest is charged monthly at the yearly rate divided by 12. Each repayment covers that month’s interest plus part of the loan, so a repayment mortgage is cleared at the end of the term.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Mortgage calculator', null]],
  };
}

export function buildUkPages() {
  return [
    payHub(), scotlandPayPage(), hourlyPage(), salaryHub(), ...UK_SALARY_AMOUNTS.map(salaryPage),
    stampHub(), ...UK_NATION_LIST.map(stampPage),
    mortgageHub(), ...UK_NATION_LIST.map(mortgagePage),
  ].map((pg) => ({ ...pg, region: 'uk', group: 'uk' }));
}

export function ukMethodology() {
  return `<section id="united-kingdom"><h2>United Kingdom</h2><ul>
<li><b>Sources:</b> ${esc(UK_SOURCES)}.</li>
<li><b>Income tax:</b> standard tax code 1257L, with the personal allowance withdrawn above £100,000. Scottish taxpayers use the Scottish bands. Taxable benefits, other income and the marriage allowance are not included.</li>
<li><b>National Insurance:</b> Class 1 employee rates on yearly earnings. Payroll works it out per pay period, so pay that varies month to month can change the total slightly.</li>
<li><b>Pension:</b> contributions are taken before income tax (net pay arrangement), or before income tax and National Insurance if you choose salary sacrifice. Relief-at-source schemes give the same result after you claim any higher-rate relief.</li>
<li><b>Student loans:</b> thresholds from 6 April 2026; 9% (6% for Postgraduate Loans) of earnings above them.</li>
<li><b>Property taxes:</b> Stamp Duty Land Tax (England and Northern Ireland), LBTT (Scotland) and LTT (Wales) residential rates in force in December 2026. The non-resident surcharge and special reliefs are not calculated.</li>
<li><b>Mortgages:</b> monthly repayments with interest at the yearly rate divided by 12.</li></ul></section>`;
}
