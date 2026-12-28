// Australia section (/au/): pay calculator, hourly pay, "salary after tax" pages, and stamp duty and mortgage
// calculators for each state and territory. Every number on these pages comes from the same engine the browser uses.
import { AU_TAX, AU_YEAR, AU_FREQUENCIES, AU_STATES, AU_STATE_LIST } from '../data/australia.js';
import { STAMP_DUTY, AU_MORTGAGE, AU_DUTY_SOURCE } from '../data/australia-housing.js';
import { calculateAustraliaPay, stampDuty, australiaMortgage, AU_PAYMENT_FREQUENCIES } from '../australia.js';
import { select, num } from '../forms.js';
import { hourlyRateLinks } from '../data/hourly-rates.js';

export const AU_PAY = '/au/pay-calculator/';
export const AU_HOURLY = '/au/hourly-pay-calculator/';
export const AU_SALARY = '/au/salary-after-tax/';
export const AU_DUTY = '/au/stamp-duty-calculator/';
export const AU_MORTGAGE_BASE = '/au/mortgage-calculator/';

const aud0 = (n) => '$' + Math.round(n).toLocaleString('en-AU');
const aud = (n) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const T = AU_TAX[AU_YEAR];
const LABEL = T.label;
const pay = (o) => calculateAustraliaPay({ year: AU_YEAR, ...o });

export const SALARY_AMOUNTS = [35000, 40000, 45000, 50000, 55000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 105000, 110000, 115000, 120000, 125000, 130000, 135000, 140000, 150000, 160000, 170000, 180000, 190000, 200000, 220000, 250000, 300000];

// ---------- pay calculator ----------

export function australiaPayForm({ mode = 'salary', salary = 80000, rate = 35 } = {}) {
  return `<form class="calc" data-calc="au-pay" novalidate>
  <div class="mode" role="radiogroup" aria-label="Pay type">
    <label><input type="radio" name="mode" value="salary"${mode === 'salary' ? ' checked' : ''}> Salary</label>
    <label><input type="radio" name="mode" value="hourly"${mode === 'hourly' ? ' checked' : ''}> Hourly</label>
  </div>
  <div class="grid">
    <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}>${num('salary', 'Annual salary', salary, { prefix: '$', step: '100' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('rate', 'Hourly rate', rate, { prefix: '$', step: '0.01', help: `National minimum wage: ${aud(T.minWage.hourly)} an hour from ${T.minWage.since}.` })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('hoursPerWeek', 'Ordinary hours per week', 38, { step: '0.5' })}</div>
    <div data-mode="hourly"${mode === 'hourly' ? '' : ' hidden'}>${num('overtimeHours', 'Overtime hours per week', 0, { step: '0.5', help: 'Estimated at time and a half. Your award may pay more.' })}</div>
    ${select('frequency', 'Pay frequency', Object.fromEntries(Object.entries(AU_FREQUENCIES).map(([k, v]) => [k, v.label])), 'fortnightly')}
  </div>
  <label class="check"><input type="checkbox" name="help"> I have a HELP / HECS study loan</label>
  <div data-mode="salary"${mode === 'salary' ? '' : ' hidden'}><label class="check"><input type="checkbox" name="superIncluded"> My salary includes super (a “package”)</label></div>
  <details class="more">
    <summary>Salary sacrifice</summary>
    <div class="grid">
      ${num('sacrificePct', 'Extra pre-tax super (salary sacrifice)', 0, { suffix: '%', step: '0.5', help: 'Comes out before tax and goes into your super fund.' })}
    </div>
  </details>
  <input type="hidden" name="year" value="${AU_YEAR}">
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay <span data-out="freqLabel">per pay</span></span><strong data-out="netPer">$0</strong><span class="sub"><span data-out="netAnnual">$0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per pay</th><th>Per year</th></tr></thead>
    <tbody>
      <tr><td>Gross pay</td><td data-out="per.gross"></td><td data-out="annual.gross"></td></tr>
      <tr class="tax"><td><i class="dot fed"></i>Income tax</td><td data-out="per.tax"></td><td data-out="annual.tax"></td></tr>
      <tr class="tax"><td><i class="dot med"></i>Medicare levy (2%)</td><td data-out="per.medicare"></td><td data-out="annual.medicare"></td></tr>
      <tr class="tax" data-row="help"><td><i class="dot st"></i>HELP repayment</td><td data-out="per.help"></td><td data-out="annual.help"></td></tr>
      <tr data-row="sacrifice"><td><i class="dot ret"></i>Salary sacrifice to super</td><td data-out="per.sacrifice"></td><td data-out="annual.sacrifice"></td></tr>
      <tr class="net"><td><i class="dot net"></i>Take-home pay</td><td data-out="per.net"></td><td data-out="annual.net"></td></tr>
      <tr><td>Super paid by your employer (12%), on top</td><td data-out="per.super"></td><td data-out="annual.super"></td></tr>
    </tbody>
  </table>
  <p class="meta">Average tax rate: <b data-out="effective"></b> · Marginal rate (with Medicare): <b data-out="marginal"></b><span data-out="litoNote"></span></p>
</div>`;
}

