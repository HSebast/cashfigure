// Ireland section (/ie/): take-home pay (income tax, USC, PRSI), hourly pay, "salary after tax" pages, mortgage with
// stamp duty, VAT, car loan and compound interest. Every number comes from the same engine the browser uses (src/ireland.js).
import { IE_TAX, IE_YEAR, IE_YEARS, IE_FREQUENCIES, IE_STATUSES, IE_MORTGAGE, IE_VAT_RATES, IE_SOURCES } from '../data/ireland.js';
import { calculateIePay, ieMortgage, ieStampDuty, repayment } from '../ireland.js';
import { addRemoveTax, carLoan } from '../intl.js';
import { carForm, compoundPage } from './intl.js';
import { select, num } from '../forms.js';
import { hourlyRateLinks } from '../data/hourly-rates.js';

export const IE_PAY = '/ie/take-home-pay-calculator/';
export const IE_HOURLY = '/ie/hourly-pay-calculator/';
export const IE_SALARY = '/ie/salary-after-tax/';
export const IE_MORTGAGE_PATH = '/ie/mortgage-calculator/';
export const IE_VAT = '/ie/vat-calculator/';
export const IE_CAR = '/ie/car-loan-calculator/';
export const IE_COMPOUND = '/ie/compound-interest-calculator/';

const eur0 = (n) => '€' + Math.round(n).toLocaleString('en-IE');
const eur = (n) => '€' + n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const T = IE_TAX[IE_YEAR];
const LABEL = T.label;
const PREV = IE_TAX[IE_YEAR - 1];
const pay = (o) => calculateIePay({ year: IE_YEAR, ...o });
const CRUMB = ['Ireland', IE_PAY];

export const IE_LINKS = [['Take-home pay calculator', IE_PAY], ['Hourly pay calculator', IE_HOURLY], ['Salary after tax', IE_SALARY], ['Mortgage calculator', IE_MORTGAGE_PATH], ['VAT calculator', IE_VAT], ['Car loan calculator', IE_CAR], ['Compound interest calculator', IE_COMPOUND]];
const links = (self) => `<section><h2>More Irish calculators</h2><ul class="link-grid">${IE_LINKS.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

export const IE_SALARY_AMOUNTS = [25000, 28000, 30000, 32000, 35000, 38000, 40000, 42000, 45000, 48000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 110000, 120000, 130000, 150000, 200000];

// ---------- take-home pay ----------

export function iePayForm({ mode = 'salary', salary = 45000, rate = 18 } = {}) {
  return `<form class="calc" data-calc="ie-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Gross annual salary', salary, { prefix: '€', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', rate, { prefix: '€', step: '0.01', help: `Minimum wage: ${eur(T.minWage.adult)} an hour from ${T.minWage.since}.` })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Hours per week', 39, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${select('overtimeRate', 'Overtime paid at', { 1: 'Normal rate', 1.5: 'Time and a half', 2: 'Double time' }, 1.5)}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(IE_FREQUENCIES).map(([k, v]) => [k, v.label])), 'monthly')}
    ${select('status', 'Tax status', IE_STATUSES, 'single')}
    ${select('taxYear', 'Tax year', Object.fromEntries(IE_YEARS.map((y) => [y, String(y)])), IE_YEAR)}
  </div>
  <details class="more">
    <summary>Pension &amp; rent credit</summary>
    <div class="grid">
      ${num('pensionPct', 'Pension contribution', 0, { suffix: '%', step: '0.5', help: 'Gets income tax relief at your highest rate. USC and PRSI are still charged on it.' })}
    </div>
    <label class="check"><input type="checkbox" name="rent"> I rent my home (claim the rent tax credit)</label>
  </details>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per month</span></span><strong data-out="netPer">€0</strong><span class="sub"><span data-out="netAnnual">€0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per pay</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i>Income tax (PAYE)</td><td data-out="per.tax"></td><td data-out="annual.tax"></td></tr>
      <tr class="tax"><td><i class="dot st"></i>USC</td><td data-out="per.usc"></td><td data-out="annual.usc"></td></tr>
      <tr class="tax"><td><i class="dot ss"></i>PRSI</td><td data-out="per.prsi"></td><td data-out="annual.prsi"></td></tr>
      <tr data-row="pension"><td><i class="dot ret"></i>Pension</td><td data-out="per.pension"></td><td data-out="annual.pension"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
    </tbody>
  </table>
  <p class="meta">Average rate (tax + USC + PRSI): <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b></p>
