// Philippines (/ph/) and United Arab Emirates (/ae/): one page per "<topic> calculator" search.
// All numbers come from src/ph-ae.js, the same engine the browser uses.
import { select, num } from '../forms.js';
import { money, table, tr, form, headline, breakdown, warn, links } from './intl.js';
import { amortization } from '../tools.js';
import {
  PH, phContributions, phSss, phPhilhealth, phPagibig, phPay, phTax, phIncomeTax, phSelfEmployed, ph13th, PH_DAYS, phOvertime, PH_CAUSES, phSeparation, phRetirement, flatLoan,
  AE, aeGratuity, aeSalary, aeTransferCosts, aeMortgage, aePersonalLoan, aeCarLoan, aeCorporateTax, aeOvertime, aeLeave, zakat,
} from '../ph-ae.js';
import { EM_REGIONS, loanPage, compoundLocal, emiTable } from './emerging.js';

export const PHP = money('₱', 'en-PH'), AED = money('AED ', 'en-US');
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const vatHidden = (rate) => `<input type="hidden" name="rate" value="${rate}">`;

export const XP = {
  phPay: '/ph/salary-calculator/', phSalary: '/ph/salary-after-tax/', phTax: '/ph/income-tax-calculator/', phEight: '/ph/8-percent-tax-calculator/',
  ph13: '/ph/13th-month-pay-calculator/', phSss: '/ph/sss-contribution-calculator/', phHealth: '/ph/philhealth-contribution-calculator/', phPagibig: '/ph/pag-ibig-contribution-calculator/',
  phOvertime: '/ph/overtime-pay-calculator/', phSeparation: '/ph/separation-pay-calculator/', phRetirement: '/ph/retirement-pay-calculator/', phVat: '/ph/vat-calculator/',
  phHome: '/ph/home-loan-calculator/', phPagibigLoan: '/ph/pag-ibig-housing-loan-calculator/', phCar: '/ph/car-loan-calculator/', phCompound: '/ph/compound-interest-calculator/',
  aeGratuity: '/ae/gratuity-calculator/', aeSalary: '/ae/salary-calculator/', aeVat: '/ae/vat-calculator/', aeMortgage: '/ae/mortgage-calculator/', aeDld: '/ae/dld-fee-calculator/',
  aeCar: '/ae/car-loan-calculator/', aePersonal: '/ae/personal-loan-calculator/', aeCt: '/ae/corporate-tax-calculator/', aeOvertime: '/ae/overtime-calculator/',
  aeLeave: '/ae/leave-salary-calculator/', aeZakat: '/ae/zakat-calculator/', aeCompound: '/ae/compound-interest-calculator/',
};
export const PH_LINKS = [['Salary calculator (take-home pay)', XP.phPay], ['Salary after tax', XP.phSalary], ['Income tax calculator (BIR)', XP.phTax], ['8% tax calculator (freelancers)', XP.phEight], ['13th month pay calculator', XP.ph13], ['SSS contribution calculator', XP.phSss], ['PhilHealth contribution calculator', XP.phHealth], ['Pag-IBIG contribution calculator', XP.phPagibig], ['Overtime pay calculator', XP.phOvertime], ['Separation pay calculator', XP.phSeparation], ['Retirement pay calculator', XP.phRetirement], ['VAT calculator', XP.phVat], ['Home loan calculator', XP.phHome], ['Pag-IBIG housing loan calculator', XP.phPagibigLoan], ['Car loan calculator', XP.phCar], ['Compound interest calculator', XP.phCompound]];
export const AE_LINKS = [['Gratuity calculator', XP.aeGratuity], ['Salary calculator', XP.aeSalary], ['VAT calculator', XP.aeVat], ['Mortgage calculator', XP.aeMortgage], ['DLD fee calculator', XP.aeDld], ['Car loan calculator', XP.aeCar], ['Personal loan calculator', XP.aePersonal], ['Corporate tax calculator', XP.aeCt], ['Overtime calculator', XP.aeOvertime], ['Leave salary calculator', XP.aeLeave], ['Zakat calculator', XP.aeZakat], ['Compound interest calculator', XP.aeCompound]];

// Region settings for the shared layout (language, currency, menu, footer, sources line).
Object.assign(EM_REGIONS, {
  ph: { name: 'Philippines', lang: 'en-PH', og: 'en_PH', cur: 'PHP', anchor: 'philippines', links: PH_LINKS, hub: XP.phPay,
    nav: [['Salary', XP.phPay], ['Income tax', XP.phTax], ['13th month', XP.ph13], ['SSS', XP.phSss], ['Home loan', XP.phHome], ['U.S. calculators', '/']],
    updated: `Uses official BIR (TRAIN law), SSS, PhilHealth, Pag-IBIG and DOLE figures for ${PH.label}.` },
  ae: { name: 'United Arab Emirates', lang: 'en-AE', og: 'en_AE', cur: 'AED', anchor: 'uae', links: AE_LINKS, hub: XP.aeGratuity,
    nav: [['Gratuity', XP.aeGratuity], ['Salary', XP.aeSalary], ['Mortgage', XP.aeMortgage], ['VAT', XP.aeVat], ['Personal loan', XP.aePersonal], ['U.S. calculators', '/']],
    updated: 'Uses the UAE Labour Law (Federal Decree-Law 33 of 2021), Federal Tax Authority, Central Bank of the UAE and Dubai Land Department rules.' },
});

const phMore = (self) => links('More Philippines calculators', PH_LINKS, self);
const aeMore = (self) => links('More UAE calculators', AE_LINKS, self);
const PH_CRUMB = ['Philippines', XP.phPay], AE_CRUMB = ['UAE', XP.aeGratuity];
const vatForm = (calc, sym, rate, name) => form(calc, [
  num('amount', 'Amount', 1000, { prefix: sym, step: '0.01' }),
  vatHidden(rate),
  select('mode', 'The amount is', { add: `Excluding VAT (add ${rate}% VAT)`, remove: `Including VAT (remove VAT)` }, 'add'),
], [headline('<span data-out="grossLabel">Total</span>', 'headline'), breakdown([['Amount excluding VAT', 'net'], [`VAT (${rate}%)`, 'tax'], ['Amount including VAT', 'gross', 'net']])].join('\n'));

// ======================= Philippines =======================

function phPayForm({ monthly = 30000 } = {}) {
  return form('ph-pay', [
    num('monthly', 'Monthly basic salary', monthly, { prefix: '₱', step: '500' }),
    num('allowance', 'Non-taxable allowances per month (de minimis)', 0, { prefix: '₱', step: '100', help: 'Rice subsidy up to ₱2,500 a month, laundry up to ₱400 and other de minimis benefits are tax-free.' }),
    select('thirteenth', '13th month pay', { yes: 'Include (one month of basic pay)', no: 'Leave out' }, 'yes'),
    num('bonus', 'Other bonuses per year', 0, { prefix: '₱', step: '1000', help: 'Tax-free together with the 13th month pay up to ₱90,000.' }),
  ], [
    headline('Take-home pay per month', 'monthlyNet', '<span data-out="annualNet"></span> a year with the 13th month pay'),
    breakdown([['Basic salary', 'monthly'], ['SSS (employee share)', 'sss'], ['PhilHealth (employee share)', 'philhealth'], ['Pag-IBIG (employee share)', 'pagibig'], ['Withholding tax', 'tax'], ['Take-home pay', 'monthlyNet2', 'net'], ['13th month pay and bonuses after tax', 'bonusNet'], ['Income tax for the year', 'annualTax']]),
    '  <p class="meta">Average rate (tax + contributions): <b data-out="effective"></b> · Marginal tax rate: <b data-out="marginal"></b></p>',
  ].join('\n'));
}
const PH_MONTHLY = [15000, 20000, 25000, 30000, 35000, 40000, 50000, 60000, 70000, 80000, 100000, 150000, 200000];
const phRows = (list) => list.map((m) => {
  const r = phPay({ monthly: m });
  return tr([`<a href="${XP.phSalary}${m}/">${PHP.m0(m)}</a>`, PHP.m2(r.contributions.employee), PHP.m2(r.monthlyTax), `<b>${PHP.m2(r.monthlyNet)}</b>`, PHP.m0(r.annual.net)]);
}).join('');
const phTable = (list) => table(['Monthly salary', 'SSS + PhilHealth + Pag-IBIG', 'Withholding tax', 'Take-home per month', 'Net per year (with 13th month)'], phRows(list));

function phBracketSection() {
  let lower = 0, base = 0;
  const body = PH.brackets.map(([u, r]) => {
    const label = u === Infinity ? `Over ${PHP.m0(lower)}` : lower ? `${PHP.m0(lower + 1)} to ${PHP.m0(u)}` : `Up to ${PHP.m0(u)}`;
    const rate = !r ? '0%' : base ? `${PHP.m0(base)} + ${r * 100}% of the excess over ${PHP.m0(lower)}` : `${r * 100}% of the excess over ${PHP.m0(lower)}`;
    if (u !== Infinity) base += (u - lower) * r;
    lower = u;
    return tr([label, rate]);
  }).join('');
  return `<section><h2>BIR income tax table (TRAIN law, from 2023)</h2>${table(['Annual taxable income', 'Income tax'], body)}
<p class="note">These graduated rates have applied since 1 January 2023 and still apply in ${PH.label}. Minimum wage earners pay no income tax on their minimum wage, holiday, overtime and night shift pay.</p></section>`;
}
function phContribSection() {
  return `<section><h2>Mandatory contributions in ${PH.label}</h2><ul>
<li><b>SSS:</b> 15% of your monthly salary credit (₱${PH.sss.min.toLocaleString('en-PH')} to ₱${PH.sss.max.toLocaleString('en-PH')}). You pay 5% (up to ₱1,750) and your employer 10% plus ₱10 or ₱30 for EC. The part of the salary credit above ₱20,000 goes to your WISP provident fund.</li>
<li><b>PhilHealth:</b> 5% of your basic salary between ₱10,000 and ₱100,000, split equally, so you pay ₱250 to ₱2,500 a month.</li>
<li><b>Pag-IBIG:</b> 2% of up to ₱10,000 from you and 2% from your employer, so at most ₱200 each a month.</li></ul>
<p>All three are deducted before income tax is worked out.</p></section>`;
}

