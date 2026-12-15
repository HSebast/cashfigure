// India (/in/), South Africa (/za/) and Singapore (/sg/): take-home pay, income tax, salary pages,
// home loan, car loan and compound interest. All numbers come from src/emerging.js, the same engine the browser uses.
import { IN_TAX, ZA_TAX, SG_TAX, inSalary, inIncomeTax, inCompare, zaPay, zaIncomeTax, sgPay, sgIncomeTax, sgCarLoan } from '../emerging.js';
import { amortization } from '../tools.js';
import { compound } from '../finance.js';
import { amortForm } from '../forms-tools.js';
import { compoundForm } from '../forms-money.js';
import { carForm } from './intl.js';
import { select, num } from '../forms.js';

const money = (sym, loc) => ({ m0: (n) => sym + Math.round(n).toLocaleString(loc), m2: (n) => sym + n.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });
export const INR = money('₹', 'en-IN'), ZAR = money('R', 'en-GB'), SGD = money('$', 'en-SG');
const table = (head, body) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const rows = (list) => list.map(([label, key, cls = '']) => `<tr${cls ? ` class="${cls}"` : ''}><td>${label}</td><td data-out="${key}"></td></tr>`).join('');
const rows2 = (list) => list.map(([label, key, cls = '', row = '']) => `<tr${cls ? ` class="${cls}"` : ''}${row ? ` data-row="${row}"` : ''}><td>${label}</td><td data-out="per.${key}"></td><td data-out="annual.${key}"></td></tr>`).join('');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const lakh = (n) => (n >= 10000000 ? `₹${+(n / 10000000).toFixed(2)} crore` : `₹${+(n / 100000).toFixed(2)} lakh`);
const linkSection = (title, list, self) => `<section><h2>${title}</h2><ul class="link-grid">${list.filter(([, h]) => h !== self).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></section>`;

export const EP = {
  inPay: '/in/salary-calculator/', inTax: '/in/income-tax-calculator/', inHome: '/in/home-loan-emi-calculator/', inCar: '/in/car-loan-emi-calculator/', inEmi: '/in/emi-calculator/', inCompound: '/in/compound-interest-calculator/',
  zaPay: '/za/take-home-pay-calculator/', zaSalary: '/za/salary-after-tax/', zaTax: '/za/income-tax-calculator/', zaBond: '/za/bond-repayment-calculator/', zaCar: '/za/car-finance-calculator/', zaCompound: '/za/compound-interest-calculator/',
  sgPay: '/sg/take-home-pay-calculator/', sgSalary: '/sg/salary-after-tax/', sgTax: '/sg/income-tax-calculator/', sgHome: '/sg/mortgage-calculator/', sgCar: '/sg/car-loan-calculator/', sgCompound: '/sg/compound-interest-calculator/',
};
const IN_LINKS = [['In-hand salary calculator', EP.inPay], ['Income tax calculator (new vs old regime)', EP.inTax], ['Home loan EMI calculator', EP.inHome], ['Car loan EMI calculator', EP.inCar], ['EMI calculator (personal loan)', EP.inEmi], ['Compound interest calculator', EP.inCompound]];
const ZA_LINKS = [['Take-home pay calculator', EP.zaPay], ['Salary after tax', EP.zaSalary], ['Income tax calculator (SARS)', EP.zaTax], ['Bond repayment calculator', EP.zaBond], ['Car finance calculator', EP.zaCar], ['Compound interest calculator', EP.zaCompound]];
const SG_LINKS = [['Take-home pay calculator (CPF)', EP.sgPay], ['Salary after tax', EP.sgSalary], ['Income tax calculator', EP.sgTax], ['Mortgage calculator', EP.sgHome], ['Car loan calculator', EP.sgCar], ['Compound interest calculator', EP.sgCompound]];

// Region settings used by the page layout (language, currency, menu, footer, sources line).
export const EM_REGIONS = {
  in: { name: 'India', lang: 'en-IN', og: 'en_IN', cur: 'INR', anchor: 'india', links: IN_LINKS, hub: EP.inPay,
    nav: [['In-hand salary', EP.inPay], ['Income tax', EP.inTax], ['Home loan EMI', EP.inHome], ['EMI', EP.inEmi], ['U.S. calculators', '/']],
    updated: `Uses official Income Tax Department (Finance Act 2025, Budget 2026) and EPFO figures for ${IN_TAX.label}.` },
  za: { name: 'South Africa', lang: 'en-ZA', og: 'en_ZA', cur: 'ZAR', anchor: 'south-africa', links: ZA_LINKS, hub: EP.zaPay,
    nav: [['Take-home pay', EP.zaPay], ['Salary after tax', EP.zaSalary], ['Income tax', EP.zaTax], ['Bond', EP.zaBond], ['U.S. calculators', '/']],
    updated: `Uses official SARS (Budget 2026) and UIF figures for the ${ZA_TAX.taxYear} (${ZA_TAX.label}).` },
  sg: { name: 'Singapore', lang: 'en-SG', og: 'en_SG', cur: 'SGD', anchor: 'singapore', links: SG_LINKS, hub: EP.sgPay,
    nav: [['Take-home pay', EP.sgPay], ['Salary after tax', EP.sgSalary], ['Income tax', EP.sgTax], ['Mortgage', EP.sgHome], ['U.S. calculators', '/']],
    updated: `Uses official IRAS (${SG_TAX.label}) and CPF Board figures for ${SG_TAX.incomeYear}.` },
};

// ======================= India =======================

const IN_CRUMB = ['India', EP.inPay];
const IN_AGES = { below60: 'Below 60', senior: '60 to 79', superSenior: '80 or older' };
const oldDeductionFields = () => `<details class="more"><summary>Old regime deductions (optional)</summary><div class="grid">
    ${num('c80', 'Section 80C (PPF, ELSS, LIC…)', 0, { prefix: '₹', step: '1000', help: `Up to ${INR.m0(IN_TAX.limits.c80)} a year, including your own PF.` })}
    ${num('hra', 'Exempt HRA', 0, { prefix: '₹', step: '1000', help: 'The tax-free part of your house rent allowance.' })}
    ${num('homeInterest', 'Home loan interest (section 24b)', 0, { prefix: '₹', step: '1000', help: `Up to ${INR.m0(IN_TAX.limits.homeInterest)} for a self-occupied home.` })}
    ${num('d80', 'Health insurance (80D)', 0, { prefix: '₹', step: '1000' })}
    ${num('nps', 'NPS, section 80CCD(1B)', 0, { prefix: '₹', step: '1000', help: `Up to ${INR.m0(IN_TAX.limits.nps)}.` })}
  </div></details>`;

export function inPayForm({ ctc = 1200000 } = {}) {
  return `<form class="calc" data-calc="in-pay" novalidate>
  <div class="grid">
    ${num('ctc', 'Annual CTC (cost to company)', ctc, { prefix: '₹', step: '10000' })}
    ${num('basicPct', 'Basic salary', 50, { suffix: '% of CTC', step: '1', help: 'Usually 40% to 50% of CTC. Your PF is worked out on basic pay.' })}
    ${select('pf', 'Provident Fund (PF)', { capped: '12% of basic, capped at ₹15,000 a month', full: '12% of full basic', none: 'No PF' }, 'capped')}
    ${select('regime', 'Tax regime', { new: 'New regime (default)', old: 'Old regime' }, 'new')}
    ${num('professionalTax', 'Professional tax per year', IN_TAX.professionalTax, { prefix: '₹', step: '100', help: 'Set by your state: ₹2,500 in Maharashtra, ₹2,400 in Karnataka, ₹0 in Delhi.' })}
  </div>
  ${oldDeductionFields()}
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">In-hand salary per month</span><strong data-out="netPer">₹0</strong><span class="sub"><span data-out="netAnnual">₹0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per month</th><th>Per year</th></tr></thead>
    <tbody>${rows2([['CTC', 'ctc'], ['Employer PF (part of CTC)', 'employerPf'], ['Gross salary', 'gross'], ['<i class="dot fed"></i>Income tax (with cess)', 'tax', 'tax'], ['<i class="dot ret"></i>Employee PF', 'pf', '', 'pf'], ['<i class="dot st"></i>Professional tax', 'professionalTax', 'tax', 'professionalTax'], ['<i class="dot net"></i>In-hand salary', 'net', 'net']])}</tbody>
  </table>
  <p class="meta">Tax as a share of CTC: <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b><span data-out="regimeNote"></span></p>
</div>`;
}