function bracketTable() {
  let lower = 0;
  const rows = T.brackets.map(([upper, rate]) => {
    const from = lower === 0 ? '$0' : aud0(lower + 1);
    const to = upper === Infinity ? 'and over' : `– ${aud0(upper)}`;
    lower = upper;
    return `<tr><td>${from} ${to}</td><td>${rate === 0 ? 'Nil' : `${Math.round(rate * 100)}c for each $1`}</td></tr>`;
  }).join('');
  return table(['Taxable income', 'Tax rate'], rows) + `<p class="note">${esc(T.bracketSource)}, for Australian residents. Add the 2% Medicare levy.</p>`;
}

function salaryRows(amounts) {
  return amounts.map((s) => {
    const r = pay({ salary: s, frequency: 'annual' });
    return `<tr><td><a href="${AU_SALARY}${s}/">${aud0(s)}</a></td><td>${aud0(r.annual.tax + r.annual.medicare)}</td><td><b>${aud0(r.annual.net)}</b></td><td>${aud0(r.annual.net / 26)}</td><td>${pct1(r.effectiveRate)}</td></tr>`;
  }).join('');
}
const salaryTable = (amounts) => table(['Salary', 'Tax + Medicare', 'Take-home / year', 'Per fortnight', 'Average rate'], salaryRows(amounts));

function hourlyRows() {
  return [T.minWage.hourly, 30, 35, 40, 45, 50, 60].map((rate) => {
    const r = pay({ mode: 'hourly', rate, hoursPerWeek: 38, frequency: 'weekly' });
    return `<tr><td>${aud(rate)}</td><td>${aud0(rate * 38)}</td><td><b>${aud0(r.perCheck.net)}</b></td><td>${aud0(r.annual.net)}</td></tr>`;
  }).join('');
}

const payFaq = () => {
  const r80 = pay({ salary: 80000, frequency: 'fortnightly' });
  const r100 = pay({ salary: 100000, frequency: 'annual' });
  return [
    { q: 'How much tax do I pay on $80,000 in Australia?', a: `In ${LABEL} a resident earning $80,000 pays ${aud0(r80.annual.tax)} income tax and ${aud0(r80.annual.medicare)} Medicare levy, leaving ${aud0(r80.annual.net)} a year, or about ${aud0(r80.perCheck.net)} a fortnight.` },
    { q: 'What changed in the 2026–27 tax rates?', a: 'From 1 July 2026 the rate on income between $18,201 and $45,000 fell from 16% to 15%. Everyone earning over $18,200 pays up to $268 less tax a year. The rate is scheduled to fall again to 14% from 1 July 2027.' },
    { q: 'Is super included in my salary?', a: `Usually not. Your employer must pay ${Math.round(T.superRate * 100)}% super guarantee on top of your ordinary earnings. If your job offer is a “package including super”, tick that box and the calculator works out the base salary: $100,000 including super is ${aud0(100000 / (1 + T.superRate))} plus ${aud0(100000 - 100000 / (1 + T.superRate))} super.` },
    { q: 'How much is the Medicare levy?', a: `2% of your taxable income. If you earn less than ${aud0(T.medicare.lower)} you pay none, and between ${aud0(T.medicare.lower)} and ${aud0(T.medicare.upper)} it is phased in. High earners without private hospital cover may also pay the Medicare levy surcharge, which this calculator does not include.` },
    { q: 'How do HELP (HECS) repayments work?', a: `From 2025–26 you repay only on income above the threshold: in ${LABEL}, 15c for each $1 over ${aud0(T.help.threshold)}. On a $100,000 salary that is about ${aud0(pay({ salary: 100000, help: true, frequency: 'annual' }).annual.help)} a year, withheld from your pay. Without HELP, $100,000 leaves ${aud0(r100.annual.net)}.` },
  ];
};

