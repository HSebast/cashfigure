// Switzerland (/ch/): calculators in English, one salary page per canton and salary after tax pages by amount.
// All numbers come from src/switzerland.js and the official tariffs in src/data/ch-tariffs.js, the same ones the browser uses.
import { select, num } from '../forms.js';
import { amortization } from '../tools.js';
import { addRemoveTax } from '../intl.js';
import { money, table, tr, form, headline, breakdown, schedule, warn, links, check, carForm } from './intl.js';
import { CH, CANTONS, CH_FAMILY, setTariffs, chPay, chWithholding, chPensionFund, chCreditRate, chFundProjection, ch3a, chMortgage, chUnemployment } from '../switzerland.js';
import { CH_TARIFFS } from '../data/ch-tariffs.js';
import { EM_REGIONS, compoundLocal } from './emerging.js';

setTariffs(CH_TARIFFS);
const CHF = money('CHF ', 'en-US');
const c0 = CHF.m0, c2 = CHF.m2;
const pct1 = (n) => (n * 100).toFixed(1) + '%';
const Y = CH.year;

export const CHP = {
  pay: '/ch/salary-calculator/', salary: '/ch/salary-after-tax/', withholding: '/ch/withholding-tax-calculator/', fund: '/ch/pension-fund-calculator/', p3a: '/ch/pillar-3a-calculator/',
  mortgage: '/ch/mortgage-calculator/', unemployment: '/ch/unemployment-benefit-calculator/', vat: '/ch/vat-calculator/', car: '/ch/car-loan-calculator/', compound: '/ch/compound-interest-calculator/',
};
export const CH_LINKS = [['Salary calculator by canton', CHP.pay], ['Salary after tax', CHP.salary], ['Withholding tax calculator', CHP.withholding], ['Pension fund (BVG) calculator', CHP.fund], ['Pillar 3a calculator', CHP.p3a], ['Mortgage affordability calculator', CHP.mortgage], ['Unemployment benefit calculator', CHP.unemployment], ['VAT calculator', CHP.vat], ['Car loan calculator', CHP.car], ['Compound interest calculator', CHP.compound]];
export const CH_AMOUNTS = [50000, 60000, 70000, 80000, 85000, 90000, 100000, 110000, 120000, 130000, 140000, 150000, 160000, 180000, 200000, 250000];
const cantonPath = (k) => `${CHP.pay}${CANTONS[k][1]}/`;

Object.assign(EM_REGIONS, {
  ch: { name: 'Switzerland', lang: 'en-CH', og: 'en_CH', cur: 'CHF', anchor: 'switzerland', links: CH_LINKS, hub: CHP.pay,
    nav: [['Salary', CHP.pay], ['Salary after tax', CHP.salary], ['Withholding tax', CHP.withholding], ['Pillar 3a', CHP.p3a], ['Mortgage', CHP.mortgage], ['U.S. calculators', '/']],
    updated: `Uses the ${Y} tax-at-source tariffs published by the Federal Tax Administration for the 26 cantons and the ${Y} social insurance rates.` },
});

const more = (self) => links('More Switzerland calculators', CH_LINKS, self);
const CRUMB = ['Switzerland', CHP.pay];
const chf = { prefix: 'CHF' };
const byName = Object.entries(CANTONS).sort((a, b) => a[1][0].localeCompare(b[1][0]));
const cantonSelect = (v = 'ZH') => select('canton', 'Canton', Object.fromEntries(byName.map(([k, [n]]) => [k, n])), v);
const familySelect = () => select('family', 'Family situation', CH_FAMILY, 'single');
const childrenField = () => num('children', 'Children', 0, { step: '1' });
const cantonGrid = (self) => `<section><h2>Salary calculator by canton</h2><ul class="link-grid">${byName.filter(([k]) => k !== self).map(([k, [n]]) => `<li><a href="${cantonPath(k)}">${n}</a></li>`).join('')}</ul></section>`;
const ranked = (gross, o = {}) => Object.keys(CANTONS).map((k) => ({ k, r: chPay({ gross, canton: k, ...o }) })).sort((a, b) => b.r.net - a.r.net);

export const chPayForm = ({ gross = 100000, canton = 'ZH' } = {}) => form('ch-pay', [
  num('gross', 'Gross salary per year', gross, { ...chf, step: '1000' }), cantonSelect(canton), familySelect(), childrenField(),
  num('age', 'Your age', 35, { step: '1', help: 'Sets the minimum pension fund contribution.' }),
  num('pension', 'Pension fund deduction per month', 0, { ...chf, step: '10', help: 'From your contract. Leave 0 to use the legal minimum.' }),
  num('insurance', 'Accident and sickness insurance', CH.insurance, { suffix: '%', step: '0.1', help: 'Varies by employer, often 1% to 2%.' }),
  select('payments', 'Salary payments a year', { 12: '12', 13: '13' }, 12),
], [
  headline('Net salary per month', 'net', '<span data-out="netYear"></span> a year · deductions <span data-out="rate"></span>'),
  breakdown([['Gross per month', 'monthly'], ['Tax at source (<span data-out="code"></span>, <span data-out="taxRate"></span>)', 'tax', 'tax'], ['Old-age and disability (AHV/IV/EO)', 'ahv', 'tax'], ['Unemployment (ALV)', 'alv', 'tax'], ['Pension fund (BVG)', 'fund', 'tax'], ['Accident and sickness insurance', 'other', 'tax'], ['Net per month', 'net2', 'net']]),
  warn,
].join('\n'), check('church', 'I pay church tax'));

