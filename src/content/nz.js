// New Zealand section (/nz/): PAYE take-home pay, hourly pay, "salary after tax" pages, GST, KiwiSaver, mortgage,
// car loan and compound interest. Every number comes from the same engine the browser uses (src/nz.js).
import { NZ_TAX, NZ_YEAR, NZ_FREQUENCIES, NZ_GST, NZ_MORTGAGE, NZ_SOURCES } from '../data/nz.js';
import { calculateNzPay, kiwisaver, nzMortgage, ietc } from '../nz.js';
import { addRemoveTax, carLoan } from '../intl.js';
import { carForm, compoundPage } from './intl.js';
import { select, num } from '../forms.js';
import { hourlyRateLinks } from '../data/hourly-rates.js';

export const NZ_PAY = '/nz/take-home-pay-calculator/';
export const NZ_HOURLY = '/nz/hourly-pay-calculator/';
export const NZ_SALARY = '/nz/salary-after-tax/';
export const NZ_GST_PATH = '/nz/gst-calculator/';
export const NZ_KIWISAVER = '/nz/kiwisaver-calculator/';
export const NZ_MORTGAGE_PATH = '/nz/mortgage-calculator/';
export const NZ_CAR = '/nz/car-loan-calculator/';
export const NZ_COMPOUND = '/nz/compound-interest-calculator/';

const nzd0 = (n) => '$' + Math.round(n).toLocaleString('en-NZ');
const nzd = (n) => '$' + n.toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const T = NZ_TAX[NZ_YEAR];
const LABEL = T.label;
const KS = T.kiwisaver;
const pay = (o) => calculateNzPay({ year: NZ_YEAR, ...o });
const CRUMB = ['New Zealand', NZ_PAY];

export const NZ_LINKS = [['Take-home pay (PAYE) calculator', NZ_PAY], ['Hourly pay calculator', NZ_HOURLY], ['Salary after tax', NZ_SALARY], ['GST calculator', NZ_GST_PATH], ['KiwiSaver calculator', NZ_KIWISAVER], ['Mortgage calculator', NZ_MORTGAGE_PATH], ['Car loan calculator', NZ_CAR], ['Compound interest calculator', NZ_COMPOUND]];
const links = (self) => `<section><h2>More New Zealand calculators</h2><ul class="link-grid">${NZ_LINKS.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

export const NZ_SALARY_AMOUNTS = [40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 105000, 110000, 115000, 120000, 130000, 140000, 150000, 160000, 180000, 200000];

// ---------- take-home pay ----------

export function nzPayForm({ mode = 'salary', salary = 70000, rate = 30 } = {}) {
  return `<form class="calc" data-calc="nz-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Annual salary', salary, { prefix: '$', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', rate, { prefix: '$', step: '0.01', help: `Adult minimum wage: ${nzd(T.minWage.adult)} an hour from ${T.minWage.since}.` })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Hours per week', 40, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${select('overtimeRate', 'Overtime paid at', { 1: 'Normal rate', 1.5: 'Time and a half', 2: 'Double time' }, 1.5)}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(NZ_FREQUENCIES).map(([k, v]) => [k, v.label])), 'fortnightly')}
    ${select('kiwisaverPct', 'KiwiSaver', { 0: 'Not a member', ...Object.fromEntries(KS.rates.map((r) => [r, `${r}%`])) }, KS.defaultRate)}
  </div>
  <label class="check"><input type="checkbox" name="studentLoan"> I have a student loan (tax code M SL)</label>
  <label class="check"><input type="checkbox" name="ietcEligible"> Independent earner tax credit (tax code ME)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per fortnight</span></span><strong data-out="netPer">$0</strong><span class="sub"><span data-out="netAnnual">$0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per pay</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i>PAYE income tax</td><td data-out="per.tax"></td><td data-out="annual.tax"></td></tr>
      <tr class="tax"><td><i class="dot ss"></i>ACC earners’ levy</td><td data-out="per.acc"></td><td data-out="annual.acc"></td></tr>
      <tr data-row="kiwisaver"><td><i class="dot ret"></i>KiwiSaver</td><td data-out="per.kiwisaver"></td><td data-out="annual.kiwisaver"></td></tr>
      <tr class="tax" data-row="studentLoan"><td><i class="dot st"></i>Student loan</td><td data-out="per.studentLoan"></td><td data-out="annual.studentLoan"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
    </tbody>
  </table>
  <p class="meta">Average rate (tax + ACC): <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b><span data-out="employerNote"></span></p>
