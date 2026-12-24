// Germany (/de/): one page per "<topic> calculator" search, in English, plus salary after tax pages by amount.
// All numbers come from src/germany.js, the same engine the browser uses.
import { select, num } from '../forms.js';
import { amortization } from '../tools.js';
import { addRemoveTax } from '../intl.js';
import { money, table, tr, form, headline, breakdown, schedule, warn, links, check, carForm } from './intl.js';
import { DE, DE_YEAR, DE_RATES, DE_STATES, DE_TAX, DE_CLASSES, dePay, deIncomeTax, deUnemployment, deBuying, deMortgage, deCapitalGains, deTariff } from '../germany.js';
import { EM_REGIONS, compoundLocal } from './emerging.js';

const EUR = money('€', 'en-IE');
const e0 = EUR.m0, e2 = EUR.m2;
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const Y = DE[DE_YEAR], P = DE[2026];

export const GEP = {
  pay: '/de/salary-calculator/', salary: '/de/salary-after-tax/', tax: '/de/income-tax-calculator/', minijob: '/de/minijob-midijob-calculator/', unemployment: '/de/unemployment-benefit-calculator/',
  buying: '/de/property-purchase-cost-calculator/', mortgage: '/de/mortgage-calculator/', gains: '/de/capital-gains-tax-calculator/', vat: '/de/vat-calculator/', car: '/de/car-loan-calculator/', compound: '/de/compound-interest-calculator/',
};
export const DE_LINKS = [['Salary calculator (gross to net)', GEP.pay], ['Salary after tax', GEP.salary], ['Income tax calculator', GEP.tax], ['Minijob and midijob calculator', GEP.minijob], ['Unemployment benefit calculator', GEP.unemployment], ['Property purchase cost calculator', GEP.buying], ['Mortgage calculator', GEP.mortgage], ['Capital gains tax calculator', GEP.gains], ['VAT (MwSt) calculator', GEP.vat], ['Car loan calculator', GEP.car], ['Compound interest calculator', GEP.compound]];
export const DE_AMOUNTS = [30000, 35000, 38000, 40000, 42000, 45000, 48000, 50000, 52000, 55000, 58000, 60000, 65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000, 110000, 120000, 130000, 150000];

Object.assign(EM_REGIONS, {
  de: { name: 'Germany', lang: 'en-DE', og: 'en_DE', cur: 'EUR', anchor: 'germany', links: DE_LINKS, hub: GEP.pay,
    nav: [['Salary', GEP.pay], ['Salary after tax', GEP.salary], ['Income tax', GEP.tax], ['Buying costs', GEP.buying], ['Mortgage', GEP.mortgage], ['U.S. calculators', '/']],
    updated: `Uses the Federal Ministry of Finance wage tax program and the ${DE_YEAR} social insurance rates and ceilings.` },
});

const more = (self) => links('More Germany calculators', DE_LINKS, self);
const CRUMB = ['Germany', GEP.pay];
const eur = { prefix: '€' };
const stateSelect = (v = 'BE') => select('state', 'State (Bundesland)', Object.fromEntries(Object.entries(DE_STATES).map(([k, [n]]) => [k, n])), v);
const churchSelect = () => select('church', 'Church tax', { 0: 'No church tax', 9: '9% (most states)', 8: '8% (Bavaria, Baden-Württemberg)' }, 0);
// Named payYear, not year, so the page keeps the year its tables use.
const yearSelect = () => select('payYear', 'Year', { 2027: '2027 (from January)', 2026: '2026' }, DE_YEAR);
const REFORM = `Wage tax from January ${DE_YEAR} is still worked out with the 2026 tax tables, as the Ministry of Finance told employers on 4 December 2026. A planned income tax reform would lower it a little; if it passes, employers correct the payslips and we update this page.`;

export const dePayForm = ({ gross = 60000, period = 'year' } = {}) => form('de-pay', [
  num('gross', 'Gross salary', gross, { ...eur, step: '500' }),
  select('period', 'The salary is', { year: 'Per year', month: 'Per month' }, period),
  select('taxClass', 'Tax class (Steuerklasse)', DE_CLASSES, 1),
  num('children', 'Children under 25', 0, { step: '1' }),
  stateSelect(),
  num('extra', 'Health insurance additional rate', DE_RATES.extra, { suffix: '%', step: '0.1', help: 'Zusatzbeitrag of your Krankenkasse. The average is 2.9%.' }),
  yearSelect(),
], [
  headline('Net salary per month', 'net', '<span data-out="netYear"></span> a year · deductions <span data-out="rate"></span>'),
  breakdown([['Gross per month', 'monthly'], ['Wage tax (Lohnsteuer)', 'tax', 'tax'], ['Solidarity surcharge', 'soli', 'tax'], ['Church tax', 'churchTax', 'tax'], ['Health insurance', 'health', 'tax'], ['Long-term care insurance', 'care', 'tax'], ['Pension insurance', 'pension', 'tax'], ['Unemployment insurance', 'unemployment', 'tax'], ['Net per month', 'net2', 'net']]),
  warn,
].join('\n'), check('church', 'I pay church tax') + check('over23', 'I am 23 or older', true));