const howSection = () => `<section><h2>What comes off a Swiss salary</h2>${table(['Deduction', 'You pay', 'Notes'], [
  ['AHV/IV/EO', `${CH.ahv}%`, 'No ceiling'],
  ['ALV', `${CH.alv}%`, `Up to ${c0(CH.alvCap)} a year`],
  ['Pension fund (BVG)', '3.5% to 9% of the insured part', 'Minimum, rises with age'],
  ['Accident and sickness insurance', `About ${CH.insurance}%`, 'Set by the insurer'],
  ['Tax', 'By canton, income and family', 'At source: L and B permits'],
].map(tr).join(''))}</section>`;
const whoSection = () => `<section><h2>Does this apply to me?</h2><ul><li><b>L or B permit:</b> yes. Your employer takes the tax from your pay with these tariffs.</li><li><b>C permit, Swiss passport, or married to someone with either:</b> your employer pays you without taking tax, and you get a bill after your tax return. The canton’s tariff is a fair estimate, but your town’s own tax rate can change the result.</li><li><b>Over CHF 120,000 a year:</b> with an L or B permit you still pay at source, but must also file a tax return. The final tax then follows the rate of your town.</li></ul></section>`;
const healthNote = (k) => `Health insurance is not taken from your salary. You pay it yourself: an adult pays ${c0(k ? CANTONS[k][3] : CH.premium)} a month on average in ${k ? CANTONS[k][0] : 'Switzerland'} in ${Y}.`;

function payPage() {
  const ex = chPay({}), list = ranked(100000);
  const best = list[0], worst = list[25];
  return {
    path: CHP.pay,
    title: `Swiss Salary Calculator ${Y} – Net Pay in All 26 Cantons`,
    h1: 'Swiss salary calculator',
    description: `Work out your net salary in Switzerland for ${Y} with the official tax tariff of each canton. CHF 100,000 a year leaves ${c0(ex.net)} a month in Zurich.`,
    lead: 'Enter your gross salary, canton and family situation to see your net pay after tax and social insurance.',
    calc: chPayForm(),
    body: `<section><h2>Net salary on CHF 100,000 by canton</h2>${table(['Canton', 'Tax per month', 'Net per month', 'Net, married with 2 children', 'Average health premium'], list.map(({ k, r }) => tr([`<a href="${cantonPath(k)}">${CANTONS[k][0]}</a>`, c0(r.tax), `<b>${c0(r.net)}</b>`, c0(chPay({ canton: k, family: 'married1', children: 2 }).net), c0(CANTONS[k][3])])).join(''))}<p class="note">Single without children unless stated, age 35, no church tax where the canton publishes a separate tariff. Married with one income. ${healthNote()}</p></section>
<section><h2>The canton makes a big difference</h2><p>On CHF 100,000, a single person keeps ${c0(best.r.net - worst.r.net)} more a month in ${CANTONS[best.k][0]} than in ${CANTONS[worst.k][0]}. Rents often cancel part of the gain: low-tax cantons tend to be expensive.</p></section>
${howSection()}
${whoSection()}
${more(CHP.pay)}`,
    faq: [
      { q: 'How much is CHF 100,000 after tax in Switzerland?', a: `For a single person without children, from ${c0(worst.r.net)} a month in ${CANTONS[worst.k][0]} to ${c0(best.r.net)} in ${CANTONS[best.k][0]}. In Zurich it is ${c0(ex.net)}.` },
      { q: 'Is health insurance included?', a: healthNote() },
      { q: 'What is the 13th month salary?', a: 'Many Swiss employers split the yearly salary into 13 payments, with two in November or December. Your contract says if the amount offered is per month times 12 or 13.' },
    ],
    crumbs: [['Switzerland', null]],
  };
}