</div>`;
}

const salaryRows = (amounts) => amounts.map((s) => {
  const r = pay({ salary: s, frequency: 'annual' });
  return tr([`<a href="${NZ_SALARY}${s}/">${nzd0(s)}</a>`, nzd0(r.annual.tax), nzd0(r.annual.acc), nzd0(r.annual.kiwisaver), `<b>${nzd0(r.annual.net / 26)}</b>`, nzd0(r.annual.net / 52)]);
}).join('');
const salaryTable = (amounts) => table(['Salary', 'PAYE tax', 'ACC levy', 'KiwiSaver 3.5%', 'Take-home / fortnight', 'Per week'], salaryRows(amounts));

function bracketSection() {
  let lower = 0;
  const rows = T.brackets.map(([upper, rate]) => {
    const label = upper === Infinity ? `Over ${nzd0(lower)}` : `${nzd0(lower === 0 ? 0 : lower + 1)} – ${nzd0(upper)}`;
    lower = upper;
    return tr([label, `${(rate * 100).toFixed(1).replace('.0', '')}%`]);
  }).join('');
  return `<section><h2>NZ income tax rates ${LABEL}</h2>${table(['Taxable income', 'Tax rate'], rows)}
<p class="note">Rates from 31 July 2024, unchanged for ${LABEL} (1 April 2026 to 31 March 2027). There is no tax-free threshold in New Zealand.</p></section>
<section><h2>ACC, KiwiSaver and student loans</h2><ul>
<li><b>ACC earners’ levy:</b> $1.75 per $100 of earnings (1.75%) from 1 April 2026, up to ${nzd0(T.acc.max)} of earnings.</li>
<li><b>KiwiSaver:</b> the default employee rate rose from 3% to ${KS.defaultRate}% on 1 April 2026, and employers must add ${KS.employer}% (less ESCT). You can choose 4%, 6%, 8% or 10%.</li>
<li><b>Student loan:</b> ${T.studentLoan.rate * 100}% of earnings over ${nzd0(T.studentLoan.threshold)} a year (${nzd(T.studentLoan.threshold / 52)} a week).</li>
<li><b>Independent earner tax credit:</b> ${nzd0(T.ietc.amount)} a year (${nzd(T.ietc.amount / 52)} a week) if you earn ${nzd0(T.ietc.from)} to ${nzd0(T.ietc.fullTo)} and do not get Working for Families, a main benefit or NZ Super. It phases out by 13 cents a dollar to nothing at $70,000.</li></ul></section>`;
}

const payFaq = () => {
  const a = pay({ salary: 70000, frequency: 'fortnightly' });
  return [
    { q: 'How much is $70,000 after tax in NZ?', a: `In ${LABEL} a $70,000 salary leaves ${nzd0(a.annual.net)} a year, or ${nzd0(a.perCheck.net)} a fortnight, after ${nzd0(a.annual.tax)} PAYE, ${nzd0(a.annual.acc)} ACC levy and ${nzd0(a.annual.kiwisaver)} KiwiSaver at ${KS.defaultRate}%. Without KiwiSaver it is ${nzd0(pay({ salary: 70000, kiwisaverPct: 0, frequency: 'fortnightly' }).perCheck.net)} a fortnight.` },
    { q: 'What is PAYE in New Zealand?', a: 'Pay As You Earn is the income tax your employer takes from each pay and sends to Inland Revenue, together with the ACC earners’ levy, KiwiSaver and student loan deductions. Most employees on tax code M pay the right amount over the year.' },
    { q: 'Is there a tax-free threshold in NZ?', a: `No. Every dollar is taxed, starting at 10.5% on the first ${nzd0(T.brackets[0][0])}. The independent earner tax credit gives back up to ${nzd0(T.ietc.amount)} a year for some middle incomes.` },
    { q: 'Which tax year does this use?', a: `${LABEL}: 1 April 2026 to 31 March 2027, with the ACC levy and KiwiSaver rates that started on 1 April 2026.` },
  ];
};

function payHub() {
  const ex = pay({ salary: 70000, frequency: 'fortnightly' });
  return {
    path: NZ_PAY,
    title: `PAYE Calculator NZ ${LABEL} – Take-Home Pay After Tax, ACC & KiwiSaver`,
    h1: 'NZ take-home pay calculator',
    description: `Free New Zealand PAYE and salary calculator for ${LABEL}. See your take-home pay after tax, ACC levy, KiwiSaver and student loan. $70,000 is about ${nzd0(ex.perCheck.net)} a fortnight.`,
    lead: `Enter your salary or hourly wage to see your weekly, fortnightly or monthly take-home pay after PAYE, ACC, KiwiSaver and student loan, using the ${LABEL} rates.`,
    calc: nzPayForm(),
    body: `<section><h2>Take-home pay by salary (${LABEL})</h2>${salaryTable([45000, 55000, 65000, 70000, 80000, 90000, 100000, 120000, 150000])}