function payHub() {
  return {
    path: AU_PAY,
    title: `Australian Pay Calculator ${LABEL} – Take-Home Pay After Tax`,
    h1: 'Australian Pay Calculator',
    description: `Free Australian pay calculator for ${LABEL}. See your take-home pay after income tax, Medicare levy and HELP, weekly, fortnightly or monthly, plus the super your employer pays.`,
    lead: `Work out your take-home pay with the new ${LABEL} tax rates. Enter your salary or hourly rate to see income tax, the Medicare levy, HELP repayments and your employer’s super.`,
    calc: australiaPayForm(),
    body: `<section><h2>Take-home pay by salary (${LABEL})</h2>${salaryTable([50000, 60000, 70000, 80000, 90000, 100000, 120000, 130000, 150000, 200000, 300000])}
<p class="note">Australian resident with the tax-free threshold, no HELP debt. Fortnightly figures are the yearly amount divided by 26.</p></section>
<section><h2>Income tax rates ${LABEL}</h2>${bracketTable()}</section>
<section><h2>How your pay is calculated</h2><ol class="steps">
<li><b>Gross pay.</b> Your salary, or hourly rate × hours × 52 weeks (overtime at time and a half).</li>
<li><b>Income tax.</b> The resident tax rates above, less the low income tax offset (up to $700 for incomes up to $37,500, phasing out at $66,667).</li>
<li><b>Medicare levy.</b> 2% of taxable income, reduced for low incomes.</li>
<li><b>HELP repayment.</b> If you have a study loan, 15c for each $1 over ${aud0(T.help.threshold)}, rising to 17c above ${aud0(T.help.t2)}.</li>
<li><b>Super.</b> Your employer pays ${Math.round(T.superRate * 100)}% on top into your super fund; it is not taken out of your pay.</li></ol></section>
<section><h2>More Australian calculators</h2><ul class="link-grid"><li><a href="${AU_HOURLY}">Hourly pay calculator</a></li><li><a href="${AU_SALARY}">Salary after tax table</a></li><li><a href="${AU_DUTY}">Stamp duty calculator</a></li><li><a href="${AU_MORTGAGE_BASE}">Mortgage repayment calculator</a></li></ul></section>`,
    faq: payFaq(),
    crumbs: [['Australia', null]],
  };
}

function hourlyPage() {
  const mw = pay({ mode: 'hourly', rate: T.minWage.hourly, hoursPerWeek: 38, frequency: 'weekly' });
  const r35 = pay({ mode: 'hourly', rate: 35, hoursPerWeek: 38, frequency: 'weekly' });
  return {
    path: AU_HOURLY,
    title: `Hourly Pay Calculator Australia ${LABEL} – Hourly Rate After Tax`,
    h1: 'Australian Hourly Pay Calculator',
    description: `Free hourly pay calculator for Australia. Enter your hourly rate and hours to see your weekly take-home pay after tax and Medicare in ${LABEL}. $35 an hour for 38 hours is about ${aud0(r35.perCheck.net)} a week after tax.`,
    lead: 'Enter your hourly rate, ordinary hours and any overtime to see your weekly, fortnightly or monthly pay after income tax and the Medicare levy.',
    calc: australiaPayForm({ mode: 'hourly' }),
    body: `<section><h2>Hourly rate after tax (38-hour week)</h2>${table(['Hourly rate', 'Gross per week', 'Take-home per week', 'Take-home per year'], hourlyRows())}
<p class="note">${LABEL} resident tax rates, Medicare levy, no HELP debt. A 38-hour week is the standard full-time week under the National Employment Standards.</p></section>
<section><h2>Minimum wage in Australia</h2><p>From ${T.minWage.since} the national minimum wage is <b>${aud(T.minWage.hourly)} an hour</b>, or ${aud(T.minWage.weekly)} for a 38-hour week, after a ${T.minWage.increase} rise set by the Fair Work Commission. Full-time on the minimum wage takes home about ${aud0(mw.perCheck.net)} a week. Casual employees get at least a 25% casual loading on top. Most jobs are covered by an award with its own, often higher, minimum rates.</p></section>
<section><h2>Overtime and penalty rates</h2><p>Overtime and penalty rates in Australia are set by your award or enterprise agreement, not by one national rule. Many awards pay time and a half for the first two or three hours of overtime and double time after that, plus penalty rates on weekends and public holidays. This calculator estimates overtime at time and a half; check your award with the Fair Work Ombudsman’s pay calculator for exact rates.</p></section>
${hourlyRateLinks('au')}`,
    faq: [
      { q: 'How much is $35 an hour after tax in Australia?', a: `Working 38 hours a week, $35 an hour is ${aud0(35 * 38)} a week or ${aud0(35 * 38 * 52)} a year before tax. After income tax and the Medicare levy you take home about ${aud0(r35.perCheck.net)} a week in ${LABEL}.` },
      { q: 'How much is the minimum wage after tax?', a: `Full-time (38 hours) on ${aud(T.minWage.hourly)} an hour you earn ${aud(T.minWage.weekly)} a week before tax and about ${aud0(mw.perCheck.net)} after tax.` },
      { q: 'Do I pay tax on my first $18,200?', a: 'No. Australian residents who claim the tax-free threshold pay no income tax on the first $18,200 a year. Claim it with only one employer at a time; if you have two jobs, the second one withholds more.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Hourly pay', null]],
  };
}