function cantonPage(k) {
  const [name, , town, premium] = CANTONS[k];
  const list = ranked(100000), rank = list.findIndex((x) => x.k === k) + 1;
  const ex = chPay({ canton: k }), top = list[0], fam = chPay({ canton: k, family: 'married1', children: 2 });
  const code = (o) => chPay({ canton: k, ...o });
  const churchDiff = code({ church: true }).tax - ex.tax;
  const only = Object.keys(CH_TARIFFS[k]).includes('A0N') ? (Object.keys(CH_TARIFFS[k]).includes('A0Y') ? 'both' : 'N') : 'Y';
  return {
    path: cantonPath(k),
    title: `${name} Salary Calculator ${Y} – Net Pay After Tax (Switzerland)`,
    h1: `${name} salary calculator`,
    description: `Net salary in the canton of ${name} for ${Y} with its official tax tariff. CHF 100,000 a year leaves ${c0(ex.net)} a month for a single person.`,
    lead: `See your net pay in the canton of ${name}${town !== name ? ` (main town: ${town})` : ''} after tax at source and social insurance.`,
    calc: chPayForm({ canton: k }),
    body: `<section><h2>Net salary in ${name} (${Y})</h2>${table(['Gross per year', 'Tax rate, single', 'Net per month, single', 'Net, married, one income', 'Net, married with 2 children'], [60000, 80000, 100000, 120000, 150000, 200000].map((g) => { const a = code({ gross: g }); return tr([c0(g), pct1(a.taxRate), `<b>${c0(a.net)}</b>`, c0(code({ gross: g, family: 'married1' }).net), c0(code({ gross: g, family: 'married1', children: 2 }).net)]); }).join(''))}<p class="note">Age 35, minimum pension fund contribution${only === 'Y' ? '. This canton’s tariff always includes church tax' : ', no church tax'}.</p></section>
<section><h2>How ${name} compares</h2><p>On CHF 100,000, ${name} ranks ${rank} of 26 for the net pay of a single person. ${rank === 1 ? `Second is ${CANTONS[list[1].k][0]}, with ${c0(ex.net - list[1].r.net)} less a month.` : `You keep ${c0(top.r.net - ex.net)} less a month than in ${CANTONS[top.k][0]}, the first.`} A married couple with one income and two children pays ${c0(fam.tax)} of tax a month, against ${c0(ex.tax)} for a single person.</p>${table(['Canton', 'Net per month', 'Difference'], [...new Set([0, Math.max(0, rank - 2), rank - 1, Math.min(25, rank), 25])].map((i) => list[i]).map(({ k: o, r }) => tr([o === k ? `<b>${name}</b>` : `<a href="${cantonPath(o)}">${CANTONS[o][0]}</a>`, c0(r.net), o === k ? '–' : `${r.net >= ex.net ? '+' : '−'}${c0(Math.abs(r.net - ex.net))}`])).join(''))}</section>
<section><h2>Church tax and health insurance</h2><p>${only === 'both' && churchDiff >= 1 ? `Members of a recognised church pay about ${c0(churchDiff)} more a month on CHF 100,000 in ${name}.` : `In ${name} the tax-at-source tariff is the same with or without church tax.`} Health insurance is separate from your salary: the average adult premium in ${name} is ${c0(premium)} a month in ${Y}.</p></section>
${whoSection()}
${cantonGrid(k)}
${more()}`,
    faq: [
      { q: `How much tax do I pay in ${name}?`, a: `On CHF 100,000 a year, a single person without children pays ${c0(ex.tax)} a month at source (${pct1(ex.taxRate)}). On CHF 150,000 it is ${c0(code({ gross: 150000 }).tax)} (${pct1(code({ gross: 150000 }).taxRate)}).` },
      { q: `What is CHF 80,000 after tax in ${name}?`, a: `About ${c0(code({ gross: 80000 }).net)} a month for a single person and ${c0(code({ gross: 80000, family: 'married1' }).net)} for a married person with one income, after social insurance and tax.` },
    ],
    crumbs: [CRUMB, [name, null]],
  };
}

const amountTable = (list) => table(['Gross per year', 'Zurich', 'Geneva', 'Basel-Stadt', 'Vaud', 'Zug'], list.map((g) => tr([`<a href="${CHP.salary}${g}/">${c0(g)}</a>`, ...['ZH', 'GE', 'BS', 'VD', 'ZG'].map((k) => c0(chPay({ gross: g, canton: k }).net))])).join(''));

function salaryHub() {
  return {
    path: CHP.salary,
    title: `Switzerland Salary After Tax ${Y}: CHF 50,000 to CHF 250,000`,
    h1: 'Salary after tax in Switzerland',
    description: `Net monthly pay in Switzerland for yearly salaries from CHF 50,000 to CHF 250,000 in ${Y}, in Zurich, Geneva, Basel, Vaud and Zug, with a page for each amount.`,
    lead: 'Find your yearly gross salary and compare the monthly net pay in five cantons. Open an amount to see all 26.',
    calc: chPayForm({ gross: 90000 }),
    body: `<section><h2>Net salary per month (${Y})</h2>${amountTable(CH_AMOUNTS)}<p class="note">Single, no children, age 35, no church tax, minimum pension fund contribution.</p></section>
${cantonGrid()}
${more(CHP.salary)}`,
    faq: [{ q: 'What is a good salary in Switzerland?', a: `Look at what is left after rent and health insurance. CHF 90,000 a year leaves about ${c0(chPay({ gross: 90000 }).net)} a month in Zurich, before a health premium of around ${c0(CANTONS.ZH[3])}.` }],
    crumbs: [CRUMB, ['Salary after tax', null]],
  };
}