<p class="note">Tax code M, KiwiSaver at ${KS.defaultRate}%, no student loan. See <a href="${NZ_SALARY}">every salary from $40,000 to $200,000</a>.</p></section>
${bracketSection()}
${links(NZ_PAY)}`,
    faq: payFaq(),
    crumbs: [['New Zealand', null]],
  };
}

const hourlyRows = () => [T.minWage.adult, 25, 28, 30, 35, 40, 50].map((rate) => {
  const r = pay({ mode: 'hourly', rate, hoursPerWeek: 40, frequency: 'weekly' });
  return tr([nzd(rate), nzd0(rate * 40), `<b>${nzd0(r.perCheck.net)}</b>`, nzd0(r.annual.net / 26)]);
}).join('');

function hourlyPage() {
  const mw = pay({ mode: 'hourly', rate: T.minWage.adult, hoursPerWeek: 40, frequency: 'weekly' });
  const r30 = pay({ mode: 'hourly', rate: 30, hoursPerWeek: 40, frequency: 'weekly' });
  return {
    path: NZ_HOURLY,
    title: `Hourly Pay Calculator NZ ${LABEL} – Hourly Wage After Tax`,
    h1: 'NZ hourly pay calculator',
    description: `Free New Zealand hourly wage calculator. Enter your hourly rate and hours to see weekly take-home pay after PAYE, ACC and KiwiSaver. $30 an hour for 40 hours is about ${nzd0(r30.perCheck.net)} a week.`,
    lead: 'Enter your hourly rate, weekly hours and any overtime to see your take-home pay per week or fortnight.',
    calc: nzPayForm({ mode: 'hourly' }),
    body: `<section><h2>Hourly wage after tax (40-hour week)</h2>${table(['Hourly rate', 'Gross per week', 'Take-home per week', 'Take-home per fortnight'], hourlyRows())}
<p class="note">${LABEL}, tax code M, KiwiSaver at ${KS.defaultRate}%, no student loan.</p></section>
<section><h2>Minimum wage NZ ${LABEL}</h2>${table(['Rate', 'Per hour'], [tr(['Adult minimum wage', nzd(T.minWage.adult)]), tr(['Starting-out and training minimum wage', nzd(T.minWage.starting)])].join(''))}
<p>From ${T.minWage.since}. Full-time (40 hours) on the adult minimum wage is ${nzd0(T.minWage.adult * 40)} a week before tax and about ${nzd0(mw.perCheck.net)} after PAYE, ACC and KiwiSaver.</p></section>
${hourlyRateLinks('nz')}
${links(NZ_HOURLY)}`,
    faq: [
      { q: 'How much is $30 an hour after tax in NZ?', a: `At 40 hours a week, $30 an hour is ${nzd0(1200)} a week or ${nzd0(62400)} a year before tax. You take home about ${nzd0(r30.perCheck.net)} a week after PAYE, ACC and ${KS.defaultRate}% KiwiSaver.` },
      { q: 'Do I get paid extra for overtime in NZ?', a: 'Only if your employment agreement says so. The law does not require overtime rates, but you must get at least the minimum wage for every hour worked and time and a half on public holidays.' },
    ],
    crumbs: [CRUMB, ['Hourly pay', null]],
  };
}

function salaryHub() {
  return {
    path: NZ_SALARY,
    title: `Salary After Tax NZ ${LABEL} – Take-Home Pay Table`,
    h1: 'Salary after tax in New Zealand',
    description: `Take-home pay for every salary from $40,000 to $200,000 in New Zealand in ${LABEL}: PAYE, ACC levy, KiwiSaver and pay per fortnight and week.`,
    lead: `How much you keep from your salary after PAYE, ACC and KiwiSaver with the ${LABEL} rates. Pick a salary for the full breakdown.`,
    calc: nzPayForm(),
    body: `<section><h2>Salary after tax table (${LABEL})</h2>${salaryTable(NZ_SALARY_AMOUNTS)}