</div>`;
}

const salaryRows = (amounts) => amounts.map((s) => {
  const r = pay({ salary: s, frequency: 'annual' });
  return tr([`<a href="${IE_SALARY}${s}/">${eur0(s)}</a>`, eur0(r.annual.tax), eur0(r.annual.usc), eur0(r.annual.prsi), `<b>${eur0(r.annual.net / 12)}</b>`]);
}).join('');
const salaryTable = (amounts) => table(['Salary', 'Income tax', 'USC', 'PRSI', 'Take-home / month'], salaryRows(amounts));

function ratesSection() {
  const usc = T.usc.bands.map(([upper, rate], i, a) => tr([i === 0 ? `Up to ${eur0(upper)}` : upper === Infinity ? `Over ${eur0(a[i - 1][0])}` : `${eur0(a[i - 1][0] + 1)} – ${eur0(upper)}`, `${(rate * 100).toFixed(1).replace('.0', '')}%`])).join('');
  return `<section><h2>Income tax rates and credits ${LABEL}</h2>${table(['', 'Single', 'Married, one income', 'Single parent'], [
    tr(['20% on income up to', eur0(T.band.single), eur0(T.band.married), eur0(T.band.singleParent)]),
    tr(['40% on income above that', '✓', '✓', '✓']),
    tr(['Personal tax credit', eur0(T.credits.personal), eur0(T.credits.personal * 2), eur0(T.credits.personal)]),
    tr(['Employee (PAYE) credit', eur0(T.credits.employee), eur0(T.credits.employee), eur0(T.credits.employee)]),
    tr(['Single person child carer credit', '–', '–', eur0(T.credits.singleParent)]),
  ].join(''))}
<p class="note">Budget ${LABEL} raised the standard rate band by €2,500 (from ${eur0(PREV.band.single)} for a single person) and each main credit by €125 (from ${eur0(PREV.credits.personal)}).</p></section>
<section><h2>USC rates ${LABEL}</h2>${table(['Income', 'USC rate'], usc)}
<p class="note">No USC is due if your total income is ${eur0(T.usc.exempt)} or less. Reduced rates apply to medical card holders and people aged 70 or over earning up to €60,000.</p></section>
<section><h2>PRSI ${LABEL}</h2><p>Most employees pay Class A1 PRSI on all their earnings: ${T.prsi.note}. Nothing is due if you earn €${T.prsi.exemptWeekly} a week or less, and a PRSI credit of up to €${T.prsi.creditMax} a week reduces it for earnings up to €${T.prsi.creditTo}. The calculator uses the average rate for the year.</p></section>`;
}

const payFaq = () => {
  const a = pay({ salary: 45000, frequency: 'monthly' });
  const b = pay({ salary: 45000, frequency: 'annual', year: IE_YEAR - 1 });
  return [
    { q: 'How much is €45,000 after tax in Ireland?', a: `In ${LABEL} a single person on €45,000 takes home ${eur0(a.annual.net)} a year, or ${eur0(a.perCheck.net)} a month, after ${eur0(a.annual.tax)} income tax, ${eur0(a.annual.usc)} USC and ${eur0(a.annual.prsi)} PRSI. That is ${eur0(a.annual.net - b.annual.net)} a year more than in ${IE_YEAR - 1}.` },
    { q: 'How is income tax calculated in Ireland?', a: `Income up to the standard rate band (${eur0(T.band.single)} for a single person in ${LABEL}) is taxed at 20%, and the rest at 40%. Your tax credits are then subtracted: a single employee gets ${eur0(T.credits.personal)} personal credit and ${eur0(T.credits.employee)} employee credit, so ${eur0(T.credits.personal + T.credits.employee)} a year less tax.` },
    { q: 'What is USC?', a: `The Universal Social Charge is a separate tax on gross income: 0.5%, 2%, 3% and 8% in bands. It is not reduced by tax credits or pension contributions. Nobody with income of ${eur0(T.usc.exempt)} or less pays it.` },
    { q: 'Do married couples pay less tax in Ireland?', a: `Married couples and civil partners taxed jointly get double the personal credit and, with one income, a standard rate band of ${eur0(T.band.married)}. With two incomes the joint band can go up to ${eur0(T.band.twoIncomesMax)}, depending on the lower earner’s income.` },
    { q: 'What tax year does this use?', a: `The Irish tax year is the calendar year. The calculator uses ${LABEL} rates by default, from Budget ${LABEL}. Pick ${IE_YEAR - 1} in the form to compare.` },
  ];
};

function payHub() {
  const ex = pay({ salary: 45000, frequency: 'monthly' });
  return {
    path: IE_PAY,
    title: `Salary Calculator Ireland ${LABEL} – Take-Home Pay After Tax, USC & PRSI`,
    h1: 'Ireland take-home pay calculator',
    description: `Free Irish salary and tax calculator for ${LABEL}. See your take-home pay after income tax, USC and PRSI, weekly or monthly. €45,000 is about ${eur0(ex.perCheck.net)} a month after tax.`,
    lead: `Enter your salary or hourly rate to see your net pay after PAYE income tax, USC and PRSI, with the ${LABEL} Budget rates and tax credits.`,
    calc: iePayForm(),
    body: `<section><h2>Take-home pay by salary (${LABEL})</h2>${salaryTable([30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 100000])}