function salaryPage(g) {
  const k = c0(g), list = ranked(g), zh = chPay({ gross: g }), i = CH_AMOUNTS.indexOf(g);
  const married = (c) => chPay({ gross: g, canton: c, family: 'married1' });
  const best = list[0], worst = list[25];
  const older = chPay({ gross: g, age: 55 });
  return {
    path: `${CHP.salary}${g}/`,
    title: `${k} After Tax in Switzerland ${Y}: Net Pay by Canton`,
    h1: `${k} after tax in Switzerland`,
    description: `${k} a year in Switzerland leaves ${c0(worst.r.net)} to ${c0(best.r.net)} a month for a single person, depending on the canton. Zurich: ${c0(zh.net)}. All 26 compared.`,
    lead: `${k} gross a year is ${c0(zh.monthly)} a month. In Zurich a single person takes home about ${c0(zh.net)}; in Geneva, ${c0(chPay({ gross: g, canton: 'GE' }).net)}.`,
    calc: chPayForm({ gross: g }),
    body: `<section><h2>${k} net per month in every canton</h2>${table(['Canton', 'Tax rate', 'Net, single', 'Net, married, one income'], list.map(({ k: c, r }) => tr([`<a href="${cantonPath(c)}">${CANTONS[c][0]}</a>`, pct1(r.taxRate), `<b>${c0(r.net)}</b>`, c0(married(c).net)])).join(''))}<p class="note">No children, age 35, minimum pension fund contribution, no church tax where there is a separate tariff.</p></section>
<section><h2>${k} in Zurich, line by line</h2>${table(['', 'Per month', 'Per year'], [['Gross salary', zh.monthly], ['Tax at source', -zh.tax], ['AHV/IV/EO', -zh.ahv], ['ALV', -zh.alv], ['Pension fund', -zh.fund], ['Accident and sickness insurance', -zh.other], ['<b>Net salary</b>', zh.net]].map(([l, v]) => tr([l, `${v < 0 ? '−' : ''}${c2(Math.abs(v))}`, `${v < 0 ? '−' : ''}${c0(Math.abs(v) * 12)}`])).join(''))}<p class="note">${g >= CH.bvgEntry ? `At 55 the minimum pension fund contribution is higher, and the net falls to ${c0(older.net)}.` : ''} ${g > 120000 ? 'Above CHF 120,000 you must also file a tax return, so the final tax depends on your town.' : 'Below CHF 120,000 the tax at source is normally final, unless you ask for a tax return or have other income.'}</p></section>
<section><h2>Other salaries</h2><ul class="link-grid">${CH_AMOUNTS.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== g).map((a) => `<li><a href="${CHP.salary}${a}/">${c0(a)} after tax</a></li>`).join('')}<li><a href="${CHP.salary}">All salaries</a></li></ul></section>
${more()}`,
    faq: [{ q: `How much is ${k} per month after tax in Zurich?`, a: `About ${c0(zh.net)} for a single person and ${c0(married('ZH').net)} for a married person with one income, in ${Y}.` }, { q: `Where do I keep the most of ${k}?`, a: `${CANTONS[best.k][0]}, with ${c0(best.r.net)} a month for a single person. The least is in ${CANTONS[worst.k][0]}: ${c0(worst.r.net)}.` }],
    crumbs: [CRUMB, ['Salary after tax', CHP.salary], [k, null]],
  };
}

function withholdingPage() {
  const w = (m, o) => chWithholding({ monthly: m, canton: 'ZH', ...o });
  const ex = w(8000);
  return {
    path: CHP.withholding,
    title: `Swiss Withholding Tax Calculator ${Y} – Quellensteuer by Canton`,
    h1: 'Swiss withholding tax calculator (tax at source)',
    description: `Look up your Swiss tax at source (Quellensteuer) for ${Y} in any canton, with tariff codes A, B, C and H. CHF 8,000 a month in Zurich pays ${c0(ex.tax)} on tariff A0N.`,
    lead: 'Enter one month’s gross pay to see the tariff code, the rate and the tax your employer should take.',
    calc: form('ch-withholding', [num('monthly', 'Gross pay for the month', 8000, { ...chf, step: '50' }), cantonSelect(), familySelect(), childrenField()], [
      headline('Tax at source this month', 'tax', 'Tariff <span data-out="code"></span> · rate <span data-out="rate"></span>'),
      breakdown([['Gross pay', 'monthly'], ['Pay after tax at source', 'net', 'net'], ['Tax over 12 equal months', 'yearly']]),
    ].join('\n'), check('church', 'I pay church tax')),
    body: `<section><h2>What the tariff codes mean</h2>${table(['Code', 'Who', 'Tax on CHF 8,000 in Zurich'], [['A0', 'Single, no children in the household', {}], ['B0', 'Married, only one spouse works', { family: 'married1' }], ['C0', 'Married, both work', { family: 'married2' }], ['H1', 'Single parent living with one child', { family: 'parent', children: 1 }]].map(([c, who, o]) => tr([c, who, c0(w(8000, o).tax)])).join(''))}<p class="note">The number is how many children you support. The last letter is Y with church tax and N without. Some cantons publish only one of the two.</p></section>
<section><h2>Tax at source by canton on CHF 8,000 a month</h2>${table(['Canton', 'Single', 'Married, one income', 'Married, 2 children, one income'], byName.map(([k, [n]]) => tr([`<a href="${cantonPath(k)}">${n}</a>`, c0(w(8000, { canton: k }).tax), c0(w(8000, { canton: k, family: 'married1' }).tax), c0(w(8000, { canton: k, family: 'married1', children: 2 }).tax)])).join(''))}</section>
<section><h2>Can I get money back?</h2><p>If you live in Switzerland and earn less than CHF 120,000, you may ask for a normal tax return by 31 March of the next year. It pays off if you have large deductions, such as pension fund buy-ins, pillar 3a or long commutes. Work it out first: once you ask, you must file every year, and the result can be higher than the tax at source.</p></section>
${more(CHP.withholding)}`,
    faq: [{ q: 'Who pays tax at source in Switzerland?', a: 'Foreign employees without a C permit, unless they are married to a Swiss citizen or a C permit holder, and many people who work in Switzerland but live abroad. Cross-border workers from Germany, France and Italy can have other tariffs, which this calculator does not include.' }, { q: 'Why was more tax taken in the month of my bonus?', a: 'In most cantons the rate follows the pay of that month, so a bonus or 13th salary is taxed at a higher rate. Fribourg, Geneva, Ticino, Valais and Vaud use the yearly income instead.' }],
    crumbs: [CRUMB, ['Withholding tax', null]],
  };
}

