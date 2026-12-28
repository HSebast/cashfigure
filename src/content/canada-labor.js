// Canada hourly pay and overtime pages by province (/ca/hourly-paycheck-calculator/<p>/, /ca/overtime-calculator/).
// Minimum wage and overtime rules come from src/data/canada-labor.js; take-home pay from the Canadian paycheck engine.
import { PROVINCES, PROVINCE_LIST } from '../data/canada.js';
import { CA_LABOR, CA_LABOR_SOURCE, caOvertime } from '../data/canada-labor.js';
import { calculateCanadaPaycheck } from '../canada.js';
import { select, num } from '../forms.js';
import { CA_BASE, CA_HOURLY, canadaPaycheckForm, hourlyExamples, provLinks } from './canada.js';
import { fitTitle, fitDesc } from './seo.js';

export const CA_OVERTIME = '/ca/overtime-calculator/';
const cad0 = (n) => '$' + Math.round(n).toLocaleString('en-CA');
const cad2 = (n) => '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Overtime rule in plain sentences. */
export function overtimeRule(p) {
  const o = CA_LABOR[p.slug].ot;
  const when = o.daily ? `after ${o.daily} hours in a day or ${o.weekly} hours in a week` : `after ${o.weekly} hours in a week`;
  const rate = o.basis === 'minimum'
    ? `at least 1.5 times the minimum wage (${cad2(1.5 * CA_LABOR[p.slug].minWage)} an hour). The law does not require 1.5 times your own wage, so if you earn more than that, overtime may be paid at your regular rate unless your contract says otherwise`
    : 'at 1.5 times their regular wage';
  return `In ${p.name}, most employees earn overtime ${when}, paid ${rate}.${o.double ? ' ' + o.double : ''}${o.note ? ' ' + o.note : ''}`;
}

const weeklyNet = (province, year, weeklyGross) =>
  calculateCanadaPaycheck({ year, province, frequency: 'weekly', mode: 'salary', salary: weeklyGross * 52 }).perCheck.net;

export function canadaOvertimeForm({ province = null } = {}) {
  const p = province ? PROVINCES[province] : null;
  const provField = p
    ? `<input type="hidden" name="province" value="${p.slug}">`
    : select('province', 'Province or territory', Object.fromEntries(PROVINCE_LIST.map((x) => [x.slug, x.name])), 'ontario');
  return `<form class="calc" data-calc="ca-overtime" novalidate>
  <div class="grid">
    ${num('rate', 'Regular hourly wage', 25, { prefix: '$', step: '0.01' })}
    ${num('hoursPerWeek', 'Total hours worked this week', 50, { step: '0.5' })}
    ${select('basis', 'Overtime paid at', { law: 'Provincial rule', '1.5': '1.5× my wage', 2: '2× my wage (double time)' }, 'law')}
    ${provField}
  </div>
</form>
<div class="results" aria-live="polite">
  <div class="headline"><span class="label">Gross pay this week</span><strong data-out="weekly">$0</strong><span class="sub"><span data-out="otHours"></span> overtime hours at <span data-out="otRate"></span>/hour</span></div>
  <table class="breakdown"><tbody>
    <tr><td>Regular pay (<span data-out="regularHours"></span> hours)</td><td data-out="regularPay"></td></tr>
    <tr><td>Overtime pay</td><td data-out="otPay"></td></tr>
    <tr><td>Take-home pay this week, after tax, CPP and EI</td><td data-out="net"></td></tr>
    <tr class="net"><td>Overtime you keep after tax</td><td data-out="otNet"></td></tr>
  </tbody></table>
  <p class="meta" data-out="rule"></p>
</div>`;
}

function minWageSection(p, year) {
  const l = CA_LABOR[p.slug];
  const gross = l.minWage * 40 * 52;
  const r = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'weekly', mode: 'hourly', rate: l.minWage, hoursPerWeek: 40 });
  return `<section><h2>${esc(p.name)} minimum wage</h2>
<p>The general minimum wage in ${esc(p.name)} is <b>${cad2(l.minWage)} an hour</b>${l.since ? ` (since ${l.since})` : ''}${l.next ? `, rising to ${cad2(l.next[0])} on ${l.next[1]}` : ''}. Working full time (40 hours a week), that is ${cad0(gross)} a year before tax, and about <b>${cad0(r.perCheck.net)} a week</b> (${cad0(r.annual.net)} a year) after federal and provincial tax, CPP and EI in ${year}.</p>${p.slug === 'ontario' ? '<p>Two groups have their own rate from October 1, 2026: students under 18 with limited hours earn at least <b>$16.90</b> an hour, and homeworkers at least <b>$19.70</b>.</p>' : ''}</section>`;
}

const HOURS = [20, 30, 35, 37.5, 40];
const hoursRows = (p, year) => [CA_LABOR[p.slug].minWage, 20, 22.5, 25, 27.5, 30, 35, 40, 50].map((rate) => `<tr><td>${cad2(rate)}</td>${HOURS.map((h) => `<td>${cad0(weeklyNet(p.slug, year, rate * h))}</td>`).join('')}</tr>`).join('');

