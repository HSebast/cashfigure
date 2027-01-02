// Gap-filling pages for Canada, the UK, Australia and the U.S.: income tax calculators, FHSA, RESP, EI, UK inheritance
// tax, holiday pay, pro rata salary, maternity pay, Australian salary sacrifice, novated lease and U.S. estate tax.
// Each page targets the "<topic> calculator" phrase people type. Math in src/gaps.js, figures noted next to each constant.
import { select, num } from '../forms.js';
import { money, table, tr, form, headline, breakdown, schedule, warn, check, links } from './intl.js';
import {
  caIncomeTaxSummary, fhsa, FHSA, resp, RESP, eiBenefit, eiWeeks, EI, ukIncomeTaxSummary, ukInheritanceTax, UK_IHT, ukHolidayPay, UK_HOLIDAY,
  proRataSalary, maternityPay, UK_SMP, auIncomeTaxSummary, salarySacrifice, AU_SACRIFICE, novatedLease, NOVATED, usEstateTax, US_ESTATE,
} from '../gaps.js';
import { defaultYear } from '../engine.js';
import { PROVINCE_LIST, CA_FEDERAL } from '../data/canada.js';
import { UK_TAX } from '../data/uk.js';
import { AU_TAX } from '../data/australia.js';
import { AU_SUPER } from '../intl.js';
import { CA_BASE } from './canada.js';
import { CA_MORTGAGE_BASE } from './canada-mortgage.js';
import { AU_PAY, AU_SALARY, AU_MORTGAGE_BASE } from './australia.js';
import { UK_PAY, UK_SALARY, UK_MORTGAGE_BASE } from './uk.js';

export const GP = {
  caTax: '/ca/income-tax-calculator/', caFhsa: '/ca/fhsa-calculator/', caResp: '/ca/resp-calculator/', caEi: '/ca/ei-calculator/',
  ukTax: '/uk/income-tax-calculator/', ukIht: '/uk/inheritance-tax-calculator/', ukHoliday: '/uk/holiday-pay-calculator/', ukProRata: '/uk/pro-rata-salary-calculator/', ukMaternity: '/uk/maternity-pay-calculator/',
  auTax: '/au/income-tax-calculator/', auSacrifice: '/au/salary-sacrifice-calculator/', auNovated: '/au/novated-lease-calculator/',
  usEstate: '/estate-tax-calculator/',
};
export const GAP_LINKS = {
  ca: [['Income tax calculator', GP.caTax], ['FHSA calculator', GP.caFhsa], ['RESP calculator', GP.caResp], ['EI calculator', GP.caEi]],
  uk: [['Income tax calculator', GP.ukTax], ['Inheritance tax calculator', GP.ukIht], ['Holiday pay calculator', GP.ukHoliday], ['Pro rata salary calculator', GP.ukProRata], ['Maternity pay calculator', GP.ukMaternity]],
  au: [['Income tax calculator', GP.auTax], ['Salary sacrifice calculator', GP.auSacrifice], ['Novated lease calculator', GP.auNovated]],
  us: [['Estate tax calculator', GP.usEstate]],
};

const CAD = money('$', 'en-CA'), AUD = money('$', 'en-AU'), GBP = money('£', 'en-GB'), USD = money('$', 'en-US');
const pct1 = (n) => n.toFixed(1) + '%';
const CA_RELATED = [['Canada paycheck calculator', CA_BASE], ['Mortgage calculator', CA_MORTGAGE_BASE], ['RRSP calculator', '/ca/rrsp-calculator/'], ['TFSA calculator', '/ca/tfsa-calculator/'], ['Capital gains tax calculator', '/ca/capital-gains-tax-calculator/'], ['Compound interest calculator', '/ca/compound-interest-calculator/'], ...GAP_LINKS.ca];
const UK_RELATED = [['Take-home pay calculator', UK_PAY], ['Salary after tax', UK_SALARY], ['Redundancy pay calculator', '/uk/redundancy-pay-calculator/'], ['Pension calculator', '/uk/pension-calculator/'], ['Stamp Duty calculator', '/uk/stamp-duty-calculator/'], ['Mortgage calculator', UK_MORTGAGE_BASE], ['Capital Gains Tax calculator', '/uk/capital-gains-tax-calculator/'], ...GAP_LINKS.uk];
const AU_RELATED = [['Pay calculator', AU_PAY], ['Salary after tax', AU_SALARY], ['Super calculator', '/au/super-calculator/'], ['Car loan calculator', '/au/car-loan-calculator/'], ['Mortgage calculator', AU_MORTGAGE_BASE], ['Capital gains tax calculator', '/au/capital-gains-tax-calculator/'], ...GAP_LINKS.au];
const PROV = Object.fromEntries(PROVINCE_LIST.map((p) => [p.slug, p.name]));
const est = '<p class="note">Estimates only, not tax or legal advice. Figures are checked against the official source named on this page; check it before you act.</p>';

// ======================= Canada =======================

const caTaxForm = () => form('ca-income-tax', [
  select('province', 'Province or territory', PROV, 'ontario'),
  num('income', 'Employment income per year', 75000, { prefix: '$', step: '1000' }),
  num('rrspDeduction', 'RRSP / FHSA deduction', 0, { prefix: '$', step: '500', help: 'Reduces your taxable income.' }),
], [
  headline('Income tax you owe', 'tax', '<span data-out="avg"></span> of your income · marginal rate <span data-out="marginal"></span>'),
  breakdown([['Federal income tax', 'federal'], ['Provincial or territorial tax', 'provincial'], ['CPP/QPP, EI and QPIP (not income tax)', 'payroll'], ['Take-home pay per year', 'net', 'net'], ['Take-home pay per month', 'monthly']]),
].join('\n'));

function caTaxPage() {
  const y = 2027, f = CA_FEDERAL[y];
  const ex = caIncomeTaxSummary({ income: 75000 });
  const bandRows = f.brackets.map(([hi, rate], i) => tr([rate * 100 + '%', i === 0 ? CAD.m0(0) : CAD.m0(f.brackets[i - 1][0] + 1), hi === Infinity ? 'and over' : CAD.m0(hi)])).join('');
  const incomeRows = [40000, 60000, 80000, 100000, 150000, 200000].map((inc) => { const r = caIncomeTaxSummary({ income: inc }); return tr([CAD.m0(inc), CAD.m0(r.tax), pct1(r.avgPct), pct1(r.marginalPct)]); }).join('');
  const provRows = ['alberta', 'british-columbia', 'ontario', 'quebec', 'nova-scotia'].filter((s) => PROV[s]).map((s) => { const r = caIncomeTaxSummary({ province: s, income: 90000 }); return tr([PROV[s], CAD.m0(r.tax), pct1(r.avgPct), pct1(r.marginalPct)]); }).join('');
  return {
    path: GP.caTax, title: `Canada Income Tax Calculator ${y} – Federal + Provincial`, h1: 'Canada income tax calculator',
    description: `Free Canada income tax calculator for ${y}. Federal and provincial tax for every province, average and marginal rates. On $75,000 in Ontario you pay about ${CAD.m0(ex.tax)} in income tax.`,
    lead: 'See how much federal and provincial income tax you pay on your income, and your marginal tax rate, using the latest CRA tax brackets.',
    calc: caTaxForm(),
    body: `<section><h2>Federal tax brackets ${y}</h2>${table(['Tax rate', 'Taxable income from', 'To'], bandRows)}
<p class="note">Source: ${f.source}. Each province adds its own brackets on top of these. The basic personal amount and the Canada employment amount are subtracted as credits.</p></section>
<section><h2>Income tax by income, Ontario</h2>${table(['Employment income', 'Income tax', 'Average rate', 'Marginal rate'], incomeRows)}
<p class="note">Federal tax plus Ontario tax and the Ontario Health Premium, after CPP and EI credits. CPP and EI are extra and are not income tax.</p></section>
<section><h2>Income tax on $90,000 by province</h2>${table(['Province', 'Income tax', 'Average rate', 'Marginal rate'], provRows)}</section>
<section><h2>How Canadian income tax works</h2><ol class="steps"><li>Your taxable income is your income minus deductions such as RRSP and FHSA contributions.</li><li>The federal brackets tax each slice at a higher rate; your province taxes the same income with its own brackets.</li><li>Non-refundable credits (the basic personal amount, CPP and EI contributions, and others) reduce the tax.</li><li>Your <b>marginal rate</b> is the combined rate on your next dollar. It is what an RRSP or FHSA deduction saves you.</li></ol>
<p>For take-home pay after CPP, EI and deductions per paycheque, use the <a href="${CA_BASE}">Canada paycheck calculator</a>.</p></section>
${links('More Canadian calculators', CA_RELATED, GP.caTax)}`,
    faq: [
      { q: 'How much income tax will I pay in Canada?', a: `It depends on your province. On $75,000 of employment income in Ontario, federal and provincial income tax come to about ${CAD.m0(ex.tax)}, an average rate of ${pct1(ex.avgPct)}.` },
      { q: 'What is the difference between marginal and average tax rate?', a: 'The average rate is your total tax divided by your income. The marginal rate is the tax on your next dollar, and it is higher because the brackets rise.' },
      { q: 'Does this include CPP and EI?', a: 'They are shown separately because they are payroll contributions, not income tax. They also give you a small tax credit, which is included.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Income tax calculator', null]],
  };
}