function phPayHub() {
  const ex = phPay({ monthly: 30000 });
  return {
    path: XP.phPay,
    title: `Salary Calculator Philippines ${PH.label} – Take-Home Pay After Tax, SSS, PhilHealth & Pag-IBIG`,
    h1: 'Salary calculator (Philippines)',
    description: `Free Philippine salary and tax calculator for ${PH.label}. See your net pay after withholding tax, SSS, PhilHealth and Pag-IBIG. ₱30,000 a month leaves ${PHP.m0(ex.monthlyNet)}.`,
    lead: 'Enter your monthly basic salary to see your take-home pay after the BIR withholding tax and your SSS, PhilHealth and Pag-IBIG contributions.',
    calc: phPayForm(),
    body: `<section><h2>Take-home pay by salary (${PH.label})</h2>${phTable(PH_MONTHLY)}<p class="note">Monthly-paid employee with a 13th month pay and no other bonuses or allowances. Pick a salary for the full breakdown.</p></section>
${phContribSection()}
${phBracketSection()}
${phMore(XP.phPay)}`,
    faq: [
      { q: 'How much is the tax on ₱30,000 a month?', a: `About ${PHP.m2(ex.monthlyTax)} a month. Your SSS, PhilHealth and Pag-IBIG (${PHP.m2(ex.contributions.employee)} together) come off first, and the 15% rate applies only to taxable income above ₱250,000 a year. You take home ${PHP.m2(ex.monthlyNet)}.` },
      { q: 'What salary is tax-free in the Philippines?', a: 'Annual taxable income up to ₱250,000 is tax-free, which is about ₱20,833 a month after contributions (roughly ₱22,500 gross). Minimum wage earners are exempt on their statutory pay.' },
      { q: 'Is the 13th month pay taxed?', a: 'Only above ₱90,000. The 13th month pay and other bonuses together are tax-free up to ₱90,000 a year; anything above is added to your taxable income.' },
    ],
    crumbs: [['Philippines', null]],
  };
}
function phSalaryHub() {
  return {
    path: XP.phSalary,
    title: `Salary After Tax Philippines ${PH.label} – Net Pay Table`,
    h1: 'Salary after tax in the Philippines',
    description: `Net pay for monthly salaries from ₱15,000 to ₱200,000 in the Philippines in ${PH.label}: withholding tax, SSS, PhilHealth, Pag-IBIG and take-home pay.`,
    lead: 'How much you keep from your monthly salary after the BIR withholding tax and the three mandatory contributions. Pick a salary for the full breakdown.',
    calc: phPayForm(),
    body: `<section><h2>Salary after tax table</h2>${phTable(PH_MONTHLY)}<p class="note">Monthly-paid employee with a 13th month pay.</p></section>
${phMore(XP.phSalary)}`,
    faq: [], crumbs: [PH_CRUMB, ['Salary after tax', null]],
  };
}
function phSalaryPage(m) {
  const r = phPay({ monthly: m });
  const c = r.contributions;
  const i = PH_MONTHLY.indexOf(m);
  const k = PHP.m0(m);
  return {
    path: `${XP.phSalary}${m}/`,
    title: `${k} Salary After Tax Philippines (${PH.label}) – Net Pay`,
    h1: `${k} a month after tax in the Philippines`,
    description: `On ${k} a month you take home about ${PHP.m0(r.monthlyNet)} in ${PH.label}, after ${PHP.m0(r.monthlyTax)} withholding tax and ${PHP.m0(c.employee)} of SSS, PhilHealth and Pag-IBIG.`,
    lead: `A monthly basic salary of ${k} (${PHP.m0(m * 12)} a year plus a 13th month pay) leaves about ${PHP.m0(r.monthlyNet)} a month after tax and contributions.`,
    calc: phPayForm({ monthly: m }),
    body: `<section><h2>${k} salary breakdown</h2>${table(['Item', 'Per month', 'Per year'], [
      ['Basic salary', m, m * 12], ['SSS', c.sss.ee, c.sss.ee * 12], ['PhilHealth', c.philhealth.ee, c.philhealth.ee * 12], ['Pag-IBIG', c.pagibig.ee, c.pagibig.ee * 12], ['Withholding tax', r.monthlyTax, r.annual.tax],
    ].map(([l, a, b]) => tr([l, PHP.m2(a), PHP.m0(b)])).join('') + tr(['<b>Take-home pay</b>', `<b>${PHP.m2(r.monthlyNet)}</b>`, `<b>${PHP.m0(r.annual.net)}</b>`]))}
<p class="note">The yearly net includes a 13th month pay of ${k}${r.bonusTax ? `, taxed ${PHP.m0(r.bonusTax)} above the ₱90,000 exemption` : ', which is tax-free'}. Average rate (tax + contributions) ${pct1(r.effectiveRate)}, marginal tax rate ${r.marginalRate * 100}%.</p></section>
<section><h2>What your employer pays on top</h2><p>Your employer adds ${PHP.m2(c.employer)} a month: ${PHP.m2(c.sss.er + c.sss.ec)} SSS and EC, ${PHP.m2(c.philhealth.er)} PhilHealth and ${PHP.m2(c.pagibig.er)} Pag-IBIG. Your SSS monthly salary credit is ${PHP.m0(c.sss.msc)}.</p></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${PH_MONTHLY.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== m).map((a) => `<li><a href="${XP.phSalary}${a}/">${PHP.m0(a)} after tax</a></li>`).join('')}<li><a href="${XP.phSalary}">All salaries</a></li></ul></section>
${phMore(null)}`,
    faq: [{ q: `How much is ${k} after tax?`, a: `About ${PHP.m2(r.monthlyNet)} a month in ${PH.label}: withholding tax is ${PHP.m2(r.monthlyTax)} and your SSS, PhilHealth and Pag-IBIG add up to ${PHP.m2(c.employee)}.` }],
    crumbs: [PH_CRUMB, ['Salary after tax', XP.phSalary], [k, null]],
  };
}

function phTaxPage() {
  const sample = [250000, 300000, 400000, 600000, 800000, 1200000, 2000000, 5000000].map((t) => { const r = phIncomeTax({ taxable: t }); return tr([PHP.m0(t), PHP.m0(r.tax), PHP.m0(r.monthly), pct1(r.effectiveRate)]); }).join('');
  const ex = phIncomeTax({ taxable: 600000 });
  return {
    path: XP.phTax,
    title: `BIR Income Tax Calculator Philippines ${PH.label} – TRAIN Law Tax Table`,
    h1: 'Income tax calculator (Philippines)',
    description: `Free BIR income tax calculator using the TRAIN law graduated rates for ${PH.label}. Enter your annual taxable income: ₱600,000 pays ${PHP.m0(ex.tax)} a year.`,
    lead: 'Enter your annual taxable income (salary minus SSS, PhilHealth, Pag-IBIG and tax-free benefits) to see your income tax, monthly withholding and rates.',
    calc: form('ph-tax', [num('taxable', 'Annual taxable income', 600000, { prefix: '₱', step: '1000', help: 'Use the salary calculator if you only know your gross monthly pay.' })], [
      headline('Income tax per year', 'tax', '<span data-out="monthly"></span> a month · average rate <span data-out="effective"></span>'),
      breakdown([['Marginal rate', 'marginal'], ['Income after tax', 'after', 'net']]),
    ].join('\n')),
    body: `<section><h2>Income tax by taxable income</h2>${table(['Taxable income', 'Tax per year', 'Per month', 'Average rate'], sample)}</section>
${phBracketSection()}
<section><h2>How to compute your taxable income</h2><p>Start from your gross compensation, subtract your SSS, PhilHealth and Pag-IBIG contributions, de minimis benefits and up to ₱90,000 of 13th month pay and other bonuses. Self-employed and freelancers can choose the 8% flat rate instead: see the <a href="${XP.phEight}">8% tax calculator</a>.</p></section>
${phMore(XP.phTax)}`,
    faq: [
      { q: 'How do I compute my income tax?', a: 'Find your bracket in the table, take the fixed amount for it and add the bracket rate times your income above its lower limit. For ₱600,000: ₱22,500 + 20% × ₱200,000 = ₱62,500.' },
      { q: 'When are the BIR rates changing?', a: 'The TRAIN law set the current rates from 1 January 2023 with no further scheduled cut, so the same table applies in 2026 and 2027 unless Congress changes it.' },
    ],
    crumbs: [PH_CRUMB, ['Income tax calculator', null]],
  };
}