<p class="note">Single PAYE employee with personal and employee tax credits, no pension. See <a href="${IE_SALARY}">every salary from ${eur0(IE_SALARY_AMOUNTS[0])} to ${eur0(IE_SALARY_AMOUNTS.at(-1))}</a>.</p></section>
${ratesSection()}
<section><h2>How your pay is calculated</h2><ol class="steps">
<li><b>Gross pay.</b> Your salary, or hourly rate × hours × 52 weeks plus overtime.</li>
<li><b>Pension.</b> Your contributions are taken before income tax, but USC and PRSI are still charged on them.</li>
<li><b>Income tax.</b> 20% up to your standard rate band and 40% above it, minus your tax credits.</li>
<li><b>USC.</b> 0.5% to 8% in bands on your gross pay.</li>
<li><b>PRSI.</b> About 4.4% of all your pay once you earn over €352 a week.</li></ol></section>
${links(IE_PAY)}`,
    faq: payFaq(),
    crumbs: [['Ireland', null]],
  };
}

const hourlyRows = () => [T.minWage.adult, 16, 18, 20, 25, 30, 40].map((rate) => {
  const r = pay({ mode: 'hourly', rate, hoursPerWeek: 39, frequency: 'weekly' });
  return tr([eur(rate), eur0(rate * 39), `<b>${eur0(r.perCheck.net)}</b>`, eur0(r.annual.net / 12)]);
}).join('');

function hourlyPage() {
  const mw = pay({ mode: 'hourly', rate: T.minWage.adult, hoursPerWeek: 39, frequency: 'weekly' });
  const r20 = pay({ mode: 'hourly', rate: 20, hoursPerWeek: 39, frequency: 'weekly' });
  return {
    path: IE_HOURLY,
    title: `Hourly Pay Calculator Ireland ${LABEL} – Hourly Rate After Tax`,
    h1: 'Ireland hourly pay calculator',
    description: `Free Irish hourly wage calculator for ${LABEL}. Enter your hourly rate and hours to see weekly take-home pay after tax, USC and PRSI. €20 an hour for 39 hours is about ${eur0(r20.perCheck.net)} a week.`,
    lead: 'Enter your hourly rate, weekly hours and any overtime to see your take-home pay per week or month after income tax, USC and PRSI.',
    calc: iePayForm({ mode: 'hourly' }),
    body: `<section><h2>Hourly rate after tax (39-hour week)</h2>${table(['Hourly rate', 'Gross per week', 'Take-home per week', 'Take-home per month'], hourlyRows())}