function fundPage() {
  const ex = chFundProjection({});
  return {
    path: CHP.fund,
    title: `Swiss Pension Fund Calculator ${Y} – BVG 2nd Pillar Contributions`,
    h1: 'Swiss pension fund (BVG) calculator',
    description: `Work out the minimum second pillar contributions in Switzerland for ${Y} by salary and age, and your savings at 65. CHF 90,000 at age 35 pays ${c0(ex.employee / 12)} a month.`,
    lead: 'Enter your yearly salary and age to see the legal minimum contribution and an estimate of your pension.',
    calc: form('ch-fund', [num('gross', 'Gross salary per year', 90000, { ...chf, step: '1000' }), num('age', 'Your age', 35, { step: '1' }), num('balance', 'Savings already in the fund', 30000, { ...chf, step: '1000' }), num('interest', 'Interest per year', CH.bvgInterest, { suffix: '%', step: '0.25', help: `The legal minimum is ${CH.bvgInterest}% in ${Y}.` })], [
      headline('Your contribution per month', 'employeeMonth', 'Your employer pays at least the same'),
      breakdown([['Insured salary per year', 'insured'], ['Savings rate at your age', 'rate'], ['Added to your account each year', 'credit'], ['Savings at 65', 'balance'], ['Monthly pension at 65', 'pension', 'net']]), schedule(['Age', 'Savings']),
    ].join('\n')),
    body: `<section><h2>Your monthly contribution by salary and age</h2>${table(['Gross per year', '25 to 34', '35 to 44', '45 to 54', '55 to 65'], [30000, 45000, 60000, 80000, 92160].map((g) => tr([g === 92160 ? `${c0(g)} or more` : c0(g), ...[30, 40, 50, 60].map((a) => c0(chPensionFund({ gross: g, age: a }).employee / 12))])).join(''))}<p class="note">Legal minimum savings part, paid half by you and half by your employer. Funds add a small amount for risk and costs.</p></section>
<section><h2>How it works</h2><ul><li>You are insured from ${c0(CH.bvgEntry)} a year with one employer.</li><li>The insured salary is your pay up to ${c0(CH.bvgCap)} minus ${c0(CH.bvgDeduction)}, and at least ${c0(CH.bvgMin)}.</li><li>The savings rate is ${chCreditRate(30)}% from 25, ${chCreditRate(40)}% from 35, ${chCreditRate(50)}% from 45 and ${chCreditRate(60)}% from 55.</li><li>The legal minimum pension is ${CH.bvgConversion}% a year of those savings.</li></ul><p>Many employers insure the full salary and pay more than half. Your yearly fund certificate shows the real figures.</p></section>
<section><h2>If you leave Switzerland</h2><p>You can take the part above the legal minimum in cash. The minimum part stays in a vested benefits account if you move to an EU or EFTA country where you have compulsory pension insurance. If you move elsewhere, you can usually take it all. It is taxed at a lower rate.</p></section>
${more(CHP.fund)}`,
    faq: [{ q: 'Is my pension fund contribution tax-deductible?', a: 'Yes. The tax-at-source tariffs already allow for a typical contribution. With a tax return, you deduct the real amount and any voluntary buy-in.' }],
    crumbs: [CRUMB, ['Pension fund (BVG)', null]],
  };
}