function hourlyPage(p, year) {
  const l = CA_LABOR[p.slug];
  const r20 = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'weekly', mode: 'hourly', rate: 20, hoursPerWeek: 40 });
  const r25 = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'weekly', mode: 'hourly', rate: 25, hoursPerWeek: 40 });
  const rMin = calculateCanadaPaycheck({ year, province: p.slug, frequency: 'weekly', mode: 'hourly', rate: l.minWage, hoursPerWeek: 40 });
  return {
    path: `${CA_HOURLY}${p.slug}/`,
    title: fitTitle(`${p.name} Hourly Paycheck Calculator ${year}`, 'Free, Wage After Tax', 'Free'),
    h1: `${p.name} Hourly Paycheck Calculator`,
    description: fitDesc(`Free ${p.name} hourly paycheck calculator for ${year}. At $25 an hour, 40 hours a week, you take home about ${cad0(r25.perCheck.net)} a week after tax, ${p.slug === 'quebec' ? 'QPP' : 'CPP'} and EI.`, `Minimum wage: ${cad2(l.minWage)}.`),
    lead: `Enter your hourly wage and hours to see your take-home pay in ${p.name} after federal tax, provincial tax, CPP and EI. Includes the ${p.name} minimum wage and overtime rules.`,
    calc: canadaPaycheckForm({ province: p.slug, mode: 'hourly', year }),
    body: `${minWageSection(p, year)}
<section><h2>${esc(p.name)} hourly pay after taxes: examples</h2>${hourlyExamples(p.slug, year)}</section>
<section><h2>Weekly take-home pay by hours worked</h2><div class="table-wrap"><table class="data"><thead><tr><th>Hourly rate</th>${HOURS.map((h) => `<th>${h} hours</th>`).join('')}</tr></thead><tbody>${hoursRows(p, year)}</tbody></table></div><p class="note">After federal and provincial tax, CPP and EI in ${year}, working the same hours all year.</p></section>
<section><h2>Overtime in ${esc(p.name)}</h2><p>${esc(overtimeRule(p))}</p><p>Use the <a href="${CA_OVERTIME}">Canadian overtime calculator</a> and pick ${esc(p.name)} to see what a long week pays.</p></section>
<section><h2>More ${esc(p.name)} calculators</h2><ul class="link-grid"><li><a href="${CA_BASE}${p.slug}/">${esc(p.name)} paycheck calculator</a></li><li><a href="${CA_OVERTIME}${p.slug}/">${esc(p.name)} overtime calculator</a></li><li><a href="/ca/mortgage-calculator/${p.slug}/">${esc(p.name)} mortgage calculator</a></li></ul></section>
<section><h2>Hourly pay in other provinces</h2>${provLinks(CA_HOURLY, 'hourly pay')}</section>`,
    faq: [
      { q: `What is the minimum wage in ${p.name}?`, a: `${cad2(l.minWage)} an hour${l.since ? ` since ${l.since}` : ''}${l.next ? `, rising to ${cad2(l.next[0])} on ${l.next[1]}` : ''}. Full time, that is about ${cad0(rMin.perCheck.net)} a week after tax, CPP and EI.` },
      { q: `How much is $20 an hour after taxes in ${p.name}?`, a: `At 40 hours a week, $20 an hour is $41,600 a year. In ${p.name} you take home about ${cad0(r20.perCheck.net)} a week, or ${cad0(r20.annual.net)} a year, in ${year}.` },
      { q: `How much is $25 an hour after taxes in ${p.name}?`, a: `At 40 hours a week, $25 an hour is $52,000 a year. In ${p.name} you take home about ${cad0(r25.perCheck.net)} a week, or ${cad0(r25.annual.net)} a year, in ${year}.` },
      { q: `When do I get overtime in ${p.name}?`, a: overtimeRule(p) },
    ],
    crumbs: [['Canada', CA_BASE], ['Hourly paycheck calculator', CA_HOURLY], [p.name, null]],
  };
}

function overtimeRows(p, year) {
  return [[20, 50], [25, 50], [30, 50], [25, 55], [25, 60]].map(([rate, hours]) => {
    const o = caOvertime({ province: p.slug, rate, hoursPerWeek: hours });
    const base = caOvertime({ province: p.slug, rate, hoursPerWeek: Math.min(hours, CA_LABOR[p.slug].ot.weekly) });
    const kept = weeklyNet(p.slug, year, o.weekly) - weeklyNet(p.slug, year, base.weekly);
    return `<tr><td>${cad2(rate)}</td><td>${hours}</td><td>${o.otHours}</td><td>${cad2(o.otRate)}</td><td><b>${cad0(o.weekly)}</b></td><td>${cad0(kept)}</td></tr>`;
  }).join('');
}