function phEightPage() {
  const ex = phSelfEmployed({ sales: 1000000, expenses: 300000 });
  const sample = [500000, 1000000, 1500000, 2000000, 3000000].map((s) => { const r = phSelfEmployed({ sales: s, expenses: s * 0.3 }); return tr([PHP.m0(s), PHP.m0(r.eight), PHP.m0(r.osd), PHP.m0(r.itemized)]); }).join('');
  return {
    path: XP.phEight,
    title: '8% Income Tax Calculator Philippines – Freelancer & Self-Employed Tax (BIR)',
    h1: '8% tax calculator (freelancers and self-employed)',
    description: `Compare the BIR 8% flat income tax with the graduated rates (40% OSD or itemized deductions plus 3% percentage tax). On ₱1 million of gross receipts the 8% option costs ${PHP.m0(ex.eight)}.`,
    lead: 'Enter your gross sales or receipts and your business expenses to see which tax option costs least: the 8% flat rate, graduated rates with the 40% optional standard deduction, or itemized deductions.',
    calc: form('ph-eight', [
      num('sales', 'Gross sales or receipts per year', 1000000, { prefix: '₱', step: '10000' }),
      num('expenses', 'Business expenses per year (for itemized)', 300000, { prefix: '₱', step: '10000' }),
      select('mixed', 'Do you also earn a salary?', { no: 'No, purely self-employed', yes: 'Yes, mixed-income earner' }, 'no'),
      num('compensation', 'Taxable salary per year (mixed-income only)', 0, { prefix: '₱', step: '10000' }),
    ], [
      headline('Lowest tax', 'bestTax', 'Best option: <span data-out="best"></span>'),
      breakdown([['8% flat rate (in lieu of percentage tax)', 'eight'], ['Graduated rates with 40% OSD + 3% percentage tax', 'osd'], ['Graduated rates with itemized expenses + 3% percentage tax', 'itemized'], ['Tax on your salary (all options)', 'comp']]),
      warn,
    ].join('\n')),
    body: `<section><h2>8% vs graduated rates</h2>${table(['Gross receipts', '8% option', 'OSD + 3%', 'Itemized (30% costs) + 3%'], sample)}<p class="note">Purely self-employed, non-VAT registered. The 8% rate applies to gross receipts above ₱250,000 (no ₱250,000 deduction for mixed-income earners).</p></section>
<section><h2>Who can choose 8%</h2><ul><li>Gross sales or receipts of ₱3 million or less a year (the VAT threshold).</li><li>Not VAT-registered.</li><li>You must elect it in your first quarterly return or when you register; otherwise the graduated rates apply for the year.</li></ul></section>
${phMore(XP.phEight)}`,
    faq: [{ q: 'Is the 8% tax better for freelancers?', a: 'Usually, when your expenses are below about 40% of receipts. The 8% replaces both the graduated income tax and the 3% percentage tax, and the first ₱250,000 is tax-free for purely self-employed people.' }],
    crumbs: [PH_CRUMB, ['8% tax calculator', null]],
  };
}

function ph13Page() {
  const ex = ph13th({ monthly: 25000 });
  return {
    path: XP.ph13,
    title: `13th Month Pay Calculator Philippines ${PH.label} – Formula & Tax`,
    h1: '13th month pay calculator',
    description: `Compute your 13th month pay under PD 851: total basic salary earned in the year divided by 12. A full year at ₱25,000 a month gives ${PHP.m0(ex.pay)}, tax-free up to ₱90,000.`,
    lead: 'Enter your monthly basic salary and the months you worked this year to see your 13th month pay and whether any of it is taxable.',
    calc: form('ph-13th', [
      num('monthly', 'Monthly basic salary', 25000, { prefix: '₱', step: '500' }),
      num('months', 'Months worked this year', 12, { step: '0.5', help: 'Count from January or from your start date.' }),
      num('unpaid', 'Unpaid absences and late deductions for the year', 0, { prefix: '₱', step: '100' }),
      num('otherBonus', 'Other bonuses this year (Christmas bonus, incentives)', 0, { prefix: '₱', step: '1000' }),
    ], [
      headline('13th month pay', 'pay', 'Basic salary earned: <span data-out="basicEarned"></span>'),
      breakdown([['Taxable part (above ₱90,000 with other bonuses)', 'taxable'], ['Tax-free allowance left', 'exemptLeft', 'net']]),
    ].join('\n')),
    body: `<section><h2>13th month pay by salary and months worked</h2>${table(['Monthly salary', '12 months', '9 months', '6 months', '3 months'], [15000, 20000, 25000, 30000, 40000, 60000].map((m) => tr([PHP.m0(m), ...[12, 9, 6, 3].map((mo) => PHP.m0(ph13th({ monthly: m, months: mo }).pay))])).join(''))}</section>
<section><h2>Rules (Presidential Decree 851)</h2><ul><li>All rank-and-file employees who worked at least one month in the year get it, whatever how they are paid.</li><li>It is based on <b>basic salary only</b>: overtime, holiday pay, night differential and allowances are left out unless your contract says otherwise.</li><li>It must be paid on or before 24 December. Resigned employees get a pro-rated amount in their final pay.</li></ul></section>
${phMore(XP.ph13)}`,
    faq: [{ q: 'How is the 13th month pay computed?', a: 'Add up the basic salary you actually earned from January to December (minus unpaid absences) and divide by 12. If you joined in July at ₱25,000 a month: ₱150,000 ÷ 12 = ₱12,500.' }],
    crumbs: [PH_CRUMB, ['13th month pay', null]],
  };
}

const contribForm = (focus) => form('ph-contrib', [
  num('monthly', 'Monthly salary (basic)', 25000, { prefix: '₱', step: '500' }),
  `<input type="hidden" name="focus" value="${focus}">`,
], [
  headline(`Your ${{ sss: 'SSS', philhealth: 'PhilHealth', pagibig: 'Pag-IBIG' }[focus]} contribution per month`, 'focusEe', 'Employer share <span data-out="focusEr"></span>'),
  breakdown([['SSS: your share (5%)', 'sss.ee'], ['SSS: employer share + EC', 'sss.er'], ['SSS monthly salary credit', 'sss.msc'], ['PhilHealth: your share (2.5%)', 'philhealth.ee'], ['PhilHealth: employer share', 'philhealth.er'], ['Pag-IBIG: your share', 'pagibig.ee'], ['Pag-IBIG: employer share', 'pagibig.er'], ['Total deducted from your pay', 'employee', 'net']]),
].join('\n'));

function phSssPage() {
  const rowsHtml = [5000, 10000, 15000, 20000, 25000, 30000, 35000].map((m) => { const s = phSss(m); return tr([PHP.m0(m), PHP.m0(s.msc), PHP.m2(s.ee), PHP.m2(s.er + s.ec), PHP.m2(s.total)]); }).join('');
  return {
    path: XP.phSss,
    title: `SSS Contribution Calculator ${PH.label} – Employee & Employer Share`,
    h1: 'SSS contribution calculator',
    description: `Free SSS contribution calculator for ${PH.label}: 15% of your monthly salary credit (₱5,000 to ₱35,000), 5% from you and 10% from your employer. Also shows PhilHealth and Pag-IBIG.`,
    lead: 'Enter your monthly salary to see your SSS monthly salary credit and the employee, employer and EC contributions.',
    calc: contribForm('sss'),
    body: `<section><h2>SSS contribution table ${PH.label} (selected salaries)</h2>${table(['Monthly salary', 'Salary credit (MSC)', 'Employee (5%)', 'Employer (10%) + EC', 'Total'], rowsHtml)}
<p class="note">The salary credit is your salary rounded to the nearest ₱500 between ₱5,000 and ₱35,000. The part above ₱20,000 goes to the WISP provident fund. Self-employed and voluntary members pay the full 15%; OFWs pay 15% on at least ₱8,000.</p></section>
${phMore(XP.phSss)}`,
    faq: [{ q: 'What is the maximum SSS contribution?', a: `₱5,250 a month in ${PH.label}: ₱1,750 from the employee and ₱3,500 from the employer on the ₱35,000 maximum salary credit, plus ₱30 EC from the employer.` }],
    crumbs: [PH_CRUMB, ['SSS contribution calculator', null]],
  };
}
function phHealthPage() {
  const rowsHtml = [10000, 20000, 30000, 50000, 80000, 100000, 150000].map((m) => { const p = phPhilhealth(m); return tr([PHP.m0(m), PHP.m2(p.total), PHP.m2(p.ee), PHP.m2(p.er)]); }).join('');
  return {
    path: XP.phHealth,
    title: `PhilHealth Contribution Calculator ${PH.label} – 5% Premium`,
    h1: 'PhilHealth contribution calculator',
    description: `Compute your PhilHealth premium for ${PH.label}: 5% of your basic salary between ₱10,000 and ₱100,000, shared equally with your employer (₱250 to ₱2,500 each).`,
    lead: 'Enter your monthly basic salary to see the PhilHealth premium and your share, together with SSS and Pag-IBIG.',
    calc: contribForm('philhealth'),
    body: `<section><h2>PhilHealth contribution table ${PH.label}</h2>${table(['Monthly basic salary', 'Total premium (5%)', 'Employee', 'Employer'], rowsHtml)}<p class="note">Salaries below ₱10,000 pay on ₱10,000 and salaries above ₱100,000 pay on ₱100,000. Self-employed and voluntary members pay the full 5% themselves.</p></section>
${phMore(XP.phHealth)}`,
    faq: [{ q: 'How much is PhilHealth on ₱25,000?', a: '₱1,250 a month in total, so ₱625 is deducted from your pay and your employer pays ₱625.' }],
    crumbs: [PH_CRUMB, ['PhilHealth contribution calculator', null]],
  };
}
function phPagibigPage() {
  const rowsHtml = [1500, 5000, 10000, 20000, 50000].map((m) => { const p = phPagibig(m); return tr([PHP.m0(m), PHP.m2(p.ee), PHP.m2(p.er), PHP.m2(p.total)]); }).join('');
  return {
    path: XP.phPagibig,
    title: `Pag-IBIG Contribution Calculator ${PH.label} – HDMF Employee & Employer Share`,
    h1: 'Pag-IBIG contribution calculator',
    description: `Compute your Pag-IBIG (HDMF) contribution for ${PH.label}: 2% of your salary up to ₱10,000 from you and from your employer, so at most ₱200 each a month.`,
    lead: 'Enter your monthly salary to see your Pag-IBIG contribution, together with SSS and PhilHealth.',
    calc: contribForm('pagibig'),
    body: `<section><h2>Pag-IBIG contribution table ${PH.label}</h2>${table(['Monthly salary', 'Employee', 'Employer', 'Total'], rowsHtml)}<p class="note">Employees earning ₱1,500 or less pay 1%. The maximum fund salary has been ₱10,000 since February 2024. You can save more voluntarily, or in MP2 savings, which pays tax-free dividends.</p></section>
${phMore(XP.phPagibig)}`,
    faq: [{ q: 'What is the maximum Pag-IBIG contribution?', a: '₱200 a month from the employee and ₱200 from the employer, because contributions are computed on at most ₱10,000 of salary.' }],
    crumbs: [PH_CRUMB, ['Pag-IBIG contribution calculator', null]],
  };
}