<p class="note">Tax code M, KiwiSaver at ${KS.defaultRate}%, no student loan.</p></section>
${links(NZ_SALARY)}`,
    faq: payFaq().slice(0, 3),
    crumbs: [CRUMB, ['Salary after tax', null]],
  };
}

function salaryPage(amount) {
  const r = pay({ salary: amount, frequency: 'annual' });
  const noKs = pay({ salary: amount, kiwisaverPct: 0, frequency: 'annual' });
  const sl = pay({ salary: amount, studentLoan: true, frequency: 'annual' });
  const i = NZ_SALARY_AMOUNTS.indexOf(amount);
  const k = nzd0(amount);
  const credit = ietc(amount);
  const rows = [['Year', 1], ['Month', 12], ['Fortnight', 26], ['Week', 52]].map(([l, d]) => tr([l, nzd(r.annual.gross / d), nzd(r.annual.tax / d), nzd(r.annual.acc / d), nzd(r.annual.kiwisaver / d), `<b>${nzd(r.annual.net / d)}</b>`])).join('');
  return {
    path: `${NZ_SALARY}${amount}/`,
    title: `${k} After Tax NZ (${LABEL}) – Take-Home Pay`,
    h1: `${k} after tax in New Zealand`,
    description: `On a ${k} salary in NZ you take home ${nzd0(r.annual.net)} a year in ${LABEL}, or ${nzd0(r.annual.net / 26)} a fortnight, after ${nzd0(r.annual.tax)} PAYE, ${nzd0(r.annual.acc)} ACC and ${KS.defaultRate}% KiwiSaver.`,
    lead: `A ${k} salary leaves you ${nzd0(r.annual.net / 26)} a fortnight (${nzd0(r.annual.net / 52)} a week) after tax, ACC and KiwiSaver in ${LABEL}.`,
    calc: nzPayForm({ salary: amount }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Period', 'Gross', 'PAYE', 'ACC', 'KiwiSaver', 'Take-home'], rows)}
<p class="note">Tax code M. Average rate (tax + ACC) ${pct1(r.effectiveRate)}; marginal rate on your next dollar ${pct1(r.marginalRate)}.</p></section>
<section><h2>Without KiwiSaver, with a student loan</h2><ul>
<li><b>Not in KiwiSaver:</b> ${nzd0(noKs.annual.net / 26)} a fortnight. Staying in adds ${nzd0(r.employer.net)} a year from your employer (after ESCT)${amount <= KS.govIncomeCap ? ` and up to ${nzd(KS.govMax)} from the government` : ''}.</li>
<li><b>With a student loan:</b> ${nzd0(sl.annual.studentLoan)} a year in repayments, leaving ${nzd0(sl.annual.net / 26)} a fortnight.</li>
${credit > 0 ? `<li><b>Independent earner tax credit:</b> if eligible (tax code ME) you pay ${nzd0(credit)} a year less tax.</li>` : ''}</ul></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${NZ_SALARY_AMOUNTS.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== amount).map((a) => `<li><a href="${NZ_SALARY}${a}/">${nzd0(a)} after tax</a></li>`).join('')}<li><a href="${NZ_SALARY}">All salaries</a></li></ul></section>
${links(null)}`,
    faq: [
      { q: `How much is ${k} after tax in NZ per fortnight?`, a: `About ${nzd0(r.annual.net / 26)} a fortnight, ${nzd0(r.annual.net / 52)} a week or ${nzd0(r.annual.net / 12)} a month in ${LABEL}, with ${KS.defaultRate}% KiwiSaver. Without KiwiSaver it is ${nzd0(noKs.annual.net / 26)} a fortnight.` },
      { q: `How much tax do I pay on ${k} in NZ?`, a: `${nzd0(r.annual.tax)} PAYE income tax and ${nzd0(r.annual.acc)} ACC earners’ levy: ${nzd0(r.annual.tax + r.annual.acc)} in total, or ${pct1(r.effectiveRate)} of your salary.` },
    ],
    crumbs: [CRUMB, ['Salary after tax', NZ_SALARY], [k, null]],
  };
}

// ---------- GST ----------

export function nzGstForm() {
  return `<form class="calc" data-calc="nz-gst" novalidate>
  <div class="grid">
    ${num('amount', 'Amount', 100, { prefix: '$', step: '0.01' })}
    <input type="hidden" name="rate" value="${NZ_GST}">
    ${select('mode', 'The amount is', { add: 'Excluding GST (add GST)', remove: 'Including GST (remove GST)' }, 'add')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label"><span data-out="grossLabel">Total</span></span><strong data-out="headline">-</strong></div>
  <table class="breakdown"><tbody><tr><td>Price excluding GST</td><td data-out="net"></td></tr><tr><td>GST (15%)</td><td data-out="tax"></td></tr><tr class="net"><td>Price including GST</td><td data-out="gross"></td></tr></tbody></table>
</div>`;
}

