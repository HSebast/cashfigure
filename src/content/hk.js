// Hong Kong (/hk/): one page per "<topic> calculator" search, in English.
// All numbers come from src/hk-dk.js, the same engine the browser uses.
import { select, num } from '../forms.js';
import { money, table, tr, form, headline, breakdown, warn, links, check } from './intl.js';
import { HK, hkYear, hkMpf, hkSalariesTax, hkPay, hkStampDuty, hkMortgage, hkSeverance, hkProfitsTax, hkPropertyTax, hkPersonalLoan } from '../hk-dk.js';
import { EM_REGIONS, compoundLocal } from './emerging.js';

export const HKD = money('HK$', 'en-HK');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const pct2 = (n) => (n * 100).toFixed(2) + '%';
const Y = hkYear(HK.year), PREV = '2025/26';

export const HP = {
  hkTax: '/hk/salaries-tax-calculator/', hkPay: '/hk/salary-calculator/', hkMpf: '/hk/mpf-calculator/', hkStamp: '/hk/stamp-duty-calculator/',
  hkMortgage: '/hk/mortgage-calculator/', hkSeverance: '/hk/severance-payment-calculator/', hkLsp: '/hk/long-service-payment-calculator/',
  hkProfits: '/hk/profits-tax-calculator/', hkProperty: '/hk/property-tax-calculator/', hkLoan: '/hk/personal-loan-calculator/', hkCompound: '/hk/compound-interest-calculator/',
};
export const HK_LINKS = [['Salaries tax calculator', HP.hkTax], ['Salary calculator (take-home pay)', HP.hkPay], ['MPF calculator', HP.hkMpf], ['Stamp duty calculator', HP.hkStamp], ['Mortgage calculator', HP.hkMortgage], ['Severance payment calculator', HP.hkSeverance], ['Long service payment calculator', HP.hkLsp], ['Profits tax calculator', HP.hkProfits], ['Property tax calculator', HP.hkProperty], ['Personal loan calculator', HP.hkLoan], ['Compound interest calculator', HP.hkCompound]];

Object.assign(EM_REGIONS, {
  hk: { name: 'Hong Kong', lang: 'en-HK', og: 'en_HK', cur: 'HKD', anchor: 'hong-kong', links: HK_LINKS, hub: HP.hkTax,
    nav: [['Salaries tax', HP.hkTax], ['Salary', HP.hkPay], ['MPF', HP.hkMpf], ['Stamp duty', HP.hkStamp], ['Mortgage', HP.hkMortgage], ['U.S. calculators', '/']],
    updated: `Uses Inland Revenue Department, MPFA and Labour Department rules and the 2026-27 Budget allowances for ${HK.year}.` },
});

const more = (self) => links('More Hong Kong calculators', HK_LINKS, self);
const CRUMB = ['Hong Kong', HP.hkTax];
const yearSelect = () => select('year', 'Year of assessment', { '2026/27': '2026/27', '2025/26': '2025/26 (HK$3,000 rebate)' }, HK.year);
const HK$ = 'HK$';

function bandSection() {
  let lower = 0;
  const body = HK.bands.map(([u, r]) => { const row = tr([u === Infinity ? `Remainder over ${HKD.m0(lower)}` : `${HKD.m0(lower)} – ${HKD.m0(u)}`, `${r * 100}%`, u === Infinity ? '' : HKD.m0((u - lower) * r)]); lower = u; return row; }).join('');
  return `<section><h2>Salaries tax rates ${HK.year}</h2>${table(['Net chargeable income', 'Rate', 'Tax on the band'], body)}
<p class="note">You pay the lower of this progressive tax and the standard rate: 15% of net income (income minus deductions, before allowances), or 16% on the part of net income above HK$5 million.</p></section>`;
}
function allowanceSection() {
  const P = hkYear(PREV);
  const rows = [['Basic allowance', P.basic, Y.basic], ['Married person’s allowance', P.married, Y.married], ['Single parent allowance', P.singleParent, Y.singleParent], ['Child allowance (each)', P.child, Y.child], ['Child allowance, year of birth', P.childBirth, Y.childBirth], ['Dependent parent aged 60+ (each)', P.parent60, Y.parent60], ['Dependent parent aged 55–59 (each)', P.parent55, Y.parent55]];
  return `<section><h2>Allowances ${PREV} and ${HK.year}</h2>${table(['Allowance', PREV, HK.year], rows.map(([l, a, b]) => tr([l, HKD.m0(a), HKD.m0(b)])).join(''))}
<p class="note">The 2026-27 Budget raised the main allowances by about 10% from ${HK.year}. Dependent parent allowances double if the parent lives with you all year. Mandatory MPF contributions are deductible up to ${HKD.m0(HK.mpf.deductionCap)}.</p></section>`;
}