const salaryRows = (list) => list.map((g) => { const a = dePay({ gross: g }), b = dePay({ gross: g, taxClass: 3 }); return tr([`<a href="${GEP.salary}${g}/">${e0(g)}</a>`, e0(a.taxes), e0(a.social), `<b>${e0(a.net)}</b>`, e0(a.netYear), `<b>${e0(b.net)}</b>`]); }).join('');
const salaryTable = (list) => table(['Gross per year', 'Tax per month', 'Social insurance per month', 'Net per month', 'Net per year', 'Net per month, class 3'], salaryRows(list));

const socialSection = () => `<section><h2>Social insurance in ${DE_YEAR}</h2>${table(['Insurance', 'You pay', 'Up to a monthly salary of'], [
  ['Health (Krankenversicherung)', `7.3% + half of the additional rate (${DE_RATES.extra}% on average)`, e0(Y.capHealth)],
  ['Long-term care (Pflegeversicherung)', `1.8% with one child, ${(1.8 + Y.childless).toFixed(1)}% without children from age 23`, e0(Y.capHealth)],
  ['Pension (Rentenversicherung)', '9.3%', e0(Y.capPension)],
  ['Unemployment (Arbeitslosenversicherung)', '1.3%', e0(Y.capPension)],
].map(tr).join(''))}
<p class="note">Your employer pays about the same again. With two to five children under 25 the care rate falls by 0.25 points per child from the second. In Saxony employees pay 0.5 points more for care.</p></section>`;

function payPage() {
  const ex = dePay({}), old = dePay({ year: 2026 });
  const top = dePay({ gross: 100000 }), topOld = dePay({ gross: 100000, year: 2026 });
  return {
    path: GEP.pay,
    title: `Germany Salary Calculator ${DE_YEAR} – Gross to Net (Brutto Netto)`,
    h1: 'Germany salary calculator (gross to net)',
    description: `Work out your net salary in Germany for ${DE_YEAR}, in English, by tax class. €60,000 a year leaves about ${e0(ex.net)} a month in tax class 1.`,
    lead: 'Enter your gross salary and tax class to see your monthly net pay after wage tax and social insurance.',
    calc: dePayForm(),
    body: `<section><h2>Net salary by gross salary (${DE_YEAR})</h2>${salaryTable([30000, 40000, 50000, 60000, 70000, 80000, 100000, 120000, 150000])}<p class="note">Tax class 1 unless stated, no children, no church tax, average health insurance rate. See <a href="${GEP.salary}">all salaries</a>.</p></section>
<section><h2>Which tax class do I have?</h2>${table(['Class', 'Who', '€60,000 a year leaves, per month'], [[1, 'Single, divorced, or spouse lives abroad'], [2, 'Single parent living with the child'], [3, 'Married, with the spouse in class 5'], [4, 'Married, both earning about the same'], [5, 'Married, with the spouse in class 3'], [6, 'Second and further jobs']].map(([c, who]) => tr([c, who, `<b>${e0(dePay({ taxClass: c, children: c === 2 ? 1 : 0 }).net)}</b>`])).join(''))}<p class="note">Class 2 is shown with one child. The class only changes what is taken each month: the yearly tax return settles the real amount for the couple.</p></section>
${socialSection()}
<section><h2>What changes in ${DE_YEAR}</h2><ul><li><b>Higher ceilings:</b> health and care insurance are charged up to ${e0(Y.capHealth)} a month (${e0(P.capHealth)} in 2026) and pension up to ${e0(Y.capPension)} (${e0(P.capPension)}).</li><li><b>Care insurance without children:</b> the surcharge rises from 0.6% to 0.9%.</li><li><b>In numbers:</b> ${old.net > ex.net ? `€60,000 a year pays ${e0(old.net - ex.net)} less a month than in 2026, and €100,000 pays ${e0(topOld.net - top.net)} less.` : ''}</li><li><b>Wage tax:</b> ${REFORM}</li></ul></section>
${more(GEP.pay)}`,
    faq: [
      { q: 'How much is €60,000 a year after tax in Germany?', a: `About ${e0(ex.net)} a month in tax class 1 without children (${e0(ex.netYear)} a year). In class 3 it is about ${e0(dePay({ taxClass: 3 }).net)} a month.` },
      { q: 'Do I have to pay church tax?', a: 'Only if you are registered as a member of a church that collects it, mainly the Catholic and Protestant churches. The town hall asks for your religion when you register your address. The tax is 8% or 9% of your wage tax.' },
      { q: 'Is private health insurance included?', a: `No. This calculator uses public health insurance. Employees can choose private insurance if they earn more than ${e0(Y.privateFrom)} a year in ${DE_YEAR}.` },
      { q: 'What about a 13th salary?', a: 'Add it to your yearly gross. The yearly net is then close, but the month in which it is paid has a higher deduction.' },
    ],
    crumbs: [['Germany', null]],
  };
}