export function inTaxForm({ income = 1500000 } = {}) {
  return `<form class="calc" data-calc="in-tax" novalidate>
  <div class="grid">
    ${num('income', 'Gross annual income', income, { prefix: '₹', step: '10000', help: 'Salary before deductions, plus any other taxable income.' })}
    ${select('age', 'Age', IN_AGES, 'below60')}
  </div>
  <label class="check"><input type="checkbox" name="salaried" checked> Salaried or pensioner (standard deduction)</label>
  ${oldDeductionFields()}
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Your tax under the <span data-out="betterLabel">new regime</span></span><strong data-out="best">₹0</strong><span class="sub" data-out="saving"></span></div>
  <div class="table-wrap"><table class="data"><thead><tr><th></th><th>New regime</th><th>Old regime</th></tr></thead><tbody>
    ${[['Standard deduction', 'std'], ['Other deductions', 'deductions'], ['Taxable income', 'taxable'], ['Tax on slabs', 'base'], ['Rebate (section 87A)', 'rebate'], ['Surcharge', 'surcharge'], ['Health and education cess (4%)', 'cess'], ['<b>Total tax</b>', 'total']].map(([l, k]) => `<tr><td>${l}</td><td data-out="new.${k}"></td><td data-out="old.${k}"></td></tr>`).join('')}
  </tbody></table></div>
  <p class="meta">Monthly tax (TDS) under the better regime: <b data-out="monthly"></b> · Average rate: <b data-out="effective"></b></p>
</div>`;
}

const IN_CTC = [500000, 600000, 700000, 800000, 1000000, 1200000, 1500000, 1800000, 2000000, 2500000, 3000000, 4000000, 5000000];
const inSlug = (ctc) => `${ctc / 100000}-lakh`;
const inSalaryRows = (list) => list.map((c) => {
  const r = inSalary({ ctc: c });
  return tr([`<a href="${EP.inPay}${inSlug(c)}/">${lakh(c)} (${c / 100000} LPA)</a>`, INR.m0(r.annual.tax), INR.m0(r.annual.pf), `<b>${INR.m0(r.perCheck.net)}</b>`, INR.m0(r.annual.net)]);
}).join('');
const inSalaryTable = (list) => table(['CTC', 'Income tax', 'Employee PF', 'In-hand per month', 'In-hand per year'], inSalaryRows(list));

function inSlabSection() {
  let lower = 0;
  const newRows = IN_TAX.newSlabs.map(([u, r]) => { const l = upperLabel(lower, u, INR.m0); lower = u; return tr([l, `${r * 100}%`]); }).join('');
  lower = 0;
  const oldRows = IN_TAX.oldSlabs.below60.map(([u, r]) => { const l = upperLabel(lower, u, INR.m0); lower = u; return tr([l, `${r * 100}%`]); }).join('');
  return `<section><h2>Income tax slabs ${IN_TAX.label} (${IN_TAX.ay})</h2>
<h3>New tax regime (default)</h3>${table(['Taxable income', 'Rate'], newRows)}
<p class="note">Standard deduction ${INR.m0(IN_TAX.newStd)} for salaried employees. The section 87A rebate (up to ${INR.m0(IN_TAX.newRebateMax)}) makes tax zero on taxable income up to ${INR.m0(IN_TAX.newRebateLimit)}, so a salary up to ${INR.m0(IN_TAX.newRebateLimit + IN_TAX.newStd)} pays no tax. Budget 2026 kept these slabs for ${IN_TAX.label}, the first year under the Income-tax Act, 2025.</p>
<h3>Old tax regime (below 60)</h3>${table(['Taxable income', 'Rate'], oldRows)}
<p class="note">Standard deduction ${INR.m0(IN_TAX.oldStd)}. Basic exemption ${INR.m0(300000)} for ages 60 to 79 and ${INR.m0(500000)} from 80. Rebate up to ${INR.m0(IN_TAX.oldRebateMax)} on taxable income up to ${INR.m0(IN_TAX.oldRebateLimit)}. A 4% health and education cess applies to the tax in both regimes, plus a surcharge above ${lakh(5000000)}.</p></section>`;
}
function upperLabel(lower, upper, f) {
  return upper === Infinity ? `Above ${f(lower)}` : `${f(lower === 0 ? 0 : lower + 1)} – ${f(upper)}`;
}

const inFaq = () => {
  const a = inSalary({ ctc: 1200000 });
  return [
    { q: 'What is the in-hand salary for 12 LPA?', a: `On a CTC of ₹12 lakh with basic pay at 50% and PF capped at ₹1,800 a month, you take home about ${INR.m0(a.perCheck.net)} a month under the new regime. Income tax is ${INR.m0(a.annual.tax)} for the year thanks to the section 87A rebate.` },
    { q: 'What is the difference between CTC and in-hand salary?', a: 'CTC is everything your employer spends on you, including its own PF contribution and sometimes gratuity and insurance. In-hand salary is what reaches your bank account after income tax (TDS), your PF and professional tax.' },
    { q: 'Should I choose the new or old tax regime?', a: 'The new regime has lower rates and a bigger rebate but almost no deductions. The old regime only wins if you claim large deductions, such as full 80C, HRA and home loan interest. The income tax calculator compares both for you.' },
  ];
};

function inPayHub() {
  const ex = inSalary({ ctc: 1200000 });
  return {
    path: EP.inPay,
    title: `In-Hand Salary Calculator India ${IN_TAX.label} – CTC to Take-Home`,
    h1: 'In-hand salary calculator (India)',
    description: `Free salary calculator for India, ${IN_TAX.label}. Turn your CTC into monthly in-hand salary after income tax, PF and professional tax. ₹12 lakh CTC is about ${INR.m0(ex.perCheck.net)} a month.`,
    lead: `Enter your CTC to see your monthly take-home salary after income tax (new or old regime), Provident Fund and professional tax, using the ${IN_TAX.label} slabs.`,
    calc: inPayForm(),
    body: `<section><h2>In-hand salary by CTC (${IN_TAX.label})</h2>${inSalaryTable(IN_CTC)}
<p class="note">New tax regime, basic pay 50% of CTC, PF 12% of basic capped at ₹15,000 a month (employer and employee), professional tax ₹2,500. Pick a CTC for the full breakdown.</p></section>
${inSlabSection()}
<section><h2>What comes out of your salary</h2><ul>
<li><b>Income tax (TDS):</b> your employer deducts it every month based on the regime you choose.</li>
<li><b>Employee Provident Fund:</b> 12% of basic pay. Many employers cap it at 12% of ₹15,000 (₹1,800 a month); your employer adds the same amount from your CTC.</li>
<li><b>Professional tax:</b> a state tax of up to ₹2,500 a year, deducted monthly in states such as Maharashtra, Karnataka, West Bengal and Tamil Nadu.</li></ul></section>
${linkSection('More India calculators', IN_LINKS, EP.inPay)}`,
    faq: inFaq(),
    crumbs: [['India', null]],
  };
}

function inSalaryPage(ctc) {
  const r = inSalary({ ctc });
  const full = inSalary({ ctc, pf: 'full' });
  const old = inSalary({ ctc, regime: 'old' });
  const i = IN_CTC.indexOf(ctc);
  const L = `${ctc / 100000} LPA`;
  const per = [['Year', 1], ['Month', 12]].map(([l, d]) => tr([l, INR.m0(r.annual.gross / d), INR.m0(r.annual.tax / d), INR.m0(r.annual.pf / d), INR.m0(r.annual.professionalTax / d), `<b>${INR.m0(r.annual.net / d)}</b>`])).join('');
  return {
    path: `${EP.inPay}${inSlug(ctc)}/`,
    title: `${lakh(ctc)} CTC In-Hand Salary (${L}) ${IN_TAX.label}`,
    h1: `${lakh(ctc)} CTC in-hand salary`,
    description: `A CTC of ${lakh(ctc)} (${L}) gives about ${INR.m0(r.perCheck.net)} a month in hand in ${IN_TAX.label}, after ${INR.m0(r.annual.tax)} income tax, PF and professional tax under the new regime.`,
    lead: `With ${lakh(ctc)} CTC you take home about ${INR.m0(r.perCheck.net)} a month (${INR.m0(r.annual.net)} a year) under the new tax regime.`,
    calc: inPayForm({ ctc }),
    body: `<section><h2>${L} salary breakdown</h2>${table(['Period', 'Gross salary', 'Income tax', 'Employee PF', 'Professional tax', 'In-hand'], per)}
<p class="note">Basic pay 50% of CTC, PF capped at ₹1,800 a month, employer PF of ${INR.m0(r.annual.employerPf)} a year is part of the CTC. Average tax ${pct1(r.effectiveRate)} of CTC.</p></section>
<section><h2>Other ways to look at ${L}</h2><ul>
<li><b>PF on full basic:</b> ${INR.m0(full.perCheck.net)} a month in hand, but ${INR.m0(full.annual.pf * 2)} a year goes into your PF account (your share plus your employer’s).</li>
<li><b>Old regime, no deductions:</b> ${INR.m0(old.perCheck.net)} a month. It only pays off with large deductions; compare both in the <a href="${EP.inTax}">income tax calculator</a>.</li></ul></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${IN_CTC.slice(Math.max(0, i - 3), i + 4).filter((c) => c !== ctc).map((c) => `<li><a href="${EP.inPay}${inSlug(c)}/">${c / 100000} LPA in hand</a></li>`).join('')}<li><a href="${EP.inPay}">All salaries</a></li></ul></section>
${linkSection('More India calculators', IN_LINKS, null)}`,
    faq: [
      { q: `What is the in-hand salary for ${L}?`, a: `About ${INR.m0(r.perCheck.net)} a month, or ${INR.m0(r.annual.net)} a year, under the new regime in ${IN_TAX.label}. That assumes basic pay of 50% of CTC, PF capped at ₹15,000 of basic and ₹2,500 professional tax.` },
      { q: `How much tax do I pay on ${lakh(ctc)}?`, a: r.annual.tax ? `${INR.m0(r.annual.tax)} a year under the new regime, including the 4% cess: ${pct1(r.effectiveRate)} of your CTC.` : `Nothing under the new regime: your taxable income is within the ${INR.m0(IN_TAX.newRebateLimit)} limit for the section 87A rebate.` },
    ],
    crumbs: [IN_CRUMB, [L, null]],
  };
}