function salaryHub() {
  return {
    path: AU_SALARY,
    title: `Salary After Tax Australia ${LABEL} – Take-Home Pay Table`,
    h1: 'Salary after tax in Australia',
    description: `Take-home pay for every salary from ${aud0(SALARY_AMOUNTS[0])} to ${aud0(SALARY_AMOUNTS.at(-1))} in Australia for ${LABEL}: income tax, Medicare levy and what you keep per year, month, fortnight and week.`,
    lead: `How much you keep from your salary after income tax and the Medicare levy, with the ${LABEL} tax rates. Pick a salary for the full breakdown.`,
    calc: australiaPayForm(),
    body: `<section><h2>Salary after tax table (${LABEL})</h2>${salaryTable(SALARY_AMOUNTS)}
<p class="note">Australian resident with the tax-free threshold, no HELP debt, super paid on top.</p></section>`,
    faq: payFaq().slice(0, 3),
    crumbs: [['Australia', AU_PAY], ['Salary after tax', null]],
  };
}

function salaryPage(amount) {
  const r = pay({ salary: amount, frequency: 'annual' });
  const h = pay({ salary: amount, help: true, frequency: 'annual' });
  const pk = pay({ salary: amount, superIncluded: true, frequency: 'annual' });
  const idx = SALARY_AMOUNTS.indexOf(amount);
  const per = (n) => `<tr><td>Year</td><td>${aud(r.annual.gross)}</td><td>${aud(r.annual.tax)}</td><td>${aud(r.annual.medicare)}</td><td><b>${aud(r.annual.net)}</b></td></tr>
${[['Month', 12], ['Fortnight', 26], ['Week', 52]].map(([l, d]) => `<tr><td>${l}</td><td>${aud(r.annual.gross / d)}</td><td>${aud(r.annual.tax / d)}</td><td>${aud(r.annual.medicare / d)}</td><td><b>${aud(r.annual.net / d)}</b></td></tr>`).join('')}`;
  const k = aud0(amount);
  return {
    path: `${AU_SALARY}${amount}/`,
    title: `${k} After Tax in Australia (${LABEL}) – Take-Home Pay`,
    h1: `${k} after tax in Australia`,
    description: `On a ${k} salary you take home ${aud0(r.annual.net)} a year in ${LABEL}, or ${aud0(r.annual.net / 26)} a fortnight, after ${aud0(r.annual.tax)} income tax and ${aud0(r.annual.medicare)} Medicare levy.`,
    lead: `A ${k} salary leaves you ${aud0(r.annual.net)} a year after tax in ${LABEL}. Here is the breakdown per month, fortnight and week, and what changes with a HELP debt or a package that includes super.`,
    calc: australiaPayForm({ salary: amount }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Period', 'Gross', 'Income tax', 'Medicare', 'Take-home'], per())}
<p class="note">Average tax rate ${pct1(r.effectiveRate)}. Marginal rate on your next dollar ${pct1(r.marginalRate)} (including Medicare).${r.lito ? ` Includes a ${aud0(r.lito)} low income tax offset.` : ''} Your employer also pays ${aud0(r.superGuarantee)} super on top.</p></section>
<section><h2>With a HELP debt or super included</h2><ul>
<li><b>With a HELP / HECS debt:</b> ${h.annual.help ? `${aud0(h.annual.help)} a year is withheld for repayments, leaving ${aud0(h.annual.net)}.` : `nothing is repaid, because ${k} is below the ${aud0(T.help.threshold)} repayment threshold.`}</li>
<li><b>If ${k} includes super:</b> your base salary is ${aud0(pk.annual.gross)} and you take home ${aud0(pk.annual.net)}.</li></ul></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${SALARY_AMOUNTS.slice(Math.max(0, idx - 3), idx + 4).filter((a) => a !== amount).map((a) => `<li><a href="${AU_SALARY}${a}/">${aud0(a)} after tax</a></li>`).join('')}<li><a href="${AU_SALARY}">All salaries</a></li></ul></section>
<section><h2>More Australian calculators</h2><ul class="link-grid"><li><a href="${AU_PAY}">Pay calculator</a></li><li><a href="${AU_HOURLY}">Hourly pay calculator</a></li><li><a href="${AU_MORTGAGE_BASE}">How much can I borrow?</a></li><li><a href="${AU_DUTY}">Stamp duty calculator</a></li></ul></section>`,
    faq: [
      { q: `How much is ${k} after tax per fortnight?`, a: `About ${aud0(r.annual.net / 26)} a fortnight, or ${aud0(r.annual.net / 52)} a week and ${aud0(r.annual.net / 12)} a month, in ${LABEL}.` },
      { q: `How much tax do I pay on ${k}?`, a: `${aud0(r.annual.tax)} income tax plus ${aud0(r.annual.medicare)} Medicare levy, ${aud0(r.annual.tax + r.annual.medicare)} in total (${pct1(r.effectiveRate)} of your salary).` },
    ],
    crumbs: [['Australia', AU_PAY], ['Salary after tax', AU_SALARY], [k, null]],
  };
}

// ---------- stamp duty ----------

const stateSelect = (fixed) => fixed
  ? `<input type="hidden" name="state" value="${fixed}">`
  : select('state', 'State or territory', Object.fromEntries(AU_STATE_LIST.map((s) => [s.slug, s.name])), 'new-south-wales');

export function stampDutyForm({ state = null } = {}) {
  return `<form class="calc" data-calc="au-duty" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 800000, { prefix: '$', step: '1000' })}
    ${stateSelect(state)}
  </div>
  <label class="check"><input type="checkbox" name="ownerOccupier" checked> I will live in the home</label>
  <label class="check"><input type="checkbox" name="firstHome"> First home buyer (existing home)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label" data-out="dutyName">Stamp duty</span><strong data-out="duty">$0</strong><span class="sub" data-out="sub"></span></div>
  <table class="breakdown"><tbody>
    <tr><td>Duty at general rates</td><td data-out="general"></td></tr>
    <tr data-row="saving"><td data-out="savingLabel">Concession</td><td data-out="saving"></td></tr>
    <tr class="net"><td>Duty you pay</td><td data-out="duty"></td></tr>
  </tbody></table>
  <p class="meta" data-out="note"></p>
</div>`;
}

const DUTY_PRICES = [400000, 500000, 600000, 750000, 800000, 1000000, 1500000];

function dutyRows(slug) {
  const s = STAMP_DUTY[slug];
  const occ = !!s.home;
  return DUTY_PRICES.map((price) => {
    const g = stampDuty({ state: slug, price, ownerOccupier: false });
    const o = stampDuty({ state: slug, price, ownerOccupier: true });
    const f = stampDuty({ state: slug, price, firstHome: true });
    return `<tr><td>${aud0(price)}</td><td>${aud0(g.duty)}</td>${occ ? `<td>${aud0(o.duty)}</td>` : ''}<td>${aud0(f.duty)}</td></tr>`;
  }).join('');
}

function dutyTable(slug) {
  const s = STAMP_DUTY[slug];
  return table(['Price', s.home ? 'Investor' : 'Standard', ...(s.home ? ['Owner-occupier'] : []), 'First home buyer'], dutyRows(slug));
}

const dutyCompare = () => {
  const rows = AU_STATE_LIST.map((st) => ({ st, d: stampDuty({ state: st.slug, price: 800000 }), f: stampDuty({ state: st.slug, price: 800000, firstHome: true }) }))
    .sort((a, b) => b.d.duty - a.d.duty)
    .map(({ st, d, f }) => `<tr><td><a href="${AU_DUTY}${st.slug}/">${esc(st.name)}</a></td><td>${aud0(d.duty)}</td><td>${aud0(f.duty)}</td></tr>`).join('');
  return table(['State or territory', 'Home buyer', 'First home buyer'], rows);
};

const stateLinks = (base, suffix) => `<ul class="link-grid">${AU_STATE_LIST.map((s) => `<li><a href="${base}${s.slug}/">${esc(s.name)} ${suffix}</a></li>`).join('')}</ul>`;

function dutyPage(st) {
  const s = STAMP_DUTY[st.slug];
  const d800 = stampDuty({ state: st.slug, price: 800000 });
  const f800 = stampDuty({ state: st.slug, price: 800000, firstHome: true });
  return {
    path: `${AU_DUTY}${st.slug}/`,
    title: `Stamp Duty Calculator ${st.abbr} ${LABEL} – ${st.name} ${s.name}`,
    h1: `${st.name} stamp duty calculator`,
    description: `Work out ${s.name.toLowerCase()} on a home in ${st.name}, with first home buyer and owner-occupier concessions. An $800,000 home costs about ${aud0(d800.duty)} in duty${f800.duty < d800.duty ? `, or ${aud0(f800.duty)} for a first home buyer` : ''}.`,
    lead: `Enter the price to see the ${s.name.toLowerCase()} you pay in ${st.name}, including any concession for owner-occupiers and first home buyers.`,
    calc: stampDutyForm({ state: st.slug }),
    body: `<section><h2>${esc(s.name)} in ${esc(st.name)}</h2><p>${esc(s.note)}</p>${dutyTable(st.slug)}
<p class="note">Rates from ${esc(s.office)} for contracts in December 2026. Foreign buyers pay an extra surcharge; mortgage and transfer registration fees are extra.</p></section>
<section><h2>Mortgage repayments in ${esc(st.name)}</h2><p>See your repayments and the total cash you need, deposit plus stamp duty, with the <a href="${AU_MORTGAGE_BASE}${st.slug}/">${esc(st.name)} mortgage calculator</a>.</p></section>
<section><h2>Other states and territories</h2>${stateLinks(AU_DUTY, 'stamp duty')}</section>`,
    faq: [
      { q: `How much is stamp duty on an $800,000 home in ${st.name}?`, a: `About ${aud0(d800.duty)} if you will live in it${f800.duty < d800.duty ? `, and ${aud0(f800.duty)} for an eligible first home buyer` : ''}. ${s.note}` },
      { q: 'When do I pay stamp duty?', a: 'Usually at settlement, through your conveyancer or solicitor, and it cannot normally be added to your home loan unless you have enough equity or a larger loan. Budget for it on top of your deposit.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Stamp duty', AU_DUTY], [st.name, null]],
  };
}

function dutyHub() {
  return {
    path: AU_DUTY,
    title: `Stamp Duty Calculator Australia ${LABEL} – All States`,
    h1: 'Stamp duty calculator (Australia)',
    description: 'Free stamp duty calculator for every Australian state and territory, with first home buyer and owner-occupier concessions. Compare duty on an $800,000 home across Australia.',
    lead: 'Pick your state or territory and enter the price to see the transfer (stamp) duty on your home, including first home buyer concessions.',
    calc: stampDutyForm(),
    body: `<section><h2>Stamp duty on an $800,000 home by state</h2>${dutyCompare()}
<p class="note">Owner-occupier buying an existing home. Rates in force in December 2026.</p></section>
<section><h2>Stamp duty calculators by state</h2>${stateLinks(AU_DUTY, 'stamp duty')}</section>`,
    faq: [
      { q: 'Which state has the highest stamp duty?', a: 'On an $800,000 home, Victoria charges the most because its rates apply to the full price and owner-occupier relief stops at $550,000. The ACT is the cheapest for first home buyers, who pay no duty at any price.' },
      { q: 'Do first home buyers pay stamp duty?', a: 'It depends on the state. NSW, Victoria, Queensland, Western Australia and the ACT give exemptions or concessions on existing homes. South Australia and the Northern Territory only help buyers of new homes, and Tasmania’s exemption ended on 30 June 2026.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Stamp duty', null]],
  };
}

// ---------- mortgage ----------

export function australiaMortgageForm({ state = null } = {}) {
  return `<form class="calc" data-calc="au-mortgage" novalidate>
  <div class="grid">
    ${num('price', 'Property price', 800000, { prefix: '$', step: '1000' })}
    ${num('depositPct', 'Deposit', 20, { suffix: '%', step: '1', help: 'Below 20% most lenders charge lenders mortgage insurance (LMI).' })}
    ${num('ratePct', 'Interest rate', AU_MORTGAGE.rate, { suffix: '%', step: '0.01', help: `Default is ${AU_MORTGAGE.rateSource}. Use your lender’s quote.` })}
    ${select('years', 'Loan term', { 30: '30 years', 25: '25 years', 20: '20 years', 15: '15 years' }, 30)}
    ${select('frequency', 'Repayments', Object.fromEntries(Object.entries(AU_PAYMENT_FREQUENCIES).map(([k, v]) => [k, v.label])), 'monthly')}
    ${stateSelect(state)}
  </div>
  <label class="check"><input type="checkbox" name="firstHome"> First home buyer</label>
  <label class="check"><input type="checkbox" name="ownerOccupier" checked> I will live in the home</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Repayment <span data-out="freqLabel">per month</span></span><strong data-out="payment">$0</strong><span class="sub">Loan <span data-out="loan"></span> · <span data-out="years"></span></span></div>
  <table class="breakdown"><tbody>
    <tr><td>Deposit</td><td data-out="deposit"></td></tr>
    <tr><td data-out="dutyName">Stamp duty</td><td data-out="duty"></td></tr>
    <tr class="net"><td>Cash needed (deposit + duty)</td><td data-out="cash"></td></tr>
  </tbody></table>
  <p class="meta">Total interest over the loan: <b data-out="totalInterest"></b><span data-out="dutyNote"></span></p>
  <p class="meta warn" data-out="warn" hidden></p>
</div>`;
}

function borrowRows(slug) {
  return [70000, 90000, 120000, 150000, 200000].map((salary) => {
    // Banks assess at your rate + 3% (APRA serviceability buffer); assume ~30% of gross income for repayments.
    const assess = AU_MORTGAGE.rate + 3;
    const budget = (salary / 12) * 0.30;
    const i = assess / 1200, n = 360;
    const loan = budget * (1 - Math.pow(1 + i, -n)) / i;
    const net = pay({ salary, frequency: 'monthly' }).perCheck.net;
    return `<tr><td>${aud0(salary)}</td><td>${aud0(net)}</td><td>${aud0(budget)}</td><td><b>${aud0(Math.floor(loan / 1000) * 1000)}</b></td></tr>`;
  }).join('');
}

function mortgageRows(slug) {
  return [500000, 650000, 800000, 1000000, 1250000].map((price) => {
    const m = australiaMortgage({ state: slug, price, depositPct: 20 });
    const f = australiaMortgage({ state: slug, price, depositPct: 20, firstHome: true });
    return `<tr><td>${aud0(price)}</td><td>${aud0(m.payment)}</td><td>${aud0(m.duty.duty)}</td><td>${aud0(m.cashNeeded)}</td><td>${aud0(f.cashNeeded)}</td></tr>`;
  }).join('');
}

function mortgagePage(st) {
  const s = STAMP_DUTY[st.slug];
  const m = australiaMortgage({ state: st.slug, price: 800000, depositPct: 20 });
  return {
    path: `${AU_MORTGAGE_BASE}${st.slug}/`,
    title: `${st.name} Mortgage Calculator ${LABEL} – Repayments & Stamp Duty`,
    h1: `${st.name} mortgage calculator`,
    description: `Free ${st.name} mortgage repayment calculator with ${s.name.toLowerCase()}. An $800,000 home with 20% deposit costs about ${aud0(m.payment)} a month at ${AU_MORTGAGE.rate}%, plus ${aud0(m.duty.duty)} duty.`,
    lead: `See your home loan repayments in ${st.name} and the total cash you need up front: your deposit plus ${s.name.toLowerCase()}, with first home buyer concessions.`,
    calc: australiaMortgageForm({ state: st.slug }),
    body: `<section><h2>Repayments and upfront costs in ${esc(st.name)}</h2>${table(['Price', 'Monthly repayment', s.name, 'Cash needed', 'First home buyer cash'], mortgageRows(st.slug))}
<p class="note">20% deposit, 30-year principal and interest loan at ${AU_MORTGAGE.rate}% (${esc(AU_MORTGAGE.rateSource)}). Cash needed = deposit + duty; legal, inspection and registration fees are extra.</p></section>
<section><h2>How much can I borrow?</h2>${table(['Salary', 'Take-home / month', 'Repayment budget (30% of gross)', 'Approximate loan'], borrowRows(st.slug))}
<p class="note">Banks test your repayments at about 3 percentage points above the loan rate (APRA serviceability buffer). Debts, dependants and living costs lower the amount. Take-home pay from the <a href="${AU_PAY}">Australian pay calculator</a>.</p></section>
<section><h2>${esc(s.name)} in ${esc(st.name)}</h2><p>${esc(s.note)} See the full table in the <a href="${AU_DUTY}${st.slug}/">${esc(st.name)} stamp duty calculator</a>.</p></section>
<section><h2>Other states and territories</h2>${stateLinks(AU_MORTGAGE_BASE, 'mortgage calculator')}</section>`,
    faq: [
      { q: `What are the repayments on an $800,000 home in ${st.name}?`, a: `With a 20% deposit (${aud0(m.deposit)}) and a ${AU_MORTGAGE.rate}% rate over 30 years, about ${aud0(m.payment)} a month. You also need ${aud0(m.duty.duty)} for ${s.name.toLowerCase()}, so ${aud0(m.cashNeeded)} in cash before fees.` },
      { q: 'Can I buy with less than a 20% deposit?', a: 'Yes. Most lenders accept 5% to 10%, but charge lenders mortgage insurance (LMI). Under the federal Home Guarantee Scheme, eligible first home buyers can buy with a 5% deposit and no LMI, up to a price cap for their area.' },
      { q: 'Are fortnightly repayments better?', a: 'Paying fortnightly means 26 payments a year. If your lender sets the fortnightly amount at half the monthly repayment, you pay the equivalent of one extra month each year and finish the loan years earlier.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Mortgage calculator', AU_MORTGAGE_BASE], [st.name, null]],
  };
}

function mortgageHub() {
  const m = australiaMortgage({ state: 'new-south-wales', price: 800000 });
  return {
    path: AU_MORTGAGE_BASE,
    title: `Mortgage Repayment Calculator Australia ${LABEL} – With Stamp Duty`,
    h1: 'Mortgage repayment calculator (Australia)',
    description: `Free Australian home loan calculator. See monthly, fortnightly or weekly repayments, stamp duty for your state and the cash you need. $640,000 over 30 years at ${AU_MORTGAGE.rate}% is about ${aud0(m.payment)} a month.`,
    lead: 'Work out your home loan repayments and the cash you need up front, deposit plus stamp duty, in any Australian state or territory.',
    calc: australiaMortgageForm(),
    body: `<section><h2>Mortgage calculators by state</h2>${stateLinks(AU_MORTGAGE_BASE, 'mortgage calculator')}</section>
<section><h2>How much can I borrow?</h2>${table(['Salary', 'Take-home / month', 'Repayment budget (30% of gross)', 'Approximate loan'], borrowRows('new-south-wales'))}
<p class="note">Banks test your repayments at about 3 percentage points above the loan rate. Debts, dependants and living costs lower the amount.</p></section>`,
    faq: [
      { q: 'How are home loan repayments calculated?', a: 'For a principal and interest loan, each repayment covers that period’s interest (the yearly rate divided by 12, 26 or 52) plus part of the loan, so the loan is fully repaid at the end of the term. Early repayments are mostly interest.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Mortgage calculator', null]],
  };
}

export function buildAustraliaPages() {
  return [
    payHub(), hourlyPage(), salaryHub(), ...SALARY_AMOUNTS.map(salaryPage),
    dutyHub(), ...AU_STATE_LIST.map(dutyPage),
    mortgageHub(), ...AU_STATE_LIST.map(mortgagePage),
  ].map((pg) => ({ ...pg, region: 'au', group: 'au' }));
}

export function australiaMethodology() {
  return `<section id="australia"><h2>Australia</h2><ul>
<li><b>Income tax:</b> ATO resident individual tax rates for ${LABEL}, with the tax-free threshold and the low income tax offset. Non-residents and working holiday makers pay different rates.</li>
<li><b>Medicare levy:</b> 2% of taxable income, with the low-income reduction for singles (${aud0(T.medicare.lower)} to ${aud0(T.medicare.upper)}). Family thresholds and the Medicare levy surcharge are not included.</li>
<li><b>HELP and study loans:</b> ATO compulsory repayment thresholds and rates for ${LABEL}. Repayment income here is taxable income plus salary sacrifice to super.</li>
<li><b>Super:</b> ${Math.round(T.superRate * 100)}% super guarantee on ordinary earnings, paid by the employer on top of salary. The maximum super contribution base is not applied.</li>
<li><b>Minimum wage:</b> Fair Work Commission Annual Wage Review 2026 (from ${T.minWage.since}).</li>
<li><b>Pay periods:</b> yearly tax divided by the number of pays. Your employer uses the ATO withholding schedules, so each pay can differ by a few dollars; the difference is settled in your tax return.</li>
<li><b>Stamp duty:</b> ${esc(AU_DUTY_SOURCE)}. Foreign purchaser surcharges, off-the-plan and pensioner concessions, and new-home schemes are not calculated.</li>
<li><b>Mortgages:</b> principal and interest repayments with interest charged at the yearly rate divided by the number of repayments a year. Lenders mortgage insurance is not estimated.</li></ul></section>`;
}

export { AU_STATES };