function overtimePage(p, year) {
  const l = CA_LABOR[p.slug];
  const o = caOvertime({ province: p.slug, rate: 25, hoursPerWeek: 50 });
  return {
    path: `${CA_OVERTIME}${p.slug}/`,
    title: `${p.name} Overtime Calculator ${year} – Overtime Pay After Tax`,
    h1: `${p.name} Overtime Calculator`,
    description: `Free ${p.name} overtime calculator. Overtime starts ${l.ot.daily ? `after ${l.ot.daily} hours a day or ` : 'after '}${l.ot.weekly} hours a week. See your overtime pay and how much you keep after tax, CPP and EI.`,
    lead: `Find out what your overtime pays in ${p.name} under the provincial rules, and how much of it you keep after tax, CPP and EI.`,
    calc: canadaOvertimeForm({ province: p.slug }),
    body: `<section><h2>${esc(p.name)} overtime rules</h2><p>${esc(overtimeRule(p))}</p>
<p>Overtime rules have exceptions: managers, some professionals, farm workers and several industries follow different rules or none. Your employment contract or union agreement can also give you more than the minimum.</p></section>
<section><h2>Overtime pay in ${esc(p.name)}: examples</h2><div class="table-wrap"><table class="data"><thead><tr><th>Hourly wage</th><th>Hours in the week</th><th>Overtime hours</th><th>Overtime rate</th><th>Gross pay</th><th>Overtime kept after tax</th></tr></thead><tbody>${overtimeRows(p, year)}</tbody></table></div>
<p class="note">Weekly overtime only (hours over ${l.ot.weekly}), provincial rate rule, ${year} federal and ${esc(p.name)} tax, CPP and EI, assuming the same week all year.</p></section>
${minWageSection(p, year)}
<section><h2>More ${esc(p.name)} calculators</h2><ul class="link-grid"><li><a href="${CA_HOURLY}${p.slug}/">${esc(p.name)} hourly paycheck calculator</a></li><li><a href="${CA_BASE}${p.slug}/">${esc(p.name)} paycheck calculator</a></li></ul></section>
<section><h2>Overtime in other provinces</h2>${provLinks(CA_OVERTIME, 'overtime')}</section>`,
    faq: [
      { q: `When does overtime start in ${p.name}?`, a: overtimeRule(p) },
      { q: `How much is overtime on $25 an hour in ${p.name}?`, a: `Under the ${p.name} rule, overtime on a $25 wage is paid at ${cad2(o.otRate)} an hour. A 50-hour week pays ${cad0(o.weekly)} before tax: ${o.regularHours} regular hours plus ${o.otHours} overtime hours.` },
      { q: 'Is overtime taxed more?', a: 'No. Overtime is taxed like any other pay, but it is added on top of your regular earnings, so it is taxed at your highest (marginal) rate. Employers may also withhold more on a large paycheque, which evens out when you file your return.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Overtime calculator', CA_OVERTIME], [p.name, null]],
  };
}

export function buildCanadaLaborPages(year) {
  const rows = PROVINCE_LIST.map((p) => {
    const l = CA_LABOR[p.slug];
    return `<tr><td><a href="${CA_OVERTIME}${p.slug}/">${esc(p.name)}</a></td><td>${l.ot.daily ? `${l.ot.daily} a day or ` : ''}${l.ot.weekly} a week</td><td>${l.ot.basis === 'minimum' ? '1.5× minimum wage' : '1.5× regular wage'}</td><td>${cad2(l.minWage)}</td></tr>`;
  }).join('');
  const hub = {
    path: CA_OVERTIME,
    title: `Overtime Calculator Canada ${year} – Overtime Rules by Province`,
    h1: 'Overtime Calculator (Canada)',
    description: 'Free Canadian overtime calculator. See when overtime starts in your province, what it pays and how much you keep after tax, CPP and EI.',
    lead: 'Pick your province or territory to see your overtime pay under its rules and what you keep after tax.',
    calc: canadaOvertimeForm(),
    body: `<section><h2>Overtime rules by province and territory</h2><div class="table-wrap"><table class="data"><thead><tr><th>Province or territory</th><th>Overtime after (hours)</th><th>Overtime rate</th><th>Minimum wage</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">General rules for adult employees, December 2026. Source: ${esc(CA_LABOR_SOURCE)}. Federally regulated workplaces (banks, airlines, telecoms) follow the Canada Labour Code: overtime after 8 hours a day or 40 a week.</p></section>
<section><h2>Overtime calculators by province</h2>${provLinks(CA_OVERTIME, 'overtime calculator')}</section>`,
    faq: [
      { q: 'How is overtime calculated in Canada?', a: 'Each province sets its own rule. Most pay 1.5 times the regular wage after 40 or 44 hours a week, and several also count hours over 8 in a day. New Brunswick and Newfoundland and Labrador only require 1.5 times the minimum wage, and Nova Scotia starts weekly overtime after 48 hours.' },
      { q: 'Which province has the best overtime rules?', a: 'British Columbia pays overtime after 8 hours a day or 40 a week, and double time after 12 hours in a day. Alberta, Manitoba, Saskatchewan and the three territories also have daily overtime after 8 hours.' },
    ],
    crumbs: [['Canada', CA_BASE], ['Overtime calculator', null]],
  };
  return [...PROVINCE_LIST.map((p) => hourlyPage(p, year)), hub, ...PROVINCE_LIST.map((p) => overtimePage(p, year))].map((pg) => ({ ...pg, region: 'ca', group: 'ca' }));
}
