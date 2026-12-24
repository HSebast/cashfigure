// "$35 an hour after tax" pages for the UK, Australia, New Zealand and Ireland (/au/hourly-pay-calculator/35/), and salary
// after tax in Scotland (/uk/salary-after-tax/scotland/30000/). To add more: append to src/data/hourly-rates.js.
// Every number comes from the same engines the browser uses.
import { UK_TAX, UK_YEAR } from '../data/uk.js';
import { AU_TAX, AU_YEAR } from '../data/australia.js';
import { NZ_TAX, NZ_YEAR } from '../data/nz.js';
import { IE_TAX, IE_YEAR } from '../data/ireland.js';
import { calculateUkPay } from '../uk.js';
import { calculateAustraliaPay } from '../australia.js';
import { calculateNzPay } from '../nz.js';
import { calculateIePay } from '../ireland.js';
import { ukPayForm, UK_PAY, UK_HOURLY, UK_SALARY, UK_SALARY_AMOUNTS } from './uk.js';
import { australiaPayForm, AU_PAY, AU_HOURLY, AU_SALARY, SALARY_AMOUNTS as AU_SALARY_AMOUNTS } from './australia.js';
import { nzPayForm, NZ_PAY, NZ_HOURLY, NZ_SALARY, NZ_SALARY_AMOUNTS } from './nz.js';
import { iePayForm, IE_PAY, IE_HOURLY, IE_SALARY, IE_SALARY_AMOUNTS } from './ireland.js';
import { HOURLY_RATES, SCOTLAND_AMOUNTS, UK_SCOTLAND_SALARY } from '../data/hourly-rates.js';
import { fitTitle, fitDesc } from './seo.js';