<p class="note">${LABEL} rates, single person, no pension.</p></section>
<section><h2>Minimum wage in Ireland</h2><p>The national minimum wage is <b>${eur(T.minWage.adult)}</b> an hour from ${T.minWage.since} (${eur(PREV.minWage.adult)} in ${IE_YEAR - 1}). Full-time at 39 hours that is ${eur0(T.minWage.adult * 39)} a week before tax and about ${eur0(mw.perCheck.net)} after tax, USC and PRSI.</p></section>
<section><h2>Overtime and Sunday pay</h2><p>Irish law does not set an overtime rate: your contract or a sectoral employment order decides whether extra hours are paid at time and a half or double time. Sunday work must be paid with a premium, extra time off or a higher rate. Choose your overtime rate in the calculator.</p></section>
${hourlyRateLinks('ie')}
${links(IE_HOURLY)}`,
    faq: [
      { q: 'How much is €20 an hour after tax in Ireland?', a: `For a 39-hour week, €20 an hour is ${eur0(20 * 39)} a week before tax and about ${eur0(r20.perCheck.net)} after income tax, USC and PRSI in ${LABEL}.` },
      { q: `How much is the minimum wage after tax in ${LABEL}?`, a: `At ${eur(T.minWage.adult)} an hour for 39 hours you earn ${eur0(T.minWage.adult * 39)} a week and keep about ${eur0(mw.perCheck.net)}.` },
    ],
    crumbs: [CRUMB, ['Hourly pay', null]],
  };
}

function salaryHub() {
  return {
    path: IE_SALARY,
    title: `Salary After Tax Ireland ${LABEL} – Take-Home Pay Table`,
    h1: 'Salary after tax in Ireland',
    description: `Take-home pay for every salary from ${eur0(IE_SALARY_AMOUNTS[0])} to ${eur0(IE_SALARY_AMOUNTS.at(-1))} in Ireland in ${LABEL}: income tax, USC, PRSI and monthly net pay.`,
    lead: `How much you keep from your salary after income tax, USC and PRSI with the ${LABEL} Budget rates. Pick a salary for the full breakdown.`,
    calc: iePayForm(),
    body: `<section><h2>Salary after tax table (${LABEL})</h2>${salaryTable(IE_SALARY_AMOUNTS)}