function salaryHub() {
  return {
    path: GEP.salary,
    title: `Germany Salary After Tax ${DE_YEAR}: Net Pay for €30k to €150k`,
    h1: 'Salary after tax in Germany',
    description: `Net salary in Germany for yearly gross pay from €30,000 to €150,000 in ${DE_YEAR}, for tax classes 1 and 3. €50,000 leaves ${e0(dePay({ gross: 50000 }).net)} a month in class 1.`,
    lead: 'Find your yearly gross salary and see the net pay per month and per year.',
    calc: dePayForm({ gross: 50000 }),
    body: `<section><h2>Gross to net table (${DE_YEAR})</h2>${salaryTable(DE_AMOUNTS)}<p class="note">No children, no church tax, public health insurance at the average rate. Class 1 unless stated.</p></section>
<section><h2>Reading a German job offer</h2><p>Salaries are quoted gross per year (Bruttojahresgehalt). Ask if the amount is split into 12, 13 or 14 payments: with 13 payments, each month is smaller and November or December brings an extra one.</p></section>
${more(GEP.salary)}`,
    faq: [{ q: 'What is a good salary in Germany?', a: `Compare the net amount with your rent. €50,000 leaves about ${e0(dePay({ gross: 50000 }).net)} a month in class 1, and €70,000 about ${e0(dePay({ gross: 70000 }).net)}.` }],
    crumbs: [CRUMB, ['Salary after tax', null]],
  };
}

function salaryPage(g) {
  const k = e0(g), r = dePay({ gross: g });
  const i = DE_AMOUNTS.indexOf(g), next = dePay({ gross: g + 5000 });
  const cap = g / 12 > Y.capPension ? 'above both social insurance ceilings, so only tax rises with a pay increase' : g / 12 > Y.capHealth ? 'above the health insurance ceiling, so health and care contributions no longer rise' : 'below the social insurance ceilings, so contributions rise with every euro';
  const line = (label, a) => tr([label, `−${e2(a)}`, `−${e0(a * 12)}`]);
  return {
    path: `${GEP.salary}${g}/`,
    title: `${k} After Tax in Germany ${DE_YEAR}: ${e0(r.net)} Net a Month`,
    h1: `${k} after tax in Germany`,
    description: `A ${k} salary in Germany leaves ${e0(r.net)} a month (${e0(r.netYear)} a year) in tax class 1 in ${DE_YEAR}. See classes 2 to 5, church tax and each deduction.`,
    lead: `${k} gross a year is about ${e0(r.net)} net a month in tax class 1, after ${e0(r.taxes)} of tax and ${e0(r.social)} of social insurance.`,
    calc: dePayForm({ gross: g }),
    body: `<section><h2>${k} gross to net, tax class 1</h2>${table(['', 'Per month', 'Per year'], tr(['Gross salary', e2(r.monthly), k]) + line('Wage tax', r.tax) + (r.soli ? line('Solidarity surcharge', r.soli) : '') + line('Health insurance', r.health) + line('Long-term care insurance', r.care) + line('Pension insurance', r.pension) + line('Unemployment insurance', r.unemployment) + tr(['<b>Net salary</b>', `<b>${e2(r.net)}</b>`, `<b>${e0(r.netYear)}</b>`]))}<p class="note">No children, aged 23 or older, no church tax, average health insurance rate. You keep ${pct1(1 - r.rate)} of your gross pay.</p></section>
<section><h2>${k} in every tax class</h2>${table(['Tax class', 'Net per month', 'With church tax (9%)', 'With one child'], [1, 2, 3, 4, 5].map((c) => tr([DE_CLASSES[c], c === 2 ? '–' : `<b>${e0(dePay({ gross: g, taxClass: c }).net)}</b>`, c === 2 ? '–' : e0(dePay({ gross: g, taxClass: c, church: true }).net), e0(dePay({ gross: g, taxClass: c, children: 1 }).net)])).join(''))}<p class="note">Child benefit (Kindergeld, €${DE_TAX.childBenefit} a month per child in 2026) comes on top and is not part of your salary.</p></section>
<section><h2>What a raise is worth</h2><p>At ${k} you are ${cap}. A raise of €5,000 a year adds about ${e0(next.net - r.net)} net a month: you keep ${pct1((next.net - r.net) * 12 / 5000)} of it.</p></section>
<section><h2>Nearby salaries</h2><ul class="link-grid">${DE_AMOUNTS.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== g).map((a) => `<li><a href="${GEP.salary}${a}/">${e0(a)} after tax</a></li>`).join('')}<li><a href="${GEP.salary}">All salaries</a></li></ul></section>
${more()}`,
    faq: [{ q: `How much is ${k} net per month in Germany?`, a: `About ${e0(r.net)} in tax class 1 and ${e0(dePay({ gross: g, taxClass: 3 }).net)} in tax class 3, without children or church tax, in ${DE_YEAR}.` }, { q: 'Why might my payslip differ?', a: `Your health insurer’s additional rate, church tax, children and private insurance change the result. ${REFORM}` }],
    crumbs: [CRUMB, ['Salary after tax', GEP.salary], [k, null]],
  };
}