function taxForm(income = 400000) {
  return form('hk-tax', [
    num('income', 'Annual income (salary, bonus, allowances)', income, { prefix: HK$, step: '10000' }),
    yearSelect(),
    select('married', 'Marital status', { no: 'Single', yes: 'Married (spouse with no taxable income, or joint assessment)' }, 'no'),
    num('children', 'Number of children', 0, { step: '1' }),
    num('newborns', 'Of which born this year', 0, { step: '1' }),
    num('parents60', 'Dependent parents aged 60+', 0, { step: '1' }),
    num('parents55', 'Dependent parents aged 55–59', 0, { step: '1' }),
    num('deductions', 'Other deductions (self-education, home loan interest, VHIS, TVC…)', 0, { prefix: HK$, step: '1000', help: 'Mandatory MPF is deducted automatically (5% of salary, up to HK$18,000).' }),
  ], [
    headline('Salaries tax payable', 'tax', '<span data-out="monthly"></span> a month · average rate <span data-out="effective"></span>'),
    breakdown([['MPF deduction', 'mpf'], ['Net income', 'netIncome'], ['Allowances', 'allowances'], ['Net chargeable income', 'chargeable'], ['Tax at progressive rates', 'progressive'], ['Tax at standard rate', 'standard'], ['Tax reduction', 'reduction'], ['Salaries tax', 'tax2', 'net']]),
    '  <p class="meta">Marginal rate: <b data-out="marginal"></b> · <span data-out="method"></span></p>',
  ].join('\n'), check('livingWith', 'Dependent parents live with me all year'));
}

function taxPage() {
  const list = [200000, 300000, 400000, 500000, 600000, 800000, 1000000, 1500000, 2000000, 3000000];
  const ex = hkSalariesTax({ income: 400000 });
  const rows = list.map((i) => { const a = hkSalariesTax({ income: i }), m = hkSalariesTax({ income: i, married: true }); return tr([HKD.m0(i), HKD.m0(a.tax), pct1(a.effectiveRate), HKD.m0(m.tax)]); }).join('');
  return {
    path: HP.hkTax,
    title: `Hong Kong Salaries Tax Calculator ${HK.year} – New Allowances & Rates`,
    h1: 'Salaries tax calculator (Hong Kong)',
    description: `Free Hong Kong salaries tax calculator for ${HK.year} with the new HK$145,000 basic allowance. A single person earning HK$400,000 pays ${HKD.m0(ex.tax)} after MPF.`,
    lead: 'Enter your yearly income and allowances to estimate your Hong Kong salaries tax at progressive rates or the standard rate, whichever is lower.',
    calc: taxForm(),
    body: `<section><h2>Salaries tax by income (${HK.year})</h2>${table(['Annual income', 'Tax (single)', 'Average rate', 'Tax (married, one income)'], rows)}<p class="note">After mandatory MPF and with no other deductions or children.</p></section>
${bandSection()}
${allowanceSection()}
<section><h2>How to work out your salaries tax</h2><ol><li>Add up your income: salary, bonus, commission, double pay and most allowances (housing benefits are taxed as rental value).</li><li>Subtract deductions (MPF, self-education, home loan interest and others) to get net income.</li><li>Subtract allowances to get net chargeable income, and apply the progressive rates.</li><li>Compare with the standard rate on net income and pay the lower amount, minus any one-off tax reduction.</li></ol></section>
${more(HP.hkTax)}`,
    faq: [
      { q: 'How much salaries tax do I pay on HK$400,000?', a: `About ${HKD.m0(ex.tax)} in ${HK.year} if you are single: MPF of HK$18,000 is deducted, then the HK$145,000 basic allowance leaves ${HKD.m0(ex.chargeable)} to tax at 2% to 17%.` },
      { q: 'What income is tax-free in Hong Kong?', a: `With only the basic allowance and MPF, about ${HKD.m0(Y.basic + HK.mpf.deductionCap)} a year is tax-free in ${HK.year} for a single person, and about ${HKD.m0(Y.married + HK.mpf.deductionCap)} for a married couple with one income.` },
      { q: 'Is there a tax rebate for 2025/26?', a: 'Yes. The 2026-27 Budget gives a 100% reduction of 2025/26 salaries tax, profits tax and tax under personal assessment, capped at HK$3,000 per case. Choose 2025/26 in the calculator to include it.' },
    ],
    crumbs: [['Hong Kong', null]],
  };
}