const caFhsaForm = () => form('ca-fhsa', [
  select('province', 'Province or territory', PROV, 'ontario'),
  num('income', 'Your income per year', 75000, { prefix: '$', step: '1000' }),
  num('yearly', 'Contribution per year', 8000, { prefix: '$', step: '500', help: 'Annual limit $8,000, $40,000 for life.' }),
  num('years', 'Years of contributions', 5, { step: '1' }),
  num('returnPct', 'Expected yearly return', 5, { suffix: '%', step: '0.1' }),
  num('balance', 'Current FHSA balance', 0, { prefix: '$', step: '500' }),
], [
  headline('FHSA balance for your first home', 'balance', 'After <span data-out="years"></span> years · tax-free withdrawal for a qualifying home'),
  breakdown([['You contribute', 'contributed'], ['Tax-free growth', 'growth'], ['Tax refund each year (marginal rate <span data-out="marginal"></span>)', 'refund'], ['Total tax refunds', 'totalRefund', 'net']]),
  schedule(['Year', 'Balance', 'Total contributed']),
  warn,
].join('\n'));

function caFhsaPage() {
  const ex = fhsa({ income: 75000, yearly: 8000, years: 5, returnPct: 5 });
  return {
    path: GP.caFhsa, title: 'FHSA Calculator Canada 2027 – First Home Savings Account', h1: 'FHSA calculator',
    description: `Free FHSA calculator for Canada. Contribute $8,000 a year up to $40,000, get a tax refund like an RRSP and withdraw tax-free for your first home. $8,000 a year for 5 years at 5% grows to about ${CAD.m0(ex.balance)}.`,
    lead: 'See how fast a First Home Savings Account grows, how much tax you get back, and when you reach the $40,000 limit.',
    calc: caFhsaForm(),
    body: `<section><h2>FHSA rules</h2><ul><li><b>$${FHSA.annual.toLocaleString()} a year</b> and <b>$${FHSA.lifetime.toLocaleString()} for life</b> in contributions.</li><li>Unused room carries forward, up to ${CAD.m0(FHSA.carryMax)}, so you can contribute up to ${CAD.m0(FHSA.annual + FHSA.carryMax)} in a year after the first year.</li><li>Contributions are <b>tax-deductible</b> (like an RRSP) and qualifying withdrawals to buy a first home are <b>tax-free</b> (like a TFSA).</li><li>The account can stay open for 15 years, or until the end of the year you turn 71. You must be a first-time buyer, a Canadian resident and at least 18.</li><li>You can move the money into your RRSP or RRIF without using RRSP room if you do not buy a home.</li></ul></section>
<section><h2>Example: $8,000 a year</h2>${table(['Years', 'Total contributed', 'Balance at 5%'], [1, 2, 3, 4, 5].map((y) => { const r = fhsa({ yearly: 8000, years: y, returnPct: 5 }); return tr([y, CAD.m0(r.contributed), CAD.m0(r.balance)]); }).join(''))}
<p class="note">With an income of $75,000 in Ontario, each $8,000 contribution saves about ${CAD.m0(ex.refund)} in tax. Source: CRA, First Home Savings Account.</p></section>
<section><h2>FHSA, RRSP or TFSA?</h2><p>The FHSA beats both for a first home because you get the deduction going in and tax-free growth and withdrawal coming out. Use it first, then your <a href="/ca/rrsp-calculator/">RRSP</a> (Home Buyers' Plan) and <a href="/ca/tfsa-calculator/">TFSA</a>.</p></section>
${links('More Canadian calculators', CA_RELATED, GP.caFhsa)}`,
    faq: [
      { q: 'What is the FHSA contribution limit?', a: `${CAD.m0(FHSA.annual)} a year and ${CAD.m0(FHSA.lifetime)} over your lifetime. Unused room carries forward up to ${CAD.m0(FHSA.carryMax)}.` },
      { q: 'Is an FHSA withdrawal taxable?', a: 'Not if you use it to buy a qualifying first home. Other withdrawals are taxable.' },
      { q: 'What if I never buy a home?', a: 'You can transfer the balance to your RRSP or RRIF without using your RRSP room.' },
    ],
    crumbs: [['Canada', CA_BASE], ['FHSA calculator', null]],
  };
}

const caRespForm = () => form('ca-resp', [
  num('age', 'Child’s age today', 0, { step: '1' }),
  num('yearly', 'Contribution per year', 2500, { prefix: '$', step: '100', help: '$2,500 a year earns the full $500 grant.' }),
  num('balance', 'Current RESP balance', 0, { prefix: '$', step: '500' }),
  num('grantsSoFar', 'Government grants received so far', 0, { prefix: '$', step: '100' }),
  num('contributedSoFar', 'Total contributed so far', 0, { prefix: '$', step: '500' }),
  num('returnPct', 'Expected yearly return', 5, { suffix: '%', step: '0.1' }),
], [
  headline('RESP value when your child turns 18', 'balance', 'Includes <span data-out="grants"></span> in government grants'),
  breakdown([['You contribute', 'contributed'], ['Canada Education Savings Grant (20%)', 'grants'], ['Investment growth', 'growth', 'net']]),
  schedule(['Child’s age', 'Contribution', 'Grant', 'Balance']),
  warn,
].join('\n'));