function taxPage() {
  const ex = deIncomeTax({ income: 50000 });
  const T = DE_TAX;
  return {
    path: GEP.tax,
    title: 'Germany Income Tax Calculator 2026 – Einkommensteuer in English',
    h1: 'Germany income tax calculator',
    description: `German income tax on your taxable income with the 2026 tariff, single or married. €50,000 of taxable income pays ${e0(ex.tax)}. See the brackets and your marginal rate.`,
    lead: 'Enter your taxable income for the year, after deductions, to see the income tax, solidarity surcharge and church tax.',
    calc: form('de-tax', [num('income', 'Taxable income per year', 50000, { ...eur, step: '1000', help: 'The zvE on your tax assessment: gross minus expenses and most insurance contributions. For a couple, enter both incomes together.' }), select('married', 'Filing', { no: 'Single', yes: 'Married, joint return (splitting)' }, 'no'), churchSelect()], [
      headline('Tax for the year', 'total', '<span data-out="monthly"></span> a month · average rate <span data-out="rate"></span>'),
      breakdown([['Income tax', 'tax'], ['Solidarity surcharge', 'soli'], ['Church tax', 'churchTax'], ['Marginal rate on the next euro', 'marginal'], ['Income after tax', 'net', 'net']]),
    ].join('\n')),
    body: `<section><h2>Income tax by taxable income (2026)</h2>${table(['Taxable income', 'Single', 'Average rate', 'Married couple'], [15000, 20000, 30000, 40000, 50000, 60000, 80000, 100000, 150000, 300000].map((i) => { const a = deIncomeTax({ income: i }); return tr([e0(i), e0(a.tax), pct1(a.tax / i), e0(deIncomeTax({ income: i, married: true }).tax)]); }).join(''))}<p class="note">Income tax only, without solidarity surcharge or church tax.</p></section>
<section><h2>Tax brackets 2026</h2>${table(['Taxable income (single)', 'Rate on each extra euro'], [[`Up to ${e0(T.free)}`, '0%'], [`${e0(T.free + 1)} to ${e0(T.z2)}`, '14% rising to 24%'], [`${e0(T.z2 + 1)} to ${e0(T.z3)}`, '24% rising to 42%'], [`${e0(T.z3 + 1)} to ${e0(T.z4)}`, '42%'], [`Over ${e0(T.z4)}`, '45%']].map(tr).join(''))}<p class="note">Double the amounts for a couple with a joint return. The rate rises gradually inside the second and third brackets, so there is no jump.</p></section>
<section><h2>From gross salary to taxable income</h2><p>Employees subtract at least ${e0(T.employee)} for work expenses and ${e0(T.lumpSum)} for special expenses, plus their pension, health and care contributions. To start from a gross salary, use the <a href="${GEP.pay}">salary calculator</a>.</p></section>
<section><h2>Planned change for 2027</h2><p>The government’s income tax reform would raise the tax-free amount to €12,564 and flatten the middle brackets. Parliament had not passed it in December 2026, so this page uses the rates in force.</p></section>
${more(GEP.tax)}`,
    faq: [{ q: 'Who pays the solidarity surcharge?', a: `Only people with more than ${e0(T.soliFree)} of income tax a year (${e0(T.soliFree * 2)} for couples). It phases in above that and reaches 5.5% of the tax.` }, { q: 'Is it worth filing a tax return?', a: 'Often yes. Employees who moved to Germany during the year, changed jobs or had high work costs usually get money back. You have four years to file a voluntary return.' }],
    crumbs: [CRUMB, ['Income tax', null]],
  };
}

function minijobPage() {
  const list = [400, 500, Y.minijob, 700, 800, 1000, 1200, 1500, 1800, 2000];
  const at = (m, o) => dePay({ gross: m, period: 'month', ...o });
  return {
    path: GEP.minijob,
    title: `Minijob & Midijob Calculator ${DE_YEAR} – Net Pay up to €2,000`,
    h1: 'Minijob and midijob calculator (Germany)',
    description: `Net pay from a minijob (up to €${Y.minijob} a month in ${DE_YEAR}) or midijob (up to €2,000). €1,200 a month leaves ${e0(at(1200).net)} with the reduced contributions.`,
    lead: 'Enter your monthly pay, or your hours and hourly wage, to see if it is a minijob or midijob and what you keep.',
    calc: form('de-minijob', [
      num('hourly', 'Hourly wage', Y.minWage, { ...eur, step: '0.1' }), num('hours', 'Hours per week', 15, { step: '1' }),
      num('monthly', 'Or monthly pay', 0, { ...eur, step: '10', help: 'Fill this in to use it instead of the hours.' }), select('taxClass', 'Tax class', DE_CLASSES, 1), num('children', 'Children under 25', 0, { step: '1' }), yearSelect(),
    ], [
      headline('Net pay per month', 'net', '<span data-out="kindLabel"></span> · you keep <span data-out="keep"></span>'),
      breakdown([['Gross pay per month', 'monthly'], ['Pension insurance', 'pension', 'tax'], ['Health and care insurance', 'healthCare', 'tax'], ['Unemployment insurance', 'unemployment', 'tax'], ['Wage tax', 'taxes', 'tax'], ['Net pay', 'net2', 'net']]),
    ].join('\n'), check('optOut', 'Minijob: I opted out of pension insurance')),
    body: `<section><h2>Net pay from €400 to €2,000 a month (${DE_YEAR})</h2>${table(['Gross per month', 'Type', 'Social insurance', 'Wage tax', 'Net, class 1'], list.map((m) => { const r = at(m); return tr([e0(m), r.kind === 'minijob' ? 'Minijob' : 'Midijob', e0(r.social), e0(r.taxes), `<b>${e0(r.net)}</b>`]); }).join(''))}<p class="note">No children, average health insurance rate, no church tax.</p></section>
<section><h2>Minijob rules in ${DE_YEAR}</h2><ul><li>You can earn up to €${Y.minijob} a month on average (€${P.minijob} in 2026). At the minimum wage of ${e2(Y.minWage)} that is about ${(Y.minijob / Y.minWage).toFixed(0)} hours a month.</li><li>Only 3.6% for the pension comes off, and you can opt out of it in writing.</li><li>A minijob does not give you health insurance. You need it through your family, another job, your studies or on your own.</li><li>The employer usually pays the 2% flat tax, so a minijob does not go on your tax return.</li></ul></section>
<section><h2>Midijob rules</h2><p>From €${Y.minijob}.01 to €2,000 a month you have full social insurance but pay less than your normal share. The discount shrinks as you get close to €2,000. Your pension rights count as if you had paid in full.</p></section>
${more(GEP.minijob)}`,
    faq: [{ q: 'Can I have a minijob next to my main job?', a: 'Yes, one minijob next to a regular job stays free of tax and health insurance for you. A second minijob is added to your main salary.' }, { q: 'How many hours is a minijob?', a: `At the minimum wage of ${e2(Y.minWage)}, about 10 hours a week in ${DE_YEAR}. With a higher wage, fewer.` }],
    crumbs: [CRUMB, ['Minijob and midijob', null]],
  };
}