function gstPage() {
  const rows = [10, 50, 100, 115, 500, 1000, 5000].map((a) => { const add = addRemoveTax(a, NZ_GST); const rem = addRemoveTax(a, NZ_GST, 'remove'); return tr([nzd(a), nzd(add.tax), nzd(add.gross), nzd(rem.tax), nzd(rem.net)]); }).join('');
  return {
    path: NZ_GST_PATH,
    title: 'GST Calculator NZ – Add or Remove 15% GST',
    h1: 'NZ GST calculator',
    description: 'Free New Zealand GST calculator. Add 15% GST to a price or work out the GST in a GST-inclusive price. $100 plus GST is $115; the GST in $115 is $15 (3/23).',
    lead: 'Add GST to a price, or find the GST included in a price, at the New Zealand rate of 15%.',
    calc: nzGstForm(),
    body: `<section><h2>GST on common amounts</h2>${table(['Amount', 'GST to add', 'Including GST', 'GST included in it', 'Excluding GST'], rows)}</section>
<section><h2>GST formulas</h2><ol class="steps"><li><b>Add GST:</b> price × 1.15.</li><li><b>Remove GST:</b> price ÷ 1.15.</li><li><b>GST in an inclusive price:</b> price × 3 ÷ 23 (the GST fraction).</li></ol></section>
<section><h2>Who charges GST?</h2><p>Businesses must register for GST when their turnover is, or is expected to be, over $60,000 in 12 months. Most goods and services are taxed at 15%; financial services and residential rent are exempt, and exports are zero-rated.</p></section>
${links(NZ_GST_PATH)}`,
    faq: [
      { q: 'How do I calculate GST in NZ?', a: 'To add GST multiply by 1.15. To find the GST in a GST-inclusive price multiply it by 3/23 (or divide by 1.15 and subtract from the total).' },
      { q: 'What is 3/23 GST?', a: 'The GST fraction. Because GST is 15% of the price before tax, it is 15/115 = 3/23 of the price including GST. The GST in $230 is $30.' },
      { q: 'When do I need to register for GST in NZ?', a: 'When your turnover is more than $60,000 in the last 12 months or is expected to be in the next 12 months. You can register voluntarily below that.' },
    ],
    crumbs: [CRUMB, ['GST calculator', null]],
  };
}

// ---------- KiwiSaver ----------

export function kiwisaverForm() {
  return `<form class="calc" data-calc="nz-kiwisaver" novalidate>
  <div class="grid">
    ${num('age', 'Your age', 30, { step: '1' })}
    ${num('balance', 'Current KiwiSaver balance', 10000, { prefix: '$', step: '500' })}
    ${num('salary', 'Annual salary', 70000, { prefix: '$', step: '1000' })}
    ${select('employeePct', 'Your contribution', Object.fromEntries(KS.rates.map((r) => [r, `${r}%`])), KS.defaultRate)}
    ${num('employerPct', 'Employer contribution', KS.employer, { suffix: '%', step: '0.5', help: 'Before ESCT. The minimum is 3.5%.' })}
    ${select('returnPct', 'Fund type (return after fees and tax)', { 2.5: 'Conservative (2.5%)', 3.5: 'Moderate (3.5%)', 4.5: 'Balanced (4.5%)', 5.5: 'Growth (5.5%)', 6.5: 'Aggressive (6.5%)' }, 5.5)}
    ${num('salaryGrowthPct', 'Salary growth per year', 2.5, { suffix: '%', step: '0.5' })}
    ${num('retireAge', 'Withdraw at age', 65, { step: '1' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">KiwiSaver balance at <span data-out="retireAge">65</span></span><strong data-out="balance">$0</strong><span class="sub">About <span data-out="today"></span> in today’s dollars</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Your contributions</td><td data-out="contributed"></td></tr>
    <tr><td>Employer contributions (after ESCT)</td><td data-out="employer"></td></tr>
    <tr><td>Government contributions</td><td data-out="government"></td></tr>
    <tr class="net"><td>Investment growth</td><td data-out="growth"></td></tr>
  </tbody></table>
  <p class="meta">Government contribution this year: <b data-out="govThisYear"></b></p>
  <div class="table-wrap"><table class="data"><thead><tr><th>Age</th><th>Balance</th><th>Total contributed</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>
</div>`;
}