<p class="note">Single PAYE employee, no pension or rent credit.</p></section>
${links(IE_SALARY)}`,
    faq: payFaq().slice(0, 3),
    crumbs: [CRUMB, ['Salary after tax', null]],
  };
}

function salaryPage(amount) {
  const r = pay({ salary: amount, frequency: 'annual' });
  const m = pay({ salary: amount, status: 'married', frequency: 'annual' });
  const pen = pay({ salary: amount, pensionPct: 5, frequency: 'annual' });
  const prev = pay({ salary: amount, frequency: 'annual', year: IE_YEAR - 1 });
  const i = IE_SALARY_AMOUNTS.indexOf(amount);
  const k = eur0(amount);
  const rows = [['Year', 1], ['Month', 12], ['Fortnight', 26], ['Week', 52]].map(([l, d]) => tr([l, eur(r.annual.gross / d), eur(r.annual.tax / d), eur(r.annual.usc / d), eur(r.annual.prsi / d), `<b>${eur(r.annual.net / d)}</b>`])).join('');
  return {
    path: `${IE_SALARY}${amount}/`,
    title: `${k} After Tax Ireland (${LABEL}) – Take-Home Pay`,
    h1: `${k} after tax in Ireland`,
    description: `On a ${k} salary in Ireland you take home ${eur0(r.annual.net)} a year in ${LABEL}, or ${eur0(r.annual.net / 12)} a month, after ${eur0(r.annual.tax)} income tax, ${eur0(r.annual.usc)} USC and ${eur0(r.annual.prsi)} PRSI.`,
    lead: `A ${k} salary leaves you ${eur0(r.annual.net / 12)} a month after tax, USC and PRSI in ${LABEL}. Here is the breakdown, and what changes if you are married or pay into a pension.`,
    calc: iePayForm({ salary: amount }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Period', 'Gross', 'Income tax', 'USC', 'PRSI', 'Take-home'], rows)}
<p class="note">Single PAYE employee. Average rate ${pct1(r.effectiveRate)}; marginal rate on your next euro ${pct1(r.marginalRate)}.</p></section>
<section><h2>Married, pension and last year</h2><ul>
<li><b>Married, one income:</b> ${eur0(m.annual.net)} a year (${eur0(m.annual.net / 12)} a month), ${eur0(m.annual.net - r.annual.net)} more than a single person.</li>
<li><b>With a 5% pension contribution:</b> ${eur0(pen.annual.pension)} goes into your pension and you take home ${eur0(pen.annual.net / 12)} a month, only ${eur0((r.annual.net - pen.annual.net) / 12)} less, thanks to tax relief.</li>
<li><b>Compared with ${IE_YEAR - 1}:</b> ${eur0(r.annual.net - prev.annual.net)} a year more after the Budget ${LABEL} changes.</li></ul></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${IE_SALARY_AMOUNTS.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== amount).map((a) => `<li><a href="${IE_SALARY}${a}/">${eur0(a)} after tax</a></li>`).join('')}<li><a href="${IE_SALARY}">All salaries</a></li></ul></section>
${links(null)}`,
    faq: [
      { q: `How much is ${k} after tax per month in Ireland?`, a: `About ${eur0(r.annual.net / 12)} a month (${eur0(r.annual.net / 52)} a week) for a single person in ${LABEL}.` },
      { q: `How much tax do I pay on ${k} in Ireland?`, a: `${eur0(r.annual.tax)} income tax, ${eur0(r.annual.usc)} USC and ${eur0(r.annual.prsi)} PRSI: ${eur0(r.annual.tax + r.annual.usc + r.annual.prsi)} in total, or ${pct1(r.effectiveRate)} of your salary.` },
    ],
    crumbs: [CRUMB, ['Salary after tax', IE_SALARY], [k, null]],
  };
}

// ---------- mortgage ----------

export function ieMortgageForm() {
  return `<form class="calc" data-calc="ie-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 400000, { prefix: '€', step: '1000' })}
    ${num('depositPct', 'Deposit', 10, { suffix: '%', step: '1', help: 'At least 10% for most buyers (30% for buy-to-let).' })}
    ${num('ratePct', 'Interest rate', IE_MORTGAGE.rate, { suffix: '%', step: '0.01', help: `Default is ${IE_MORTGAGE.rateSource}.` })}
    ${select('years', 'Mortgage term', { 35: '35 years', 30: '30 years', 25: '25 years', 20: '20 years', 15: '15 years' }, 30)}
    ${num('income', 'Gross household income (optional)', 0, { prefix: '€', step: '1000', help: 'To check the Central Bank borrowing limit.' })}
  </div>
  <label class="check"><input type="checkbox" name="firstTime" checked> First-time buyer</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly repayment</span><strong data-out="payment">€0</strong><span class="sub">Mortgage <span data-out="loan"></span> · <span data-out="ltv"></span> loan to value</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Deposit</td><td data-out="deposit"></td></tr>
    <tr><td>Stamp duty</td><td data-out="stampDuty"></td></tr>
    <tr class="net"><td>Cash needed (deposit + stamp duty)</td><td data-out="cash"></td></tr>
  </tbody></table>
  <p class="meta">Total interest over the term: <b data-out="totalInterest"></b></p>
${'  <p class="meta warn" data-out="warn" hidden></p>'}
</div>`;
}