function unemploymentPage() {
  const ex = deUnemployment({});
  return {
    path: GEP.unemployment,
    title: `Germany Unemployment Benefit Calculator ${DE_YEAR} (ALG 1)`,
    h1: 'Germany unemployment benefit calculator (ALG 1)',
    description: `Estimate your Arbeitslosengeld in Germany: 60% of net pay, or 67% with a child. After earning €60,000 a year you get about ${e0(ex.benefit)} a month.`,
    lead: 'Enter your gross pay from the last 12 months to see your monthly benefit and how long it lasts.',
    calc: form('de-alg', [
      num('gross', 'Gross pay in the last 12 months', 60000, { ...eur, step: '1000', help: 'Include bonuses that had social insurance deducted.' }), select('taxClass', 'Tax class', DE_CLASSES, 1), select('child', 'Children', { no: 'No children', yes: 'At least one child' }, 'no'),
      num('months', 'Months insured in the last 5 years', 24, { step: '1' }), num('age', 'Your age', 35, { step: '1' }), yearSelect(),
    ], [
      headline('Benefit per month', 'benefit', 'For up to <span data-out="duration"></span> months'),
      breakdown([['Gross pay per day', 'daily'], ['Flat-rate net per day', 'dailyNet'], ['Benefit rate', 'rate'], ['Benefit per day', 'benefitDaily'], ['Total over the full period', 'total', 'net']]), warn,
    ].join('\n')),
    body: `<section><h2>Monthly benefit by salary (${DE_YEAR})</h2>${table(['Gross last year', 'Class 1, no child', 'Class 1, with child', 'Class 3, no child', 'Class 3, with child'], [30000, 40000, 50000, 60000, 80000, 100000].map((g) => tr([e0(g), ...[[1, false], [1, true], [3, false], [3, true]].map(([c, k]) => e0(deUnemployment({ gross: g, taxClass: c, child: k }).benefit))])).join(''))}</section>
<section><h2>How long you get it</h2>${table(['Months insured', 'Age', 'Benefit lasts'], [['12', 'Any', '6 months'], ['16', 'Any', '8 months'], ['20', 'Any', '10 months'], ['24', 'Any', '12 months'], ['30', '50 or older', '15 months'], ['36', '55 or older', '18 months'], ['48', '58 or older', '24 months']].map(tr).join(''))}<p class="note">You need at least 12 months of insurance in the last 30 months.</p></section>
<section><h2>How it is worked out</h2><p>The agency takes your average gross pay per day, subtracts a flat 20% for social insurance and the wage tax for your class, and pays 60% or 67% of the rest. Pay above ${e0(Y.capPension)} a month does not count.</p></section>
<section><h2>Do this in time</h2><ul><li>Register as job-seeking three months before your contract ends, or within three days if you hear later.</li><li>If you resign or sign a termination agreement without a good reason, the benefit is usually blocked for 12 weeks.</li></ul></section>
${more(GEP.unemployment)}`,
    faq: [{ q: 'Can foreigners get unemployment benefit in Germany?', a: 'Yes, if you paid into the insurance for 12 months and your residence permit lets you work. Check with the immigration office how long you may stay to look for a job.' }, { q: 'Is it taxed?', a: 'You pay no tax on the benefit itself, but it raises the tax rate on your other income of that year, so you must file a tax return.' }],
    crumbs: [CRUMB, ['Unemployment benefit', null]],
  };
}