function kiwisaverPage() {
  const ex = kiwisaver({});
  const rows = [25, 30, 35, 40, 45, 50].map((age) => tr([age, ...[3, 3.5, 6, 10].map((employeePct) => nzd0(kiwisaver({ age, balance: 0, employeePct, salary: 70000 }).balance))])).join('');
  const fundRows = [[2.5, 'Conservative'], [4.5, 'Balanced'], [5.5, 'Growth'], [6.5, 'Aggressive']].map(([r, l]) => tr([l, `${r}%`, nzd0(kiwisaver({ returnPct: r }).balance)])).join('');
  return {
    path: NZ_KIWISAVER,
    title: `KiwiSaver Calculator ${LABEL} – Balance at 65, Contributions & Government Contribution`,
    h1: 'KiwiSaver calculator',
    description: `Free KiwiSaver calculator with the ${KS.defaultRate}% minimum rates from 1 April 2026. A 30-year-old earning $70,000 with $10,000 saved could have about ${nzd0(ex.balance)} at 65 in a growth fund.`,
    lead: 'See how much your KiwiSaver could be worth when you can withdraw it at 65, with your contributions, your employer’s, the government contribution and investment returns.',
    calc: kiwisaverForm(),
    body: `<section><h2>KiwiSaver at 65 by starting age and contribution rate</h2>${table(['Starting age', '3%', '3.5%', '6%', '10%'], rows)}
<p class="note">$70,000 salary growing 2.5% a year, no starting balance, employer 3.5% less ESCT, growth fund at 5.5% a year after fees and tax.</p></section>
<section><h2>Fund type makes a big difference</h2>${table(['Fund', 'Return used', 'Balance at 65'], fundRows)}
<p class="note">30-year-old, $70,000 salary, $10,000 balance, 3.5% contributions.</p></section>
<section><h2>KiwiSaver rules from 1 April 2026</h2><ul>
<li><b>Minimum contributions:</b> ${KS.defaultRate}% from you and ${KS.employer}% from your employer (rising to 4% each from 1 April 2028). You can apply to stay at 3% for up to 12 months at a time.</li>
<li><b>Government contribution:</b> 25 cents for every dollar you put in, up to ${nzd(KS.govMax)} a year (you need to contribute $1,042.86). Not paid if your income is over ${nzd0(KS.govIncomeCap)}. 16 and 17-year-olds now qualify too.</li>
<li><b>ESCT:</b> your employer’s contribution is taxed at your ESCT rate (10.5% to 39%) before it reaches your account.</li>
<li><b>Withdrawals:</b> at 65, for your first home after 3 years, or in serious hardship.</li></ul></section>
${links(NZ_KIWISAVER)}`,
    faq: [
      { q: 'How much KiwiSaver will I have at 65?', a: `It depends on your salary, contribution rate, fund and years left. A 30-year-old on $70,000 with $10,000 saved, contributing ${KS.defaultRate}% with a ${KS.employer}% employer match in a growth fund, could have about ${nzd0(ex.balance)}, or ${nzd0(ex.today)} in today’s dollars.` },
      { q: 'What is the minimum KiwiSaver contribution in 2026?', a: `${KS.defaultRate}% of your pay before tax from 1 April 2026, matched by ${KS.employer}% from your employer. It rises to 4% each from 1 April 2028.` },
      { q: 'How much is the KiwiSaver government contribution?', a: `25 cents for each dollar you contribute between 1 July and 30 June, up to ${nzd(KS.govMax)} a year. You get the maximum by contributing at least $1,042.86 a year (about $20 a week). There is none if your income is over ${nzd0(KS.govIncomeCap)}.` },
    ],
    crumbs: [CRUMB, ['KiwiSaver calculator', null]],
  };
}

// ---------- mortgage ----------