function mortgagePage() {
  const ex = ieMortgage({ price: 400000 });
  const priceRows = [250000, 300000, 350000, 400000, 500000, 600000].map((price) => {
    const m = ieMortgage({ price });
    return tr([eur0(price), eur0(m.deposit), `<b>${eur0(m.payment)}</b>`, eur0(m.stampDuty), eur0(m.cashNeeded)]);
  }).join('');
  const borrowRows = [40000, 50000, 60000, 80000, 100000, 120000].map((income) => {
    const loan = income * IE_MORTGAGE.lti.firstTime;
    return tr([eur0(income), `<b>${eur0(loan)}</b>`, eur0(loan / 0.9), eur0(repayment(loan, IE_MORTGAGE.rate, 30))]);
  }).join('');
  return {
    path: IE_MORTGAGE_PATH,
    title: `Mortgage Calculator Ireland ${LABEL} – Repayments, Stamp Duty & How Much Can I Borrow`,
    h1: 'Ireland mortgage calculator',
    description: `Free Irish mortgage repayment calculator. A €400,000 home with a 10% deposit costs about ${eur0(ex.payment)} a month at ${IE_MORTGAGE.rate}% over 30 years, plus ${eur0(ex.stampDuty)} stamp duty. Includes the Central Bank 4× income limit.`,
    lead: 'Work out your monthly mortgage repayments, the stamp duty and deposit you need, and how much you can borrow under the Central Bank rules.',
    calc: ieMortgageForm(),
    body: `<section><h2>Repayments by house price</h2>${table(['Price', 'Deposit (10%)', 'Monthly repayment', 'Stamp duty', 'Cash needed'], priceRows)}
<p class="note">30-year mortgage at ${IE_MORTGAGE.rate}% (${IE_MORTGAGE.rateSource}). Legal fees, surveys and valuation fees are extra.</p></section>
<section><h2>How much can I borrow in Ireland?</h2>${table(['Gross household income', 'Maximum loan (4×)', 'Price with 10% deposit', 'Monthly repayment'], borrowRows)}
<p class="note">Central Bank mortgage measures: first-time buyers can borrow up to ${IE_MORTGAGE.lti.firstTime} times gross income and second and later buyers ${IE_MORTGAGE.lti.secondTime} times, with a deposit of at least 10% (30% for buy-to-let). Banks can make a limited number of exceptions.</p></section>
<section><h2>Stamp duty on homes</h2><p>Residential stamp duty is 1% of the price up to €1 million, 2% on the part between €1 million and €1.5 million, and 6% above €1.5 million. On new homes it is charged on the price excluding VAT. A €400,000 home pays ${eur0(ieStampDuty(400000))}.</p></section>
<section><h2>Help to Buy</h2><p>First-time buyers of a new or self-built home can get back up to 10% of the price, to a maximum of ${eur0(IE_MORTGAGE.helpToBuy)} from Budget ${LABEL}, from income tax and DIRT paid in the last four years. It can be used towards the deposit.</p></section>
${links(IE_MORTGAGE_PATH)}`,
    faq: [
      { q: 'What are the repayments on a €400,000 mortgage in Ireland?', a: `A €400,000 loan over 30 years at ${IE_MORTGAGE.rate}% costs about ${eur0(repayment(400000, IE_MORTGAGE.rate, 30))} a month. Over 35 years it is about ${eur0(repayment(400000, IE_MORTGAGE.rate, 35))}.` },
      { q: 'How much deposit do I need in Ireland?', a: 'At least 10% of the price for first-time and second-time buyers, and 30% for buy-to-let investors. Help to Buy can cover part of it on new homes.' },
      { q: 'How much stamp duty will I pay?', a: 'For most homes 1% of the price: €3,000 on a €300,000 home and €5,000 on €500,000. Above €1 million the rate rises to 2%, and to 6% above €1.5 million.' },
    ],
    crumbs: [CRUMB, ['Mortgage calculator', null]],
  };
}

// ---------- VAT ----------