const pct1 = (n) => (n * 100).toFixed(1) + '%';
const table = (heads, rows) => `<div class="table-wrap"><table class="data"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const links = (items) => `<ul class="link-grid">${items.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>`;
const nearby = (list, x) => { const i = list.indexOf(x); return list.slice(Math.max(0, i - 3), i + 4).filter((a) => a !== x); };
const money = (sym, locale) => [
  (n) => sym + Math.round(n).toLocaleString(locale),
  (n) => sym + n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
];
const [gbp0, gbp2] = money('£', 'en-GB');
const [aud0, aud2] = money('$', 'en-AU');
const [nzd0, nzd2] = money('$', 'en-NZ');
const [eur0, eur2] = money('€', 'en-IE');
const UKT = UK_TAX[UK_YEAR], AUT = AU_TAX[AU_YEAR], NZT = NZ_TAX[NZ_YEAR], IET = IE_TAX[IE_YEAR];

// pay(o) returns the yearly figures. period: the pay period people quote besides the week, with periods per year.
// taxes: the lines of the breakdown. extras(rate): what changes the result, as [label, text] pairs.
const COUNTRIES = {
  uk: {
    place: 'the UK', short: 'UK', label: UKT.label, m0: gbp0, m2: gbp2, hours: 37.5, partTime: [16, 20, 25, 30, 40], period: ['month', 12],
    pay: (o) => calculateUkPay({ year: UK_YEAR, frequency: 'annual', ...o }), form: ukPayForm, taxList: 'income tax and National Insurance',
    base: UK_HOURLY, hub: UK_PAY, crumb: 'United Kingdom', salary: UK_SALARY, amounts: UK_SALARY_AMOUNTS,
    taxes: (a) => [['Income tax', a.tax], ['National Insurance', a.ni]],
    note: `${UKT.label}, England, Wales and Northern Ireland, tax code 1257L, no student loan or pension.`,
    min: UKT.minWage.nlw, minName: 'National Living Wage (age 21 and over)', minSince: UKT.minWage.since,
    extras(rate, hours, net) {
      const sc = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, scotland: true }).annual;
      const loan = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, plan: 'plan2' }).annual;
      const pen = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, pensionPct: 5 }).annual;
      return [
        ['In Scotland', `${gbp0(sc.net / 12)} a month, ${Math.round(Math.abs(sc.net - net)) === 0 ? 'the same as' : `${gbp0(Math.abs(sc.net - net))} a year ${sc.net > net ? 'more' : 'less'} than`} in England.`],
        ['With a Plan 2 student loan', loan.studentLoan ? `${gbp0(loan.studentLoan / 12)} a month in repayments, leaving ${gbp0(loan.net / 12)}.` : `nothing to repay, because you earn less than ${gbp0(UKT.studentLoans.plan2.threshold)} a year.`],
        ['With a 5% workplace pension', `${gbp0(pen.pension / 12)} a month goes into your pension and you take home ${gbp0(pen.net / 12)}.`],
      ];
    },
  },
  au: {
    place: 'Australia', short: 'Australia', label: AUT.label, m0: aud0, m2: aud2, hours: 38, partTime: [15, 20, 25, 30, 40], period: ['fortnight', 26],
    pay: (o) => calculateAustraliaPay({ year: AU_YEAR, frequency: 'annual', ...o }), form: australiaPayForm, taxList: 'income tax and the Medicare levy',
    base: AU_HOURLY, hub: AU_PAY, crumb: 'Australia', salary: AU_SALARY, amounts: AU_SALARY_AMOUNTS,
    taxes: (a) => [['Income tax', a.tax], ['Medicare levy', a.medicare]],
    note: `${AUT.label}, Australian resident with the tax-free threshold, no HELP debt. Super is paid on top.`,
    min: AUT.minWage.hourly, minName: 'national minimum wage', minSince: AUT.minWage.since,
    extras(rate, hours, net) {
      const help = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, help: true }).annual;
      const casual = this.pay({ mode: 'hourly', rate: rate * (1 + AUT.casualLoading), hoursPerWeek: hours }).annual;
      return [
        ['With a HELP / HECS debt', help.help ? `${aud0(help.help / 26)} a fortnight is withheld, leaving ${aud0(help.net / 26)}.` : `nothing is repaid, because you earn less than ${aud0(AUT.help.threshold)} a year.`],
        [`If ${aud0(rate)} is the permanent rate and you are casual`, `the 25% loading makes it ${aud2(rate * (1 + AUT.casualLoading))} an hour, or ${aud0(casual.net / 52)} a week after tax for the same hours, without paid leave.`],
        ['Super', `your employer also pays ${aud0(rate * hours * 52 * AUT.superRate)} a year (${Math.round(AUT.superRate * 100)}%) into your super fund.`],
      ];
    },
  },
  nz: {
    place: 'New Zealand', short: 'NZ', label: NZT.label, m0: nzd0, m2: nzd2, hours: 40, partTime: [15, 20, 25, 30, 37.5], period: ['fortnight', 26],
    pay: (o) => calculateNzPay({ year: NZ_YEAR, frequency: 'annual', ...o }), form: nzPayForm, taxList: `PAYE, ACC and ${NZT.kiwisaver.defaultRate}% KiwiSaver`,
    base: NZ_HOURLY, hub: NZ_PAY, crumb: 'New Zealand', salary: NZ_SALARY, amounts: NZ_SALARY_AMOUNTS,
    taxes: (a) => [['PAYE income tax', a.tax], ['ACC earners’ levy', a.acc], [`KiwiSaver (${NZT.kiwisaver.defaultRate}%)`, a.kiwisaver]],
    note: `${NZT.label}, tax code M, KiwiSaver at ${NZT.kiwisaver.defaultRate}%, no student loan.`,
    min: NZT.minWage.adult, minName: 'adult minimum wage', minSince: NZT.minWage.since,
    extras(rate, hours) {
      const no = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, kiwisaverPct: 0 }).annual;
      const loan = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, studentLoan: true }).annual;
      return [
        ['Not in KiwiSaver', `${nzd0(no.net / 52)} a week, or ${nzd0(no.net / 26)} a fortnight. You would also miss your employer’s contribution.`],
        ['With a student loan', loan.studentLoan ? `${nzd0(loan.studentLoan / 52)} a week in repayments, leaving ${nzd0(loan.net / 52)} a week.` : 'nothing to repay at this income.'],
        ['Holiday pay', `casual workers can be paid an extra 8% instead of annual leave, which would make ${nzd0(rate)} an hour ${nzd2(rate * 1.08)}.`],
      ];
    },
  },
  ie: {
    place: 'Ireland', short: 'Ireland', label: IET.label, m0: eur0, m2: eur2, hours: 39, partTime: [16, 20, 25, 30, 35], period: ['month', 12],
    pay: (o) => calculateIePay({ year: IE_YEAR, frequency: 'annual', ...o }), form: iePayForm, taxList: 'income tax, USC and PRSI',
    base: IE_HOURLY, hub: IE_PAY, crumb: 'Ireland', salary: IE_SALARY, amounts: IE_SALARY_AMOUNTS,
    taxes: (a) => [['Income tax (PAYE)', a.tax], ['USC', a.usc], ['PRSI', a.prsi]],
    note: `${IET.label}, single PAYE employee, no pension or rent credit.`,
    min: IET.minWage.adult, minName: 'national minimum wage', minSince: IET.minWage.since,
    extras(rate, hours, net) {
      const m = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, status: 'married' }).annual;
      const rent = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, rent: true }).annual;
      const prev = this.pay({ mode: 'hourly', rate, hoursPerWeek: hours, year: IE_YEAR - 1 }).annual;
      return [
        ['Married, one income', `${eur0(m.net / 52)} a week, ${eur0(m.net - net)} a year more than a single person.`],
        ['Renting your home', `the rent tax credit saves up to ${eur0(rent.net - net)} a year.`],
        [`Compared with ${IE_YEAR - 1}`, `${eur0(net - prev.net)} a year more after the Budget ${IET.label} changes.`],
      ];
    },
  },
};

function ratePage(region, rate) {
  const c = COUNTRIES[region];
  const { m0, m2, hours } = c;
  const [pName, pPer] = c.period;
  const at = (h, extra = {}) => c.pay({ mode: 'hourly', rate, hoursPerWeek: h, ...extra });
  const r = at(hours);
  const a = r.annual;
  const taken = c.taxes(a);
  const total = a.gross - a.net;
  const k = m0(rate);
  const kept = a.net / (hours * 52);
  const up = c.pay({ mode: 'hourly', rate: rate + 1, hoursPerWeek: hours }).annual.net - a.net;
  const near = c.amounts.reduce((best, x) => (Math.abs(x - a.gross) < Math.abs(best - a.gross) ? x : best));
  return {
    path: `${c.base}${rate}/`,
    title: fitTitle(`${k} an Hour After Tax ${c.short} ${c.label}`, 'Weekly & Yearly Pay', 'Weekly Pay', 'Net Pay'),
    h1: `${k} an hour after tax in ${c.place}`,
    description: fitDesc(`${k} an hour is ${m0(a.net / 52)} a week after tax in ${c.place} for ${hours} hours, or ${m0(a.net / pPer)} a ${pName}.`, `Yearly: ${m0(a.gross)} before tax, ${m0(a.net)} after.`),
    lead: `Working ${hours} hours a week at ${k} an hour, you take home ${m0(a.net / 52)} a week in ${c.label}, or ${m0(a.net / pPer)} a ${pName}. That is ${m0(a.gross)} a year before tax and ${m0(a.net)} after ${c.taxList}.`,
    calc: c.form({ mode: 'hourly', rate }),
    body: `<section><h2>${k} an hour: weekly, ${pName}ly and yearly pay</h2>${table(['Per', 'Before tax', 'After tax'], [['Hour', 1 / (hours * 52)], ['Week', 1 / 52], ['Fortnight', 1 / 26], ['Month', 1 / 12], ['Year', 1]].map(([l, f]) => [l, m2(a.gross * f), `<b>${m2(a.net * f)}</b>`]))}
<p class="note">${hours} hours a week, 52 paid weeks. ${c.note}</p></section>
<section><h2>What comes out of your pay</h2>${table(['', 'Per week', 'Per year', 'Share of pay'], [...taken.map(([l, v]) => [l, m0(v / 52), m0(v), pct1(v / a.gross)]), ['<b>Take-home pay</b>', `<b>${m0(a.net / 52)}</b>`, `<b>${m0(a.net)}</b>`, `<b>${pct1(a.net / a.gross)}</b>`]])}</section>
<section><h2>${k} an hour for other weekly hours</h2>${table(['Hours a week', 'Before tax / week', 'After tax / week', 'After tax / year'], [...c.partTime, hours].sort((x, y) => x - y).map((h) => { const x = at(h).annual; return [h, m0(x.gross / 52), `<b>${m0(x.net / 52)}</b>`, m0(x.net)]; }))}
<p class="note">Fewer hours are taxed less, so you keep more of each hour. If you have more than one job, the tax on the second one is higher.</p></section>
<section><h2>What changes your take-home pay</h2><ul>${c.extras(rate, hours, a.net).map(([l, t]) => `<li><b>${l}:</b> ${t}</li>`).join('')}
<li><b>A raise to ${m0(rate + 1)} an hour:</b> adds ${m0(up / 52)} a week after tax, ${m0(up)} a year.</li>
<li><b>Compared with the minimum:</b> ${k} an hour is ${m2(rate - c.min)} above the ${c.minName}, ${m2(c.min)} from ${c.minSince}.</li></ul></section>
<section><h2>Other hourly rates</h2>${links([...nearby(HOURLY_RATES[region], rate).map((x) => [`${m0(x)} an hour after tax`, `${c.base}${x}/`]), ['Hourly pay calculator', c.base], [`${m0(near)} salary after tax`, `${c.salary}${near}/`], ['Salary after tax table', c.salary], ['Take-home pay calculator', c.hub]])}</section>`,
    faq: [
      { q: `How much is ${k} an hour after tax per week in ${c.place}?`, a: `About ${m0(a.net / 52)} a week for ${hours} hours in ${c.label}, or ${m0(a.net / pPer)} a ${pName}. Before tax it is ${m0(a.gross / 52)} a week.` },
      { q: `How much is ${k} an hour per year?`, a: `${m0(a.gross)} a year before tax, at ${hours} hours a week for 52 weeks, and ${m0(a.net)} after ${c.taxList}.` },
      { q: `How much do I really keep of ${k} an hour?`, a: `About ${m2(kept)} of each hour. ${m0(total)} a year comes out for ${c.taxList}, which is ${pct1(total / a.gross)} of your pay.` },
    ],
    crumbs: [[c.crumb, c.hub], ['Hourly pay', c.base], [`${k} an hour`, null]],
  };
}

export const buildHourlyRatePages = (region) => HOURLY_RATES[region].map((rate) => ({ ...ratePage(region, rate), region, group: region }));


// ---------- Scotland ----------

function scotlandPage(amount) {
  const pay = COUNTRIES.uk.pay;
  const r = pay({ salary: amount, scotland: true });
  const a = r.annual;
  const e = pay({ salary: amount }).annual;
  const loan = pay({ salary: amount, scotland: true, plan: 'plan4' }).annual;
  const pen = pay({ salary: amount, scotland: true, pensionPct: 5 }).annual;
  const raise = pay({ salary: amount + 1000, scotland: true }).annual.net - a.net;
  const k = gbp0(amount);
  const diff = Math.round(a.net - e.net);
  const vs = diff === 0 ? 'the same as in England' : `${gbp0(Math.abs(diff))} a year ${diff > 0 ? 'more' : 'less'} than in England`;
  return {
    path: `${UK_SCOTLAND_SALARY}${amount}/`,
    title: fitTitle(`${k} After Tax in Scotland ${UKT.label}`, 'Take-Home Pay', 'Net Pay'),
    h1: `${k} after tax in Scotland`,
    description: fitDesc(`${k} after tax in Scotland is ${gbp0(a.net)} a year in ${UKT.label}, or ${gbp0(a.net / 12)} a month.`, `That is ${vs}.`),
    lead: `On a ${k} salary in Scotland you take home ${gbp0(a.net / 12)} a month (${gbp0(a.net)} a year) in ${UKT.label}, after Scottish income tax and National Insurance. That is ${vs}.`,
    calc: ukPayForm({ salary: amount, scotland: true }),
    body: `<section><h2>${k} salary breakdown in Scotland</h2>${table(['Per', 'Gross', 'Income tax', 'National Insurance', 'Take-home'], [['Year', 1], ['Month', 12], ['Week', 52]].map(([l, d]) => [l, gbp2(a.gross / d), gbp2(a.tax / d), gbp2(a.ni / d), `<b>${gbp2(a.net / d)}</b>`]))}
<p class="note">Scottish tax code S1257L, no student loan or pension. Average rate ${pct1(r.effectiveRate)}; marginal rate on your next pound ${pct1(r.marginalRate)}.</p></section>
<section><h2>Scotland or England on ${k}</h2>${table(['', 'Scotland', 'England'], [['Income tax', gbp0(a.tax), gbp0(e.tax)], ['National Insurance', gbp0(a.ni), gbp0(e.ni)], ['Take-home / year', `<b>${gbp0(a.net)}</b>`, gbp0(e.net)], ['Take-home / month', `<b>${gbp0(a.net / 12)}</b>`, gbp0(e.net / 12)]])}
<p>Scotland sets its own income tax bands; National Insurance is the same across the UK. Wales and Northern Ireland use the same income tax rates as England. See <a href="${UK_SALARY}${amount}/">${k} after tax in the rest of the UK</a>.</p></section>
<section><h2>What changes your take-home pay</h2><ul>
<li><b>With a Plan 4 (Scottish) student loan:</b> ${loan.studentLoan ? `${gbp0(loan.studentLoan / 12)} a month in repayments, leaving ${gbp0(loan.net / 12)}.` : `nothing to repay, because ${k} is below the ${gbp0(UKT.studentLoans.plan4.threshold)} threshold.`}</li>
<li><b>With a 5% workplace pension:</b> ${gbp0(pen.pension / 12)} a month goes into your pension and you take home ${gbp0(pen.net / 12)}.</li>
<li><b>A £1,000 raise:</b> you keep about ${gbp0(raise)} of it.</li></ul></section>
<section><h2>Other salaries in Scotland</h2>${links([...nearby(SCOTLAND_AMOUNTS, amount).map((x) => [`${gbp0(x)} after tax in Scotland`, `${UK_SCOTLAND_SALARY}${x}/`]), ['Scottish tax calculator', `${UK_PAY}scotland/`], ['UK salary after tax table', UK_SALARY], ['UK hourly pay calculator', UK_HOURLY]])}</section>`,
    faq: [
      { q: `How much is ${k} after tax per month in Scotland?`, a: `About ${gbp0(a.net / 12)} a month, or ${gbp0(a.net / 52)} a week, in ${UKT.label}.` },
      { q: `How much tax do I pay on ${k} in Scotland?`, a: `${gbp0(a.tax)} of Scottish income tax and ${gbp0(a.ni)} of National Insurance, ${pct1(r.effectiveRate)} of your salary. In England the income tax would be ${gbp0(e.tax)}.` },
    ],
    crumbs: [['United Kingdom', UK_PAY], ['Salary after tax', UK_SALARY], [k, `${UK_SALARY}${amount}/`], ['Scotland', null]],
  };
}

export const buildScotlandSalaryPages = () => SCOTLAND_AMOUNTS.map((amount) => ({ ...scotlandPage(amount), region: 'uk', group: 'uk' }));