function inTaxPage() {
  const c = inCompare({ income: 1500000 });
  const sample = [800000, 1000000, 1275000, 1500000, 2000000, 2500000, 3000000, 5000000].map((inc) => {
    const n = inIncomeTax({ income: inc }), o = inIncomeTax({ income: inc, regime: 'old', c80: 150000 });
    return tr([INR.m0(inc), INR.m0(n.total), INR.m0(o.total)]);
  }).join('');
  return {
    path: EP.inTax,
    title: `Income Tax Calculator India ${IN_TAX.label} (${IN_TAX.ay}) – New vs Old Regime`,
    h1: 'Income tax calculator (India)',
    description: `Free income tax calculator for ${IN_TAX.label} (${IN_TAX.ay}). Compare the new and old regime with standard deduction, 87A rebate, surcharge and cess. ₹15 lakh salary pays ${INR.m0(c.new.total)} under the new regime.`,
    lead: 'Enter your income and any deductions to see your tax under both regimes and which one saves you more.',
    calc: inTaxForm(),
    body: `<section><h2>Tax by salary: new vs old regime</h2>${table(['Salary', 'New regime', 'Old regime (with full 80C)'], sample)}
<p class="note">Salaried, below 60, standard deduction included, 4% cess included. Old regime assumes ${INR.m0(150000)} under section 80C and nothing else.</p></section>
${inSlabSection()}
<section><h2>Which regime is better?</h2><p>The new regime is the default and wins for most people. The old regime can win when your deductions are large: roughly ${INR.m0(400000)} or more in total (80C, HRA, home loan interest, 80D and NPS) for salaries around ₹15 to ₹25 lakh. Salaried employees can switch every year when filing the return.</p></section>
${linkSection('More India calculators', IN_LINKS, EP.inTax)}`,
    faq: [
      { q: 'Is income up to ₹12 lakh tax-free?', a: `Under the new regime, yes: taxable income up to ${INR.m0(IN_TAX.newRebateLimit)} gets a rebate of up to ${INR.m0(IN_TAX.newRebateMax)}, so salaried people pay nothing up to ${INR.m0(IN_TAX.newRebateLimit + IN_TAX.newStd)} with the standard deduction. Just above that, marginal relief limits the tax to the income above ₹12 lakh.` },
      { q: 'What is the standard deduction for FY 2026-27?', a: `${INR.m0(IN_TAX.newStd)} under the new regime and ${INR.m0(IN_TAX.oldStd)} under the old regime, for salaried employees and pensioners.` },
      { q: 'What is cess and surcharge?', a: 'A 4% health and education cess is added to the tax in every case. A surcharge of 10% applies above ₹50 lakh, 15% above ₹1 crore and 25% above ₹2 crore (37% above ₹5 crore in the old regime only).' },
    ],
    crumbs: [IN_CRUMB, ['Income tax calculator', null]],
  };
}

function emiTable(fmt, amounts, rates, years) {
  return table(['Loan amount', ...rates.map((r) => `${r}%`)], amounts.map((a) => tr([fmt(a), ...rates.map((r) => fmt(amortization({ principal: a, ratePct: r, years }).payment))])).join(''));
}

function loanPage({ path, cur, fmt, principal, rate, years, title, h1, description, lead, body, faq, crumbs }) {
  const a = amortization({ principal, ratePct: rate, years });
  return {
    path, title, h1, lead,
    description: description(a),
    calc: amortForm({ cur, principal, ratePct: rate, years }),
    body, faq: [{ q: 'How is the monthly instalment worked out?', a: `EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is the loan, r the monthly rate (yearly rate ÷ 12) and n the number of months. ${fmt.m0(principal)} at ${rate}% for ${years} years is ${fmt.m0(a.payment)} a month, with ${fmt.m0(a.totalInterest)} of interest in total.` }, ...faq],
    crumbs,
  };
}

function inLoans() {
  const home = loanPage({ path: EP.inHome, cur: 'inr', fmt: INR, principal: 5000000, rate: IN_TAX.homeLoanRate, years: 20,
    title: 'Home Loan EMI Calculator India – Monthly EMI & Amortization Schedule', h1: 'Home loan EMI calculator',
    description: (a) => `Free home loan EMI calculator for India. See your monthly EMI, total interest and year-by-year schedule. A ₹50 lakh loan at ${IN_TAX.homeLoanRate}% for 20 years costs ${INR.m0(a.payment)} a month.`,
    lead: 'Enter the loan amount, interest rate and tenure to see your EMI, the total interest and how the loan is paid down each year. Add a monthly prepayment to see how much interest you save.',
    body: `<section><h2>Home loan EMI table (20 years)</h2>${emiTable(INR.m0, [2000000, 3000000, 5000000, 7500000, 10000000], [7.5, 8, 8.5, 9, 9.5], 20)}
<p class="note">Monthly EMI for a 20-year tenure. Most bank home loans are floating-rate and linked to the RBI repo rate, so the EMI or tenure changes when the repo rate moves.</p></section>
<section><h2>Tax benefits on a home loan</h2><ul><li><b>Old regime:</b> interest up to ${INR.m0(IN_TAX.limits.homeInterest)} a year on a self-occupied home (section 24b) and principal repayment within the ${INR.m0(IN_TAX.limits.c80)} limit of section 80C.</li><li><b>New regime:</b> no deduction for a self-occupied home. Interest on a let-out property can still reduce rental income.</li></ul></section>
<section><h2>How to pay less interest</h2><p>Prepaying part of a floating-rate home loan has no penalty for individuals. Even ₹5,000 extra a month on a ₹50 lakh loan cuts years off the tenure; try it in the "extra payment" box above.</p></section>
${linkSection('More India calculators', IN_LINKS, EP.inHome)}`,
    faq: [{ q: 'How much home loan can I get?', a: 'Banks usually keep all your EMIs under 50% to 60% of your net monthly income and lend up to 75% to 90% of the property value, depending on the loan size.' }],
    crumbs: [IN_CRUMB, ['Home loan EMI', null]] });
  const car = loanPage({ path: EP.inCar, cur: 'inr', fmt: INR, principal: 800000, rate: IN_TAX.carLoanRate, years: 5,
    title: 'Car Loan EMI Calculator India – Monthly EMI & Total Interest', h1: 'Car loan EMI calculator',
    description: (a) => `Free car loan EMI calculator for India. ₹8 lakh at ${IN_TAX.carLoanRate}% for 5 years is ${INR.m0(a.payment)} a month. See total interest and the repayment schedule.`,
    lead: 'Enter the car loan amount, interest rate and tenure to see your monthly EMI and the total cost of the loan.',
    body: `<section><h2>Car loan EMI table</h2>${table(['Loan amount', '3 years', '5 years', '7 years'], [300000, 500000, 800000, 1000000, 1500000].map((p) => tr([INR.m0(p), ...[3, 5, 7].map((y) => INR.m0(amortization({ principal: p, ratePct: IN_TAX.carLoanRate, years: y }).payment))])).join(''))}
<p class="note">At ${IN_TAX.carLoanRate}% a year. New car loans from banks usually cost 8.5% to 11%; used cars cost more.</p></section>
${linkSection('More India calculators', IN_LINKS, EP.inCar)}`,
    faq: [{ q: 'How much down payment do I need for a car loan?', a: 'Banks usually finance 80% to 90% of the on-road price, so plan for a down payment of 10% to 20% plus insurance and registration.' }],
    crumbs: [IN_CRUMB, ['Car loan EMI', null]] });
  const emi = loanPage({ path: EP.inEmi, cur: 'inr', fmt: INR, principal: 500000, rate: 11, years: 5,
    title: 'EMI Calculator – Personal Loan EMI India', h1: 'EMI calculator',
    description: (a) => `Free EMI calculator for personal loans and any other loan in India. ₹5 lakh at 11% for 5 years is ${INR.m0(a.payment)} a month. See the interest and full schedule.`,
    lead: 'Work out the EMI on a personal loan, education loan or any loan with equal monthly instalments.',
    body: `<section><h2>Personal loan EMI table (5 years)</h2>${emiTable(INR.m0, [100000, 200000, 500000, 1000000], [10, 11, 12, 14, 16], 5)}</section>
<section><h2>Before you borrow</h2><ul><li>Personal loans usually cost 10% to 24% a year depending on your credit score (CIBIL) and income.</li><li>Check the processing fee (often 1% to 3%) and any prepayment charge; fixed-rate loans can charge for early closure.</li></ul></section>
${linkSection('More India calculators', IN_LINKS, EP.inEmi)}`,
    faq: [], crumbs: [IN_CRUMB, ['EMI calculator', null]] });
  return [home, car, emi];
}