function buyingPage() {
  const ex = deBuying({});
  return {
    path: GEP.buying,
    title: 'Germany Property Purchase Cost Calculator – Transfer Tax by State',
    h1: 'Property purchase cost calculator (Germany)',
    description: `Costs of buying a home in Germany: property transfer tax by state (3.5% to 6.5%), notary, land registry and agent. A €400,000 flat in Berlin costs ${e0(ex.costs)} extra.`,
    lead: 'Enter the price and the state to see the transfer tax, the other buying costs and the total you need.',
    calc: form('de-buying', [num('price', 'Purchase price', 400000, { ...eur, step: '10000' }), stateSelect(), num('notaryPct', 'Notary and land registry', 2, { suffix: '%', step: '0.1' }), num('agentPct', 'Estate agent, your share', 3.57, { suffix: '%', step: '0.01', help: 'Often 3.57% with VAT. Enter 0 if there is no agent.' })], [
      headline('Buying costs', 'costs', '<span data-out="rate"></span> of the price'),
      breakdown([['Property transfer tax', 'transfer'], ['Notary and land registry', 'notary'], ['Estate agent', 'agent'], ['Price plus costs', 'total', 'net']]),
    ].join('\n')),
    body: `<section><h2>Property transfer tax by state</h2>${table(['State', 'Rate', 'Tax on €300,000', 'Tax on €500,000'], Object.entries(DE_STATES).sort((a, b) => a[1][0].localeCompare(b[1][0])).map(([k, [n, t]]) => tr([n, `${t}%`, e0(deBuying({ price: 300000, state: k }).transfer), `<b>${e0(deBuying({ price: 500000, state: k }).transfer)}</b>`])).join(''))}<p class="note">Grunderwerbsteuer rates as of December 2026.</p></section>
<section><h2>What you pay when you buy</h2><ul><li><b>Transfer tax:</b> once, a few weeks after signing. You are only entered in the land registry after paying it.</li><li><b>Notary and land registry:</b> about 1.5% to 2%. The notary is compulsory.</li><li><b>Agent:</b> buyer and seller of a home normally pay the same share.</li></ul><p>Banks usually want you to pay these costs from savings. Fitted kitchens and furniture listed with a price in the contract are not taxed.</p></section>
${more(GEP.buying)}`,
    faq: [{ q: 'Which state has the lowest property transfer tax?', a: 'Bavaria, with 3.5%. Brandenburg, North Rhine-Westphalia, Saarland and Schleswig-Holstein charge the most, 6.5%.' }, { q: 'Do foreigners pay more?', a: 'No. Everyone can buy property in Germany and pays the same tax.' }],
    crumbs: [CRUMB, ['Property purchase costs', null]],
  };
}

function mortgagePage() {
  const ex = deMortgage({});
  return {
    path: GEP.mortgage,
    title: 'Germany Mortgage Calculator – Monthly Rate and Remaining Debt',
    h1: 'Mortgage calculator (Germany)',
    description: `German mortgage calculator with initial repayment (Tilgung) and fixed-rate period. €300,000 at 3.9% with 2% repayment costs ${e0(ex.payment)} a month.`,
    lead: 'Enter the price, your own money, the rate and the initial repayment to see the monthly payment and the debt left when the fixed rate ends.',
    calc: form('de-mortgage', [
      num('price', 'Property price', 400000, { ...eur, step: '10000' }), num('down', 'Your own money, after buying costs', 100000, { ...eur, step: '5000' }), num('ratePct', 'Fixed interest rate (Sollzins)', 3.9, { suffix: '%', step: '0.05' }),
      num('repayPct', 'Initial repayment (Tilgung)', 2, { suffix: '%', step: '0.5' }), select('fixedYears', 'Fixed-rate period', { 5: '5 years', 10: '10 years', 15: '15 years', 20: '20 years' }, 10),
    ], [
      headline('Monthly payment', 'payment', 'Loan <span data-out="loan"></span> · <span data-out="ltv"></span> of the price'),
      breakdown([['Interest during the fixed period', 'interestFixed'], ['Debt left when it ends', 'left'], ['Years to pay it all off at this rate', 'years', 'net']]), schedule(['Year', 'Interest paid so far', 'Debt left']), warn,
    ].join('\n')),
    body: `<section><h2>Monthly payment on a €300,000 loan</h2>${table(['Interest rate', 'Repayment 1%', 'Repayment 2%', 'Repayment 3%', 'Paid off in (2%)'], [3, 3.5, 3.9, 4.5, 5].map((r) => tr([`${r}%`, ...[1, 2, 3].map((t) => e0(deMortgage({ ratePct: r, repayPct: t }).payment)), `${deMortgage({ ratePct: r }).years.toFixed(0)} years`])).join(''))}<p class="note">Ten-year fixed rates were around 3.9% in mid-December 2026. Ask for a current offer.</p></section>
<section><h2>How German mortgages work</h2><ul><li><b>The payment is fixed, not the term.</b> You choose the first year’s repayment, usually 2% or 3% of the loan. As interest falls, more of the same payment pays off debt.</li><li><b>The rate is fixed for 5 to 20 years.</b> Then you need a new loan for the debt that is left, at the rate of that day.</li><li><b>You can leave after 10 years.</b> With a longer fixed period, you may cancel after ten years with six months’ notice, free of charge.</li><li><b>Extra payments:</b> many banks allow 5% of the loan each year. Agree it before signing.</li></ul><p>Add the <a href="${GEP.buying}">buying costs</a>, 7% to 12% of the price.</p></section>
${more(GEP.mortgage)}`,
    faq: [{ q: 'Can expats get a mortgage in Germany?', a: 'Yes. Banks look at your income, your savings and your residence permit. With a temporary permit they often ask for more of your own money.' }, { q: 'How much deposit do I need?', a: 'At least the buying costs. With 20% of the price on top you get clearly better rates.' }],
    crumbs: [CRUMB, ['Mortgage', null]],
  };
}