function caRespPage() {
  const ex = resp({ age: 0, yearly: 2500, returnPct: 5 });
  const rows = [0, 3, 6, 9, 12].map((a) => { const r = resp({ age: a, yearly: 2500, returnPct: 5 }); return tr([a, CAD.m0(r.contributed), CAD.m0(r.grants), CAD.m0(r.balance)]); }).join('');
  return {
    path: GP.caResp, title: 'RESP Calculator Canada – Education Savings Grant (CESG)', h1: 'RESP calculator',
    description: `Free RESP calculator for Canada. See the 20% government grant (CESG), investment growth and the balance when your child starts school. $2,500 a year from birth at 5% grows to about ${CAD.m0(ex.balance)}.`,
    lead: 'Plan your Registered Education Savings Plan: contributions, the Canada Education Savings Grant and growth until your child is 18.',
    calc: caRespForm(),
    body: `<section><h2>RESP grant rules</h2><ul><li>The Canada Education Savings Grant (CESG) adds <b>20%</b> of the first <b>${CAD.m0(RESP.base)}</b> you contribute each year: <b>${CAD.m0(RESP.perYear)}</b> a year.</li><li>Unused grant room carries forward, so you can catch up and get up to <b>${CAD.m0(RESP.maxGrantYear)}</b> in one year (on ${CAD.m0(RESP.maxGrantYear / RESP.rate)} of contributions).</li><li>Lifetime limits per child: <b>${CAD.m0(RESP.grantLife)}</b> in grants and <b>${CAD.m0(RESP.lifetime)}</b> in contributions.</li><li>Grants are paid until the end of the year the child turns 17. At 16 and 17 you need earlier contributions ($2,000 before age 15, or $100 a year for 4 years).</li><li>Lower-income families can get extra grant (Additional CESG) and the Canada Learning Bond; this calculator does not include them.</li></ul></section>
<section><h2>Example: $2,500 a year at 5%</h2>${table(['Child’s age when you start', 'You contribute', 'Grants', 'Balance at 18'], rows)}
<p class="note">Starting at birth gets the full ${CAD.m0(RESP.grantLife)} of grants. Source: Canada.ca, Canada Education Savings Grant.</p></section>
<section><h2>Tax on the money</h2><p>Your contributions come back tax-free. The grants and growth are taxed in the student's hands as Educational Assistance Payments, usually at little or no tax because students have low income.</p></section>
${links('More Canadian calculators', CA_RELATED, GP.caResp)}`,
    faq: [
      { q: 'How much is the RESP grant?', a: `20% of the first ${CAD.m0(RESP.base)} you contribute each year, so ${CAD.m0(RESP.perYear)}, up to ${CAD.m0(RESP.grantLife)} for life per child.` },
      { q: 'How much should I put in an RESP each year?', a: `${CAD.m0(RESP.base)} a year earns the full grant. If you missed years you can put in up to ${CAD.m0(RESP.maxGrantYear / RESP.rate)} to catch up.` },
      { q: 'What if my child does not go to school?', a: 'You can keep the plan open, transfer the growth to your RRSP within limits, or return the grants.' },
    ],
    crumbs: [['Canada', CA_BASE], ['RESP calculator', null]],
  };
}

const caEiForm = () => form('ca-ei', [
  num('weeklyEarnings', 'Average weekly earnings before tax', 1200, { prefix: '$', step: '50', help: 'Your insurable earnings in your best weeks. Salary ÷ 52.' }),
  num('hours', 'Insured hours in the last 52 weeks', 1820, { step: '10', help: '35 hours a week for a year is 1,820.' }),
  num('ratePct', 'Regional unemployment rate', 7, { suffix: '%', step: '0.1', help: 'Set by Service Canada for your region. 6% to 16%.' }),
], [
  headline('Weekly EI benefit', 'weekly', '<span data-out="weeks"></span> weeks · <span data-out="total"></span> in total'),
  breakdown([['Replaces about', 'replace'], ['Per month (before tax)', 'monthly'], ['Total over the claim', 'total', 'net']]),
  warn,
].join('\n'));

function caEiPage() {
  const ex = eiBenefit({ weeklyEarnings: 1200, hours: 1820, ratePct: 7 });
  const rows = [6, 8, 10, 12, 14, 16].map((rate) => tr([`${rate}%`, ...[700, 1100, 1500, 1820].map((h) => { const w = eiWeeks(h, rate); return w ? `${w} weeks` : 'Not eligible'; })])).join('');
  const payRows = [500, 700, 900, 1100, 1300, 1500].map((w) => { const e = eiBenefit({ weeklyEarnings: w, hours: 1820, ratePct: 7 }); return tr([CAD.m0(w), CAD.m0(w * 52), `<b>${CAD.m0(e.weekly)}</b>`, CAD.m0(e.weekly * 2), e.capped ? 'Yes' : 'No']); }).join('');
  return {
    path: GP.caEi, title: 'EI Calculator Canada 2027 – Free Weekly Benefit Estimate', h1: 'EI calculator',
    description: `Free EI calculator for Canada: 55% of your earnings, up to ${CAD.m2(EI.maxWeekly)} a week for 14 to 45 weeks. Earning $1,200 a week gives about ${CAD.m0(ex.weekly)} a week.`,
    lead: 'Estimate your weekly Employment Insurance benefit and how many weeks you can collect, based on your earnings, insured hours and regional unemployment rate.',
    calc: caEiForm(),
    body: `<section><h2>How EI regular benefits are worked out</h2><ol class="steps"><li>The benefit is <b>${Math.round(EI.rate * 100)}%</b> of your average insurable weekly earnings, taken from your best 14 to 22 weeks depending on your region.</li><li>Insurable earnings are capped at <b>${CAD.m0(EI.maxInsurable)}</b> a year in 2027, so the maximum benefit is <b>${CAD.m2(EI.maxWeekly)}</b> a week.</li><li>The number of weeks (14 to 45) depends on your insured hours and the unemployment rate in your region.</li><li>EI benefits are taxable income, and tax is withheld at source.</li></ol></section>
<section><h2>Weekly EI benefit by salary</h2>${table(['Weekly earnings', 'Per year', 'EI per week', 'EI every two weeks', 'At the maximum?'], payRows)}<p class="note">Before tax, 2027 maximum. Families with children and a net income of $25,921 or less a year may get a family supplement, up to 80% of insurable earnings.</p></section>
<section><h2>Which weeks count</h2><p>Service Canada averages your best weeks, not your last ones. In regions with unemployment of 6% or less it uses your best 22 weeks; at more than 13% it uses your best 14. Overtime and busy-season weeks therefore raise your benefit, and slow weeks may not count at all.</p></section>
<section><h2>Weeks of benefits by hours and region</h2>${table(['Regional unemployment rate', '700 hours', '1,100 hours', '1,500 hours', '1,820 hours'], rows)}
<p class="note">From the Service Canada table of weeks of regular benefits. You need at least 420 hours in the highest-unemployment regions and 700 hours in the lowest. Find your regional rate on the Service Canada website. A short unpaid waiting period usually applies.</p></section>
<section><h2>Who can claim</h2><p>You must have lost your job through no fault of your own (layoff, shortage of work, seasonal end), have enough insured hours, be ready and able to work, and apply within four weeks of your last day. Quitting or being fired for misconduct usually disqualifies you. Maximum insurable earnings for 2027 is from the CRA and ESDC; the 2027 maximum weekly benefit is calculated from it and not yet confirmed by Service Canada.</p></section>
${links('More Canadian calculators', CA_RELATED, GP.caEi)}`,
    faq: [
      { q: 'How much is EI per week in 2027?', a: `55% of your average insurable weekly earnings, up to about ${CAD.m2(EI.maxWeekly)} a week (maximum insurable earnings ${CAD.m0(EI.maxInsurable)}).` },
      { q: 'How long can I collect EI?', a: 'Between 14 and 45 weeks, depending on your insured hours and your region’s unemployment rate.' },
      { q: 'Is EI taxable?', a: 'Yes. EI benefits are taxable income and tax is withheld from each payment.' },
    ],
    crumbs: [['Canada', CA_BASE], ['EI calculator', null]],
  };
}

// ======================= United Kingdom =======================

const ukTaxForm = () => form('uk-income-tax', [
  num('income', 'Gross income per year', 45000, { prefix: '£', step: '1000' }),
  num('pension', 'Pension contributions (net pay)', 0, { prefix: '£', step: '500', help: 'Taken before income tax.' }),
], [
  headline('Income tax you pay', 'tax', '<span data-out="avg"></span> of your income · marginal rate <span data-out="marginal"></span>'),
  breakdown([['Income tax', 'tax'], ['National Insurance (not income tax)', 'ni'], ['Take-home pay per year', 'net', 'net'], ['Take-home pay per month', 'monthly']]),
].join('\n'), check('scotland', 'I am a Scottish taxpayer'));