// ======================= South Africa =======================

const ZA_CRUMB = ['South Africa', EP.zaPay];
const ZA_AGES = { under65: 'Under 65', age65: '65 to 74', age75: '75 or older' };

export function zaPayForm({ monthly = 30000 } = {}) {
  return `<form class="calc" data-calc="za-pay" novalidate>
  <div class="grid">
    ${num('monthly', 'Monthly salary (before tax)', monthly, { prefix: 'R', step: '500' })}
    ${num('bonus', 'Bonus or 13th cheque per year', 0, { prefix: 'R', step: '1000' })}
    ${select('age', 'Age', ZA_AGES, 'under65')}
    ${num('medicalMembers', 'People on your medical aid', 0, { step: '1', help: 'You, your spouse and dependants. Gives a tax credit of R376 a month each for the first two, R254 for the rest.' })}
    ${num('retirementPct', 'Pension, provident or RA contribution', 0, { suffix: '% of salary', step: '0.5', help: 'Tax-deductible up to 27.5% of income.' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay per month</span><strong data-out="netPer">R0</strong><span class="sub"><span data-out="netAnnual">R0</span> per year</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per month</th><th>Per year</th></tr></thead>
    <tbody>${rows2([['Gross pay', 'gross'], ['<i class="dot fed"></i>PAYE income tax', 'tax', 'tax'], ['<i class="dot ss"></i>UIF (1%)', 'uif', 'tax'], ['<i class="dot ret"></i>Retirement contributions', 'retirement', '', 'retirement'], ['<i class="dot net"></i>Take-home pay', 'net', 'net']])}</tbody>
  </table>
  <p class="meta">Average rate (tax + UIF): <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b></p>
</div>`;
}

export function zaTaxForm() {
  return `<form class="calc" data-calc="za-tax" novalidate>
  <div class="grid">
    ${num('income', 'Annual salary or business income', 420000, { prefix: 'R', step: '1000' })}
    ${num('other', 'Other taxable income (rent, taxable interest…)', 0, { prefix: 'R', step: '1000', help: `Interest up to R${ZA_TAX.interestExempt.under65.toLocaleString('en-GB')} a year (R${ZA_TAX.interestExempt.age65.toLocaleString('en-GB')} from 65) is tax-free; enter only the part above it.` })}
    ${select('age', 'Age on 28 February 2027', ZA_AGES, 'under65')}
    ${num('medicalMembers', 'People on your medical aid', 0, { step: '1' })}
    ${num('retirement', 'Retirement annuity, pension or provident contributions per year', 0, { prefix: 'R', step: '1000' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Income tax for ${ZA_TAX.label}</span><strong data-out="total">R0</strong><span class="sub"><span data-out="monthly">R0</span> a month · average rate <span data-out="effective"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Retirement deduction', 'retireDeduction'], ['Taxable income', 'taxable'], ['Tax on the brackets', 'gross'], ['Less: rebates', 'rebate'], ['Less: medical scheme fees credit', 'medical'], ['Income tax payable', 'total', 'net']])}</tbody></table>
  <p class="meta">Marginal rate: <b data-out="marginal"></b></p>
</div>`;
}

const ZA_MONTHLY = [10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 100000];
const zaRows = (list) => list.map((m) => {
  const r = zaPay({ monthly: m });
  return tr([`<a href="${EP.zaSalary}${m}/">${ZAR.m0(m)}</a>`, ZAR.m0(r.perCheck.tax), ZAR.m2(r.perCheck.uif), `<b>${ZAR.m0(r.perCheck.net)}</b>`, ZAR.m0(r.annual.net)]);
}).join('');
const zaTable = (list) => table(['Monthly salary', 'PAYE', 'UIF', 'Take-home per month', 'Per year'], zaRows(list));

function zaBracketSection() {
  let lower = 0, base = 0;
  const body = ZA_TAX.brackets.map(([u, r]) => {
    const label = upperLabel(lower, u, ZAR.m0);
    const rate = base ? `${ZAR.m0(base)} + ${r * 100}% above ${ZAR.m0(lower)}` : `${r * 100}% of taxable income`;
    if (u !== Infinity) base += (u - lower) * r;
    lower = u;
    return tr([label, rate]);
  }).join('');
  const T = ZA_TAX;
  return `<section><h2>SARS tax tables ${T.label} (${T.taxYear})</h2>${table(['Taxable income', 'Tax'], body)}
<p class="note">${T.period}. Budget 2026 raised the brackets and rebates by 3.4% for inflation.</p>
${table(['Rebate', 'Amount', 'Tax threshold'], [tr(['Primary (everyone)', ZAR.m0(T.rebates.primary), `${ZAR.m0(T.thresholds.under65)} under 65`]), tr(['Secondary (65 and older)', ZAR.m0(T.rebates.secondary), `${ZAR.m0(T.thresholds.age65)} from 65`]), tr(['Tertiary (75 and older)', ZAR.m0(T.rebates.tertiary), `${ZAR.m0(T.thresholds.age75)} from 75`])].join(''))}</section>
<section><h2>UIF, medical aid and retirement</h2><ul>
<li><b>UIF:</b> 1% of your pay up to ${ZAR.m0(T.uif.ceiling)} a month (at most ${ZAR.m2(T.uif.ceiling * T.uif.rate)}), and your employer pays another 1%.</li>
<li><b>Medical scheme fees tax credit:</b> R${T.medical.first2} a month for each of the first two people on your medical aid and R${T.medical.extra} for each additional dependant.</li>
<li><b>Retirement contributions</b> to a pension, provident fund or retirement annuity are deductible up to 27.5% of income, capped at ${ZAR.m0(T.retirement.cap)} a year (raised in Budget 2026).</li></ul></section>`;
}

function zaPayHub() {
  const ex = zaPay({ monthly: 30000 });
  return {
    path: EP.zaPay,
    title: `Salary Calculator South Africa ${ZA_TAX.label} – Take-Home Pay After Tax & UIF`,
    h1: 'Take-home pay calculator (South Africa)',
    description: `Free South African salary calculator for ${ZA_TAX.label}. See your take-home pay after PAYE, UIF, medical aid credits and retirement contributions. R30,000 a month leaves about ${ZAR.m0(ex.perCheck.net)}.`,
    lead: `Enter your monthly salary to see your net pay after PAYE and UIF, using the SARS tables for the ${ZA_TAX.taxYear}.`,
    calc: zaPayForm(),
    body: `<section><h2>Take-home pay by salary (${ZA_TAX.label})</h2>${zaTable(ZA_MONTHLY)}
<p class="note">Under 65, no medical aid or retirement contributions. Pick a salary for the full breakdown.</p></section>
${zaBracketSection()}
${linkSection('More South Africa calculators', ZA_LINKS, EP.zaPay)}`,
    faq: [
      { q: 'How much tax do I pay on R30,000 a month?', a: `About ${ZAR.m0(ex.perCheck.tax)} PAYE and ${ZAR.m2(ex.perCheck.uif)} UIF a month in ${ZA_TAX.label}, leaving ${ZAR.m0(ex.perCheck.net)} if you are under 65 with no medical aid or retirement contributions.` },
      { q: 'What salary is tax-free in South Africa?', a: `In ${ZA_TAX.label} you pay no income tax on up to ${ZAR.m0(ZA_TAX.thresholds.under65)} a year (${ZAR.m0(ZA_TAX.thresholds.under65 / 12)} a month) if you are under 65, ${ZAR.m0(ZA_TAX.thresholds.age65)} from 65 and ${ZAR.m0(ZA_TAX.thresholds.age75)} from 75.` },
      { q: 'Is my bonus taxed more?', a: 'No. A bonus or 13th cheque is added to your yearly income and taxed at your marginal rate. Your employer withholds more in the month it is paid, but the tax for the year is the same.' },
    ],
    crumbs: [['South Africa', null]],
  };
}