function payPage() {
  const list = [15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000, 150000];
  const ex = hkPay({ monthly: 30000 });
  const rows = list.map((m) => { const r = hkPay({ monthly: m }); return tr([HKD.m0(m), HKD.m0(r.mpf.ee), HKD.m0(r.monthlyNet), HKD.m0(r.tax.tax), `<b>${HKD.m0(r.monthlyAfterTax)}</b>`]); }).join('');
  return {
    path: HP.hkPay,
    title: `Hong Kong Salary Calculator ${HK.year} – Take-Home Pay After MPF & Tax`,
    h1: 'Salary calculator (Hong Kong)',
    description: `See your Hong Kong take-home pay after MPF and salaries tax. HK$30,000 a month leaves ${HKD.m0(ex.monthlyNet)} after MPF and about ${HKD.m0(ex.monthlyAfterTax)} once tax is set aside.`,
    lead: 'Hong Kong employers take only MPF from your pay; salaries tax is billed once a year. Enter your salary to see both and how much to put aside each month.',
    calc: form('hk-pay', [
      num('monthly', 'Monthly salary', 30000, { prefix: HK$, step: '500' }),
      select('doublePay', '13th month (double pay)', { 1: 'Yes, one extra month', 0: 'No' }, 1),
      num('bonus', 'Other bonus per year', 0, { prefix: HK$, step: '1000' }),
      yearSelect(),
      select('married', 'Marital status', { no: 'Single', yes: 'Married, one income' }, 'no'),
      num('children', 'Children', 0, { step: '1' }),
    ], [
      headline('Monthly pay after MPF', 'monthlyNet', 'About <span data-out="afterTax"></span> after setting aside salaries tax'),
      breakdown([['Monthly salary', 'monthly'], ['Employee MPF (5%)', 'mpf'], ['Paid into your bank', 'monthlyNet2'], ['Salaries tax for the year', 'tax'], ['Tax to set aside each month', 'taxMonth'], ['Net income for the year', 'net', 'net']]),
      '  <p class="meta">Average rate (MPF + tax): <b data-out="effective"></b> · Your employer adds <b data-out="er"></b> a month to your MPF.</p>',
    ].join('\n')),
    body: `<section><h2>Take-home pay by salary (${HK.year})</h2>${table(['Monthly salary', 'Employee MPF', 'Pay after MPF', 'Salaries tax per year', 'Monthly after tax'], rows)}<p class="note">Single, with a 13th month and no other deductions.</p></section>
<section><h2>Why your payslip shows no tax</h2><p>Hong Kong has no PAYE. Your employer files an IR56B each year, the Inland Revenue Department sends your tax return in May, and the bill comes later with a provisional tax for the next year, usually in two instalments (January and April). Setting aside the monthly amount above avoids a shock.</p></section>
${more(HP.hkPay)}`,
    faq: [
      { q: 'How much is HK$30,000 a month after tax?', a: `${HKD.m0(ex.monthlyNet)} reaches your bank each month after the HK$1,500 MPF. Salaries tax for the year is about ${HKD.m0(ex.tax.tax)} (single, with double pay), or ${HKD.m0(ex.tax.tax / 12)} a month to set aside.` },
      { q: 'Is the 13th month salary taxable?', a: 'Yes. Double pay and bonuses are part of your assessable income, and MPF is due on them too, within the monthly HK$30,000 cap.' },
    ],
    crumbs: [CRUMB, ['Salary calculator', null]],
  };
}