export function ieVatForm() {
  return `<form class="calc" data-calc="ie-vat" novalidate>
  <div class="grid">
    ${num('amount', 'Amount', 100, { prefix: '€', step: '0.01' })}
    ${select('rate', 'VAT rate', IE_VAT_RATES, 23)}
    ${select('mode', 'The amount is', { add: 'Net (add VAT)', remove: 'Gross (remove VAT)' }, 'add')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label"><span data-out="grossLabel">Total</span></span><strong data-out="headline">-</strong></div>
  <table class="breakdown"><tbody><tr><td>Net amount (excluding VAT)</td><td data-out="net"></td></tr><tr><td>VAT</td><td data-out="tax"></td></tr><tr class="net"><td>Gross amount (including VAT)</td><td data-out="gross"></td></tr></tbody></table>
</div>`;
}

function vatPage() {
  const rows = [10, 50, 100, 500, 1000].map((a) => tr([eur(a), eur(addRemoveTax(a, 23).gross), eur(addRemoveTax(a, 13.5).gross), eur(addRemoveTax(a, 9).gross), eur(addRemoveTax(a, 23, 'remove').net)])).join('');
  return {
    path: IE_VAT,
    title: 'VAT Calculator Ireland – Add or Remove VAT at 23%, 13.5% & 9%',
    h1: 'Ireland VAT calculator',
    description: 'Free Irish VAT calculator. Add VAT to a net price or remove it from a gross price at 23%, 13.5%, 9%, 4.8% or 0%. €100 plus 23% VAT is €123.',
    lead: 'Add VAT to a price or take it out, at any Irish VAT rate.',
    calc: ieVatForm(),
    body: `<section><h2>VAT on common amounts</h2>${table(['Net', '+23%', '+13.5%', '+9%', 'Remove 23% from this gross'], rows)}</section>
<section><h2>Irish VAT rates</h2>${table(['Rate', 'Applies to (examples)'], [
      tr(['23%', 'Most goods and services: cars, electronics, adult clothing, alcohol, soft drinks, professional services']),
      tr(['13.5%', 'Construction and property, hotel accommodation, cleaning, heating oil, short-term car hire']),
      tr(['9%', 'Gas and electricity, restaurant and catering food, hot takeaways and hairdressing (from 1 July 2026), newspapers, sporting facilities']),
      tr(['4.8%', 'Livestock (cattle, sheep, pigs) and horses for food production']),
      tr(['0%', 'Most food, children’s clothes and shoes, oral medicines, books and e-books']),
    ].join(''))}</section>
<section><h2>How to calculate VAT</h2><ol class="steps"><li><b>Add VAT:</b> net × (1 + rate). €100 at 23% = €123.</li><li><b>Remove VAT:</b> gross ÷ (1 + rate). €123 ÷ 1.23 = €100.</li><li><b>VAT in a gross price:</b> gross − gross ÷ (1 + rate). In €123 there is €23 of VAT.</li></ol></section>
${links(IE_VAT)}`,
    faq: [
      { q: 'What is the VAT rate in Ireland?', a: 'The standard rate is 23%. Reduced rates of 13.5% and 9% and a 0% rate apply to specific goods and services, and 4.8% to livestock.' },
      { q: 'When must a business register for VAT in Ireland?', a: 'When turnover is over €85,000 a year for goods or €42,500 for services (thresholds from 1 January 2025). Registering below the threshold is optional.' },
      { q: 'Did VAT on restaurants change in 2026?', a: 'Yes. From 1 July 2026 food and non-alcoholic drinks served in restaurants, cafés and hot takeaways, and hairdressing, moved from 13.5% to 9%. Alcohol stays at 23%.' },
    ],
    crumbs: [CRUMB, ['VAT calculator', null]],
  };
}

// ---------- car loan ----------