function zaSalaryHub() {
  return {
    path: EP.zaSalary,
    title: `Salary After Tax South Africa ${ZA_TAX.label} – Net Pay Table`,
    h1: 'Salary after tax in South Africa',
    description: `Net pay for every monthly salary from R10,000 to R100,000 in South Africa in ${ZA_TAX.label}: PAYE, UIF and take-home pay per month and year.`,
    lead: `How much you keep from your monthly salary after PAYE and UIF with the ${ZA_TAX.label} SARS tables. Pick a salary for the full breakdown.`,
    calc: zaPayForm(),
    body: `<section><h2>Salary after tax table</h2>${zaTable(ZA_MONTHLY)}<p class="note">Under 65, no medical aid or retirement contributions.</p></section>
${linkSection('More South Africa calculators', ZA_LINKS, EP.zaSalary)}`,
    faq: [], crumbs: [ZA_CRUMB, ['Salary after tax', null]],
  };
}

function zaSalaryPage(m) {
  const r = zaPay({ monthly: m });
  const med = zaPay({ monthly: m, medicalMembers: 2, retirementPct: 7.5 });
  const i = ZA_MONTHLY.indexOf(m);
  const k = ZAR.m0(m);
  return {
    path: `${EP.zaSalary}${m}/`,
    title: `${k} After Tax South Africa (${ZA_TAX.label}) – Net Salary`,
    h1: `${k} a month after tax in South Africa`,
    description: `On ${k} a month you take home about ${ZAR.m0(r.perCheck.net)} in ${ZA_TAX.label}, after ${ZAR.m0(r.perCheck.tax)} PAYE and ${ZAR.m2(r.perCheck.uif)} UIF.`,
    lead: `A monthly salary of ${k} (${ZAR.m0(m * 12)} a year) leaves about ${ZAR.m0(r.perCheck.net)} a month after PAYE and UIF.`,
    calc: zaPayForm({ monthly: m }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Period', 'Gross', 'PAYE', 'UIF', 'Take-home'], [['Month', 12], ['Year', 1]].map(([l, d]) => tr([l, ZAR.m0(r.annual.gross / d), ZAR.m0(r.annual.tax / d), ZAR.m2(r.annual.uif / d), `<b>${ZAR.m0(r.annual.net / d)}</b>`])).join(''))}
<p class="note">Under 65, no medical aid or retirement contributions. Average rate (tax + UIF) ${pct1(r.effectiveRate)}, marginal rate ${pct1(r.marginalRate)}.</p></section>
<section><h2>With medical aid and a pension fund</h2><p>With two people on medical aid and 7.5% of salary going to a pension fund, PAYE drops to ${ZAR.m0(med.perCheck.tax)} a month and you take home ${ZAR.m0(med.perCheck.net)} (your medical aid premium itself is not included).</p></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${ZA_MONTHLY.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== m).map((a) => `<li><a href="${EP.zaSalary}${a}/">${ZAR.m0(a)} after tax</a></li>`).join('')}<li><a href="${EP.zaSalary}">All salaries</a></li></ul></section>
${linkSection('More South Africa calculators', ZA_LINKS, null)}`,
    faq: [{ q: `How much is ${k} after tax?`, a: `About ${ZAR.m0(r.perCheck.net)} a month or ${ZAR.m0(r.annual.net)} a year in ${ZA_TAX.label}. PAYE is ${ZAR.m0(r.perCheck.tax)} and UIF ${ZAR.m2(r.perCheck.uif)} a month.` }],
    crumbs: [ZA_CRUMB, ['Salary after tax', EP.zaSalary], [k, null]],
  };
}

function zaTaxPage() {
  const ex = zaIncomeTax({ income: 420000 });
  const sample = [120000, 240000, 360000, 480000, 600000, 840000, 1200000, 2000000].map((inc) => { const t = zaIncomeTax({ income: inc }); return tr([ZAR.m0(inc), ZAR.m0(t.total), ZAR.m0(t.total / 12), pct1(t.effectiveRate)]); }).join('');
  return {
    path: EP.zaTax,
    title: `SARS Income Tax Calculator ${ZA_TAX.label} (${ZA_TAX.taxYear})`,
    h1: 'Income tax calculator (South Africa)',
    description: `Free SARS income tax calculator for the ${ZA_TAX.taxYear} (${ZA_TAX.period}). Brackets, rebates, medical credits and retirement deductions. R420,000 a year pays ${ZAR.m0(ex.total)}.`,
    lead: 'Enter your yearly income, age, medical aid members and retirement contributions to see your income tax, average rate and marginal rate.',
    calc: zaTaxForm(),
    body: `<section><h2>Income tax by income (under 65)</h2>${table(['Taxable income', 'Tax per year', 'Per month', 'Average rate'], sample)}</section>
${zaBracketSection()}
${linkSection('More South Africa calculators', ZA_LINKS, EP.zaTax)}`,
    faq: [
      { q: 'When is the 2027 tax year?', a: `${ZA_TAX.period}. Employees normally file their return for it from July 2027 during the SARS filing season.` },
      { q: 'How do I calculate my tax?', a: 'Subtract deductible retirement contributions from your income, apply the tax table to get the tax on that amount, then subtract the rebates for your age and the medical scheme fees credit.' },
    ],
    crumbs: [ZA_CRUMB, ['Income tax calculator', null]],
  };
}

function zaLoans() {
  const P = ZA_TAX.prime;
  const bond = loanPage({ path: EP.zaBond, cur: 'zar', fmt: ZAR, principal: 1500000, rate: P, years: 20,
    title: 'Bond Repayment Calculator South Africa – Home Loan Repayments', h1: 'Bond repayment calculator',
    description: (a) => `Free bond (home loan) repayment calculator for South Africa. A R1.5 million bond at prime (${P}%) over 20 years costs ${ZAR.m0(a.payment)} a month.`,
    lead: 'Enter the bond amount, interest rate and term to see your monthly repayment, the total interest and how extra payments shorten the bond.',
    body: `<section><h2>Bond repayments at prime and around it</h2>${emiTable(ZAR.m0, [750000, 1000000, 1500000, 2000000, 3000000], [P - 1, P, P + 1, P + 2], 20)}
<p class="note">20-year bond. The prime lending rate is ${P}% after the Reserve Bank kept the repo rate at ${ZA_TAX.repo}% in November 2026. Banks price bonds at prime minus or plus a margin depending on your deposit and credit record.</p></section>
<section><h2>How much bond can I afford?</h2><p>Banks generally keep the bond repayment under about 30% of your gross monthly household income. At prime over 20 years, R10,000 a month carries a bond of about ${ZAR.m0(1500000 * 10000 / amortization({ principal: 1500000, ratePct: P, years: 20 }).payment)}, which needs a gross income of roughly R33,000 a month.</p></section>
<section><h2>Paying extra into your bond</h2><p>Extra payments go straight to the capital, so they cut the interest and the term. Most bonds let you withdraw extra payments later through an access facility.</p></section>
${linkSection('More South Africa calculators', ZA_LINKS, EP.zaBond)}`,
    faq: [{ q: 'What is the prime rate now?', a: `${P}% after the November 2026 decision of the South African Reserve Bank, which held the repo rate at ${ZA_TAX.repo}%. Prime is the repo rate plus 3.5 percentage points.` }],
    crumbs: [ZA_CRUMB, ['Bond repayment calculator', null]] });
  const car = {
    path: EP.zaCar,
    title: 'Car Finance Calculator South Africa – Monthly Instalment & Balloon',
    h1: 'Car finance calculator (South Africa)',
    description: 'Free car finance calculator for South Africa. Work out your monthly vehicle instalment with a deposit, trade-in and balloon payment, and see the total cost of the car.',
    lead: 'Enter the price, deposit, interest rate, term and any balloon payment to see your monthly vehicle finance instalment.',
    calc: carForm('za'),
    body: `<section><h2>Monthly instalment by price (72 months, no balloon)</h2>${table(['Car price', `At ${P}% (prime)`, `At ${P + 2}%`, `At ${P + 4}%`], [200000, 300000, 400000, 500000, 750000].map((p) => tr([ZAR.m0(p), ...[P, P + 2, P + 4].map((r) => ZAR.m0(amortization({ principal: p, ratePct: r, years: 6 }).payment))])).join(''))}</section>
<section><h2>Balloon payments</h2><p>A balloon (residual) of up to about 35% of the price lowers the instalment, but you still owe it at the end and pay interest on it for the whole term. Plan how you will settle it: cash, refinancing or trading in the car.</p></section>
<section><h2>Costs to add</h2><p>Banks add an initiation fee (up to about R1,200) and a monthly service fee (around R69), and require comprehensive insurance. The National Credit Act caps the interest rate on vehicle finance.</p></section>
${linkSection('More South Africa calculators', ZA_LINKS, EP.zaCar)}`,
    faq: [{ q: 'What interest rate will I get on car finance?', a: `Usually between prime (${P}%) and prime plus 5%, depending on your credit score, deposit and the age of the car.` }],
    crumbs: [ZA_CRUMB, ['Car finance calculator', null]],
  };
  return [bond, car];
}

// ======================= Singapore =======================

const SG_CRUMB = ['Singapore', EP.sgPay];
const SG_AGES = { below55: '55 and below', age55: 'Above 55 to 60', age60: 'Above 60 to 65', age65: 'Above 65 to 70', over70: 'Above 70' };

export function sgPayForm({ monthly = 6000 } = {}) {
  return `<form class="calc" data-calc="sg-pay" novalidate>
  <div class="grid">
    ${num('monthly', 'Monthly salary', monthly, { prefix: '$', step: '100' })}
    ${num('bonusMonths', 'Bonus (AWS and performance)', 1, { suffix: 'months', step: '0.5' })}
    ${select('age', 'Age', SG_AGES, 'below55')}
    ${num('reliefs', 'Other tax reliefs per year', 0, { prefix: '$', step: '100', help: 'Spouse, child, parent, SRS and course fee reliefs. CPF and earned income relief are added for you.' })}
  </div>
  <label class="check"><input type="checkbox" name="cpf" checked> Singapore Citizen or PR (CPF applies)</label>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Take-home pay per month (after CPF)</span><strong data-out="monthlyNet">$0</strong><span class="sub"><span data-out="netAnnual">$0</span> per year after CPF and income tax</span></div>
  <div class="bar" data-out="bar" aria-hidden="true"></div>
  <table class="breakdown">
    <thead><tr><th></th><th>Per month</th><th>Per year</th></tr></thead>
    <tbody>${rows2([['Gross pay (incl. bonus)', 'gross'], ['<i class="dot ret"></i>CPF (your share)', 'cpf', '', 'cpf'], ['<i class="dot fed"></i>Income tax (paid next year)', 'tax', 'tax'], ['<i class="dot net"></i>Net pay', 'net', 'net']])}</tbody>
  </table>
  <p class="meta">Average tax rate: <b data-out="effective"></b> · Marginal rate: <b data-out="marginal"></b><span data-out="employerNote"></span></p>
</div>`;
}

export function sgTaxForm() {
  return `<form class="calc" data-calc="sg-tax" novalidate>
  <div class="grid">
    ${num('income', 'Annual employment income (incl. bonus)', 90000, { prefix: '$', step: '1000' })}
    ${select('age', 'Age', SG_AGES, 'below55')}
    ${num('cpfRelief', 'Your CPF contributions', 18000, { prefix: '$', step: '100', help: 'Employee CPF on wages up to $102,000 a year. Foreigners without CPF enter 0.' })}
    ${num('reliefs', 'Other reliefs', 0, { prefix: '$', step: '100' })}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Income tax (${SG_TAX.label})</span><strong data-out="total">$0</strong><span class="sub">Average rate <span data-out="effective"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Total reliefs (capped at $80,000)', 'relief'], ['Chargeable income', 'chargeable'], ['Tax payable', 'total', 'net'], ['If paid over 12 months (GIRO)', 'monthly']])}</tbody></table>
  <p class="meta">Marginal rate: <b data-out="marginal"></b></p>
</div>`;
}

export function sgCarForm() {
  return `<form class="calc" data-calc="sg-car" novalidate>
  <div class="grid">
    ${num('price', 'Car price', 150000, { prefix: '$', step: '1000' })}
    ${num('downPct', 'Down payment', 40, { suffix: '%', step: '1', help: 'At least 30% if the OMV is $20,000 or less, 40% above.' })}
    ${num('ratePct', 'Flat interest rate', SG_TAX.carFlatRate, { suffix: '%', step: '0.01' })}
    ${select('years', 'Loan tenure', { 1: '1 year', 2: '2 years', 3: '3 years', 4: '4 years', 5: '5 years', 6: '6 years', 7: '7 years (maximum)' }, 7)}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Monthly instalment</span><strong data-out="payment">$0</strong><span class="sub">Loan <span data-out="loan"></span> · effective rate <span data-out="eir"></span></span></div>
  <table class="breakdown"><tbody>${rows([['Down payment', 'down'], ['Total interest', 'interest'], ['Total repaid', 'total', 'net']])}</tbody></table>
</div>`;
}

const SG_MONTHLY = [3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 20000];
const sgRows = (list) => list.map((m) => {
  const r = sgPay({ monthly: m });
  return tr([`<a href="${EP.sgSalary}${m}/">${SGD.m0(m)}</a>`, SGD.m0(r.cpf.monthlyEmployee), `<b>${SGD.m0(r.monthlyAfterCpf)}</b>`, SGD.m0(r.annual.tax), SGD.m0(r.annual.net)]);
}).join('');
const sgTable = (list) => table(['Monthly salary', 'CPF (you)', 'Take-home per month', 'Income tax per year', 'Net per year'], sgRows(list));

function sgRatesSection() {
  let lower = 0;
  const body = SG_TAX.bands.map(([u, r]) => { const l = upperLabel(lower, u, SGD.m0); lower = u; return tr([l, `${+(r * 100).toFixed(1)}%`]); }).join('');
  const cpfRows = Object.entries(SG_TAX.cpf.rates).map(([k, [ee, er]]) => tr([SG_AGES[k], `${+(ee * 100).toFixed(1)}%`, `${+(er * 100).toFixed(1)}%`, `${+((ee + er) * 100).toFixed(1)}%`])).join('');
  return `<section><h2>Singapore income tax rates (${SG_TAX.label})</h2>${table(['Chargeable income', 'Rate'], body)}
<p class="note">Resident rates for income earned in ${SG_TAX.incomeYear}, assessed in ${SG_TAX.label}. No personal income tax rebate has been announced for ${SG_TAX.label}. Total reliefs are capped at $80,000.</p></section>
<section><h2>CPF contribution rates ${SG_TAX.incomeYear}</h2>${table(['Age', 'Employee', 'Employer', 'Total'], cpfRows)}
<p class="note">From 1 January ${SG_TAX.incomeYear}, for Singapore Citizens and third-year PRs earning above $750 a month. CPF applies to monthly wages up to $${SG_TAX.cpf.owCeiling.toLocaleString('en-SG')} and to total wages up to $${SG_TAX.cpf.annualCeiling.toLocaleString('en-SG')} a year including bonuses.</p></section>`;
}

function sgPayHub() {
  const ex = sgPay({ monthly: 6000 });
  return {
    path: EP.sgPay,
    title: `Take-Home Pay Calculator Singapore ${SG_TAX.incomeYear} – Salary After CPF & Tax`,
    h1: 'Take-home pay calculator (Singapore)',
    description: `Free Singapore salary calculator: take-home pay after CPF and income tax for ${SG_TAX.incomeYear} (${SG_TAX.label}). $6,000 a month is ${SGD.m0(ex.monthlyAfterCpf)} after CPF.`,
    lead: 'Enter your monthly salary and bonus to see your take-home pay after CPF, your yearly income tax and your employer’s CPF contribution.',
    calc: sgPayForm(),
    body: `<section><h2>Take-home pay by salary (${SG_TAX.incomeYear})</h2>${sgTable(SG_MONTHLY)}
<p class="note">Singapore Citizen aged 55 or below, one month of bonus, no other reliefs. Pick a salary for the full breakdown.</p></section>
${sgRatesSection()}
${linkSection('More Singapore calculators', SG_LINKS, EP.sgPay)}`,
    faq: [
      { q: 'Is income tax deducted from my salary in Singapore?', a: 'No. Employers do not withhold income tax. IRAS sends your Notice of Assessment the following year, and you can pay it in one go or in up to 12 monthly GIRO instalments.' },
      { q: 'How much CPF is deducted from my salary?', a: `20% of your monthly wage if you are 55 or younger, up to the $${SG_TAX.cpf.owCeiling.toLocaleString('en-SG')} ceiling (at most $${(SG_TAX.cpf.owCeiling * 0.2).toLocaleString('en-SG')} a month). Your employer adds 17%.` },
      { q: 'Do foreigners pay CPF?', a: 'No. Employment Pass and S Pass holders do not contribute to CPF, so their take-home pay is the full salary minus income tax. Untick the CPF box to see it.' },
    ],
    crumbs: [['Singapore', null]],
  };
}

function sgSalaryHub() {
  return {
    path: EP.sgSalary,
    title: `Salary After Tax Singapore ${SG_TAX.incomeYear} – CPF & Take-Home Pay Table`,
    h1: 'Salary after tax in Singapore',
    description: `Take-home pay for every monthly salary from $3,000 to $20,000 in Singapore in ${SG_TAX.incomeYear}: CPF, income tax and net pay.`,
    lead: 'How much you keep from your salary after CPF and income tax. Pick a salary for the full breakdown.',
    calc: sgPayForm(),
    body: `<section><h2>Salary after CPF and tax</h2>${sgTable(SG_MONTHLY)}<p class="note">Singapore Citizen aged 55 or below, one month of bonus.</p></section>
${linkSection('More Singapore calculators', SG_LINKS, EP.sgSalary)}`,
    faq: [], crumbs: [SG_CRUMB, ['Salary after tax', null]],
  };
}

function sgSalaryPage(m) {
  const r = sgPay({ monthly: m });
  const fx = sgPay({ monthly: m, cpf: false });
  const i = SG_MONTHLY.indexOf(m);
  const k = SGD.m0(m);
  return {
    path: `${EP.sgSalary}${m}/`,
    title: `${k} Salary After CPF & Tax Singapore (${SG_TAX.incomeYear})`,
    h1: `${k} salary after CPF and tax in Singapore`,
    description: `On ${k} a month you take home ${SGD.m0(r.monthlyAfterCpf)} after ${SGD.m0(r.cpf.monthlyEmployee)} CPF, and pay about ${SGD.m0(r.annual.tax)} income tax a year (${SG_TAX.label}).`,
    lead: `A ${k} monthly salary leaves ${SGD.m0(r.monthlyAfterCpf)} a month after CPF. With one month of bonus your income tax is about ${SGD.m0(r.annual.tax)} for the year.`,
    calc: sgPayForm({ monthly: m }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['', 'Per month', 'Per year'], [tr(['Gross (with 1 month bonus)', SGD.m0(r.annual.gross / 12), SGD.m0(r.annual.gross)]), tr(['CPF (your 20%)', SGD.m0(r.annual.cpf / 12), SGD.m0(r.annual.cpf)]), tr(['Income tax', SGD.m0(r.annual.tax / 12), SGD.m0(r.annual.tax)]), tr(['<b>Net pay</b>', `<b>${SGD.m0(r.annual.net / 12)}</b>`, `<b>${SGD.m0(r.annual.net)}</b>`])].join(''))}
<p class="note">Your employer adds ${SGD.m0(r.cpf.employer)} a year to your CPF on top of your salary. Average tax rate ${pct1(r.effectiveRate)}, marginal rate ${pct1(r.marginalRate)}.</p></section>
<section><h2>As a foreigner (no CPF)</h2><p>On an Employment Pass or S Pass you keep the full ${k} each month and pay about ${SGD.m0(fx.annual.tax)} income tax a year as a tax resident (183 days or more in Singapore).</p></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${SG_MONTHLY.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== m).map((a) => `<li><a href="${EP.sgSalary}${a}/">${SGD.m0(a)} after CPF</a></li>`).join('')}<li><a href="${EP.sgSalary}">All salaries</a></li></ul></section>
${linkSection('More Singapore calculators', SG_LINKS, null)}`,
    faq: [{ q: `What is the take-home pay for ${k} in Singapore?`, a: `${SGD.m0(r.monthlyAfterCpf)} a month after your CPF contribution of ${SGD.m0(r.cpf.monthlyEmployee)}. Income tax of about ${SGD.m0(r.annual.tax)} is paid the following year.` }],
    crumbs: [SG_CRUMB, ['Salary after tax', EP.sgSalary], [k, null]],
  };
}