function mpfPage() {
  const list = [6000, 7100, 10000, 15000, 20000, 25000, 30000, 40000, 60000];
  const rows = list.map((m) => { const r = hkMpf(m); return tr([HKD.m0(m), HKD.m0(r.ee), HKD.m0(r.er), HKD.m0(r.total)]); }).join('');
  return {
    path: HP.hkMpf,
    title: 'MPF Calculator Hong Kong – Contributions & Retirement Balance',
    h1: 'MPF calculator (Hong Kong)',
    description: 'Work out your mandatory MPF contributions (5% each from you and your employer, up to HK$1,500 a month) and what your MPF could grow to by age 65.',
    lead: 'Enter your monthly relevant income to see the employee and employer MPF contributions and project your balance at 65.',
    calc: form('hk-mpf', [
      num('monthly', 'Monthly relevant income', 25000, { prefix: HK$, step: '500', help: 'Salary, overtime, commission, bonus and allowances.' }),
      num('age', 'Your age', 30, { step: '1' }),
      num('balance', 'Current MPF balance', 50000, { prefix: HK$, step: '1000' }),
      num('voluntary', 'Voluntary contributions per month', 0, { prefix: HK$, step: '100', help: 'TVC are tax-deductible up to HK$60,000 a year together with qualifying annuity premiums.' }),
      num('ratePct', 'Expected yearly return', 4, { suffix: '%', step: '0.1' }),
      num('raisePct', 'Yearly salary rise', 2, { suffix: '%', step: '0.5' }),
    ], [
      headline('Total MPF per month', 'total', 'You pay <span data-out="ee"></span> · your employer pays <span data-out="er"></span>'),
      breakdown([['Employee contribution', 'ee2'], ['Employer contribution', 'er2'], ['Your tax deduction this year', 'deduction'], ['Years to age 65', 'yearsLeft'], ['Projected balance at 65', 'balance65', 'net']]),
    ].join('\n')),
    body: `<section><h2>MPF contributions by income</h2>${table(['Monthly income', 'Employee (5%)', 'Employer (5%)', 'Total'], rows)}<p class="note">Below HK$7,100 a month only the employer contributes; above HK$30,000 both contributions stop at HK$1,500.</p></section>
<section><h2>MPF rules</h2><ul><li>Employees aged 18 to 64 must join an MPF scheme after 60 days of employment.</li><li>The minimum and maximum relevant income are HK$7,100 and HK$30,000 a month. The MPFA has proposed raising them (to about HK$10,500 and HK$40,000); the calculator will be updated if the change is made law.</li><li>You can take your MPF at 65, or from 60 on early retirement.</li><li>Since 1 May 2025 employers can no longer use their MPF contributions to offset severance or long service payments for service after that date.</li></ul></section>
${more(HP.hkMpf)}`,
    faq: [
      { q: 'How much is MPF on HK$20,000?', a: 'HK$1,000 from you and HK$1,000 from your employer each month (5% each).' },
      { q: 'What is the maximum MPF contribution?', a: 'HK$1,500 a month from each side, reached at HK$30,000 of monthly income. Your own mandatory contributions are tax-deductible up to HK$18,000 a year.' },
    ],
    crumbs: [CRUMB, ['MPF calculator', null]],
  };
}

function stampPage() {
  const list = [3000000, 4000000, 4500000, 5000000, 6000000, 8000000, 10000000, 15000000, 20000000, 30000000, 50000000];
  const rows = list.map((p) => { const s = hkStampDuty(p); return tr([HKD.m0(p), HKD.m0(s.duty), pct2(s.rate)]); }).join('');
  const scale = [['Up to HK$4,000,000', 'HK$100'], ['HK$4,000,001 – 4,500,000', '1.5%'], ['HK$4,500,001 – 6,000,000', '2.25%'], ['HK$6,000,001 – 9,000,000', '3%'], ['HK$9,000,001 – 20,000,000', '3.75%'], ['HK$20,000,001 – 100,000,000', '4.25%'], ['Over HK$100,000,000', '6.5%']];
  const ex = hkStampDuty(8000000);
  return {
    path: HP.hkStamp,
    title: 'Stamp Duty Calculator Hong Kong 2026 – Property AVD (Scale 2)',
    h1: 'Stamp duty calculator (Hong Kong)',
    description: `Hong Kong property stamp duty (ad valorem stamp duty, Scale 2) with marginal relief. A HK$8 million flat costs ${HKD.m0(ex.duty)} in stamp duty; HK$100 up to HK$4 million.`,
    lead: 'Enter the price or value of the property to see the ad valorem stamp duty you pay on the agreement for sale.',
    calc: form('hk-stamp', [num('price', 'Property price', 8000000, { prefix: HK$, step: '100000' })], [
      headline('Stamp duty', 'duty', 'Effective rate <span data-out="rate"></span>'),
      breakdown([['Property price', 'price'], ['Ad valorem stamp duty', 'duty2'], ['Price plus stamp duty', 'total', 'net']]),
    ].join('\n')),
    body: `<section><h2>Stamp duty by property price</h2>${table(['Price', 'Stamp duty', 'Effective rate'], rows)}</section>
<section><h2>Scale 2 rates</h2>${table(['Price or value', 'Rate'], scale.map((r) => tr(r)).join(''))}<p class="note">Just above each band limit, marginal relief caps the duty so it can’t jump: the duty on the band limit plus 20% (first band) or 10% of the excess. The 6.5% top rate for homes above HK$100 million comes from the 2026-27 Budget.</p></section>
<section><h2>What changed</h2><p>The Buyer’s Stamp Duty, New Residential Stamp Duty and Special Stamp Duty were abolished on 28 February 2024, so every buyer, local or foreign, first-time or not, now pays the same Scale 2 rates. From February 2025 the HK$100 rate covers homes up to HK$4 million.</p></section>
${more(HP.hkStamp)}`,
    faq: [
      { q: 'How much is stamp duty on a HK$6 million flat?', a: `${HKD.m0(hkStampDuty(6000000).duty)} (2.25%).` },
      { q: 'Do non-permanent residents pay more stamp duty?', a: 'Not any more. The extra Buyer’s Stamp Duty was abolished in February 2024; everyone pays Scale 2.' },
    ],
    crumbs: [CRUMB, ['Stamp duty calculator', null]],
  };
}