export function nzMortgageForm() {
  return `<form class="calc" data-calc="nz-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 800000, { prefix: '$', step: '1000' })}
    ${num('depositPct', 'Deposit', 20, { suffix: '%', step: '1', help: 'Banks usually need 20%. Below that, a low-equity margin or fee may apply.' })}
    ${num('ratePct', 'Interest rate', NZ_MORTGAGE.rate, { suffix: '%', step: '0.01' })}
    ${select('years', 'Loan term', { 30: '30 years', 25: '25 years', 20: '20 years', 15: '15 years' }, 30)}
    ${select('frequency', 'Repayments', { weekly: 'Weekly', fortnightly: 'Fortnightly', monthly: 'Monthly' }, 'fortnightly')}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Repayment <span data-out="freqLabel">per fortnight</span></span><strong data-out="payment">$0</strong><span class="sub">Loan <span data-out="loan"></span> · <span data-out="ltv"></span> loan to value</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Deposit</td><td data-out="deposit"></td></tr>
    <tr><td>Monthly equivalent</td><td data-out="monthly"></td></tr>
    <tr class="net"><td>Total interest over the term</td><td data-out="totalInterest"></td></tr>
  </tbody></table>
</div>`;
}

function mortgagePage() {
  const ex = nzMortgage({ price: 800000, frequency: 'fortnightly' });
  const rows = [500000, 600000, 700000, 800000, 1000000, 1200000].map((price) => {
    const w = nzMortgage({ price, frequency: 'weekly' }), f = nzMortgage({ price, frequency: 'fortnightly' }), m = nzMortgage({ price, frequency: 'monthly' });
    return tr([nzd0(price), nzd0(m.loan), nzd0(w.payment), `<b>${nzd0(f.payment)}</b>`, nzd0(m.payment)]);
  }).join('');
  const rateRows = [4.5, 5, 5.5, 6, 7].map((r) => tr([`${r}%`, ...[400000, 600000, 800000].map((loan) => nzd0(nzMortgage({ price: loan, depositPct: 0, ratePct: r, frequency: 'fortnightly' }).payment))])).join('');
  return {
    path: NZ_MORTGAGE_PATH,
    title: 'Mortgage Calculator NZ – Weekly, Fortnightly & Monthly Repayments',
    h1: 'NZ mortgage calculator',
    description: `Free New Zealand home loan calculator. An $800,000 home with a 20% deposit costs about ${nzd0(ex.payment)} a fortnight at ${NZ_MORTGAGE.rate}% over 30 years. Weekly, fortnightly or monthly repayments.`,
    lead: 'Work out your weekly, fortnightly or monthly home loan repayments and the total interest you will pay.',
    calc: nzMortgageForm(),
    body: `<section><h2>Repayments by house price</h2>${table(['Price', 'Loan (20% deposit)', 'Weekly', 'Fortnightly', 'Monthly'], rows)}
<p class="note">30-year loan at ${NZ_MORTGAGE.rate}% (${NZ_MORTGAGE.rateSource}). Use the rate your bank offers for your fixed term.</p></section>
<section><h2>Fortnightly repayments by interest rate</h2>${table(['Rate', '$400,000 loan', '$600,000 loan', '$800,000 loan'], rateRows)}</section>
<section><h2>Buying a home in New Zealand</h2><ul>
<li><b>No stamp duty:</b> New Zealand has no stamp duty or transfer tax, so your upfront costs are mainly the deposit, lawyer and building report.</li>
<li><b>Deposit:</b> banks generally lend up to 80% of the value. First-home buyers can borrow with 5% to 10% through First Home Loans or with a low-equity fee.</li>
<li><b>Debt-to-income limits:</b> since July 2024 banks can lend owner-occupiers no more than 6 times their gross income for most loans (7 times for investors).</li>
<li><b>KiwiSaver:</b> you can withdraw your KiwiSaver savings (except $1,000) for a first home after 3 years of membership. See the <a href="${NZ_KIWISAVER}">KiwiSaver calculator</a>.</li></ul></section>
${links(NZ_MORTGAGE_PATH)}`,
    faq: [
      { q: 'What are the repayments on a $600,000 mortgage in NZ?', a: `Over 30 years at ${NZ_MORTGAGE.rate}%, about ${nzd0(nzMortgage({ price: 600000, depositPct: 0, frequency: 'fortnightly' }).payment)} a fortnight or ${nzd0(nzMortgage({ price: 600000, depositPct: 0, frequency: 'monthly' }).payment)} a month.` },
      { q: 'Is it better to pay my mortgage weekly or fortnightly?', a: 'Paying weekly or fortnightly means slightly less interest than monthly, because the loan balance falls sooner. The bigger saving comes from paying half the monthly amount every fortnight, which adds up to an extra month’s repayment each year.' },
      { q: 'How much can I borrow for a house in NZ?', a: 'Banks look at your income, expenses and a test interest rate, and debt-to-income rules cap most owner-occupier loans at 6 times gross income. A household earning $150,000 can usually borrow up to about $900,000.' },
    ],
    crumbs: [CRUMB, ['Mortgage calculator', null]],
  };
}