function p3aPage() {
  const ex = ch3a({});
  return {
    path: CHP.p3a,
    title: `Pillar 3a Calculator ${Y} – Tax Savings by Canton (Switzerland)`,
    h1: 'Pillar 3a calculator',
    description: `See how much tax a pillar 3a deposit saves in your canton and what it grows to. The ${Y} maximum is ${c0(CH.pillar3a)}; on CHF 100,000 in Zurich it saves about ${c0(ex.saving)}.`,
    lead: 'Enter your salary, canton and deposit to estimate the tax you save each year and your savings at the end.',
    calc: form('ch-3a', [num('gross', 'Gross salary per year', 100000, { ...chf, step: '1000' }), num('deposit', 'Deposit per year', CH.pillar3a, { ...chf, step: '100' }), select('fund', 'Pension fund', { yes: 'I have a pension fund (employee)', no: 'I have none (self-employed)' }, 'yes'), cantonSelect(), familySelect(), childrenField(), num('years', 'Years of saving', 25, { step: '1' }), num('returnPct', 'Return per year', 3, { suffix: '%', step: '0.5', help: 'Accounts pay little; funds with shares can earn more, with risk.' })], [
      headline('Tax saved per year', 'saving', '<span data-out="rate"></span> of your deposit'),
      breakdown([['Deposit counted', 'paid'], ['Real cost after the tax saving', 'cost'], ['Total you pay in', 'contributed'], ['Tax saved over all the years', 'savedTotal'], ['Savings at the end', 'balance', 'net']]), schedule(['Year', 'Savings', 'Tax saved so far']), warn,
    ].join('\n')),
    body: `<section><h2>Tax saved with the maximum deposit</h2>${table(['Canton', 'Salary CHF 80,000', 'Salary CHF 100,000', 'Salary CHF 150,000'], ['ZH', 'GE', 'VD', 'BE', 'BS', 'AG', 'LU', 'ZG', 'TI'].map((k) => tr([CANTONS[k][0], ...[80000, 100000, 150000].map((g) => c0(ch3a({ gross: g, canton: k }).saving))])).join(''))}<p class="note">Single, no children. Estimate based on the difference in the canton’s tariff; the real saving depends on your town.</p></section>
<section><h2>Rules for ${Y}</h2><ul><li>Employees with a pension fund can pay in up to ${c0(CH.pillar3a)} a year.</li><li>Without a pension fund the limit is 20% of net earnings, up to ${c0(CH.pillar3aNoFund)}.</li><li>The money is locked until five years before the reference age of 65. You can take it earlier to buy your home, start a business or leave Switzerland for good.</li><li>When you take it out, it is taxed once at a lower rate. With several accounts you can spread that over several years.</li></ul></section>
<section><h2>If you pay tax at source</h2><p>Your employer does not take pillar 3a into account. To get the saving, you must ask for a normal tax return by 31 March of the next year. Check the whole result first, because it can also go up.</p></section>
${more(CHP.p3a)}`,
    faq: [{ q: 'Can foreigners open a pillar 3a?', a: 'Yes, if you work in Switzerland and pay AHV contributions.' }, { q: 'Can I pay in for past years?', a: 'Gaps from 2025 onwards can be filled later, within limits, once you have paid the maximum for the current year.' }],
    crumbs: [CRUMB, ['Pillar 3a', null]],
  };
}

function mortgagePage() {
  const ex = chMortgage({});
  return {
    path: CHP.mortgage,
    title: 'Swiss Mortgage Calculator – Affordability and Monthly Cost',
    h1: 'Swiss mortgage affordability calculator',
    description: `Check if a Swiss bank would lend to you: 20% deposit and costs under a third of income at 5% interest. A CHF 1 million home needs about ${c0(ex.incomeNeeded)} a year.`,
    lead: 'Enter the price, your own funds and your household income to see the bank’s affordability test and the real monthly cost.',
    calc: form('ch-mortgage', [num('price', 'Property price', 1000000, { ...chf, step: '10000' }), num('own', 'Your own funds', 200000, { ...chf, step: '10000' }), num('income', 'Gross household income per year', 180000, { ...chf, step: '5000' }), num('ratePct', 'Real mortgage rate', CH.mortgageRate, { suffix: '%', step: '0.05' })], [
      headline('Real cost per month', 'monthly', 'Loan <span data-out="loan"></span> · <span data-out="ltv"></span> of the price'),
      breakdown([['Interest', 'interest'], ['Repayment', 'repay'], ['Upkeep (1% of the price a year)', 'upkeep'], ['Cost in the bank’s test (5% interest)', 'imputed'], ['Share of your income in the test', 'burden'], ['Income needed per year', 'incomeNeeded', 'net']]), warn,
    ].join('\n')),
    body: `<section><h2>Income needed by price</h2>${table(['Price', 'Own funds (20%)', 'Income needed per year', 'Real cost per month'], [600000, 800000, 1000000, 1200000, 1500000, 2000000].map((p) => { const r = chMortgage({ price: p, own: p * 0.2 }); return tr([c0(p), c0(p * 0.2), `<b>${c0(r.incomeNeeded)}</b>`, c0(r.monthly)]); }).join(''))}<p class="note">Real cost at ${CH.mortgageRate}% interest. Online ten-year fixed rates started at about 1.4% in December 2026.</p></section>
<section><h2>The rules banks use</h2><ul><li><b>Own funds:</b> at least 20% of the price. Half of that, 10% of the price, must not come from your pension fund.</li><li><b>Affordability:</b> 5% interest, 1% upkeep and the repayment must stay under one third of your gross income, even if today’s rates are much lower.</li><li><b>Repayment:</b> the part of the loan above two thirds of the price must be paid back within 15 years. The rest can stay as a debt.</li><li><b>Buying costs:</b> allow 1% to 5% more for the notary, land registry and transfer tax, depending on the canton.</li></ul></section>
<section><h2>Tax change in 2029</h2><p>From 2029 homeowners will no longer pay tax on the imputed rental value of their home. In return, most of them will no longer deduct mortgage interest and upkeep.</p></section>
${more(CHP.mortgage)}`,
    faq: [{ q: 'Can foreigners buy a home in Switzerland?', a: 'With a C permit, or as an EU or EFTA citizen living in Switzerland, yes, like the Swiss. With a B permit from another country you can usually buy only the home you live in. If you live abroad you generally need a permit.' }, { q: 'Can I use my pension fund?', a: 'Yes, for a home you live in. You can withdraw the money or pledge it, but at least 10% of the price must come from other savings.' }],
    crumbs: [CRUMB, ['Mortgage affordability', null]],
  };
}