function mortgagePage() {
  const ex = hkMortgage({ price: 8000000, downPct: 30 });
  const amounts = [3000000, 5000000, 6000000, 8000000, 10000000];
  const rates = [2.5, 3, 3.5, 4, 4.5];
  const rows = amounts.map((a) => tr([HKD.m0(a), ...rates.map((r) => HKD.m0(hkMortgage({ price: a, downPct: 0, ratePct: r }).payment))])).join('');
  return {
    path: HP.hkMortgage,
    title: 'Mortgage Calculator Hong Kong – Monthly Payment, Stamp Duty & DSR',
    h1: 'Mortgage calculator (Hong Kong)',
    description: `Hong Kong mortgage calculator with stamp duty and the HKMA debt servicing ratio. A HK$8 million flat with 30% down at ${HK.mortgageRate}% over 30 years costs ${HKD.m0(ex.payment)} a month.`,
    lead: 'Enter the price, down payment, rate and term to see your monthly instalment, stamp duty, cash needed and the income banks will want.',
    calc: form('hk-mortgage', [
      num('price', 'Property price', 8000000, { prefix: HK$, step: '100000' }),
      num('downPct', 'Down payment', 30, { suffix: '%', step: '1' }),
      num('ratePct', 'Mortgage rate', HK.mortgageRate, { suffix: '%', step: '0.05', help: 'HIBOR or prime-based; most new loans are H + 1.3% capped at P − 1.75%.' }),
      select('years', 'Loan term', { 30: '30 years', 25: '25 years', 20: '20 years', 15: '15 years' }, 30),
      num('income', 'Monthly household income', 0, { prefix: HK$, step: '1000', help: 'Optional: checks the 50% debt servicing ratio.' }),
    ], [
      headline('Monthly instalment', 'payment', 'Loan <span data-out="loan"></span>'),
      breakdown([['Down payment', 'down'], ['Stamp duty', 'stamp'], ['Cash needed upfront', 'cash'], ['Total interest', 'interest'], ['Income needed (50% DSR)', 'incomeNeeded'], ['Your debt servicing ratio', 'dsr', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Monthly payment by loan and rate (30 years)</h2>${table(['Loan amount', ...rates.map((r) => `${r}%`)], rows)}</section>
<section><h2>How much can you borrow?</h2><ul><li><b>Loan-to-value:</b> the HKMA allows up to 70% for most self-use homes (60% for non-self-use and higher-value homes). The HKMC Mortgage Insurance Programme can take eligible buyers to 80% or 90%.</li><li><b>Debt servicing ratio:</b> all your monthly debt payments must stay within 50% of income. The stress test was suspended in February 2024.</li><li><b>Costs:</b> stamp duty, lawyer fees (about HK$10,000 – 20,000) and agent commission (usually 1%).</li></ul></section>
${more(HP.hkMortgage)}`,
    faq: [
      { q: 'What is the monthly payment on a HK$5 million mortgage?', a: `About ${HKD.m0(hkMortgage({ price: 5000000, downPct: 0 }).payment)} at ${HK.mortgageRate}% over 30 years.` },
      { q: 'How much income do I need for a HK$8 million flat?', a: `With 30% down at ${HK.mortgageRate}% over 30 years the instalment is ${HKD.m0(ex.payment)}, so banks want at least ${HKD.m0(ex.incomeNeeded)} a month of income under the 50% DSR.` },
    ],
    crumbs: [CRUMB, ['Mortgage calculator', null]],
  };
}

function severanceForm(type) {
  return form(`hk-${type}`, [
    num('monthly', 'Last full month’s wages', 25000, { prefix: HK$, step: '500', help: 'Or the average of the last 12 months, if you choose that.' }),
    num('years', 'Years of service', type === 'lsp' ? 10 : 5, { step: '1' }),
    num('months', 'Extra months', 0, { step: '1' }),
  ], [
    headline(type === 'lsp' ? 'Long service payment' : 'Severance payment', 'pay', 'Per year of service <span data-out="wage"></span>'),
    breakdown([['Years of service counted', 'service'], ['2/3 of wages (capped at HK$15,000)', 'wage2'], ['Before the HK$390,000 cap', 'uncapped'], [type === 'lsp' ? 'Long service payment' : 'Severance payment', 'pay2', 'net']]),
    warn,
  ].join('\n'));
}
function severanceTable(type) {
  const list = [10000, 15000, 20000, 22500, 30000, 50000];
  const yrs = type === 'lsp' ? [5, 10, 15, 20, 30] : [2, 5, 10, 20, 30];
  return table(['Monthly wages', ...yrs.map((y) => `${y} years`)], list.map((m) => tr([HKD.m0(m), ...yrs.map((y) => HKD.m0(hkSeverance({ monthly: m, years: y, type }).pay))])).join(''));
}
function severancePage() {
  const ex = hkSeverance({ monthly: 25000, years: 5 });
  return {
    path: HP.hkSeverance,
    title: 'Severance Payment Calculator Hong Kong – Employment Ordinance',
    h1: 'Severance payment calculator (Hong Kong)',
    description: `Hong Kong severance payment: 2/3 of your last month’s wages (up to HK$15,000) for each year of service, capped at HK$390,000. 5 years on HK$25,000 gives ${HKD.m0(ex.pay)}.`,
    lead: 'If you are dismissed because of redundancy or laid off after at least 24 months of service, enter your wages and service to see your statutory severance payment.',
    calc: severanceForm('severance'),
    body: `<section><h2>Severance payment by wages and service</h2>${severanceTable('severance')}<p class="note">Monthly-rated employees. Wages above HK$22,500 count as HK$22,500.</p></section>
<section><h2>Who gets severance pay</h2><ul><li>You have worked under a continuous contract for at least 24 months, and</li><li>you are dismissed because of redundancy, or laid off (less than half the normal working days or pay in a set period).</li><li>The employer must pay within two months of dismissal. You can’t get both severance and a long service payment for the same service.</li></ul>
<p>Since 1 May 2025 the employer can’t offset it with its own MPF contributions for service from that date. Service before then can still be offset, using wages before May 2025.</p></section>
${more(HP.hkSeverance)}`,
    faq: [
      { q: 'How is severance payment calculated in Hong Kong?', a: '(Last month’s wages × 2/3) × years of service. The 2/3 wage is capped at HK$15,000 (2/3 of HK$22,500) and the total at HK$390,000. Incomplete years count pro rata.' },
      { q: 'Is severance pay taxable in Hong Kong?', a: 'Statutory severance and long service payments are not taxable. Payments above the statutory amount, or in lieu of notice, usually are.' },
    ],
    crumbs: [CRUMB, ['Severance payment', null]],
  };
}
function lspPage() {
  const ex = hkSeverance({ monthly: 25000, years: 10, type: 'lsp' });
  return {
    path: HP.hkLsp,
    title: 'Long Service Payment Calculator Hong Kong – LSP After 5 Years',
    h1: 'Long service payment calculator (Hong Kong)',
    description: `Long service payment in Hong Kong after 5 or more years: 2/3 of monthly wages (up to HK$15,000) per year, capped at HK$390,000. 10 years on HK$25,000 gives ${HKD.m0(ex.pay)}.`,
    lead: 'If you have at least 5 years of service and are dismissed (not for redundancy or serious misconduct), retire at 65 or more, resign on health grounds or pass away, enter your wages to see the long service payment.',
    calc: severanceForm('lsp'),
    body: `<section><h2>Long service payment by wages and service</h2>${severanceTable('lsp')}<p class="note">Same formula as severance. Below 5 years of service no long service payment is due.</p></section>
<section><h2>When long service payment is due</h2><ul><li>Dismissal after 5 years for a reason other than redundancy or serious misconduct, or a fixed-term contract that is not renewed.</li><li>Resignation at 65 or above, or with a medical certificate of permanent unfitness for the job.</li><li>Death in service (paid to the family).</li></ul>
<p>From 1 May 2025 employers can no longer offset long service payments for service after that date with their MPF contributions, and the government subsidises employers for 25 years to ease the change.</p></section>
${more(HP.hkLsp)}`,
    faq: [{ q: 'How much is long service payment for 10 years?', a: `On HK$25,000 a month: HK$15,000 × 10 = ${HKD.m0(ex.pay)}.` }],
    crumbs: [CRUMB, ['Long service payment', null]],
  };
}

function profitsPage() {
  const list = [500000, 1000000, 2000000, 3000000, 5000000, 10000000];
  const rows = list.map((p) => tr([HKD.m0(p), HKD.m0(hkProfitsTax({ profit: p }).tax), HKD.m0(hkProfitsTax({ profit: p, type: 'unincorp' }).tax)])).join('');
  return {
    path: HP.hkProfits,
    title: 'Profits Tax Calculator Hong Kong – Two-Tier Rates 8.25% / 16.5%',
    h1: 'Profits tax calculator (Hong Kong)',
    description: 'Hong Kong profits tax with the two-tier system: 8.25% on the first HK$2 million and 16.5% above for companies, 7.5% and 15% for sole proprietors and partnerships.',
    lead: 'Enter your assessable profits to see the profits tax under the two-tier rates and the saving compared with the flat rate.',
    calc: form('hk-profits', [
      num('profit', 'Assessable profits', 3000000, { prefix: HK$, step: '10000' }),
      select('type', 'Business type', { corp: 'Corporation (limited company)', unincorp: 'Sole proprietorship or partnership' }, 'corp'),
      yearSelect(),
      select('connected', 'Connected entities', { no: 'This is the only (or the nominated) entity', yes: 'Another connected entity uses the two-tier rate' }, 'no'),
    ], [
      headline('Profits tax', 'tax', 'Effective rate <span data-out="effective"></span>'),
      breakdown([['Tax before reduction', 'before'], ['Tax reduction', 'reduction'], ['Profits tax', 'tax2', 'net'], ['Saving from two-tier rates', 'saving']]),
    ].join('\n')),
    body: `<section><h2>Profits tax by profit (${HK.year})</h2>${table(['Assessable profits', 'Corporation', 'Unincorporated'], rows)}</section>
<section><h2>Two-tier profits tax</h2><p>The lower rate applies to the first HK$2 million of assessable profits. Only one entity in a group of connected entities can use it. Hong Kong taxes only profits sourced in Hong Kong, and there is no tax on dividends or capital gains. For 2025/26 the tax is reduced by 100%, up to HK$3,000.</p></section>
${more(HP.hkProfits)}`,
    faq: [{ q: 'How much profits tax on HK$3 million?', a: `${HKD.m0(hkProfitsTax({ profit: 3000000 }).tax)} for a company: 8.25% of HK$2 million (HK$165,000) plus 16.5% of HK$1 million (HK$165,000).` }],
    crumbs: [CRUMB, ['Profits tax', null]],
  };
}

function propertyPage() {
  const ex = hkPropertyTax({ rent: 240000, rates: 6000 });
  return {
    path: HP.hkProperty,
    title: 'Property Tax Calculator Hong Kong – Tax on Rental Income',
    h1: 'Property tax calculator (Hong Kong)',
    description: `Hong Kong property tax on rental income: 15% of rent minus rates, after a 20% repairs allowance. HK$20,000 a month in rent costs about ${HKD.m0(ex.tax)} a year.`,
    lead: 'Enter the rent you receive and the rates you pay to estimate the property tax for the year.',
    calc: form('hk-property', [
      num('rent', 'Rent received for the year', 240000, { prefix: HK$, step: '1000' }),
      num('rates', 'Rates paid by you (the owner)', 6000, { prefix: HK$, step: '100' }),
      yearSelect(),
    ], [
      headline('Property tax', 'tax', 'Effective rate on rent <span data-out="effective"></span>'),
      breakdown([['Assessable value (rent − rates)', 'assessable'], ['20% statutory repairs allowance', 'repairs'], ['Net assessable value', 'nav'], ['Tax at 15%', 'before'], ['Tax reduction', 'reduction'], ['Property tax', 'tax2', 'net']]),
    ].join('\n')),
    body: `<section><h2>How property tax works</h2><p>Owners of let property pay 15% of the net assessable value: rent received minus rates paid by the owner, less a flat 20% for repairs and outgoings. Mortgage interest is not deductible here, but you can elect personal assessment to deduct it and use your allowances, which often lowers the tax.</p></section>
${more(HP.hkProperty)}`,
    faq: [{ q: 'Can I deduct mortgage interest from property tax?', a: 'Not under property tax. Under personal assessment, interest on a loan used to buy the let property is deductible up to the net assessable value.' }],
    crumbs: [CRUMB, ['Property tax', null]],
  };
}

function loanPage() {
  const ex = hkPersonalLoan({ amount: 100000, flatMonthly: HK.loanFlatMonthly, months: 36 });
  const rows = [0.15, 0.2, 0.25, 0.3, 0.4].map((f) => { const r = hkPersonalLoan({ amount: 100000, flatMonthly: f, months: 36 }); return tr([`${f}%`, HKD.m0(r.payment), `${r.apr.toFixed(2)}%`, HKD.m0(r.interest)]); }).join('');
  return {
    path: HP.hkLoan,
    title: 'Personal Loan Calculator Hong Kong – Monthly Flat Rate to APR',
    h1: 'Personal loan calculator (Hong Kong)',
    description: `Hong Kong personal loan calculator: turn a monthly flat rate into the APR and see the instalment. HK$100,000 over 36 months at ${HK.loanFlatMonthly}% a month costs ${HKD.m0(ex.payment)} a month (APR ${ex.apr.toFixed(2)}%).`,
    lead: 'Banks in Hong Kong quote personal loans with a monthly flat rate. Enter it to see your instalment, the total interest and the real yearly rate (APR).',
    calc: form('hk-loan', [
      num('amount', 'Loan amount', 100000, { prefix: HK$, step: '5000' }),
      num('flatMonthly', 'Monthly flat rate', HK.loanFlatMonthly, { suffix: '%', step: '0.01' }),
      select('months', 'Term', { 12: '12 months', 24: '24 months', 36: '36 months', 48: '48 months', 60: '60 months' }, 36),
      num('fee', 'Handling fee', 0, { prefix: HK$, step: '100' }),
    ], [
      headline('Monthly instalment', 'payment', 'APR <span data-out="apr"></span>'),
      breakdown([['Total interest', 'interest'], ['Total cost (interest + fee)', 'cost'], ['Total repaid', 'total', 'net']]),
    ].join('\n')),
    body: `<section><h2>HK$100,000 over 36 months</h2>${table(['Monthly flat rate', 'Instalment', 'APR', 'Total interest'], rows)}</section>
<section><h2>Flat rate vs APR</h2><p>The flat rate charges interest on the original amount for the whole term, even as you repay it, so the APR is roughly double the flat rate × 12. The HKMA requires banks to show the APR, which includes fees: always compare loans by APR.</p></section>
${more(HP.hkLoan)}`,
    faq: [{ q: 'What APR is a 0.25% monthly flat rate?', a: `About ${ex.apr.toFixed(1)}% over 36 months, with no fees.` }],
    crumbs: [CRUMB, ['Personal loan', null]],
  };
}

export function buildHkPages() {
  return [taxPage(), payPage(), mpfPage(), stampPage(), mortgagePage(), severancePage(), lspPage(), profitsPage(), propertyPage(), loanPage(),
    compoundLocal({ path: HP.hkCompound, fmt: HKD.m0, sym: HK$, calc: 'compound-hkd', principal: 50000, monthly: 3000, rate: 4, country: 'Hong Kong', crumbs: [CRUMB, ['Compound interest', null]], links: HK_LINKS,
      extra: '<section><h2>Saving in Hong Kong</h2><p>Hong Kong has no tax on interest, dividends or capital gains for individuals, so your savings compound in full. Time deposit rates follow HIBOR and US rates, because the Hong Kong dollar is pegged to the US dollar. Tax-deductible voluntary contributions (TVC) to MPF are another way to save for retirement.</p></section>' }),
  ].map((p) => ({ ...p, region: 'hk', group: 'hk' }));
}

export function hkMethodology() {
  return `<section id="hong-kong"><h2>Hong Kong</h2><ul>
<li><b>Sources:</b> Inland Revenue Ordinance and the 2026-27 Budget (allowances for ${HK.year}, 2025/26 tax reduction of 100% capped at HK$3,000); MPF Schemes Ordinance; Employment Ordinance (severance and long service payments, MPF offsetting abolished from 1 May 2025); Stamp Duty Ordinance Scale 2; HKMA property lending guidelines.</li>
<li><b>Salaries tax:</b> net income = income − mandatory MPF (5% of income, up to HK$18,000) − other deductions you enter. Tax is the lower of the progressive rates on net chargeable income (net income − allowances) and the standard rate on net income (15%, 16% above HK$5 million). Married person’s allowance assumes the spouse has no taxable income or you elect joint assessment.</li>
<li><b>Take-home pay:</b> MPF on salary and on the double-pay month within the HK$30,000 monthly cap; salaries tax is shown per year and as a monthly amount to set aside.</li>
<li><b>Stamp duty:</b> Scale 2 with marginal relief (20% of the excess over HK$4 million, 10% at the other band limits), rounded up to the dollar.</li>
<li><b>Personal loans:</b> the APR is the yearly compound rate that makes the instalments equal the amount received after fees.</li></ul></section>`;
}