function ukTaxPage() {
  const t = UK_TAX['2026-27'];
  const ex = ukIncomeTaxSummary({ income: 45000 });
  const rukBands = [['Personal allowance', 0, t.personalAllowance, '0%'], ['Basic rate', t.personalAllowance + 1, t.personalAllowance + t.ruk[0][0], '20%'], ['Higher rate', t.personalAllowance + t.ruk[0][0] + 1, t.ruk[1][0], '40%'], ['Additional rate', t.ruk[1][0] + 1, null, '45%']];
  const bandRows = rukBands.map(([n, from, to, rate]) => tr([n, GBP.m0(from), to ? GBP.m0(to) : 'and over', rate])).join('');
  const incomeRows = [25000, 35000, 50000, 75000, 100000, 150000].map((inc) => { const r = ukIncomeTaxSummary({ income: inc }), s = ukIncomeTaxSummary({ income: inc, scotland: true }); return tr([GBP.m0(inc), GBP.m0(r.tax), pct1(r.avgPct), pct1(r.marginalPct), GBP.m0(s.tax)]); }).join('');
  return {
    path: GP.ukTax, title: 'UK Income Tax Calculator 2026/27 – England, Scotland, Wales', h1: 'UK income tax calculator',
    description: `Free UK income tax calculator for 2026/27. Income tax and National Insurance on your salary, with Scottish rates. On £45,000 you pay about ${GBP.m0(ex.tax)} income tax.`,
    lead: 'Work out the income tax you pay on your salary for the 2026/27 tax year (6 April 2026 to 5 April 2027), with your marginal rate and Scottish rates.',
    calc: ukTaxForm(),
    body: `<section><h2>Income tax bands 2026/27 (England, Wales and Northern Ireland)</h2>${table(['Band', 'From', 'To', 'Rate'], bandRows)}
<p class="note">The personal allowance is ${GBP.m0(t.personalAllowance)}. It falls by £1 for every £2 of income over ${GBP.m0(t.taperFrom)} and is zero at ${GBP.m0(t.taperFrom + 2 * t.personalAllowance)}, which creates an effective 60% rate between those figures. Source: HMRC, Income Tax rates and allowances 2026 to 2027.</p></section>
<section><h2>Income tax by salary</h2>${table(['Salary', 'Income tax (England)', 'Average rate', 'Marginal rate', 'Income tax (Scotland)'], incomeRows)}</section>
<section><h2>How UK income tax works</h2><ol class="steps"><li>You pay no tax on the first ${GBP.m0(t.personalAllowance)}.</li><li>The next ${GBP.m0(t.ruk[0][0])} is taxed at 20%, income up to ${GBP.m0(t.ruk[1][0])} at 40%, and the rest at 45%.</li><li>Scotland has six bands from 19% to 48%.</li><li>National Insurance is separate: 8% on pay between ${GBP.m0(t.ni.pt)} and ${GBP.m0(t.ni.uel)}, then 2%.</li></ol><p>For monthly take-home pay with student loans and pensions use the <a href="${UK_PAY}">UK take-home pay calculator</a>.</p></section>
${links('More UK calculators', UK_RELATED, GP.ukTax)}`,
    faq: [
      { q: 'How much income tax will I pay on £45,000?', a: `About ${GBP.m0(ex.tax)} in England, Wales and Northern Ireland (${pct1(ex.avgPct)} of your income), plus ${GBP.m0(ex.ni)} National Insurance.` },
      { q: 'What is the personal allowance in 2026/27?', a: `${GBP.m0(t.personalAllowance)}, frozen. It is reduced for income over ${GBP.m0(t.taperFrom)}.` },
      { q: 'Are Scottish income tax rates different?', a: 'Yes. Scotland has its own six bands, so people earning more than about £30,000 pay more than in the rest of the UK.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Income tax calculator', null]],
  };
}

const ukIhtForm = () => form('uk-iht', [
  num('estate', 'Total value of the estate', 800000, { prefix: '£', step: '10000', help: 'Property, savings, investments and possessions, minus debts.' }),
  num('home', 'Home left to children or grandchildren', 400000, { prefix: '£', step: '10000', help: 'Qualifies for the residence nil-rate band.' }),
  num('spouse', 'Left to a spouse or civil partner', 0, { prefix: '£', step: '10000', help: 'Exempt from inheritance tax.' }),
  num('charity', 'Left to charity', 0, { prefix: '£', step: '1000' }),
  num('unusedNrbPct', 'Spouse’s unused nil-rate band', 0, { suffix: '%', step: '5', help: '100% if your late spouse left everything to you.' }),
  num('unusedRnrbPct', 'Spouse’s unused residence nil-rate band', 0, { suffix: '%', step: '5' }),
], [
  headline('Inheritance tax due', 'tax', '<span data-out="effective"></span> of the estate · rate <span data-out="rate"></span>'),
  breakdown([['Nil-rate band', 'nrb'], ['Residence nil-rate band used', 'rnrb'], ['Tax-free threshold', 'threshold'], ['Taxable amount', 'taxable'], ['Left for your beneficiaries', 'inherit', 'net']]),
  warn,
].join('\n'));

function ukIhtPage() {
  const ex = ukInheritanceTax({ estate: 800000, home: 400000 });
  const rows = [325000, 500000, 750000, 1000000, 1500000, 2500000].map((e) => { const a = ukInheritanceTax({ estate: e, home: Math.min(e * 0.6, 600000) }), b = ukInheritanceTax({ estate: e, home: Math.min(e * 0.6, 600000), unusedNrbPct: 100, unusedRnrbPct: 100 }); return tr([GBP.m0(e), GBP.m0(a.tax), GBP.m0(b.tax)]); }).join('');
  const taperRows = UK_IHT.taperRelief.map(([yrs, rel], i) => tr([i === 0 ? 'Less than 3 years' : `${UK_IHT.taperRelief[i - 1][0]} to ${yrs} years`, rel ? `${rel * 100}% reduction` : 'Full 40% rate'])).join('') + tr(['7 years or more', 'No tax (potentially exempt transfer)']);
  return {
    path: GP.ukIht, title: 'Inheritance Tax Calculator UK 2026/27 – IHT Nil-Rate Bands', h1: 'Inheritance tax calculator',
    description: `Free UK inheritance tax calculator for 2026/27. 40% above the £325,000 nil-rate band, with the £175,000 residence band, spouse transfers and the charity rate. An £800,000 estate with a £400,000 home pays about ${GBP.m0(ex.tax)}.`,
    lead: 'Estimate the inheritance tax on an estate, using the nil-rate band, the residence nil-rate band, a surviving spouse’s unused allowances and gifts to charity.',
    calc: ukIhtForm(),
    body: `<section><h2>How inheritance tax works</h2><ol class="steps"><li><b>Nil-rate band:</b> the first ${GBP.m0(UK_IHT.nrb)} of an estate is tax-free.</li><li><b>Residence nil-rate band:</b> up to ${GBP.m0(UK_IHT.rnrb)} more if you leave your home to children or grandchildren. It shrinks by £1 for every £2 the estate is over ${GBP.m0(UK_IHT.taper)}.</li><li>Anything left to a <b>spouse or civil partner</b> is exempt, and their unused allowances can be added to the survivor’s, so a couple can pass on up to ${GBP.m0(2 * (UK_IHT.nrb + UK_IHT.rnrb))}.</li><li>The rest is taxed at <b>40%</b>, or <b>36%</b> if at least 10% of the net estate goes to charity.</li></ol>
<p class="note">Both bands are frozen until April 2031. From 6 April 2027, unused pension pots are expected to count towards the estate. Agricultural and business property relief changes from April 2026 are not included here. Sources: HMRC and GOV.UK.</p></section>
<section><h2>Inheritance tax by estate size</h2>${table(['Estate', 'Single person, home to children', 'Widow(er) with both allowances unused'], rows)}<p class="note">Assumes 60% of the estate (up to £600,000) is the home left to children. Taxed at 40%.</p></section>
<section><h2>Gifts made in the last 7 years</h2>${table(['Years between gift and death', 'Tax on the gift'], taperRows)}<p>Each year you can also give away ${GBP.m0(3000)} (annual exemption) plus small gifts of £250 and regular gifts out of income, free of tax. Taper relief only reduces the tax when the gift was over the nil-rate band.</p></section>
${links('More UK calculators', UK_RELATED, GP.ukIht)}`,
    faq: [
      { q: 'What is the inheritance tax threshold in 2026/27?', a: `${GBP.m0(UK_IHT.nrb)} per person, plus ${GBP.m0(UK_IHT.rnrb)} if you leave your home to direct descendants. A couple can pass on up to ${GBP.m0(2 * (UK_IHT.nrb + UK_IHT.rnrb))} together.` },
      { q: 'What is the inheritance tax rate?', a: '40% on the value above the allowances. It falls to 36% if 10% or more of the net estate is left to charity.' },
      { q: 'Do I pay inheritance tax on money left to my spouse?', a: 'No. Transfers to a UK-domiciled spouse or civil partner are exempt, and their unused allowances pass to the survivor.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Inheritance tax calculator', null]],
  };
}