function sgTaxPage() {
  const ex = sgIncomeTax({ income: 90000, cpfRelief: 18000 });
  const sample = [40000, 60000, 80000, 100000, 120000, 150000, 200000, 300000, 500000].map((inc) => { const t = sgIncomeTax({ income: inc, cpfRelief: Math.min(inc, SG_TAX.cpf.annualCeiling) * 0.2 }); return tr([SGD.m0(inc), SGD.m0(t.chargeable), SGD.m0(t.total), pct1(t.effectiveRate)]); }).join('');
  return {
    path: EP.sgTax,
    title: `Income Tax Calculator Singapore ${SG_TAX.label} – Resident Tax Rates`,
    h1: 'Income tax calculator (Singapore)',
    description: `Free Singapore income tax calculator for ${SG_TAX.label} (income earned in ${SG_TAX.incomeYear}). $90,000 with CPF relief pays ${SGD.m0(ex.total)}. Resident rates, CPF and earned income relief.`,
    lead: 'Enter your yearly income, CPF contributions and other reliefs to see your chargeable income and tax payable.',
    calc: sgTaxForm(),
    body: `<section><h2>Tax by income (with CPF relief)</h2>${table(['Employment income', 'Chargeable income', 'Tax', 'Average rate'], sample)}
<p class="note">Aged 55 or below, earned income relief of $1,000 and CPF relief on wages up to $102,000.</p></section>
${sgRatesSection()}
${linkSection('More Singapore calculators', SG_LINKS, EP.sgTax)}`,
    faq: [
      { q: 'How much income is tax-free in Singapore?', a: 'The first $20,000 of chargeable income is taxed at 0%. After CPF and earned income relief, a resident earning up to about $25,000 a year usually pays no tax.' },
      { q: 'How are non-residents taxed?', a: 'Employment income of non-residents (in Singapore under 183 days) is taxed at a flat 15% or the resident rates, whichever is higher, with no reliefs.' },
    ],
    crumbs: [SG_CRUMB, ['Income tax calculator', null]],
  };
}