function unemploymentPage() {
  const ex = chUnemployment({});
  return {
    path: CHP.unemployment,
    title: `Swiss Unemployment Benefit Calculator ${Y} (ALV / RAV)`,
    h1: 'Swiss unemployment benefit calculator',
    description: `Estimate your unemployment benefit in Switzerland: 70% or 80% of your insured salary. On CHF 7,000 a month you get about ${c0(ex.benefit)} before deductions.`,
    lead: 'Enter your average monthly salary to see the benefit per month and the number of days you can claim.',
    calc: form('ch-alv', [num('monthly', 'Average gross salary per month', 7000, { ...chf, step: '100', help: 'Last 6 months, or last 12 if higher. Add one twelfth of the 13th salary.' }), select('children', 'Children under 25 you support', { no: 'No', yes: 'Yes' }, 'no'), num('age', 'Your age', 35, { step: '1' }), num('months', 'Months of contributions in the last 2 years', 24, { step: '1' })], [
      headline('Benefit per month before deductions', 'benefit', '<span data-out="rate"></span> of your insured salary'),
      breakdown([['Insured salary', 'insured'], ['Daily allowance', 'daily'], ['Most days you can claim', 'days'], ['That is about, in months', 'duration'], ['Total if you use every day', 'total', 'net']]), warn,
    ].join('\n')),
    body: `<section><h2>Benefit by salary</h2>${table(['Gross salary per month', 'Without children (70%)', 'With children (80%)'], [4000, 5000, 6000, 7000, 8000, 10000, 12350].map((m) => tr([c0(m), c0(chUnemployment({ monthly: m }).benefit), c0(chUnemployment({ monthly: m, children: true }).benefit)])).join(''))}<p class="note">An average month has 21.7 paid days. AHV, accident insurance and tax at source come off this amount.</p></section>
<section><h2>70% or 80%?</h2><p>You get 80% if you support children under 25, if your insured salary is CHF 3,797 or less, or if you have a disability pension from 40%. Everyone else gets 70%. Salary above ${c0(CH.alvCap / 12)} a month is not insured.</p></section>
<section><h2>How long it lasts</h2>${table(['Contributions in the last 2 years', 'Your situation', 'Days'], [['12 months', 'From 25, or with children', '260'], ['18 months', 'From 25, or with children', '400'], ['22 months', 'From 55', '520'], ['12 months', 'Under 25 without children', '200']].map(tr).join(''))}</section>
<section><h2>Before your first payment</h2><ul><li>Register with the regional employment centre (RAV/ORP) by your first day without work, and start applying during your notice period.</li><li>There is a waiting time of 5 to 20 days for most people without children, depending on your salary.</li><li>If you resign without a new job, the benefit can be suspended for up to 60 days.</li></ul></section>
${more(CHP.unemployment)}`,
    faq: [{ q: 'Can I get it with a B permit?', a: 'Yes, if you have 12 months of contributions in the last two years, live in Switzerland and may work. Months worked in an EU or EFTA country can count for citizens of those countries.' }],
    crumbs: [CRUMB, ['Unemployment benefit', null]],
  };
}

function vatPage() {
  return {
    path: CHP.vat,
    title: `Swiss VAT Calculator ${Y} – Add or Remove 8.1%, 2.6% and 3.8%`,
    h1: 'Swiss VAT calculator (MWST / TVA)',
    description: 'Add Swiss VAT to a price or take it out, at 8.1%, 2.6% or 3.8%. CHF 100 plus 8.1% VAT is CHF 108.10.',
    lead: 'Enter an amount and choose whether to add or remove Swiss VAT.',
    calc: form('ch-vat', [num('amount', 'Amount', 100, { ...chf, step: '0.05' }), select('mode', 'The amount is', { add: 'Without VAT (add it)', remove: 'With VAT (remove it)' }, 'add'), select('rate', 'VAT rate', CH.vat, 8.1)], [
      headline('<span data-out="label">Price with VAT</span>', 'headline'), breakdown([['Price without VAT', 'net'], ['VAT', 'tax'], ['Price with VAT', 'gross', 'net']]),
    ].join('\n')),
    body: `<section><h2>VAT on common amounts</h2>${table(['Without VAT', '+8.1%', '+2.6%', '+3.8%', 'Remove 8.1% from this amount'], [10, 50, 100, 500, 1000, 5000].map((a) => tr([c0(a), ...[8.1, 2.6, 3.8].map((r) => c2(addRemoveTax(a, r).gross)), c2(addRemoveTax(a, 8.1, 'remove').net)])).join(''))}</section>
<section><h2>Swiss VAT rates in ${Y}</h2>${table(['Rate', 'Applies to'], [['8.1%', 'Most goods and services, restaurants, alcohol'], ['2.6%', 'Food and soft drinks to take home, books, newspapers, medicines'], ['3.8%', 'Hotel nights with breakfast'], ['No VAT', 'Health care, education, rent of homes, most bank and insurance services']].map(tr).join(''))}<p class="note">Voters rejected a rise in November 2026, so the rates in force since 2024 stay.</p></section>
<section><h2>Formula</h2><ul><li>Add 8.1%: multiply by 1.081.</li><li>Remove 8.1%: divide by 1.081.</li></ul></section>
${more(CHP.vat)}`,
    faq: [{ q: 'When must a business charge Swiss VAT?', a: 'From CHF 100,000 of yearly turnover. Turnover abroad counts too, so foreign companies selling in Switzerland may have to register earlier than they expect.' }],
    crumbs: [CRUMB, ['VAT calculator', null]],
  };
}