const ukHolidayForm = () => form('uk-holiday', [
  select('mode', 'Type of worker', { regular: 'Regular hours (full year)', 'part-year': 'Started or leaving part-way through the year', irregular: 'Irregular hours or zero-hours (12.07%)' }, 'regular'),
  num('daysPerWeek', 'Days worked per week', 5, { step: '0.5' }),
  num('hoursPerWeek', 'Hours worked per week', 37.5, { step: '0.5' }),
  num('rate', 'Hourly pay', 15, { prefix: '£', step: '0.5' }),
  num('hoursWorked', 'Hours worked in the period (irregular hours)', 1000, { step: '10' }),
  num('monthsWorked', 'Months worked in the leave year (part-year)', 6, { step: '1' }),
  num('daysTaken', 'Days already taken (part-year)', 0, { step: '0.5' }),
], [
  headline('Holiday pay', 'pay', '<span data-out="days"></span> days · <span data-out="hours"></span> hours'),
  breakdown([['Pay per holiday day', 'dayPay'], ['Statutory holiday entitlement', 'entitlement', 'net']]),
  warn,
].join('\n'));

function ukHolidayPage() {
  const rows = [1, 2, 3, 4, 5].map((d) => tr([d, `${Math.min(28, UK_HOLIDAY.weeks * d).toFixed(1)} days`, `${(UK_HOLIDAY.weeks * d).toFixed(1)}`])).join('');
  const ex = ukHolidayPay({ mode: 'irregular', hoursWorked: 1000, rate: 12 });
  return {
    path: GP.ukHoliday, title: 'Holiday Pay Calculator UK 2026/27 – Statutory Annual Leave', h1: 'Holiday pay calculator',
    description: `Free UK holiday pay calculator. Statutory leave is 5.6 weeks (28 days). Work out days, hours and pay for part-time, part-year and zero-hours workers using the 12.07% method.`,
    lead: 'Find your statutory holiday entitlement and holiday pay, whether you work set hours, part of the year or irregular hours.',
    calc: ukHolidayForm(),
    body: `<section><h2>Statutory holiday entitlement</h2><ul><li>Almost all workers get <b>5.6 weeks</b> of paid leave a year. Bank holidays can be part of it.</li><li>The most is <b>28 days</b>, so working more than 5 days a week does not give more.</li><li>Part-time workers get the same 5.6 weeks, pro rata.</li><li>If you start or leave part-way through the year, you get 1/12 of the entitlement for each month worked (rounded up to the nearest half day).</li><li>Irregular hours and part-year workers accrue <b>12.07%</b> of the hours they work as paid leave.</li></ul></section>
<section><h2>Entitlement by days worked per week</h2>${table(['Days a week', 'Holiday days a year', 'Weeks of holiday'], rows)}</section>
<section><h2>Example: irregular hours</h2><p>Someone paid £12 an hour who worked 1,000 hours builds up ${ex.hours.toFixed(1)} hours of paid leave, worth ${GBP.m2(ex.pay)}.</p><p class="note">Holiday pay is normally paid at your usual pay, including regular overtime and commission. Source: GOV.UK, Holiday entitlement. Check your contract: your employer may offer more than the legal minimum.</p></section>
${links('More UK calculators', UK_RELATED, GP.ukHoliday)}`,
    faq: [
      { q: 'How much holiday am I entitled to?', a: '5.6 weeks a year, which is 28 days if you work five days a week. Part-timers get the same number of weeks, so fewer days.' },
      { q: 'How is holiday pay worked out for zero-hours contracts?', a: 'You build up 12.07% of the hours you work as paid leave. Employers can pay it with your wages (rolled-up holiday pay) or when you take leave.' },
      { q: 'Do I get paid for unused holiday when I leave?', a: 'Yes. Your employer must pay for statutory leave you have built up but not taken.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Holiday pay calculator', null]],
  };
}

const ukProRataForm = () => form('uk-prorata', [
  num('fullSalary', 'Full-time salary', 40000, { prefix: '£', step: '1000' }),
  num('fullHours', 'Full-time hours per week', 37.5, { step: '0.5' }),
  num('hours', 'Your hours per week', 22.5, { step: '0.5' }),
  num('weeks', 'Weeks worked in the year', 52, { step: '1', help: 'Use 39 for term-time only (before holiday pay is spread).' }),
], [
  headline('Pro rata salary per year', 'salary', '<span data-out="monthly"></span> a month · <span data-out="factor"></span> of full-time'),
  breakdown([['Per week', 'weekly'], ['Full-time hourly rate', 'hourly'], ['Take-home pay per year', 'takeHome'], ['Take-home pay per month', 'takeHomeMonthly', 'net']]),
].join('\n'), check('scotland', 'I am a Scottish taxpayer'));