function phOvertimePage() {
  const daily = PH.minWageNcr;
  const rowsHtml = Object.entries(PH_DAYS).map(([k, [label, m, ot]]) => { const r = phOvertime({ daily, day: k, hours: 8, otHours: 1 }); return tr([label, `${Math.round(m * 100)}%`, `${Math.round(ot * 100)}%`, PHP.m2(r.regular), PHP.m2(r.otRate)]); }).join('');
  return {
    path: XP.phOvertime,
    title: 'Overtime Pay Calculator Philippines – Holiday, Rest Day & Night Differential',
    h1: 'Overtime pay calculator (Philippines)',
    description: `Compute overtime, rest day, holiday and night differential pay under the Labor Code. At the NCR minimum wage of ₱${daily} a day, one overtime hour on an ordinary day pays ${PHP.m2(daily / 8 * 1.25)}.`,
    lead: 'Enter your daily rate, the type of day and the hours you worked to see your pay for the day, including overtime and night shift differential.',
    calc: form('ph-overtime', [
      num('daily', 'Daily rate', daily, { prefix: '₱', step: '10', help: 'Monthly-paid? Daily rate = monthly salary × 12 ÷ 261 (5-day week) or ÷ 313 (6-day week).' }),
      select('day', 'Type of day', Object.fromEntries(Object.entries(PH_DAYS).map(([k, [l]]) => [k, l])), 'ordinary'),
      num('hours', 'Regular hours worked (up to 8)', 8, { step: '0.5' }),
      num('otHours', 'Overtime hours (beyond 8)', 2, { step: '0.5' }),
      num('nightHours', 'Hours worked between 10 pm and 6 am', 0, { step: '0.5' }),
    ], [
      headline('Pay for the day', 'total', 'Hourly rate <span data-out="hourly"></span>'),
      breakdown([['Pay for regular hours', 'regular'], ['Overtime pay', 'ot'], ['Night shift differential (10%)', 'night'], ['Total', 'total2', 'net']]),
    ].join('\n')),
    body: `<section><h2>Premium and overtime rates</h2>${table(['Day', 'First 8 hours', 'Overtime hour', `Pay for 8 hours at ₱${daily}`, 'Per overtime hour'], rowsHtml)}<p class="note">Rates from the Labor Code and the DOLE Handbook on Workers’ Statutory Monetary Benefits. Night shift differential adds 10% of the applicable hourly rate for each hour between 10 pm and 6 am. NCR minimum wage: ${PH.minWageOrder}.</p></section>
${phMore(XP.phOvertime)}`,
    faq: [{ q: 'How is overtime pay computed?', a: 'Hourly rate = daily rate ÷ 8. On an ordinary day each overtime hour is paid at 125% of it. On a rest day or special day it is 130% × 130% = 169%, and on a regular holiday 200% × 130% = 260%.' }],
    crumbs: [PH_CRUMB, ['Overtime pay calculator', null]],
  };
}

function phSeparationPage() {
  return {
    path: XP.phSeparation,
    title: 'Separation Pay Calculator Philippines – Labor Code Formula',
    h1: 'Separation pay calculator (Philippines)',
    description: 'Compute separation pay under the Labor Code: one month per year of service for redundancy, half a month per year for retrenchment, closure or disease, at least one month.',
    lead: 'Enter your latest monthly salary, your years of service and the reason for your separation to see the minimum separation pay you are owed.',
    calc: form('ph-separation', [
      num('monthly', 'Latest monthly salary', 30000, { prefix: '₱', step: '500' }),
      num('years', 'Full years of service', 5, { step: '1' }),
      num('months', 'Extra months of service', 0, { step: '1', help: '6 months or more counts as a full year.' }),
      select('cause', 'Reason for separation', Object.fromEntries(Object.entries(PH_CAUSES).map(([k, [l]]) => [k, l])), 'redundancy'),
    ], [
      headline('Minimum separation pay', 'pay', '<span data-out="counted"></span> years counted × <span data-out="perYear"></span>'),
    ].join('\n')),
    body: `<section><h2>Separation pay by years of service (₱30,000 a month)</h2>${table(['Years', 'Redundancy (1 month a year)', 'Retrenchment or closure (½ month a year)'], [1, 3, 5, 10, 15, 20].map((y) => tr([y, PHP.m0(phSeparation({ monthly: 30000, years: y }).pay), PHP.m0(phSeparation({ monthly: 30000, years: y, cause: 'retrenchment' }).pay)])).join(''))}</section>
<section><h2>Who gets separation pay</h2><p>Separation pay is due when you are let go for an authorized cause (Labor Code Articles 298 and 299). Resigning or being dismissed for a just cause (serious misconduct, for example) does not give separation pay unless your contract or company policy grants it. Separation pay for reasons beyond your control is tax-free. Your final pay also includes unpaid salary, pro-rated 13th month pay and unused service incentive leave.</p></section>
${phMore(XP.phSeparation)}`,
    faq: [{ q: 'Is separation pay taxable?', a: 'No, when you are separated for a cause beyond your control such as redundancy, retrenchment, closure or disease (NIRC Section 32(B)(6)(b)).' }],
    crumbs: [PH_CRUMB, ['Separation pay calculator', null]],
  };
}