// ---------- car loan and compound interest ----------

function carPage() {
  const ex = carLoan({ price: 30000, deposit: 5000, fees: 400, ratePct: 11.9, months: 60 });
  const rows = [10000, 15000, 20000, 30000, 40000].map((loan) => tr([nzd0(loan), ...[36, 48, 60, 84].map((months) => nzd0(carLoan({ price: loan, ratePct: 11.9, months }).payment))])).join('');
  return {
    path: NZ_CAR,
    title: 'Car Loan Calculator NZ – Weekly & Monthly Car Finance Repayments',
    h1: 'NZ car loan calculator',
    description: `Free New Zealand car loan calculator. A $30,000 car with a $5,000 deposit at 11.9% over 5 years costs about ${nzd0(ex.payment)} a month (${nzd0(ex.payment * 12 / 52)} a week).`,
    lead: 'See the repayments, total interest and total cost of a car loan or dealer finance, with an optional balloon payment.',
    calc: carForm('nz'),
    body: `<section><h2>Monthly repayments by amount borrowed (11.9%)</h2>${table(['Amount borrowed', '3 years', '4 years', '5 years', '7 years'], rows)}
<p class="note">Divide by 4.33 for the weekly amount. Dealer finance often adds establishment and PPSR fees.</p></section>
${links(NZ_CAR)}`,
    faq: [
      { q: 'What interest rate is normal for a car loan in NZ?', a: 'Banks and finance companies usually charge about 8% to 15% for a secured car loan, depending on your credit score, the car’s age and the term. Some new car dealers offer low-rate promotions.' },
      { q: 'What fees come with NZ car finance?', a: 'Expect an establishment or documentation fee (often $200 to $400), a PPSR registration fee and sometimes a monthly account fee. Add them in the calculator to see the true cost.' },
    ],
    crumbs: [CRUMB, ['Car loan calculator', null]],
  };
}

function compound() {
  return compoundPage({
    path: NZ_COMPOUND, sym: '$', fmt: nzd0, country: 'New Zealand', calc: 'compound-nzd',
    title: 'Compound Interest Calculator NZ – Savings & Term Deposit Growth', h1: 'Compound interest calculator (NZ)',
    crumbs: [CRUMB, ['Compound interest calculator', null]], linksTitle: 'More New Zealand calculators', linkList: NZ_LINKS,
    extra: `<section><h2>Tax on interest in New Zealand</h2><p>Banks deduct resident withholding tax (RWT) from interest at 10.5% to 39%, matching your income tax rate. PIE term deposits and funds are taxed at your prescribed investor rate, capped at 28%. The Depositor Compensation Scheme protects up to $100,000 per person per bank. For long-term saving see the <a href="${NZ_KIWISAVER}">KiwiSaver calculator</a>.</p></section>`,
    faq: [{ q: 'Is interest taxed in NZ?', a: 'Yes. Resident withholding tax is deducted from interest at your chosen rate (10.5%, 17.5%, 30%, 33% or 39%). PIE investments are taxed at a maximum of 28%.' }],
  });
}

export function buildNzPages() {
  return [
    payHub(), hourlyPage(), salaryHub(), ...NZ_SALARY_AMOUNTS.map(salaryPage),
    gstPage(), kiwisaverPage(), mortgagePage(), carPage(), compound(),
  ].map((pg) => ({ ...pg, region: 'nz', group: 'nz' }));
}

export function nzMethodology() {
  return `<section id="new-zealand"><h2>New Zealand</h2><ul>
<li><b>Sources:</b> ${NZ_SOURCES}.</li>
<li><b>PAYE:</b> income tax brackets for ${LABEL} on yearly earnings (tax code M, or ME with the independent earner tax credit), plus the ACC earners’ levy up to the maximum liable earnings. Secondary tax codes, Working for Families and other income are not included.</li>
<li><b>KiwiSaver:</b> employee contributions on gross pay; employer contributions less ESCT at the rate for salary plus employer contributions. The KiwiSaver calculator adds the government contribution and grows the balance at the chosen return after fees and tax.</li>
<li><b>Student loans:</b> 12% of earnings over the repayment threshold.</li>
<li><b>Mortgages:</b> equal weekly, fortnightly or monthly repayments with interest at the yearly rate divided by the number of payments.</li></ul></section>`;
}