function ukProRataPage() {
  const rows = [[37.5, '5 days (full-time)'], [30, '4 days'], [22.5, '3 days'], [15, '2 days'], [7.5, '1 day']].map(([h, d]) => { const r = proRataSalary({ fullSalary: 40000, fullHours: 37.5, hours: h }); return tr([d, h, GBP.m0(r.salary), GBP.m0(r.monthly), GBP.m0(r.takeHome)]); }).join('');
  const ex = proRataSalary({});
  return {
    path: GP.ukProRata, title: 'Pro Rata Salary Calculator UK – Part-Time Pay', h1: 'Pro rata salary calculator',
    description: `Free pro rata salary calculator for the UK. Turn a full-time salary into part-time or term-time pay. A £40,000 job at 22.5 hours instead of 37.5 pays ${GBP.m0(ex.salary)} a year, ${GBP.m0(ex.takeHomeMonthly)} a month after tax.`,
    lead: 'Convert a full-time salary into the pay for part-time hours, fewer weeks or term-time work, and see what you take home.',
    calc: ukProRataForm(),
    body: `<section><h2>How pro rata salary works</h2><p>Pro rata means "in proportion". Your salary is the full-time salary multiplied by the share of full-time hours you work, and by the share of the year you work:</p><p><b>Pro rata salary = full-time salary × (your hours ÷ full-time hours) × (weeks worked ÷ 52)</b></p><p>Job adverts often show the full-time equivalent (FTE) salary, and the actual pay is lower for part-time roles.</p></section>
<section><h2>£40,000 full-time salary at different hours</h2>${table(['Pattern', 'Hours a week', 'Pro rata salary', 'Per month (before tax)', 'Take-home a year'], rows)}</section>
<section><h2>Pro rata holiday and bank holidays</h2><p>Part-time workers get the same 5.6 weeks of leave, so fewer days. Bank holidays are pro rata too: someone working Tuesday to Thursday gets the leave for those days only. Use the <a href="${GP.ukHoliday}">holiday pay calculator</a> to check your days.</p><p class="note">Take-home pay uses 2026/27 income tax and National Insurance with the standard tax code, and no pension or student loan.</p></section>
${links('More UK calculators', UK_RELATED, GP.ukProRata)}`,
    faq: [
      { q: 'How do I calculate pro rata salary?', a: 'Multiply the full-time salary by your hours divided by full-time hours. For 22.5 of 37.5 hours that is 60%.' },
      { q: 'What does FTE salary mean?', a: 'Full-time equivalent: the salary you would be paid working full-time. Your actual pay is the pro rata share of it.' },
      { q: 'How is term-time pay calculated?', a: 'Many term-time contracts spread the pay over 12 months. Enter the weeks you work (such as 39) and the calculator gives the annual pay before the holiday uplift.' },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Pro rata salary calculator', null]],
  };
}

const ukMaternityForm = () => form('uk-maternity', [
  num('weekly', 'Average weekly earnings before tax', 600, { prefix: '£', step: '10', help: 'Average of the 8 weeks up to the qualifying week. Salary ÷ 52.' }),
], [
  headline('Total maternity pay (39 weeks)', 'total', '<span data-out="avgWeek"></span> a week on average'),
  breakdown([['First 6 weeks (90% of earnings), a week', 'first'], ['Next 33 weeks, a week', 'later'], ['First 6 weeks in total', 'firstTotal'], ['Next 33 weeks in total', 'laterTotal'], ['You would earn in the same 39 weeks', 'normal'], ['Difference', 'gap', 'net']]),
  warn,
].join('\n'));

function ukMaternityPage() {
  const ex = maternityPay({ weekly: 600 });
  const rows = [250, 400, 600, 800, 1000, 1500].map((w) => { const r = maternityPay({ weekly: w }); return tr([GBP.m0(w) + ' (' + GBP.m0(w * 52) + ' a year)', GBP.m0(r.first), GBP.m2(r.later), GBP.m0(r.total)]); }).join('');
  return {
    path: GP.ukMaternity, title: 'Maternity Pay Calculator UK 2026/27 – SMP', h1: 'Maternity pay calculator',
    description: `Free statutory maternity pay (SMP) calculator for 2026/27. 90% of earnings for 6 weeks, then ${GBP.m2(UK_SMP.flat)} a week or 90% if lower, for 39 weeks. On £600 a week you get ${GBP.m0(ex.total)}.`,
    lead: `Work out your statutory maternity pay for the 39 weeks, using the rates from ${UK_SMP.since}.`,
    calc: ukMaternityForm(),
    body: `<section><h2>How statutory maternity pay works</h2><ol class="steps"><li><b>Weeks 1 to 6:</b> 90% of your average weekly earnings, with no cap.</li><li><b>Weeks 7 to 39:</b> the lower of <b>${GBP.m2(UK_SMP.flat)}</b> a week and 90% of your average weekly earnings.</li><li>The last 13 weeks of the 52 weeks of maternity leave are unpaid.</li><li>SMP is taxed and National Insurance is taken as normal pay.</li></ol></section>
<section><h2>Who qualifies</h2><ul><li>You have worked for your employer for at least <b>26 weeks</b> by the 15th week before the baby is due.</li><li>You earn at least <b>${GBP.m0(UK_SMP.lel)}</b> a week on average (the lower earnings limit).</li><li>You give notice 28 days before pay starts, with proof of the due date.</li><li>If you do not qualify, you may get <b>Maternity Allowance</b> at the same flat rate for 39 weeks.</li></ul></section>
<section><h2>Maternity pay by earnings</h2>${table(['Weekly earnings', 'Weeks 1 to 6, a week', 'Weeks 7 to 39, a week', 'Total SMP'], rows)}<p class="note">Rates from ${UK_SMP.since}. Source: GOV.UK, Statutory Maternity Pay, and the 2026/27 statutory rates. Your employer may pay more than the statutory minimum, so check your contract.</p></section>
${links('More UK calculators', UK_RELATED, GP.ukMaternity)}`,
    faq: [
      { q: 'How much is statutory maternity pay in 2026/27?', a: `90% of your average weekly earnings for 6 weeks, then ${GBP.m2(UK_SMP.flat)} a week (or 90% if lower) for 33 weeks.` },
      { q: 'How long is maternity pay paid for?', a: '39 weeks, even if you do not go back to work. Maternity leave can last 52 weeks.' },
      { q: 'What is the lower earnings limit for SMP?', a: `You must earn at least ${GBP.m0(UK_SMP.lel)} a week on average to qualify for statutory maternity pay.` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Maternity pay calculator', null]],
  };
}

// ======================= Australia =======================

const auTaxForm = () => form('au-income-tax', [
  num('income', 'Taxable income per year', 90000, { prefix: '$', step: '1000' }),
], [
  headline('Income tax and Medicare levy', 'total', '<span data-out="avg"></span> of your income · marginal rate <span data-out="marginal"></span>'),
  breakdown([['Income tax', 'tax'], ['Medicare levy (2%)', 'medicare'], ['Low income tax offset', 'lito'], ['Income after tax per year', 'net', 'net'], ['Income after tax per month', 'monthly']]),
].join('\n'));

function auTaxPage() {
  const t = AU_TAX['2026-27'];
  const ex = auIncomeTaxSummary({ income: 90000 });
  const bandRows = t.brackets.map(([hi, rate], i) => tr([(rate * 100).toFixed(0) + '%', i === 0 ? '$0' : AUD.m0(t.brackets[i - 1][0] + 1), hi === Infinity ? 'and over' : AUD.m0(hi)])).join('');
  const rows = [40000, 60000, 90000, 120000, 160000, 220000].map((inc) => { const r = auIncomeTaxSummary({ income: inc }); return tr([AUD.m0(inc), AUD.m0(r.total), pct1(r.avgPct), pct1(r.marginalPct), AUD.m0(r.net)]); }).join('');
  return {
    path: GP.auTax, title: 'Australia Income Tax Calculator 2026-27 – Resident Tax Rates', h1: 'Australia income tax calculator',
    description: `Free Australian income tax calculator for 2026-27 with the new 15% rate, Medicare levy and low income tax offset. On $90,000 you pay about ${AUD.m0(ex.total)}.`,
    lead: 'Work out the income tax and Medicare levy you pay on your taxable income for 2026-27 (1 July 2026 to 30 June 2027) as an Australian resident.',
    calc: auTaxForm(),
    body: `<section><h2>Resident tax rates 2026-27</h2>${table(['Tax rate', 'Taxable income from', 'To'], bandRows)}<p class="note">The first $18,200 is tax-free. The 16% rate falls to 15% from 1 July 2026. The 2% Medicare levy is added. Source: ${t.bracketSource}.</p></section>
<section><h2>Income tax by income</h2>${table(['Taxable income', 'Tax + Medicare', 'Average rate', 'Marginal rate', 'After tax'], rows)}<p class="note">Includes the Medicare levy and the low income tax offset. Does not include HELP repayments, the Medicare levy surcharge or super.</p></section>
<section><h2>How Australian income tax works</h2><ol class="steps"><li>Your taxable income is your income minus deductions such as work expenses and donations.</li><li>Each slice of income is taxed at the rate for its bracket.</li><li>Offsets such as the low income tax offset (up to $700) reduce the tax.</li><li>The Medicare levy adds 2%, reduced for low incomes.</li></ol><p>To include super and a study loan use the <a href="${AU_PAY}">Australian pay calculator</a>.</p></section>
${links('More Australian calculators', AU_RELATED, GP.auTax)}`,
    faq: [
      { q: 'How much tax will I pay on $90,000 in Australia?', a: `About ${AUD.m0(ex.total)} in 2026-27, including the Medicare levy, an average rate of ${pct1(ex.avgPct)}.` },
      { q: 'What is the tax-free threshold?', a: 'The first $18,200 of taxable income is tax-free for residents.' },
      { q: 'What are the tax rates for 2026-27?', a: '0% to $18,200, 15% to $45,000, 30% to $135,000, 37% to $190,000 and 45% above, plus the 2% Medicare levy.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Income tax calculator', null]],
  };
}

const auSacrificeForm = () => form('au-sacrifice', [
  num('salary', 'Salary before tax', 100000, { prefix: '$', step: '1000' }),
  num('sacrifice', 'Salary sacrifice per year', 10000, { prefix: '$', step: '500' }),
  num('carryForward', 'Unused cap from the last 5 years', 0, { prefix: '$', step: '1000', help: 'Only if your super balance was under $500,000 on 30 June.' }),
], [
  headline('Extra in your super after 15% tax', 'netSuper', 'Your pay falls only by <span data-out="takeHomeDrop"></span>'),
  breakdown([['Income tax saved', 'taxSaved'], ['Contributions tax (15%)', 'contribTax'], ['Employer super (12%)', 'sg'], ['Room left under the cap', 'room'], ['Net gain from sacrificing', 'benefit', 'net']]),
  warn,
].join('\n'));

function auSacrificePage() {
  const ex = salarySacrifice({ salary: 100000, sacrifice: 10000 });
  const rows = [50000, 80000, 100000, 150000, 200000].map((s) => { const r = salarySacrifice({ salary: s, sacrifice: 10000 }); return tr([AUD.m0(s), AUD.m0(r.takeHomeDrop), AUD.m0(r.netSuper), AUD.m0(r.benefit)]); }).join('');
  return {
    path: GP.auSacrifice, title: 'Salary Sacrifice Calculator Australia 2026-27 – Super', h1: 'Salary sacrifice calculator',
    description: `Free salary sacrifice calculator for Australia. See how much tax you save by putting pre-tax salary into super. Sacrificing $10,000 on a $100,000 salary costs you only about ${AUD.m0(ex.takeHomeDrop)} in take-home pay.`,
    lead: 'Find out how much tax you save, how much goes into your super and what it costs your take-home pay when you salary sacrifice.',
    calc: auSacrificeForm(),
    body: `<section><h2>How salary sacrifice into super works</h2><ol class="steps"><li>You ask your employer to pay part of your <b>pre-tax</b> salary into super instead of your bank account.</li><li>Your taxable income falls, so you pay less income tax and Medicare levy.</li><li>The contribution is taxed at <b>15%</b> in the fund (30% if your income plus super is over ${AUD.m0(AU_SACRIFICE.div293)}, Division 293).</li><li>Together with your employer's ${AU_SUPER.sg}% guarantee it must stay under the <b>concessional cap of ${AUD.m0(AU_SACRIFICE.cap)}</b>.</li></ol><p>Extra contributions over the cap are taxed at your marginal rate. If your super balance was under $500,000 you can carry forward unused cap from the last 5 years.</p></section>
<section><h2>Sacrificing $10,000: who gains most</h2>${table(['Salary', 'Your pay falls by', 'Added to super (after 15% tax)', 'Net gain'], rows)}<p class="note">Salary is 2026-27 with the 12% guarantee on top, and no carry-forward. The gain is the difference between the super added and what it costs you in take-home pay. Source: ATO, key superannuation rates and thresholds.</p></section>
<section><h2>Before you sacrifice</h2><ul><li>Super is locked away until you reach your preservation age (60).</li><li>Check that your employer calculates your guarantee on your pre-sacrifice salary.</li><li>Personal deductible contributions can give the same tax benefit.</li></ul></section>
${links('More Australian calculators', AU_RELATED, GP.auSacrifice)}`,
    faq: [
      { q: 'Is salary sacrifice worth it?', a: 'Usually, if your marginal rate is above 15%. Each dollar sacrificed saves tax at your marginal rate and is taxed at 15% in super.' },
      { q: 'What is the concessional contributions cap in 2026-27?', a: `${AUD.m0(AU_SACRIFICE.cap)}, which includes your employer's super guarantee and any salary sacrifice.` },
      { q: 'Does salary sacrifice reduce my take-home pay?', a: 'Yes, but by less than the amount sacrificed, because you pay less tax.' },
    ],
    crumbs: [['Australia', AU_PAY], ['Salary sacrifice calculator', null]],
  };
}

const auNovatedForm = () => form('au-novated', [
  num('salary', 'Salary before tax', 110000, { prefix: '$', step: '1000' }),
  num('price', 'Car price (including GST)', 45000, { prefix: '$', step: '1000' }),
  select('years', 'Lease term', { 1: '1 year', 2: '2 years', 3: '3 years', 4: '4 years', 5: '5 years' }, 3),
  num('ratePct', 'Finance rate', 8, { suffix: '%', step: '0.1' }),
  num('running', 'Running costs per year', 6000, { prefix: '$', step: '500', help: 'Fuel or charging, insurance, rego, tyres, servicing.' }),
  select('type', 'Type of car', { petrol: 'Petrol, diesel or hybrid', ev: 'Electric (battery or fuel cell)' }, 'petrol'),
  select('start', 'Lease starts', { before: 'Before 1 April 2027', after: 'From 1 April 2027' }, 'before'),
], [
  headline('Tax saved per year', 'taxSaved', 'Over the lease <span data-out="totalSaved"></span> · pre-tax deduction <span data-out="preTax"></span>'),
  breakdown([['Lease payment per month', 'payment'], ['Lease plus running costs per year', 'annual'], ['After-tax contribution (ECM)', 'ecm'], ['Your real cost per year', 'netCost'], ['Your real cost per fortnight', 'perFortnight', 'net'], ['Residual (balloon) at the end', 'residual']]),
  warn,
].join('\n'));

function auNovatedPage() {
  const ex = novatedLease({}), exEv = novatedLease({ price: 60000, type: 'ev' });
  const rows = [30000, 45000, 60000, 80000].map((p) => { const a = novatedLease({ price: p }), b = novatedLease({ price: p, type: 'ev' }); return tr([AUD.m0(p), AUD.m0(a.taxSaved), AUD.m0(b.taxSaved)]); }).join('');
  const resRows = Object.entries(NOVATED.residual).map(([y, r]) => tr([`${y} ${y === '1' ? 'year' : 'years'}`, (r * 100).toFixed(2) + '%'])).join('');
  return {
    path: GP.auNovated, title: 'Novated Lease Calculator Australia 2026-27 – Tax Savings', h1: 'Novated lease calculator',
    description: `Free novated lease calculator for Australia. Estimate the tax you save by leasing a car from your pre-tax salary, with FBT and the electric car rules. A $45,000 car on a $110,000 salary saves about ${AUD.m0(ex.taxSaved)} a year.`,
    lead: 'See what a novated lease really costs after tax, including the residual payment, FBT and the electric car discount.',
    calc: auNovatedForm(),
    body: `<section><h2>How a novated lease saves tax</h2><ol class="steps"><li>Your employer pays the lease and running costs from your <b>pre-tax</b> salary, so you pay less income tax.</li><li>For a petrol car there is fringe benefits tax (FBT) under the statutory formula: <b>${NOVATED.statutory * 100}%</b> of the car's price. Almost everyone pays that back after tax as an employee contribution (ECM), which wipes out the FBT.</li><li>You owe a <b>residual (balloon)</b> at the end of the lease, set by the ATO as a percentage of the price.</li><li>Only the part paid before tax saves tax, at your marginal rate.</li></ol></section>
<section><h2>Electric cars and FBT</h2><p>Electric cars below the luxury car tax threshold (${AUD.m0(NOVATED.lct)} for 2026-27) are exempt from FBT for leases signed up to 31 March 2027, so the whole lease comes out of pre-tax pay. From 1 April 2027 the exemption applies to electric cars up to ${AUD.m0(NOVATED.evCap)}; above that, up to the threshold, you get a 25% discount on FBT. Existing leases keep the exemption. A $60,000 electric car on the same salary saves about ${AUD.m0(exEv.taxSaved)} a year.</p></section>
<section><h2>Tax saved a year by car price</h2>${table(['Car price', 'Petrol, diesel or hybrid', 'Electric (before 1 April 2027)'], rows)}<p class="note">$110,000 salary, 3-year lease, 8% finance, $6,000 running costs.</p></section>
<section><h2>Residual values (ATO)</h2>${table(['Lease term', 'Residual as a share of the price'], resRows)}
<p class="note">Estimate only. It leaves out GST credits (which usually make a novated lease look better), lease fees and insurance add-ons. Sources: ATO, Fringe benefits tax; electric car exemption; luxury car tax thresholds; 2026 Federal Budget announcement.</p></section>
${links('More Australian calculators', AU_RELATED, GP.auNovated)}`,
    faq: [
      { q: 'How much tax do you save with a novated lease?', a: `It depends on your income and the car. At a $110,000 salary, a $45,000 petrol car saves about ${AUD.m0(ex.taxSaved)} a year in tax.` },
      { q: 'What is the residual value on a novated lease?', a: 'A balloon payment at the end, set by the ATO: 65.63% of the price after 1 year, down to 28.13% after 5 years.' },
      { q: 'Are electric cars FBT exempt on a novated lease?', a: `Yes, if the car costs less than the luxury car tax threshold (${AUD.m0(NOVATED.lct)}) and the lease starts before 1 April 2027. After that the exemption narrows to cars up to ${AUD.m0(NOVATED.evCap)}.` },
    ],
    crumbs: [['Australia', AU_PAY], ['Novated lease calculator', null]],
  };
}

// ======================= U.S. =======================

// Form default, example table and description follow the calendar year.
const ESTATE_YEAR = defaultYear();

const usEstateForm = () => form('us-estate', [
  num('estate', 'Total estate value', 20000000, { prefix: '$', step: '100000', help: 'Everything you own at death, minus debts.' }),
  select('year', 'Year of death', { 2026: '2026', 2027: '2027' }, ESTATE_YEAR),
  num('deductions', 'Left to spouse or charity', 0, { prefix: '$', step: '100000', help: 'Unlimited deduction for a U.S. citizen spouse and for charities.' }),
  num('giftsUsed', 'Taxable gifts already made', 0, { prefix: '$', step: '10000', help: 'Lifetime gifts above the annual exclusion use up your exemption.' }),
  num('spouseUnused', 'Late spouse’s unused exemption (portability)', 0, { prefix: '$', step: '100000' }),
], [
  headline('Federal estate tax', 'tax', '<span data-out="effective"></span> of the estate'),
  breakdown([['Estate exemption', 'exemption'], ['Exemption available (with portability)', 'shield'], ['Taxable estate', 'taxableEstate'], ['Amount over the exemption', 'over'], ['Left for your heirs', 'heirs', 'net']]),
].join('\n'));

function usEstatePage() {
  const ex = usEstateTax({ estate: 20000000, year: ESTATE_YEAR });
  const rows = [10000000, 15000000, 20000000, 30000000, 50000000].map((e) => { const a = usEstateTax({ estate: e, year: ESTATE_YEAR }), b = usEstateTax({ estate: e, year: ESTATE_YEAR, spouseUnused: 15000000 }); return tr([USD.m0(e), USD.m0(a.tax), USD.m0(b.tax)]); }).join('');
  return {
    path: GP.usEstate, title: 'Estate Tax Calculator 2026–2027 – Federal Estate Tax', h1: 'Estate tax calculator',
    description: `Free federal estate tax calculator. The 2026 exemption is ${USD.m0(US_ESTATE[2026])} per person and ${USD.m0(US_ESTATE[2027])} in 2027, with a 40% rate above it. A $20 million estate owes about ${USD.m0(ex.tax)} in ${ESTATE_YEAR}.`,
    lead: 'Estimate the federal estate tax on an estate, with the spouse and charity deductions, lifetime gifts and a late spouse’s unused exemption.',
    calc: usEstateForm(),
    body: `<section><h2>Federal estate tax in 2026 and 2027</h2><ul><li>Estates up to <b>${USD.m0(US_ESTATE[2026])}</b> per person pay no federal estate tax in 2026. The exemption is <b>${USD.m0(US_ESTATE[2027])}</b> in 2027, so a couple can shelter about ${USD.m0(2 * US_ESTATE[2027])}.</li><li>The tax is <b>40%</b> of the value above the exemption.</li><li>Everything left to a <b>U.S. citizen spouse</b> or to <b>charity</b> is deductible. A surviving spouse can add the late spouse's unused exemption (portability) by filing an estate tax return.</li><li>The exemption is shared with lifetime gifts: gifts over the annual exclusion ($19,000 in 2026, $20,000 in 2027) use it up.</li><li>The exemption is permanent in law and indexed to inflation. Source: IRS Rev. Proc. 2025-32 (2026) and Rev. Proc. 2026-35 (2027).</li></ul></section>
<section><h2>Estate tax by estate size (${ESTATE_YEAR})</h2>${table(['Estate', 'Single person', 'Widow(er) using $15M of portability'], rows)}</section>
<section><h2>State estate and inheritance taxes</h2><p>Some states add their own tax at much lower levels. About a dozen states and D.C. have an <b>estate tax</b>, including Oregon (from about $1 million), Massachusetts (from $2 million), Washington (from $3 million), Minnesota (from $3 million), Illinois (from $4 million) and New York. Six states (Iowa phased it out) have an <b>inheritance tax</b> paid by the heirs, including Pennsylvania, New Jersey, Kentucky, Nebraska and Maryland. State thresholds change often and are not included in this calculator; check your state revenue department.</p><p class="note">Estimate only, not legal advice. State thresholds above are approximate and unconfirmed.</p></section>
<section><h2>More tax calculators</h2><ul class="link-grid"><li><a href="/tax-refund-calculator/">Tax refund calculator</a></li><li><a href="/capital-gains-tax-calculator/">Capital gains tax calculator</a></li><li><a href="/property-tax-calculator/">Property tax calculator</a></li><li><a href="/federal-income-tax-calculator/">Federal income tax calculator</a></li><li><a href="${GP.ukIht}">UK inheritance tax calculator</a></li></ul></section>`,
    faq: [
      { q: `What is the federal estate tax exemption for ${ESTATE_YEAR}?`, a: `${USD.m0(US_ESTATE[2026])} per person for deaths in 2026 and ${USD.m0(US_ESTATE[2027])} for deaths in 2027.` },
      { q: 'What is the estate tax rate?', a: '40% on the part of the estate above the exemption.' },
      { q: 'Do heirs pay income tax on an inheritance?', a: 'Generally not. The federal estate tax is paid by the estate, and most inherited assets get a stepped-up basis for capital gains.' },
    ],
    crumbs: [['Estate tax calculator', null]],
  };
}

export function buildGapPages() {
  const t = (arr, region) => arr.map((p) => ({ ...p, region, group: region }));
  return {
    ca: t([caTaxPage(), caFhsaPage(), caRespPage(), caEiPage()], 'ca'),
    uk: t([ukTaxPage(), ukIhtPage(), ukHolidayPage(), ukProRataPage(), ukMaternityPage()], 'uk'),
    au: t([auTaxPage(), auSacrificePage(), auNovatedPage()], 'au'),
    us: [{ ...usEstatePage(), group: 'tools', navLabel: 'Estate tax' }],
  };
}