function gainsPage() {
  const ex = deCapitalGains({});
  return {
    path: GEP.gains,
    title: `Germany Capital Gains Tax Calculator ${DE_YEAR} – Shares, ETFs, Interest`,
    h1: 'Capital gains tax calculator (Germany)',
    description: `German tax on shares, ETFs, dividends and interest: 25% plus solidarity surcharge above the €1,000 allowance. A €5,000 gain on shares pays ${e0(ex.total)}.`,
    lead: 'Enter your gain, dividends or interest for the year to see the flat tax (Abgeltungsteuer).',
    calc: form('de-gains', [num('gain', 'Gain, dividends or interest', 5000, { ...eur, step: '100' }), select('fund', 'From', { stock: 'Shares, bonds or interest', equity: 'Equity fund or ETF (30% tax-free)', mixed: 'Mixed fund (15% tax-free)' }, 'stock'), select('married', 'Allowance', { no: 'Single (€1,000)', yes: 'Married couple (€2,000)' }, 'no'), num('used', 'Allowance already used', 0, { ...eur, step: '50' }), churchSelect()], [
      headline('Tax to pay', 'total', '<span data-out="rate"></span> of the gain'),
      breakdown([['Tax-free part of the fund', 'exempt'], ['Saver’s allowance', 'allowance'], ['Taxable amount', 'taxable'], ['Flat tax', 'tax'], ['Solidarity surcharge', 'soli'], ['Church tax', 'churchTax'], ['Gain after tax', 'net', 'net']]),
    ].join('\n')),
    body: `<section><h2>Tax by gain</h2>${table(['Gain', 'Shares, single', 'Equity ETF, single', 'Shares, couple'], [1000, 2000, 5000, 10000, 20000, 50000].map((g) => tr([e0(g), e0(deCapitalGains({ gain: g }).total), e0(deCapitalGains({ gain: g, fund: 'equity' }).total), e0(deCapitalGains({ gain: g, married: true }).total)])).join(''))}<p class="note">Without church tax.</p></section>
<section><h2>How it works</h2><ul><li>German banks and brokers take the tax for you: 26.375% with the solidarity surcharge.</li><li>File an exemption order (Freistellungsauftrag) with your bank so the €1,000 allowance is used. You can split it between banks.</li><li>With a foreign broker you must declare the income yourself in Anlage KAP.</li><li>If your own tax rate is below 25%, ask for the lower rate in your tax return (Günstigerprüfung).</li></ul></section>
<section><h2>Property and crypto are different</h2><p>Profit on a rented property is tax-free after ten years, and on a home you lived in usually sooner. Crypto held for more than one year is tax-free under the rules in force in December 2026; sold earlier, it is taxed at your income tax rate if the year’s profit reaches €1,000. The government wants to end the one-year rule, so check before you sell.</p></section>
${more(GEP.gains)}`,
    faq: [{ q: 'How are ETFs taxed in Germany?', a: `For an equity ETF, 30% of the gain is tax-free. A €5,000 gain pays ${e0(deCapitalGains({ fund: 'equity' }).total)} instead of ${e0(ex.total)}. Accumulating funds also pay a small advance tax each January (Vorabpauschale).` }],
    crumbs: [CRUMB, ['Capital gains tax', null]],
  };
}

function vatPage() {
  return {
    path: GEP.vat,
    title: 'Germany VAT Calculator – Add or Remove 19% and 7% MwSt',
    h1: 'VAT (MwSt) calculator for Germany',
    description: 'Add German VAT to a price or take it out, at 19% or 7%. €100 plus 19% MwSt is €119, and €119 contains €19 of VAT.',
    lead: 'Enter an amount and choose whether to add or remove German VAT.',
    calc: form('de-vat', [num('amount', 'Amount', 100, { ...eur, step: '0.01' }), select('mode', 'The amount is', { add: 'Without VAT (add it)', remove: 'With VAT (remove it)' }, 'add'), select('rate', 'VAT rate', { 19: '19% (standard)', 7: '7% (reduced)' }, 19)], [
      headline('<span data-out="label">Price with VAT</span>', 'headline'), breakdown([['Net price (netto)', 'net'], ['VAT (MwSt)', 'tax'], ['Gross price (brutto)', 'gross', 'net']]),
    ].join('\n')),
    body: `<section><h2>VAT on common amounts</h2>${table(['Net amount', 'With 19%', 'With 7%', 'Remove 19% from this amount'], [10, 50, 100, 500, 1000, 5000].map((a) => tr([e0(a), e2(addRemoveTax(a, 19).gross), e2(addRemoveTax(a, 7).gross), e2(addRemoveTax(a, 19, 'remove').net)])).join(''))}</section>
<section><h2>Which rate applies</h2>${table(['Rate', 'Examples'], [['19%', 'Most goods and services, alcohol, drinks in restaurants, electronics, clothing'], ['7%', 'Most food, meals in restaurants (since 2026), books, newspapers, local transport, hotel stays'], ['0%', 'Solar panels for homes and exports outside the EU']].map(tr).join(''))}</section>
<section><h2>Formula</h2><ul><li>Add 19%: multiply by 1.19. Add 7%: multiply by 1.07.</li><li>Remove 19%: divide by 1.19. Remove 7%: divide by 1.07.</li></ul></section>
${more(GEP.vat)}`,
    faq: [{ q: 'Do freelancers charge VAT in Germany?', a: 'Yes, unless you use the small business rule (Kleinunternehmerregelung): turnover up to €25,000 last year and up to €100,000 this year.' }, { q: 'What is the difference between MwSt and USt?', a: 'None for you. Mehrwertsteuer (MwSt) is the everyday name and Umsatzsteuer (USt) the legal name of the same tax.' }],
    crumbs: [CRUMB, ['VAT (MwSt) calculator', null]],
  };
}