function carPage() {
  const ex = carLoan({ price: 30000, deposit: 5000, fees: 400, ratePct: 7.9, months: 60 });
  const pcp = carLoan({ price: 30000, deposit: 5000, fees: 400, ratePct: 7.9, months: 36, balloonPct: 40 });
  const rows = [10000, 15000, 20000, 30000, 40000].map((loan) => tr([eur0(loan), ...[36, 48, 60, 84].map((months) => eur0(carLoan({ price: loan, ratePct: 7.9, months }).payment))])).join('');
  return {
    path: IE_CAR,
    title: 'Car Loan Calculator Ireland – Monthly Repayments, HP & PCP',
    h1: 'Ireland car loan calculator',
    description: `Free Irish car loan calculator for bank and credit union loans, hire purchase and PCP. A €30,000 car with €5,000 deposit at 7.9% APR over 5 years is about ${eur0(ex.payment)} a month.`,
    lead: 'Work out the monthly repayment, total interest and total cost of a car loan, hire purchase or PCP deal.',
    calc: carForm('ie'),
    body: `<section><h2>Monthly repayments by amount borrowed (7.9% APR)</h2>${table(['Amount borrowed', '3 years', '4 years', '5 years', '7 years'], rows)}</section>
<section><h2>Loan vs PCP on a €30,000 car</h2><p>With a €5,000 deposit at 7.9%, a 5-year loan or hire purchase costs ${eur0(ex.payment)} a month and you own the car at the end. A 3-year PCP with a 40% final payment costs ${eur0(pcp.payment)} a month, but you then pay ${eur0(pcp.balloon)} to keep the car, trade it in or hand it back.</p></section>
${links(IE_CAR)}`,
    faq: [
      { q: 'What interest rate will I get on a car loan in Ireland?', a: 'Credit unions and banks usually charge about 6% to 10% APR on personal car loans, and dealer finance (HP or PCP) can be lower on new cars. Your credit history and the loan term change it most.' },
      { q: 'Is HP or PCP better in Ireland?', a: 'Hire purchase spreads the whole price over the term and you own the car at the end. PCP has lower monthly payments because part of the price is left as a final payment, but you pay interest on that amount too.' },
    ],
    crumbs: [CRUMB, ['Car loan calculator', null]],
  };
}

function compound() {
  return compoundPage({
    path: IE_COMPOUND, sym: '€', fmt: eur0, country: 'Ireland', calc: 'compound-eur',
    title: 'Compound Interest Calculator Ireland – Savings & Deposit Growth', h1: 'Compound interest calculator (Ireland)',
    crumbs: [CRUMB, ['Compound interest calculator', null]], linksTitle: 'More Irish calculators', linkList: IE_LINKS,
    extra: '<section><h2>Tax on savings in Ireland</h2><p>Interest on Irish deposit accounts is taxed at source by DIRT (Deposit Interest Retention Tax) at 33%. Investment funds and ETFs pay exit tax, cut to 35% from 1 January 2027, and a new Personal Investment Account with a lower tax rate is planned from July 2027. Deposits are protected up to €100,000 per person per bank.</p></section>',
    faq: [{ q: 'Is interest taxed in Ireland?', a: 'Yes. Banks deduct DIRT at 33% from deposit interest before paying it, so your real return is about two thirds of the advertised rate. Enter the after-tax rate in the calculator to see what you keep.' }],
  });
}

export function buildIrelandPages() {
  return [
    payHub(), hourlyPage(), salaryHub(), ...IE_SALARY_AMOUNTS.map(salaryPage),
    mortgagePage(), vatPage(), carPage(), compound(),
  ].map((pg) => ({ ...pg, region: 'ie', group: 'ie' }));
}

export function irelandMethodology() {
  return `<section id="ireland"><h2>Ireland</h2><ul>
<li><b>Sources:</b> ${IE_SOURCES}.</li>
<li><b>Income tax:</b> 20% up to the standard rate band and 40% above, less the personal and employee (PAYE) credits, and the single person child carer and rent credits when selected. Married couples are shown with one income, assessed jointly. Other credits, benefits in kind and other income are not included.</li>
<li><b>USC and PRSI:</b> USC bands on gross pay; Class A1 employee PRSI with the weekly exemption and PRSI credit, using the average rate for the year because the rate rises each 1 October.</li>
<li><b>Pension:</b> employee contributions get income tax relief at the marginal rate (within the age-related limits) but not USC or PRSI relief.</li>
<li><b>Mortgages:</b> monthly repayments, residential stamp duty and the Central Bank loan-to-income limits.</li></ul></section>`;
}