function phRetirementPage() {
  return {
    path: XP.phRetirement,
    title: 'Retirement Pay Calculator Philippines – RA 7641 (22.5 Days per Year)',
    h1: 'Retirement pay calculator (Philippines)',
    description: 'Compute your retirement pay under RA 7641: 22.5 days of pay for every year of service, for employees aged 60 to 65 with at least 5 years of service.',
    lead: 'Enter your latest monthly salary, years of service and age to see the minimum retirement pay your employer must give you.',
    calc: form('ph-retirement', [
      num('monthly', 'Latest monthly salary', 30000, { prefix: '₱', step: '500' }),
      num('years', 'Full years of service', 20, { step: '1' }),
      num('months', 'Extra months of service', 0, { step: '1', help: '6 months or more counts as a full year.' }),
      num('age', 'Age at retirement', 60, { step: '1' }),
      select('daysPerMonth', 'Working days per month', { 26: '26 (6-day week)', 22: '22 (5-day week)' }, 26),
    ], [
      headline('Retirement pay', 'pay', 'Daily rate <span data-out="daily"></span> · <span data-out="counted"></span> years'),
      breakdown([['Per year of service (22.5 days)', 'perYear']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Retirement pay by years of service (₱30,000 a month)</h2>${table(['Years of service', 'Retirement pay'], [5, 10, 15, 20, 25, 30].map((y) => tr([y, PHP.m0(phRetirement({ monthly: 30000, years: y }).pay)])).join(''))}<p class="note">Daily rate = monthly salary ÷ 26.</p></section>
<section><h2>Why 22.5 days</h2><p>RA 7641 sets retirement pay at half a month’s salary per year of service, and defines half a month as 15 days plus 5 days of service incentive leave plus one twelfth of the 13th month pay (2.5 days). A company plan can give more but never less. Optional retirement is at 60 with 5 years of service; compulsory retirement is at 65. Underground and surface mine workers can retire at 50.</p></section>
${phMore(XP.phRetirement)}`,
    faq: [{ q: 'Is retirement pay taxable in the Philippines?', a: 'Retirement pay under RA 7641 is generally tax-exempt when you retire at 60 to 65 with at least 5 years of service. Pay from a private plan is tax-free if you are at least 50 with 10 years of service and use it once.' }],
    crumbs: [PH_CRUMB, ['Retirement pay calculator', null]],
  };
}

function phVatPage() {
  return {
    path: XP.phVat,
    title: 'VAT Calculator Philippines – Add or Remove 12% VAT',
    h1: 'VAT calculator (Philippines)',
    description: 'Add 12% VAT to a price or remove it from a VAT-inclusive amount. ₱1,000 plus VAT is ₱1,120; the VAT in ₱1,120 is ₱120.',
    lead: 'Enter an amount and choose whether it already includes VAT.',
    calc: vatForm('ph-vat', '₱', 12),
    body: `<section><h2>VAT on common amounts</h2>${table(['Amount before VAT', '12% VAT', 'Total'], [100, 500, 1000, 5000, 10000, 50000, 100000].map((a) => tr([PHP.m2(a), PHP.m2(a * 0.12), PHP.m2(a * 1.12)])).join(''))}</section>
<section><h2>How to remove VAT</h2><p>Divide the VAT-inclusive amount by 1.12 to get the price before VAT; the VAT is the difference. ₱1,120 ÷ 1.12 = ₱1,000, so the VAT is ₱120.</p><p>Businesses with gross sales over ₱3 million a year must register for VAT. Smaller non-VAT businesses pay 3% percentage tax instead, or the 8% income tax option. Since 2025, foreign digital services such as streaming apps also charge 12% VAT.</p></section>
${phMore(XP.phVat)}`,
    faq: [{ q: 'What is the VAT rate in the Philippines?', a: '12% on most goods and services. Some sales are zero-rated (exports) or exempt (raw food, some medicines, senior citizen and PWD purchases).' }],
    crumbs: [PH_CRUMB, ['VAT calculator', null]],
  };
}

function phLoans() {
  const R = PH.homeRate, G = PH.pagibigRates;
  const home = loanPage({ path: XP.phHome, cur: 'php', fmt: PHP, principal: 3000000, rate: R, years: 20,
    title: 'Home Loan Calculator Philippines – Monthly Amortization', h1: 'Home loan calculator (Philippines)',
    description: (a) => `Free housing loan calculator for the Philippines. A ₱3 million bank home loan at ${R}% over 20 years costs ${PHP.m0(a.payment)} a month.`,
    lead: 'Enter the loan amount, interest rate and term to see your monthly amortization, total interest and the full payment schedule.',
    body: `<section><h2>Monthly amortization by loan and rate (20 years)</h2>${emiTable(PHP.m0, [1000000, 2000000, 3000000, 5000000, 8000000], [6, 7, 7.5, 8, 9], 20)}<p class="note">Banks usually fix the rate for 1, 3, 5 or 10 years and then reprice. They lend up to 80% of the property value and want the amortization to stay under about 35% of your gross monthly household income.</p></section>
<section><h2>Bank loan or Pag-IBIG?</h2><p>Pag-IBIG lends up to ₱6 million for up to 30 years, often at lower rates for smaller loans (see the <a href="${XP.phPagibigLoan}">Pag-IBIG housing loan calculator</a>). Banks approve faster and lend more for higher-value homes.</p></section>
${phMore(XP.phHome)}`,
    faq: [{ q: 'How much home loan can I afford?', a: `Banks keep the amortization under about 35% of gross income. At ${R}% over 20 years, ₱25,000 a month carries a loan of about ${PHP.m0(3000000 * 25000 / amortization({ principal: 3000000, ratePct: R, years: 20 }).payment)}, which needs roughly ₱71,000 of monthly income.` }],
    crumbs: [PH_CRUMB, ['Home loan calculator', null]] });
  const pagibig = loanPage({ path: XP.phPagibigLoan, cur: 'php', fmt: PHP, principal: 2500000, rate: G.promo, years: 30,
    title: 'Pag-IBIG Housing Loan Calculator 2026 – Monthly Amortization', h1: 'Pag-IBIG housing loan calculator',
    description: (a) => `Compute your Pag-IBIG housing loan amortization. ₱2.5 million at the ${G.promo}% promo rate over 30 years costs ${PHP.m0(a.payment)} a month.`,
    lead: 'Enter the loan amount, the Pag-IBIG rate and the term (up to 30 years) to see your monthly amortization and payment schedule.',
    body: `<section><h2>Pag-IBIG housing loan rates</h2>${table(['Loan', 'Rate', 'Fixed for'], [tr(['Socialized housing (up to the price ceiling)', `${G.socialized}%`, '5 years']), tr(['Above the socialized ceiling up to ₱2.5 million (promo)', `${G.promo}%`, '3 years']), tr(['Above ₱2.5 million up to ₱10 million (promo)', `${G.promoHigh}%`, '3 years']), tr(['Regular rate, 3-year fixing', `${G.regular3}%`, '3 years'])].join(''))}<p class="note">Promo rates under the Expanded 4PH programme from June 2026. After the fixed period the rate is repriced for the term you chose.</p></section>
<section><h2>Monthly amortization (30 years)</h2>${emiTable(PHP.m0, [750000, 1500000, 2500000, 4000000, 6000000], [G.socialized, G.promo, G.promoHigh, G.regular3], 30)}</section>
<section><h2>Who can borrow</h2><p>You need 24 monthly Pag-IBIG contributions, must be under 65 when you apply and at most 70 when the loan ends, and the amortization must fit your income (up to about 35% of it). The maximum loan is ₱6 million.</p></section>
${phMore(XP.phPagibigLoan)}`,
    faq: [{ q: 'What is the Pag-IBIG housing loan interest rate?', a: `${G.socialized}% for socialized housing, ${G.promo}% for loans up to ₱2.5 million and ${G.promoHigh}% above it under the 2026 promo rates (3-year fixing), and ${G.regular3}% at the regular 3-year rate.` }],
    crumbs: [PH_CRUMB, ['Pag-IBIG housing loan', null]] });
  const ex = flatLoan({ principal: 1000000 * 0.8, flatPct: PH.carFlat, months: 60 });
  const car = {
    path: XP.phCar,
    title: 'Car Loan Calculator Philippines – Monthly Amortization & Add-On Rate',
    h1: 'Car loan calculator (Philippines)',
    description: `Compute your car loan amortization with a down payment and the bank’s add-on rate. A ₱1 million car with 20% down at ${PH.carFlat}% a year over 5 years costs ${PHP.m0(ex.payment)} a month.`,
    lead: 'Enter the car price, down payment, add-on rate and term to see your monthly amortization and the true annual rate.',
    calc: form('ph-car', [
      num('price', 'Car price', 1000000, { prefix: '₱', step: '10000' }),
      num('downPct', 'Down payment', 20, { suffix: '%', step: '1', help: 'Banks usually ask 20% to 50%.' }),
      num('flatPct', 'Add-on (flat) rate per year', PH.carFlat, { suffix: '%', step: '0.1' }),
      select('months', 'Term', { 12: '12 months', 24: '24 months', 36: '36 months', 48: '48 months', 60: '60 months' }, 60),
    ], [
      headline('Monthly amortization', 'payment', 'Loan <span data-out="loan"></span> · true annual rate <span data-out="apr"></span>'),
      breakdown([['Down payment', 'down'], ['Total interest', 'interest'], ['Total repaid', 'total', 'net']]),
    ].join('\n')),
    body: `<section><h2>Monthly amortization by price (20% down)</h2>${table(['Car price', '36 months', '48 months', '60 months'], [600000, 800000, 1000000, 1500000, 2000000].map((p) => tr([PHP.m0(p), ...[36, 48, 60].map((m) => PHP.m0(flatLoan({ principal: p * 0.8, flatPct: PH.carFlat, months: m }).payment))])).join(''))}<p class="note">At a ${PH.carFlat}% add-on rate per year.</p></section>
<section><h2>Add-on rate vs true rate</h2><p>Philippine banks quote car loans with an add-on rate: the interest is worked out on the original loan for the whole term, even as you pay it down. The true (effective) annual rate is almost double. Add chattel mortgage, insurance and registration costs to the down payment.</p></section>
${phMore(XP.phCar)}`,
    faq: [{ q: 'How is a car loan amortization computed in the Philippines?', a: 'Loan × add-on rate × years gives the interest; add it to the loan and divide by the number of months. ₱800,000 at 6% for 5 years: ₱240,000 interest, so ₱1,040,000 ÷ 60 = ₱17,333 a month.' }],
    crumbs: [PH_CRUMB, ['Car loan calculator', null]],
  };
  return [home, pagibig, car];
}

// ======================= UAE =======================

function aeGratuityPage() {
  const ex = aeGratuity({ basic: 10000, years: 5 });
  const rowsHtml = [5000, 8000, 10000, 15000, 20000, 30000].map((b) => tr([AED.m0(b), ...[1, 3, 5, 10, 15].map((y) => AED.m0(aeGratuity({ basic: b, years: y }).gratuity))])).join('');
  return {
    path: XP.aeGratuity,
    title: 'Gratuity Calculator UAE 2026 – End of Service Benefits (New Labour Law)',
    h1: 'Gratuity calculator (UAE)',
    description: `Free UAE gratuity calculator under the new Labour Law: 21 days of basic salary a year for the first 5 years and 30 days after. AED 10,000 basic for 5 years gives ${AED.m0(ex.gratuity)}.`,
    lead: 'Enter your last basic monthly salary and your length of service to see your end-of-service gratuity.',
    calc: form('ae-gratuity', [
      num('basic', 'Last basic monthly salary', 10000, { prefix: 'AED', step: '500', help: 'Basic salary only, without housing, transport or other allowances.' }),
      num('years', 'Years of service', 5, { step: '1' }),
      num('months', 'Months', 0, { step: '1' }),
      num('days', 'Days', 0, { step: '1' }),
    ], [
      headline('End-of-service gratuity', 'gratuity', 'Daily basic wage <span data-out="daily"></span>'),
      breakdown([['First 5 years (21 days a year)', 'first'], ['After 5 years (30 days a year)', 'after']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Gratuity by basic salary and years of service</h2>${table(['Basic salary', '1 year', '3 years', '5 years', '10 years', '15 years'], rowsHtml)}<p class="note">Daily wage = basic monthly salary ÷ 30. The gratuity can’t exceed two years’ wage.</p></section>
<section><h2>Gratuity rules (Federal Decree-Law 33 of 2021)</h2><ul>
<li>You need at least one year of continuous service; part years after that count pro rata.</li>
<li>Since February 2022 there is no reduction for resigning, and limited and unlimited contracts are treated the same.</li>
<li>Unpaid leave days are not counted as service. The employer must pay within 14 days of the end of employment.</li>
<li>UAE and GCC nationals get pension contributions instead (GPSSA). Some employers use an approved savings scheme instead of gratuity, and DIFC and ADGM have their own rules.</li></ul></section>
${aeMore(XP.aeGratuity)}`,
    faq: [
      { q: 'How is gratuity calculated in the UAE?', a: 'Daily wage = basic salary ÷ 30. Multiply it by 21 for each of the first five years and by 30 for each year after. For AED 10,000 basic and 8 years: 333.33 × (21 × 5 + 30 × 3) = AED 65,000.' },
      { q: 'Do I get gratuity if I resign?', a: 'Yes, in full, as long as you have completed one year of service. The new Labour Law removed the reductions that used to apply when you resigned.' },
      { q: 'Is gratuity calculated on basic or gross salary?', a: 'On the last basic salary only. Housing, transport and other allowances are not included unless your contract says so.' },
    ],
    crumbs: [['UAE', null]],
  };
}

function aeSalaryPage() {
  const ex = aeSalary({ basic: 10000, housing: 4000, transport: 1000 });
  return {
    path: XP.aeSalary,
    title: 'Salary Calculator UAE – Net Salary, Daily & Hourly Rate, Gratuity',
    h1: 'Salary calculator (UAE)',
    description: `Work out your UAE take-home salary, daily and hourly rate, yearly pay and the gratuity you earn each year. There is no income tax: AED 15,000 a month is ${AED.m0(ex.annualNet)} a year for an expat.`,
    lead: 'Enter your basic salary and allowances to see your monthly and yearly take-home pay, daily and hourly rates, and what each year adds to your gratuity.',
    calc: form('ae-salary', [
      num('basic', 'Basic salary per month', 10000, { prefix: 'AED', step: '500' }),
      num('housing', 'Housing allowance per month', 4000, { prefix: 'AED', step: '250' }),
      num('transport', 'Transport allowance per month', 1000, { prefix: 'AED', step: '100' }),
      num('other', 'Other allowances per month', 0, { prefix: 'AED', step: '100' }),
      select('pensionPct', 'Nationality', { 0: 'Expat (no deductions)', 11: 'UAE national (11% pension, GPSSA)' }, 0),
    ], [
      headline('Take-home salary per month', 'net', '<span data-out="annualNet"></span> a year'),
      breakdown([['Gross salary', 'gross'], ['Pension contribution', 'pension'], ['Daily rate (basic ÷ 30)', 'daily'], ['Hourly rate (8-hour day)', 'hourly'], ['Gratuity earned per year (first 5 years)', 'gratuityPerYear'], ['Pay for 30 days of annual leave', 'leavePay']]),
    ].join('\n')),
    body: `<section><h2>Is salary taxed in the UAE?</h2><p>No. The UAE has no personal income tax, so expats take home their full gross salary. UAE nationals pay 11% of their contribution salary to the GPSSA pension fund (Abu Dhabi nationals pay to ADPF), and their employer adds 12.5% to 15%.</p></section>
<section><h2>Why your basic salary matters</h2><p>Many UAE contracts keep the basic salary at 50% to 60% of the package. Gratuity, overtime and leave encashment are all calculated on the basic salary, so a higher basic share gives you more at the end of service.</p></section>
<section><h2>Gross package to yearly pay</h2>${table(['Monthly package', 'Per year', 'Gratuity per year (basic 60%)'], [8000, 12000, 15000, 20000, 30000, 50000].map((g) => tr([AED.m0(g), AED.m0(g * 12), AED.m0(g * 0.6 / 30 * 21)])).join(''))}</section>
${aeMore(XP.aeSalary)}`,
    faq: [{ q: 'How do I calculate my daily salary in the UAE?', a: 'Divide the monthly basic salary by 30. That daily rate is used for gratuity, overtime and leave encashment. For deductions, some employers use the gross salary ÷ 30.' }],
    crumbs: [AE_CRUMB, ['Salary calculator', null]],
  };
}

function aeVatPage() {
  return {
    path: XP.aeVat,
    title: 'VAT Calculator UAE – Add or Remove 5% VAT',
    h1: 'VAT calculator (UAE)',
    description: 'Add 5% UAE VAT to a price or work out the VAT included in an amount. AED 1,000 plus VAT is AED 1,050; the VAT in AED 1,050 is AED 50.',
    lead: 'Enter an amount and choose whether it already includes VAT.',
    calc: vatForm('ae-vat', 'AED', 5),
    body: `<section><h2>VAT on common amounts</h2>${table(['Amount before VAT', '5% VAT', 'Total'], [100, 500, 1000, 5000, 10000, 50000, 100000].map((a) => tr([AED.m2(a), AED.m2(a * 0.05), AED.m2(a * 1.05)])).join(''))}</section>
<section><h2>How to remove VAT</h2><p>Divide the VAT-inclusive amount by 1.05. AED 1,050 ÷ 1.05 = AED 1,000, so the VAT is AED 50 (one twenty-first of the total).</p><p>Businesses must register for VAT when taxable supplies pass AED 375,000 a year and can choose to register from AED 187,500. Some items are zero-rated (exports, international transport, many healthcare and education services) and some exempt (residential rent after the first sale, local passenger transport, some financial services).</p></section>
${aeMore(XP.aeVat)}`,
    faq: [{ q: 'What is the VAT rate in the UAE?', a: '5%, unchanged since VAT was introduced on 1 January 2018.' }],
    crumbs: [AE_CRUMB, ['VAT calculator', null]],
  };
}

const AE_COST_ROWS = [['Dubai Land Department transfer fee', 'transfer'], ['Title deed admin fee', 'admin'], ['Registration trustee fee (incl. VAT)', 'trustee'], ['Mortgage registration', 'mortgageReg'], ['Bank arrangement fee (1% + VAT)', 'bank'], ['Valuation (incl. VAT)', 'valuation'], ['Agent commission (2% + VAT)', 'agentFee'], ['Total buying costs', 'costTotal', 'net']];

function aeMortgagePage() {
  const ex = aeMortgage({ price: 2000000 });
  return {
    path: XP.aeMortgage,
    title: 'Mortgage Calculator UAE 2026 – Dubai & Abu Dhabi Home Loan Payments and Fees',
    h1: 'Mortgage calculator (UAE)',
    description: `Free UAE mortgage calculator with Central Bank down payment rules and Dubai Land Department fees. An AED 2 million home with 20% down at ${AE.mortgageRate}% over 25 years costs ${AED.m0(ex.payment)} a month.`,
    lead: 'Enter the property price, down payment, rate and term to see your monthly payment, the minimum down payment and all the upfront costs.',
    calc: form('ae-mortgage', [
      num('price', 'Property price', 2000000, { prefix: 'AED', step: '50000' }),
      num('downPct', 'Down payment', 20, { suffix: '%', step: '1' }),
      num('ratePct', 'Interest rate', AE.mortgageRate, { suffix: '%', step: '0.01' }),
      num('years', 'Term (years, max 25)', 25, { step: '1' }),
      select('buyer', 'Buyer', { expat: 'Expat', national: 'UAE national' }, 'expat'),
      select('property', 'Property', { first: 'First home', second: 'Second home or investment', offplan: 'Off-plan' }, 'first'),
      select('emirate', 'Emirate', { dubai: 'Dubai', abudhabi: 'Abu Dhabi' }, 'dubai'),
    ], [
      headline('Monthly payment', 'payment', 'Loan <span data-out="loan"></span> · total interest <span data-out="totalInterest"></span>'),
      breakdown([['Minimum down payment (Central Bank rule)', 'minDown'], ['Your down payment', 'down'], ...AE_COST_ROWS, ['Cash needed up front', 'cashNeeded', 'net'], ['Monthly income needed (50% debt burden cap)', 'incomeNeeded']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Monthly payment by price (20% down, 25 years)</h2>${table(['Price', '4.25%', `${AE.mortgageRate}%`, '5.25%', '5.75%'], [1000000, 1500000, 2000000, 3000000, 5000000].map((p) => tr([AED.m0(p), ...[4.25, AE.mortgageRate, 5.25, 5.75].map((r) => AED.m0(amortization({ principal: p * 0.8, ratePct: r, years: 25 }).payment))])).join(''))}<p class="note">The Central Bank of the UAE raised its base rate to ${AE.baseRate}% in September 2026. Fixed rates for 1 to 5 years are typically 4% to 5.5%; variable rates follow 3-month EIBOR plus a margin.</p></section>
<section><h2>Down payment rules (Central Bank of the UAE)</h2>${table(['Buyer', 'First home up to AED 5M', 'First home above AED 5M', 'Second home', 'Off-plan'], [tr(['Expat', '20%', '30%', '40%', '50%']), tr(['UAE national', '15%', '25%', '35%', '50%'])].join(''))}<p class="note">Loans run for at most 25 years, must end by 65 for expats (70 for nationals) and all your debt payments must stay under 50% of your income.</p></section>
${aeMore(XP.aeMortgage)}`,
    faq: [{ q: 'How much do I need to buy a home in Dubai?', a: `Around 27% to 28% of the price for an expat first-time buyer with a mortgage: 20% down payment plus about 7% to 8% in fees (4% DLD transfer fee, agent 2%, bank, trustee and mortgage registration fees). On AED 2 million that is about ${AED.m0(ex.cashNeeded)}.` }],
    crumbs: [AE_CRUMB, ['Mortgage calculator', null]],
  };
}

function aeDldPage() {
  const ex = aeTransferCosts({ price: 2000000 });
  return {
    path: XP.aeDld,
    title: 'DLD Fee Calculator 2026 – Dubai Land Department Transfer Fee & Buying Costs',
    h1: 'DLD fee calculator',
    description: `Work out the Dubai Land Department 4% transfer fee and all property buying costs. On an AED 2 million cash purchase the DLD fee is ${AED.m0(ex.transfer)} and total costs about ${AED.m0(ex.total)}.`,
    lead: 'Enter the property price and your mortgage amount (if any) to see the DLD fee, trustee and registration fees, agent commission and bank fees.',
    calc: form('ae-dld', [
      num('price', 'Property price', 2000000, { prefix: 'AED', step: '50000' }),
      num('loan', 'Mortgage amount (0 for cash)', 0, { prefix: 'AED', step: '50000' }),
      select('emirate', 'Emirate', { dubai: 'Dubai', abudhabi: 'Abu Dhabi' }, 'dubai'),
      select('agent', 'Through an agent?', { yes: 'Yes (2% + VAT)', no: 'No' }, 'yes'),
    ], [
      headline('Total buying costs', 'costTotal', 'DLD transfer fee <span data-out="transfer2"></span>'),
      breakdown(AE_COST_ROWS.slice(0, -1)),
    ].join('\n')),
    body: `<section><h2>DLD fee by price</h2>${table(['Price', 'DLD fee (4%)', 'Cash purchase total', 'With 80% mortgage total'], [750000, 1000000, 2000000, 3000000, 5000000].map((p) => tr([AED.m0(p), AED.m0(p * 0.04), AED.m0(aeTransferCosts({ price: p }).total), AED.m0(aeTransferCosts({ price: p, loan: p * 0.8 }).total)])).join(''))}</section>
<section><h2>What you pay when buying in Dubai</h2><ul><li><b>DLD transfer fee:</b> 4% of the price plus AED 580 for the title deed. Usually paid by the buyer.</li><li><b>Registration trustee fee:</b> AED 4,000 + VAT (AED 2,000 + VAT below AED 500,000).</li><li><b>Mortgage registration:</b> 0.25% of the loan plus AED 290.</li><li><b>Bank fees:</b> up to 1% of the loan + VAT, and a valuation of about AED 2,500 to 3,500.</li><li><b>Agent:</b> usually 2% + VAT.</li></ul><p>In Abu Dhabi the transfer fee is 2% and mortgage registration 0.1% of the loan.</p></section>
${aeMore(XP.aeDld)}`,
    faq: [{ q: 'Who pays the DLD fee?', a: 'In practice the buyer pays the 4% transfer fee in Dubai, although the law lets buyer and seller agree to split it. Some developers waive it on new launches.' }],
    crumbs: [AE_CRUMB, ['DLD fee calculator', null]],
  };
}

function aeCarPage() {
  const ex = aeCarLoan({ price: 120000 });
  return {
    path: XP.aeCar,
    title: 'Car Loan Calculator UAE – Monthly Payment with Flat Rate',
    h1: 'Car loan calculator (UAE)',
    description: `Compute your UAE car loan instalment with a flat rate and see the real (reducing) rate. An AED 120,000 car with 20% down at ${AE.carFlat}% flat over 5 years costs ${AED.m0(ex.payment)} a month.`,
    lead: 'Enter the car price, down payment, flat rate and term to see your monthly instalment and the equivalent reducing rate.',
    calc: form('ae-car', [
      num('price', 'Car price', 120000, { prefix: 'AED', step: '1000' }),
      num('downPct', 'Down payment', 20, { suffix: '%', step: '1', help: 'Central Bank rules: at least 20%.' }),
      num('flatPct', 'Flat interest rate per year', AE.carFlat, { suffix: '%', step: '0.01' }),
      select('months', 'Term', { 12: '1 year', 24: '2 years', 36: '3 years', 48: '4 years', 60: '5 years (maximum)' }, 60),
    ], [
      headline('Monthly instalment', 'payment', 'Loan <span data-out="loan"></span> · reducing rate <span data-out="apr"></span>'),
      breakdown([['Down payment', 'down'], ['Total interest', 'interest'], ['Total repaid', 'total', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Monthly instalment by price (20% down, 5 years)</h2>${table(['Car price', `${AE.carFlat}% flat`, '3.5% flat', '4.5% flat'], [60000, 90000, 120000, 180000, 250000].map((p) => tr([AED.m0(p), ...[AE.carFlat, 3.5, 4.5].map((r) => AED.m0(aeCarLoan({ price: p, flatPct: r }).payment))])).join(''))}</section>
<section><h2>Flat rate vs reducing rate</h2><p>UAE banks often advertise car loans at a flat rate, charged on the original loan for the whole term. The reducing (effective) rate, charged on the balance you still owe, is close to double. Central Bank rules cap car loans at 80% of the price and 60 months, and all your loan payments must stay under 50% of your salary.</p></section>
${aeMore(XP.aeCar)}`,
    faq: [{ q: 'What is the maximum car loan in the UAE?', a: '80% of the car’s price for up to 5 years, as long as your total debt payments stay within 50% of your monthly income.' }],
    crumbs: [AE_CRUMB, ['Car loan calculator', null]],
  };
}

function aePersonalPage() {
  const ex = aePersonalLoan({ amount: 100000 });
  return {
    path: XP.aePersonal,
    title: 'Personal Loan Calculator UAE – EMI, Flat Rate & Debt Burden Ratio',
    h1: 'Personal loan calculator (UAE)',
    description: `Compute your UAE personal loan EMI, the reducing rate and whether it fits the 50% debt burden rule. AED 100,000 at ${AE.personalFlat}% flat over 48 months costs ${AED.m0(ex.payment)} a month.`,
    lead: 'Enter the loan amount, flat rate, term and your salary to see your monthly payment, the true rate and your debt burden ratio.',
    calc: form('ae-personal', [
      num('amount', 'Loan amount', 100000, { prefix: 'AED', step: '5000' }),
      num('flatPct', 'Flat interest rate per year', AE.personalFlat, { suffix: '%', step: '0.01' }),
      select('months', 'Term', { 12: '12 months', 24: '24 months', 36: '36 months', 48: '48 months (maximum)' }, 48),
      num('salary', 'Monthly salary', 15000, { prefix: 'AED', step: '500' }),
      num('otherDebts', 'Other loan and card payments per month', 0, { prefix: 'AED', step: '100' }),
    ], [
      headline('Monthly EMI', 'payment', 'Reducing rate <span data-out="apr"></span> · debt burden <span data-out="dbr"></span>'),
      breakdown([['Total interest', 'interest'], ['Total repaid', 'total'], ['Maximum loan (20 × salary)', 'maxBySalary'], ['Maximum monthly payment (50% of salary)', 'maxPayment', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>EMI by loan amount (${AE.personalFlat}% flat)</h2>${table(['Loan', '24 months', '36 months', '48 months'], [25000, 50000, 100000, 200000, 300000].map((a) => tr([AED.m0(a), ...[24, 36, 48].map((m) => AED.m0(flatLoan({ principal: a, flatPct: AE.personalFlat, months: m }).payment))])).join(''))}</section>
<section><h2>Central Bank limits</h2><ul><li>At most 20 times your monthly salary (or income for the self-employed).</li><li>At most 48 months.</li><li>All your loan and card payments together at most 50% of your salary (the debt burden ratio).</li><li>Early settlement fee capped at 1% of the outstanding balance, up to AED 10,000.</li></ul></section>
${aeMore(XP.aePersonal)}`,
    faq: [{ q: 'How much personal loan can I get on a AED 10,000 salary?', a: 'Up to AED 200,000 by the 20-times rule, but the EMI plus your other debts must stay under AED 5,000 a month, so in practice usually less unless you take the full 48 months.' }],
    crumbs: [AE_CRUMB, ['Personal loan calculator', null]],
  };
}

function aeCtPage() {
  const ex = aeCorporateTax({ revenue: 5000000, profit: 1000000 });
  return {
    path: XP.aeCt,
    title: 'Corporate Tax Calculator UAE – 9% Tax & Small Business Relief',
    h1: 'Corporate tax calculator (UAE)',
    description: `Work out UAE corporate tax: 0% on taxable income up to AED 375,000 and 9% above it, or nil under small business relief (revenue up to AED 3 million, until ${AE.ct.sbrUntil}). AED 1 million profit pays ${AED.m0(ex.tax)}.`,
    lead: 'Enter your revenue and taxable profit to see your corporate tax and whether small business relief applies.',
    calc: form('ae-ct', [
      num('revenue', 'Revenue for the tax period', 5000000, { prefix: 'AED', step: '50000' }),
      num('profit', 'Taxable income (adjusted accounting profit)', 1000000, { prefix: 'AED', step: '10000' }),
      select('sbr', 'Elect small business relief if eligible?', { yes: 'Yes', no: 'No' }, 'yes'),
    ], [
      headline('Corporate tax', 'tax', 'Effective rate <span data-out="effective"></span>'),
      warn,
    ].join('\n')),
    body: `<section><h2>Corporate tax by taxable income</h2>${table(['Taxable income', 'Tax (9% above AED 375,000)', 'Effective rate'], [375000, 500000, 1000000, 2000000, 5000000, 10000000].map((p) => { const t = aeCorporateTax({ revenue: 1e9, profit: p }); return tr([AED.m0(p), AED.m0(t.tax), pct1(t.effectiveRate)]); }).join(''))}</section>
<section><h2>Small business relief</h2><p>Resident businesses with revenue of AED 3 million or less in the tax period and in every earlier period can elect to be treated as having no taxable income. The relief has been extended to tax periods ending by ${AE.ct.sbrUntil}. It is not open to qualifying free zone persons or members of multinational groups with revenue above EUR 750 million, who pay a 15% domestic minimum top-up tax from 2025.</p></section>
<section><h2>Free zones</h2><p>A qualifying free zone person pays 0% on qualifying income and 9% on the rest, provided it keeps real substance in the zone and its non-qualifying revenue stays under 5% of revenue or AED 5 million. This calculator does not model free zone income.</p></section>
${aeMore(XP.aeCt)}`,
    faq: [{ q: 'Do freelancers pay corporate tax in the UAE?', a: 'Individuals pay corporate tax only when their business turnover exceeds AED 1 million in a calendar year. Salaries, personal investments and real estate held personally are not taxed.' }],
    crumbs: [AE_CRUMB, ['Corporate tax calculator', null]],
  };
}

function aeOvertimePage() {
  const ex = aeOvertime({ basic: 6000, hours: 10 });
  return {
    path: XP.aeOvertime,
    title: 'Overtime Calculator UAE – Overtime Pay under the New Labour Law',
    h1: 'Overtime calculator (UAE)',
    description: `Compute UAE overtime pay: basic hourly wage plus 25%, or plus 50% between 10 pm and 4 am and on your rest day. 10 overtime hours on AED 6,000 basic pay ${AED.m0(ex.total)}.`,
    lead: 'Enter your basic salary and overtime hours to see your overtime pay for the month.',
    calc: form('ae-overtime', [
      num('basic', 'Basic monthly salary', 6000, { prefix: 'AED', step: '250' }),
      num('hours', 'Overtime hours (normal)', 10, { step: '0.5' }),
      num('nightHours', 'Overtime hours between 10 pm and 4 am', 0, { step: '0.5' }),
      num('restHours', 'Hours worked on your rest day', 0, { step: '0.5' }),
      num('hoursPerDay', 'Normal working hours per day', 8, { step: '0.5' }),
    ], [
      headline('Overtime pay', 'total', 'Basic hourly wage <span data-out="hourly"></span>'),
      breakdown([['Normal overtime (+25%)', 'normal'], ['Night overtime (+50%)', 'night'], ['Rest day work (+50%)', 'rest']]),
    ].join('\n')),
    body: `<section><h2>Overtime rate per hour</h2>${table(['Basic salary', 'Hourly wage', 'Overtime (125%)', 'Night or rest day (150%)'], [3000, 5000, 8000, 10000, 15000].map((b) => { const h = b / 30 / 8; return tr([AED.m0(b), AED.m2(h), AED.m2(h * 1.25), AED.m2(h * 1.5)]); }).join(''))}<p class="note">8-hour day; hourly wage = basic salary ÷ 30 ÷ 8.</p></section>
<section><h2>Overtime rules (Article 19)</h2><p>Normal working hours are 8 a day or 48 a week. Overtime can’t exceed 2 hours a day or 144 hours in 3 weeks. Shift workers don’t get the night rate. Instead of paying 150% for rest-day work, the employer can give you another day off. Senior managers and supervisors may be excluded.</p></section>
${aeMore(XP.aeOvertime)}`,
    faq: [{ q: 'How is overtime calculated in the UAE?', a: 'Basic hourly wage = basic monthly salary ÷ 30 ÷ normal daily hours. Each overtime hour is paid at 125% of it, or 150% between 10 pm and 4 am and on your rest day.' }],
    crumbs: [AE_CRUMB, ['Overtime calculator', null]],
  };
}

function aeLeavePage() {
  return {
    path: XP.aeLeave,
    title: 'Leave Salary Calculator UAE – Annual Leave Pay & Encashment',
    h1: 'Leave salary calculator (UAE)',
    description: 'Calculate your UAE annual leave salary (basic plus housing allowance for the days off) and the payout for unused leave at the end of service (basic salary).',
    lead: 'Enter your basic salary, housing allowance and leave days to see your leave salary and the value of any unused days.',
    calc: form('ae-leave', [
      num('basic', 'Basic monthly salary', 8000, { prefix: 'AED', step: '250' }),
      num('housing', 'Housing allowance per month', 3000, { prefix: 'AED', step: '250' }),
      num('days', 'Leave days taken', 30, { step: '1' }),
      num('serviceMonths', 'Months of service', 12, { step: '1' }),
      num('unused', 'Unused leave days paid at the end of service', 0, { step: '1' }),
    ], [
      headline('Leave salary', 'leavePay', 'Per day <span data-out="perDay"></span>'),
      breakdown([['Yearly leave entitlement (days)', 'entitlement'], ['Payout for unused days (basic salary)', 'encash', 'net']]),
    ].join('\n')),
    body: `<section><h2>Annual leave entitlement (Article 29)</h2><ul><li><b>30 calendar days</b> a year after one year of service.</li><li><b>2 days a month</b> after 6 months and before a year.</li><li>Leave salary is the basic wage plus housing allowance, paid before you go on leave.</li><li>Unused leave at the end of service is paid on the basic wage. You can carry over up to half of your leave with the employer’s agreement.</li></ul></section>
${aeMore(XP.aeLeave)}`,
    faq: [{ q: 'How do I calculate leave salary in the UAE?', a: '(Basic salary + housing allowance) ÷ 30 × leave days. With AED 8,000 basic and AED 3,000 housing, 30 days of leave pays AED 11,000.' }],
    crumbs: [AE_CRUMB, ['Leave salary calculator', null]],
  };
}

function aeZakatPage() {
  const nisab = AE.nisabGrams * AE.goldPrice;
  return {
    path: XP.aeZakat,
    title: 'Zakat Calculator 2026 – Nisab & Zakat on Savings, Gold and Investments',
    h1: 'Zakat calculator',
    description: 'Work out your zakat: 2.5% of your net zakatable wealth (cash, gold, investments and business stock, minus debts due) when it is above the nisab of 85 grams of gold.',
    lead: 'Enter your savings, gold, investments and debts, and today’s gold price, to see whether you are above the nisab and how much zakat is due.',
    calc: form('ae-zakat', [
      num('cash', 'Cash and bank savings', 50000, { prefix: 'AED', step: '1000' }),
      num('gold', 'Value of gold and silver', 0, { prefix: 'AED', step: '1000' }),
      num('investments', 'Shares, funds and crypto (market value)', 0, { prefix: 'AED', step: '1000' }),
      num('receivables', 'Money owed to you (that you expect back)', 0, { prefix: 'AED', step: '1000' }),
      num('business', 'Business stock and cash', 0, { prefix: 'AED', step: '1000' }),
      num('debts', 'Debts due now (bills, instalments due)', 0, { prefix: 'AED', step: '1000' }),
      num('goldPrice', 'Gold price per gram (24k)', AE.goldPrice, { prefix: 'AED', step: '1', help: 'Use today’s price from your bank or a gold souk rate.' }),
    ], [
      headline('Zakat due', 'due', 'Nisab (85 g of gold): <span data-out="nisab"></span>'),
      breakdown([['Total zakatable wealth', 'wealth'], ['Net wealth after debts', 'netWealth', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Zakat on common amounts</h2>${table(['Net zakatable wealth', 'Zakat (2.5%)'], [25000, 50000, 100000, 250000, 500000, 1000000].map((w) => tr([AED.m0(w), w >= nisab ? AED.m0(w * 0.025) : 'Below nisab'])).join(''))}<p class="note">Nisab assumed at ${AED.m0(nisab)} (85 g × AED ${AE.goldPrice}); enter today’s gold price in the calculator.</p></section>
<section><h2>What counts</h2><p>Zakat is due once a lunar year has passed on wealth above the nisab. Count cash, savings, gold and silver (scholars differ on jewellery you wear), shares and funds held for trading, business stock and money owed to you. Your home, car, personal belongings and the tools of your work are not counted. Some scholars use the lower silver nisab (595 g); ask your local scholar or the Awqaf authority.</p></section>
${aeMore(XP.aeZakat)}`,
    faq: [{ q: 'How much is zakat?', a: '2.5% (one fortieth) of your net zakatable wealth, if it has stayed above the nisab for a full lunar year.' }],
    crumbs: [AE_CRUMB, ['Zakat calculator', null]],
  };
}

// ======================= build =======================

export function buildPhAePages() {
  const tag = (region) => (pg) => ({ ...pg, region, group: region });
  return {
    ph: [phPayHub(), phSalaryHub(), ...PH_MONTHLY.map(phSalaryPage), phTaxPage(), phEightPage(), ph13Page(), phSssPage(), phHealthPage(), phPagibigPage(), phOvertimePage(), phSeparationPage(), phRetirementPage(), phVatPage(), ...phLoans(),
      compoundLocal({ path: XP.phCompound, fmt: PHP.m0, sym: '₱', calc: 'compound-php', principal: 50000, monthly: 2000, rate: 6, country: 'Philippines', crumbs: [PH_CRUMB, ['Compound interest', null]], links: PH_LINKS,
        extra: '<section><h2>Where Filipinos earn compound interest</h2><p>Digital banks pay 3% to 6% a year on savings, Pag-IBIG MP2 pays tax-free dividends (around 7% in recent years) over 5 years, and time deposits pay less but are PDIC-insured up to ₱1 million. Bank interest is subject to a 20% final withholding tax.</p></section>' })].map(tag('ph')),
    ae: [aeGratuityPage(), aeSalaryPage(), aeVatPage(), aeMortgagePage(), aeDldPage(), aeCarPage(), aePersonalPage(), aeCtPage(), aeOvertimePage(), aeLeavePage(), aeZakatPage(),
      compoundLocal({ path: XP.aeCompound, fmt: AED.m0, sym: 'AED', calc: 'compound-aed', principal: 50000, monthly: 2000, rate: 5, country: 'UAE', crumbs: [AE_CRUMB, ['Compound interest', null]], links: AE_LINKS,
        extra: '<section><h2>Saving in the UAE</h2><p>There is no tax on interest, dividends or capital gains for individuals in the UAE, so your savings compound in full. Fixed deposits and savings accounts follow the Central Bank base rate, which tracks the US Federal Reserve because the dirham is pegged to the dollar.</p></section>' })].map(tag('ae')),
  };
}

export function phAeMethodology() {
  return `<section id="philippines"><h2>Philippines</h2><ul>
<li><b>Sources:</b> BIR graduated income tax rates from 2023 (TRAIN law, RA 10963); SSS contribution schedule from January 2025; PhilHealth 5% premium; Pag-IBIG (HDMF) Circular on the ₱10,000 maximum fund salary; Labor Code and DOLE handbook for overtime, holiday, separation and retirement pay (RA 7641); NCR minimum wage under ${PH.minWageOrder}; Pag-IBIG housing loan rates from June 2026.</li>
<li><b>Take-home pay:</b> employee SSS (5% of the monthly salary credit, rounded to the nearest ₱500 between ₱5,000 and ₱35,000), PhilHealth (2.5% of basic salary between ₱10,000 and ₱100,000) and Pag-IBIG (2% of up to ₱10,000) are deducted, then the annual withholding tax is worked out on the rest. The 13th month pay and other bonuses are tax-free up to ₱90,000; the tax on any excess is shown with the bonus.</li>
<li><b>Self-employed:</b> 8% of gross receipts above ₱250,000 (no deduction for mixed-income earners) compared with graduated rates on 60% of receipts (OSD) or receipts minus expenses, plus 3% percentage tax.</li>
<li><b>Car loans:</b> add-on (flat) rate on the original loan; the true annual rate is the monthly rate that makes the payments equal the loan.</li></ul></section>
<section id="uae"><h2>United Arab Emirates</h2><ul>
<li><b>Sources:</b> Federal Decree-Law 33 of 2021 on the regulation of labour relations and its executive regulations; Federal Tax Authority (VAT, corporate tax and Ministerial Decision on small business relief, extended to ${AE.ct.sbrUntil}); Central Bank of the UAE mortgage and personal loan regulations; Dubai Land Department and Abu Dhabi Department of Municipalities and Transport fee schedules.</li>
<li><b>Gratuity:</b> daily wage = last basic monthly salary ÷ 30; 21 days per year for the first five years and 30 days per year after, pro rata for part years after the first full year, capped at 24 months of basic salary. Free zones with their own employment law (DIFC, ADGM) and approved savings schemes are not modelled.</li>
<li><b>Overtime and leave:</b> hourly wage = basic ÷ 30 ÷ daily hours; leave salary uses basic plus housing, unused leave uses basic only.</li>
<li><b>Mortgage costs:</b> Dubai: 4% transfer fee, AED 580 title deed fee, trustee fee AED 4,000 + VAT (AED 2,000 + VAT under AED 500,000), mortgage registration 0.25% + AED 290; bank fee 1% + VAT and valuation AED 3,000 + VAT are typical figures and vary by bank.</li>
<li><b>Zakat:</b> 2.5% of net zakatable wealth above a nisab of 85 g of gold at the price you enter.</li></ul></section>`;
}