function sgLoans() {
  const T = SG_TAX;
  const home = loanPage({ path: EP.sgHome, cur: 'sgd', fmt: SGD, principal: 600000, rate: T.mortgageRate, years: 25,
    title: 'Mortgage Calculator Singapore – Home Loan Monthly Repayment (HDB & Private)', h1: 'Mortgage calculator (Singapore)',
    description: (a) => `Free Singapore home loan calculator for HDB flats and private property. A $600,000 loan at ${T.mortgageRate}% over 25 years costs ${SGD.m0(a.payment)} a month.`,
    lead: 'Enter the loan amount, interest rate and tenure to see your monthly instalment, total interest and repayment schedule.',
    body: `<section><h2>Monthly repayment by loan size (25 years)</h2>${emiTable(SGD.m0, [300000, 500000, 600000, 800000, 1000000, 1500000], [T.hdbRate, T.mortgageRate, 3.5, T.stressRate], 25)}
<p class="note">${T.hdbRate}% is the HDB concessionary loan rate. Bank loans float with SORA; ${T.stressRate}% is the medium-term rate banks must use to test whether you can afford the loan.</p></section>
<section><h2>Loan rules in Singapore</h2><ul>
<li><b>TDSR:</b> all your monthly debt repayments, worked out at ${T.stressRate}% for home loans, may not exceed 55% of your gross monthly income.</li>
<li><b>MSR:</b> for HDB flats and new executive condominiums, the mortgage may not exceed 30% of gross monthly income.</li>
<li><b>Loan-to-value:</b> up to 75% from a bank for your first housing loan, or up to 80% with an HDB loan. At least 5% of the price must be paid in cash for bank loans.</li>
<li><b>Tenure:</b> up to 25 years for HDB flats with a bank loan or HDB loan, and up to 30 years for private property.</li></ul></section>
${linkSection('More Singapore calculators', SG_LINKS, EP.sgHome)}`,
    faq: [{ q: 'HDB loan or bank loan?', a: `An HDB loan charges ${T.hdbRate}% (0.1% above the CPF Ordinary Account rate) and lends more, but you cannot switch back to it once you take a bank loan. Bank loans are often cheaper when SORA is low, but the rate floats.` }],
    crumbs: [SG_CRUMB, ['Mortgage calculator', null]] });
  const ex = sgCarLoan({});
  const car = {
    path: EP.sgCar,
    title: 'Car Loan Calculator Singapore – Monthly Instalment, Flat Rate & EIR',
    h1: 'Car loan calculator (Singapore)',
    description: `Free Singapore car loan calculator. A $150,000 car with 40% down at ${T.carFlatRate}% flat for 7 years costs ${SGD.m0(sgCarLoan({ downPct: 40 }).payment)} a month. See the effective interest rate (EIR).`,
    lead: 'Enter the car price, down payment, flat rate and tenure to see your monthly instalment and the real (effective) interest rate.',
    calc: sgCarForm(),
    body: `<section><h2>Flat rate vs effective rate</h2><p>Car loans in Singapore are quoted as a flat rate: interest is charged on the original loan for the whole tenure, even as you repay it. A ${T.carFlatRate}% flat rate over 7 years works out to an effective interest rate of about ${ex.eir.toFixed(2)}% a year.</p>
${table(['Loan amount', '3 years', '5 years', '7 years'], [50000, 80000, 100000, 150000].map((l) => tr([SGD.m0(l), ...[3, 5, 7].map((y) => SGD.m0(sgCarLoan({ price: l, downPct: 0, years: y }).payment))])).join(''))}
<p class="note">Monthly instalment at ${T.carFlatRate}% flat.</p></section>
<section><h2>MAS car loan rules</h2><ul><li>You can borrow up to 70% of the price if the car’s OMV is $20,000 or less, and up to 60% above that.</li><li>The maximum tenure is 7 years.</li></ul></section>
${linkSection('More Singapore calculators', SG_LINKS, EP.sgCar)}`,
    faq: [{ q: 'How is a flat-rate car loan calculated?', a: 'Interest = loan × flat rate × years. Add it to the loan and divide by the number of months to get the instalment. Because the interest is not reduced as you repay, the effective rate is almost double the flat rate.' }],
    crumbs: [SG_CRUMB, ['Car loan calculator', null]],
  };
  return [home, car];
}