function carPage() {
  const pay = (p, r, y) => amortization({ principal: p, ratePct: r, years: y }).payment;
  return {
    path: GEP.car,
    title: 'Car Loan Calculator Germany – Monthly Payment (Autokredit)',
    h1: 'Car loan calculator (Germany)',
    description: `Work out the monthly payment for a car loan in Germany with a deposit, trade-in and final balloon payment. €25,000 over 60 months at 6% costs ${e0(pay(25000, 6, 5))} a month.`,
    lead: 'Enter the price, deposit, interest rate and term to see your monthly payment and the total interest.',
    calc: carForm('de'),
    body: `<section><h2>Monthly payment by price (60 months)</h2>${table(['Loan', '4%', '6%', '8%'], [10000, 15000, 25000, 35000, 50000].map((p) => tr([e0(p), ...[4, 6, 8].map((r) => e0(pay(p, r, 5)))])).join(''))}<p class="note">No deposit and no balloon. Your rate depends on your income and credit record (SCHUFA).</p></section>
<section><h2>Bank loan, balloon or leasing</h2><ul><li><b>Bank loan (Ratenkredit):</b> you own the car and can ask the dealer for a cash discount.</li><li><b>Balloon (Schlussrate):</b> small monthly payments and a large one at the end. Plan now how you will pay it.</li><li><b>Leasing:</b> you never own the car, and pay for extra kilometres and damage.</li></ul></section>
${more(GEP.car)}`,
    faq: [{ q: 'Which rate should I compare?', a: 'The effective yearly rate (effektiver Jahreszins). It includes the compulsory costs, unlike the nominal rate (Sollzins).' }],
    crumbs: [CRUMB, ['Car loan calculator', null]],
  };
}

export function buildGermanyPages() {
  return [payPage(), salaryHub(), ...DE_AMOUNTS.map(salaryPage), taxPage(), minijobPage(), unemploymentPage(), buyingPage(), mortgagePage(), gainsPage(), vatPage(), carPage(),
    compoundLocal({ path: GEP.compound, fmt: e0, sym: '€', calc: 'compound-eur', principal: 5000, monthly: 200, rate: 5, country: 'Germany', crumbs: [CRUMB, ['Compound interest', null]], links: DE_LINKS,
      extra: `<section><h2>Saving in Germany</h2><p>The first €1,000 of interest, dividends and gains a year is tax-free (€2,000 for couples). Above that, banks take 26.375%. See the <a href="${GEP.gains}">capital gains tax calculator</a>. Many people in Germany save monthly into an ETF (ETF-Sparplan): equity funds have 30% of the gain tax-free.</p></section>` }),
  ].map((p) => ({ ...p, region: 'de', group: 'de' }));
}

export function germanyMethodology() {
  return `<section id="germany"><h2>Germany</h2><ul>
<li><b>Sources:</b> Federal Ministry of Finance wage tax program (Programmablaufplan) 2026 and its letter of 4 December 2026 for payroll from January ${DE_YEAR}; §32a EStG tariff 2026; social insurance ceilings ${DE_YEAR} (Federal Government, approved by the Bundesrat on 20 November 2026); care insurance surcharge of ${Y.childless}% for people without children; state rates of property transfer tax.</li>
<li><b>Net salary:</b> public health insurance at the general rate of ${DE_RATES.health}% plus an additional rate of ${DE_RATES.extra}% on average, both split with the employer. Children count half each for the church tax and solidarity surcharge in classes 1, 2 and 4, and in full in class 3.</li>
<li><b>Midijobs:</b> employee contributions follow §20 (2a) SGB IV. Factor F for ${DE_YEAR} was not yet published in December 2026, so we use our own estimate (${Y.factorF}). It only affects the care surcharge, by cents.</li>
<li><b>Unemployment benefit:</b> 60% or 67% of daily pay after 20% for social insurance and the wage tax, times 30 days. The agency’s decision is binding.</li>
<li><b>Mortgage:</b> fixed payment of (interest rate + initial repayment) ÷ 12 on the loan, with interest charged monthly.</li></ul></section>`;
}