function carPage() {
  const pay = (p, r, y = 5) => amortization({ principal: p, ratePct: r, years: y }).payment;
  return {
    path: CHP.car,
    title: 'Car Loan Calculator Switzerland – Monthly Payment in CHF',
    h1: 'Car loan calculator (Switzerland)',
    description: `Work out the monthly payment for a car loan in Switzerland, with deposit, trade-in and final payment. CHF 30,000 over 60 months at 6% costs ${c0(pay(30000, 6))} a month.`,
    lead: 'Enter the price, deposit, interest rate and term to see your monthly payment and the total interest.',
    calc: carForm('ch'),
    body: `<section><h2>Monthly payment by loan (60 months)</h2>${table(['Loan', '4.9%', '6%', '8%'], [10000, 20000, 30000, 40000, 60000].map((p) => tr([c0(p), ...[4.9, 6, 8].map((r) => c0(pay(p, r)))])).join(''))}<p class="note">No deposit and no final payment.</p></section>
<section><h2>Loan or leasing?</h2><ul><li><b>Loan:</b> the car is yours from the first day. You can sell it when you want.</li><li><b>Leasing:</b> the payment is lower, but the car belongs to the leasing company, and full casco insurance is normally required.</li><li>You can cancel a consumer loan within 14 days, and pay it back early with less interest.</li></ul></section>
${more(CHP.car)}`,
    faq: [{ q: 'Can I get a car loan with a B permit?', a: 'Usually yes, once you have lived and worked in Switzerland for some months. With an L permit, few banks lend.' }],
    crumbs: [CRUMB, ['Car loan calculator', null]],
  };
}

export function buildSwitzerlandPages() {
  return [payPage(), ...byName.map(([k]) => cantonPage(k)), salaryHub(), ...CH_AMOUNTS.map(salaryPage), withholdingPage(), fundPage(), p3aPage(), mortgagePage(), unemploymentPage(), vatPage(), carPage(),
    compoundLocal({ path: CHP.compound, fmt: c0, sym: 'CHF ', calc: 'compound-chf', principal: 10000, monthly: 500, rate: 4, country: 'Switzerland', crumbs: [CRUMB, ['Compound interest', null]], links: CH_LINKS,
      extra: `<section><h2>Saving in Switzerland</h2><p>Private investors pay no tax on share price gains, but interest and dividends count as income and your savings are subject to wealth tax. Swiss banks take 35% from interest and dividends, which residents get back with their tax return. A <a href="${CHP.p3a}">pillar 3a</a> also lowers your income tax.</p></section>` }),
  ].map((p) => ({ ...p, region: 'ch', group: 'ch' }));
}

export function switzerlandMethodology() {
  return `<section id="switzerland"><h2>Switzerland</h2><ul>
<li><b>Sources:</b> tax-at-source tariffs ${Y} of the 26 cantons, published by the Federal Tax Administration (ESTV) in December 2026; AHV/IV/EO, ALV and BVG figures for ${Y}; average adult health premiums for ${Y} from the Federal Office of Public Health, as reported by comparison sites.</li>
<li><b>Tax:</b> we keep the points of each official tariff that redraw it within 0.04 percentage points, for tariffs A, B, C and H with up to three children and monthly pay up to CHF 60,000; above that we use the rate at CHF 60,000. The rate is applied to one twelfth of the yearly salary. In cantons with a monthly model, a bonus or 13th salary is taxed more in the month it is paid. On very low pay, the minimum tax of a few francs that some cantons charge is only approximate.</li>
<li><b>Social insurance:</b> AHV/IV/EO ${CH.ahv}%, ALV ${CH.alv}% up to ${c0(CH.alvCap)}, the legal minimum pension fund savings by age, and ${CH.insurance}% as an example for accident and sickness insurance.</li>
<li><b>Pillar 3a:</b> tax saving = the fall in tax at source if your taxable income drops by the deposit. The tariffs already deduct social insurance and job costs, so we assume that 82% of each franc of salary is taxed.</li>
<li><b>Mortgage:</b> ${CH.imputedRate}% imputed interest, ${CH.upkeep}% upkeep and repayment to two thirds of the price in 15 years, against one third of gross income. Each bank has its own rules.</li></ul></section>`;
}