// ======================= compound interest (all three) =======================

function compoundLocal({ path, fmt, sym, calc, principal, monthly, rate, country, crumbs, links, extra, faq = [] }) {
  const ex = compound({ principal, monthly, ratePct: rate, years: 20 });
  const lump = [principal, principal * 5, principal * 10];
  const rowsHtml = [rate - 2, rate, rate + 2, rate + 4].map((r) => tr([`${r}%`, ...[5, 10, 20, 30].map((y) => fmt(compound({ principal: lump[0], ratePct: r, years: y }).balance))])).join('');
  const monthlyRows = [monthly / 2, monthly, monthly * 2, monthly * 5].map((m) => tr([fmt(m), ...[10, 20, 30].map((y) => fmt(compound({ monthly: m, ratePct: rate, years: y }).balance))])).join('');
  return {
    path,
    title: `Compound Interest Calculator ${country} – Savings & Investment Growth`,
    h1: `Compound interest calculator (${country})`,
    description: `Free compound interest calculator for ${country}. ${fmt(principal)} plus ${fmt(monthly)} a month at ${rate}% grows to about ${fmt(ex.balance)} in 20 years.`,
    lead: 'See how your savings grow when interest earns interest. Add a starting amount, monthly deposits and a rate.',
    calc: compoundForm({ sym, calc, principal, monthly, ratePct: rate }),
    body: `<section><h2>What ${fmt(lump[0])} grows to</h2>${table(['Rate', '5 years', '10 years', '20 years', '30 years'], rowsHtml)}<p class="note">One-off deposit, compounded monthly.</p></section>
<section><h2>Monthly saving at ${rate}%</h2>${table(['Each month', '10 years', '20 years', '30 years'], monthlyRows)}</section>
${extra}
<section><h2>Compound interest formula</h2><p>A = P × (1 + r/n)<sup>n×t</sup>, where P is the starting amount, r the yearly rate, n the number of times interest is added each year and t the years.</p></section>
${linkSection(`More ${country} calculators`, links, path)}`,
    faq: [{ q: 'How long does it take to double my money?', a: `Divide 72 by the yearly rate (the rule of 72). At ${rate}% it takes about ${Math.round(72 / rate)} years.` }, ...faq],
    crumbs,
  };
}

// ======================= build =======================

export function buildEmergingPages() {
  const tag = (region) => (pg) => ({ ...pg, region, group: region });
  return {
    in: [inPayHub(), ...IN_CTC.map(inSalaryPage), inTaxPage(), ...inLoans(),
      compoundLocal({ path: EP.inCompound, fmt: INR.m0, sym: '₹', calc: 'compound-inr', principal: 100000, monthly: 5000, rate: 8, country: 'India', crumbs: [IN_CRUMB, ['Compound interest', null]], links: IN_LINKS,
        extra: '<section><h2>Where Indians earn compound interest</h2><p>Fixed deposits compound quarterly at most banks; PPF compounds yearly at the rate set each quarter by the government and is tax-free; mutual fund SIPs compound through returns rather than fixed interest.</p></section>',
        faq: [{ q: 'Is FD interest taxed?', a: 'Yes. Fixed deposit interest is added to your income and taxed at your slab rate, and banks deduct TDS above the yearly threshold. PPF and EPF interest are tax-free within their limits.' }] })].map(tag('in')),
    za: [zaPayHub(), zaSalaryHub(), ...ZA_MONTHLY.map(zaSalaryPage), zaTaxPage(), ...zaLoans(),
      compoundLocal({ path: EP.zaCompound, fmt: ZAR.m0, sym: 'R', calc: 'compound-zar', principal: 10000, monthly: 1000, rate: 8, country: 'South Africa', crumbs: [ZA_CRUMB, ['Compound interest', null]], links: ZA_LINKS,
        extra: `<section><h2>Tax-free savings accounts</h2><p>A tax-free savings account (TFSA) lets you save R36,000 a year (R500,000 in a lifetime) with no tax on interest, dividends or growth. Outside it, interest above R${ZA_TAX.interestExempt.under65.toLocaleString('en-GB')} a year is taxable.</p></section>` })].map(tag('za')),
    sg: [sgPayHub(), sgSalaryHub(), ...SG_MONTHLY.map(sgSalaryPage), sgTaxPage(), ...sgLoans(),
      compoundLocal({ path: EP.sgCompound, fmt: SGD.m0, sym: '$', calc: 'compound-sgd', principal: 10000, monthly: 500, rate: 4, country: 'Singapore', crumbs: [SG_CRUMB, ['Compound interest', null]], links: SG_LINKS,
        extra: '<section><h2>CPF interest</h2><p>CPF pays at least 2.5% a year on the Ordinary Account and 4% on the Special, MediSave and Retirement Accounts, with extra interest on the first $60,000. Interest earned in Singapore bank accounts is not taxed for individuals.</p></section>' })].map(tag('sg')),
  };
}

export function emergingMethodology() {
  return `<section id="india"><h2>India</h2><ul>
<li><b>Sources:</b> Income Tax Department slabs for ${IN_TAX.label} (${IN_TAX.ay}) under the Finance Act 2025, kept by Budget 2026; EPFO contribution rules.</li>
<li><b>Income tax:</b> new or old regime slabs, standard deduction, section 87A rebate (with marginal relief above ₹12 lakh in the new regime), surcharge with marginal relief, and 4% cess. Old regime deductions are applied up to their limits.</li>
<li><b>In-hand salary:</b> CTC minus employer PF gives gross salary; income tax, employee PF (12% of basic, optionally capped at ₹15,000 a month) and professional tax are then deducted. Gratuity, insurance and allowances are not modelled separately.</li></ul></section>
<section id="south-africa"><h2>South Africa</h2><ul>
<li><b>Sources:</b> SARS rates of tax for individuals for the ${ZA_TAX.taxYear}, Budget 2026 medical tax credits and retirement deduction cap; UIF contribution ceiling.</li>
<li><b>PAYE:</b> yearly tax on salary plus bonus after deductible retirement contributions, less age rebates and medical scheme fees credits, divided by 12. UIF is 1% of pay up to the monthly ceiling.</li></ul></section>
<section id="singapore"><h2>Singapore</h2><ul>
<li><b>Sources:</b> IRAS resident income tax rates and reliefs; CPF Board contribution rates and wage ceilings from 1 January ${SG_TAX.incomeYear}.</li>
<li><b>Take-home pay:</b> employee CPF on ordinary wages up to the monthly ceiling and on bonuses up to the annual ceiling. Income tax uses resident rates after CPF relief, earned income relief and any other reliefs entered, capped at $80,000.</li>
<li><b>Car loans:</b> flat-rate interest on the original loan; the effective rate is the monthly rate that makes the instalments equal the loan.</li></ul></section>`;
}
