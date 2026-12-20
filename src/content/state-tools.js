// Per-state hourly and overtime pages. Every number on these pages is computed from the state's own tax
// rules and labor data (minimum wage, overtime law), so each page answers questions specific to that state.
import { STATES } from '../data/states.js';
import { LABOR, minimumWage, FEDERAL_MIN_WAGE } from '../data/labor.js';
import { calculatePaycheck } from '../engine.js';
import { paycheckForm, overtimeForm } from '../forms.js';
import { fitTitle, fitDesc } from './seo.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const usd2 = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct0 = (n) => Math.round(n * 100) + '%';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const weekly = (state, year, rate, hoursPerWeek, overtimeHours = 0) =>
  calculatePaycheck({ year, state, status: 'single', frequency: 'weekly', mode: 'hourly', rate, hoursPerWeek, overtimeHours });

/** Overtime rule in one sentence, for states that only follow the federal rule. */
function overtimeRule(st) {
  const ot = LABOR[st.slug].overtime;
  if (ot.note) return ot.note;
  return `${st.name} follows the federal Fair Labor Standards Act: non-exempt workers earn time and a half for every hour over 40 in a workweek. There is no daily overtime rule, so a long shift only earns overtime once the week passes 40 hours.`;
}

const hasDaily = (st) => !!LABOR[st.slug].overtime.daily;

/** Bonus and 1099 pages exist only where the state taxes income; elsewhere they would repeat the federal page. */
export const hasStateTaxPages = (st) => st.tax.type !== 'none';

/** Links to the other calculators for this state (shared by all per-state pages). */
export function relatedLinks(st, current) {
  const links = [
    ['paycheck', `/paycheck-calculator/${st.slug}/`, `${st.name} paycheck calculator`],
    ['hourly', `/hourly-paycheck-calculator/${st.slug}/`, `${st.name} hourly paycheck calculator`],
    ['overtime', `/overtime-calculator/${st.slug}/`, `${st.name} overtime calculator`],
    ['mortgage', `/mortgage-calculator/${st.slug}/`, `${st.name} mortgage calculator`],
    ['property', `/property-tax-calculator/${st.slug}/`, `${st.name} property tax calculator`],
    ['cgt', `/capital-gains-tax-calculator/${st.slug}/`, `${st.name} capital gains tax calculator`],
    ...(hasStateTaxPages(st) ? [
      ['bonus', `/bonus-tax-calculator/${st.slug}/`, `${st.name} bonus tax calculator`],
      ['1099', `/self-employment-tax-calculator/${st.slug}/`, `${st.name} 1099 tax calculator`],
    ] : []),
  ].filter(([k]) => k !== current);
  return `<section><h2>More ${esc(st.name)} calculators</h2><ul class="link-grid">${links.map(([, h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul></section>`;
}

function rateList(mw) {
  const base = [15, 18, 20, 22, 25, 30, 35, 40, 50].filter((r) => r > mw + 0.5);
  return [mw, ...base].slice(0, 9);
}

export function stateHourlyPage(st, year, YEAR_LABEL) {
  const lab = LABOR[st.slug];
  const mw = minimumWage(st.slug, year);
  const next = minimumWage(st.slug, year + 1);
  const noTax = st.tax.type === 'none';
  const mwRun = weekly(st.slug, year, mw, 40);
  const r20 = weekly(st.slug, year, 20, 40);
  const ptRate = mw >= 18 ? 25 : 20;

  const rows = rateList(mw).map((rate) => {
    const r = weekly(st.slug, year, rate, 40);
    return `<tr><td>${usd2(rate)}${rate === mw ? ' <small>(minimum)</small>' : ''}</td><td>${usd0(r.annual.gross)}</td><td><b>${usd0(r.perCheck.net)}</b></td><td>${usd0(r.annual.net / 26)}</td><td>${usd0(r.annual.net)}</td><td>${usd2(r.annual.net / 2080)}</td></tr>`;
  }).join('');
  const ptRows = [20, 25, 30, 35, 40, 45].map((h) => {
    const r = weekly(st.slug, year, ptRate, Math.min(h, 40), Math.max(0, h - 40));
    return `<tr><td>${h}${h > 40 ? ` <small>(${h - 40} overtime)</small>` : ''}</td><td>${usd0(r.perCheck.gross)}</td><td><b>${usd0(r.perCheck.net)}</b></td><td>${usd0(r.annual.net / 12)}</td></tr>`;
  }).join('');

  const mwText = mw === FEDERAL_MIN_WAGE && lab.minWage[year] <= FEDERAL_MIN_WAGE
    ? `${st.name} uses the federal minimum wage of ${usd2(mw)} an hour in ${year}.`
    : `The ${st.name} minimum wage is ${usd2(mw)} an hour in ${year}.`;
  const nextText = next !== mw && year + 1 in lab.minWage ? ` It rises to ${usd2(next)} on January 1, ${year + 1}.` : '';

  const faq = [
    { q: `What is the minimum wage in ${st.name} in ${year}?`, a: `${mwText}${nextText} ${lab.minWageNote || ''}`.trim() },
    { q: `How much is minimum wage after taxes in ${st.name}?`, a: `Working 40 hours a week at ${usd2(mw)}, you earn ${usd0(mwRun.annual.gross)} a year before taxes. A single filer takes home about ${usd0(mwRun.perCheck.net)} a week, or ${usd0(mwRun.annual.net)} a year, after federal income tax, Social Security and Medicare${noTax ? '' : ` and ${st.name} income tax`}.` },
    { q: `How much is $20 an hour after taxes in ${st.name}?`, a: `$20 an hour for 40 hours a week is $41,600 a year. In ${st.name}, a single filer takes home about ${usd0(r20.perCheck.net)} a week, ${usd0(r20.annual.net / 26)} every two weeks or ${usd0(r20.annual.net)} a year in ${year}. That is ${usd2(r20.annual.net / 2080)} an hour after taxes.` },
    { q: `When do hourly workers get overtime in ${st.name}?`, a: overtimeRule(st) },
  ];

  const body = `
<section><h2>${esc(st.name)} minimum wage</h2>
<p>${esc(mwText + nextText)} At that rate a full-time job (40 hours a week, 52 weeks) pays ${usd0(mwRun.annual.gross)} a year before taxes, and a single filer takes home about <b>${usd0(mwRun.perCheck.net)} a week</b>${noTax ? ` because ${esc(st.name)} has no state income tax` : ''}.</p>
${lab.minWageNote ? `<p>${esc(lab.minWageNote)}</p>` : ''}</section>
<section><h2>Hourly wage after taxes in ${esc(st.name)}</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Hourly rate</th><th>Gross / year</th><th>Take-home / week</th><th>Every 2 weeks</th><th>Take-home / year</th><th>After-tax per hour</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<p class="note">${year} tax year, 40 hours a week, 52 weeks, single filer, standard deduction${st.localTax ? ', no local income tax' : ''}. "After-tax per hour" is take-home pay divided by 2,080 hours.</p></section>
<section><h2>Part-time and full-time pay at ${usd0(ptRate)} an hour</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Hours a week</th><th>Gross / week</th><th>Take-home / week</th><th>Take-home / month</th></tr></thead>
<tbody>${ptRows}</tbody></table></div>
<p class="note">Hours over 40 are paid at time and a half${hasDaily(st) ? `. ${esc(st.name)} can also require overtime for long days, see below` : ''}.</p></section>
<section><h2>Overtime for hourly workers in ${esc(st.name)}</h2><p>${esc(overtimeRule(st))} The <a href="/overtime-calculator/${st.slug}/">${esc(st.name)} overtime calculator</a> shows how much of your overtime you keep after taxes.</p></section>
<section><h2>What comes out of an hourly paycheck in ${esc(st.name)}</h2><ul>
<li><b>Federal income tax</b>, figured on your yearly pay after the standard deduction.</li>
<li><b>Social Security and Medicare</b>: 6.2% and 1.45% of every dollar you earn.</li>
<li><b>${noTax ? 'No state income tax.' : `${esc(st.name)} income tax.`}</b> ${esc(st.facts[0])}</li>
${st.payroll ? `<li><b>State payroll premiums.</b> ${esc(st.facts.find((f) => /SDI|FAMLI|Paid Family|Paid Leave|unemployment|disability/i.test(f)) || 'Small employee-paid premiums for state programs.')}</li>` : ''}
${st.localTax ? `<li><b>Local tax.</b> ${esc(st.localTax.help || st.localHelp)}</li>` : ''}
</ul></section>
${relatedLinks(st, 'hourly')}`;

  return {
    path: `/hourly-paycheck-calculator/${st.slug}/`,
    title: fitTitle(`${st.name} Hourly Paycheck Calculator ${year}`, 'Free, After Taxes', 'Free'),
    h1: `${st.name} Hourly Paycheck Calculator`,
    description: fitDesc(`Free ${st.name} hourly paycheck calculator. At $20 an hour, 40 hours a week, you take home about ${usd0(r20.perCheck.net)} a week after taxes.`, 'Try your own rate and hours.', mwText),
    lead: `Enter your hourly rate and hours to see your take-home pay in ${st.name} after federal${noTax ? '' : ', state'} and FICA taxes. ${mwText}`,
    calc: paycheckForm({ state: st.slug, mode: 'hourly', year }),
    body,
    faq,
    group: 'state-hourly',
    navLabel: `${st.name} hourly`,
    crumbs: [['Hourly paycheck calculator', '/hourly-paycheck-calculator/'], [st.name, null]],
  };
}

function dailyExample(st, year) {
  const ot = LABOR[st.slug].overtime;
  if (!ot.daily) return '';
  const rate = st.slug === 'nevada' ? 16 : 25;
  if (ot.daily === 8) {
    const fedGross = rate * 40;
    const stateGross = rate * 32 + rate * 1.5 * 8;
    return `<section><h2>Daily overtime example</h2><p>Say you earn ${usd2(rate)} an hour and work four 10-hour days (40 hours). Under the federal rule alone you would earn no overtime, so the week pays ${usd0(fedGross)}. Under ${esc(st.name)}'s daily rule, the 2 hours past 8 each day are overtime: 32 regular hours plus 8 overtime hours pays <b>${usd0(stateGross)}</b>, ${usd0(stateGross - fedGross)} more.${st.slug === 'nevada' ? ' In Nevada the daily rule applies only to workers paid less than $18.00 an hour who have not agreed to a four-day, 10-hour schedule.' : ''}</p>
<p>In the calculator above, enter those daily overtime hours as overtime hours per week.</p></section>`;
  }
  const stateGross = rate * 36 + rate * 1.5 * 3;
  return `<section><h2>Daily overtime example</h2><p>Say you earn ${usd2(rate)} an hour and work three 13-hour shifts (39 hours). The federal rule pays no overtime because the week stays under 40 hours. Under ${esc(st.name)}'s 12-hour rule, the 13th hour of each shift is overtime: 36 regular hours plus 3 overtime hours pays <b>${usd0(stateGross)}</b> instead of ${usd0(rate * 39)}.</p></section>`;
}

export function stateOvertimePage(st, year, YEAR_LABEL) {
  const lab = LABOR[st.slug];
  const mw = minimumWage(st.slug, year);
  const noTax = st.tax.type === 'none';
  const keep = (rate) => {
    const a = weekly(st.slug, year, rate, 40, 10);
    const b = weekly(st.slug, year, rate, 40, 0);
    const otGross = rate * 1.5 * 10;
    const kept = a.perCheck.net - b.perCheck.net;
    return { otGross, kept, share: kept / otGross };
  };
  const rates = [mw, 20, 25, 30, 40].filter((r, i, a) => i === 0 || r > mw + 0.5).filter((r, i, a) => a.indexOf(r) === i);
  const rows = rates.map((rate) => {
    const k = keep(rate);
    return `<tr><td>${usd2(rate)}${rate === mw ? ' <small>(minimum)</small>' : ''}</td><td>${usd2(rate * 1.5)}</td><td>${usd0(k.otGross)}</td><td><b>${usd0(k.kept)}</b></td><td>${pct0(k.share)}</td></tr>`;
  }).join('');
  const k25 = keep(25);
  const daily = hasDaily(st);
  const ruleShort = daily
    ? `${st.name} is one of the few states with daily overtime: ${lab.overtime.daily === 8 ? 'after 8 hours in a day' : 'after 12 hours in a day'}, as well as after 40 hours in a week.`
    : lab.overtime.weekly !== 40
      ? `${st.name} law sets overtime at ${lab.overtime.weekly} hours, but the federal 40-hour rule covers most jobs.`
      : `${st.name} follows the federal rule: time and a half after 40 hours in a workweek.`;

  const stateTax = noTax
    ? `${st.name} has no state income tax, so overtime is only reduced by federal income tax, Social Security and Medicare. That is why workers here keep more of each overtime dollar than in most states.`
    : `${st.name} income tax generally applies to overtime pay like other wages, and this calculator includes it. ${lab.overtimeStateTax || ''}`.trim();

  const faq = [
    { q: `Does ${st.name} have daily overtime?`, a: daily ? overtimeRule(st) : `No. ${st.name} does not require overtime for long days. ${lab.overtime.weekly === 40 ? 'Overtime is due once you work more than 40 hours in a workweek, at 1.5 times your regular rate.' : overtimeRule(st)}` },
    { q: `What is time and a half on the ${st.name} minimum wage?`, a: `With a ${year} minimum wage of ${usd2(mw)} an hour, time and a half is at least ${usd2(mw * 1.5)} an hour${lab.overtime.doubleTime ? ` and double time is ${usd2(mw * 2)}` : ''}.` },
    { q: `How much of my overtime do I keep after taxes in ${st.name}?`, a: `At $25 an hour, 10 overtime hours a week pay ${usd0(k25.otGross)} before taxes. A single filer in ${st.name} keeps about ${usd0(k25.kept)} of that, or ${pct0(k25.share)}, after federal income tax (with the no tax on overtime deduction), Social Security${noTax ? ' and Medicare' : `, Medicare and ${st.name} income tax`}.` },
    { q: `Is overtime tax-free in ${st.name}?`, a: `Only partly. The federal deduction removes the extra half of time-and-a-half pay from federal income tax (up to $12,500 a year, or $25,000 for married couples) for 2025 through 2028. Social Security and Medicare still apply. ${stateTax}` },
  ];

  const body = `
<section><h2>${esc(st.name)} overtime law</h2><ul>
<li>${esc(overtimeRule(st))}</li>
<li>Overtime is paid at 1.5 times your regular rate. At the ${year} ${esc(st.name)} minimum wage of ${usd2(mw)}, that is at least ${usd2(mw * 1.5)} an hour.</li>
${lab.exempt ? `<li>${esc(lab.exempt)}</li>` : '<li>Salaried workers can be exempt from overtime if they earn at least $684 a week ($35,568 a year) and do executive, administrative or professional work, under the federal rule that applies in this state.</li>'}
<li>Your employer cannot avoid overtime by averaging hours over two weeks: each workweek counts on its own.</li>
</ul></section>
${dailyExample(st, year)}
<section><h2>How much overtime you keep in ${esc(st.name)}</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Regular rate</th><th>Overtime rate</th><th>10 overtime hours</th><th>You keep</th><th>Share kept</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<p class="note">Per week, on top of 40 regular hours, ${year} tax year, single filer, with the federal no tax on overtime deduction${st.localTax ? ', no local income tax' : ''}.</p></section>
<section><h2>Is overtime taxed in ${esc(st.name)}?</h2>
<p>For federal income tax, the "no tax on overtime" deduction lets you deduct the premium part of your overtime (the extra half in time and a half) for 2025 through 2028, up to $12,500 a year ($25,000 married filing jointly). It phases out above $150,000 of income ($300,000 joint). Social Security and Medicare still apply to every overtime dollar.</p>
<p>${esc(stateTax)}</p></section>
${relatedLinks(st, 'overtime')}`;

  return {
    path: `/overtime-calculator/${st.slug}/`,
    title: fitTitle(`${st.name} Overtime Calculator ${year}`, 'Free, Overtime Pay After Taxes', 'Free, Pay After Taxes', 'Free'),
    h1: `${st.name} Overtime Calculator`,
    description: fitDesc(`Free ${st.name} overtime calculator. 10 overtime hours at $25 an hour pay ${usd0(k25.otGross)}; you keep about ${usd0(k25.kept)} after taxes.`, ruleShort),
    lead: `${ruleShort} Enter your rate and overtime hours to see your overtime pay and what you keep after federal${noTax ? '' : `, ${st.name}`} and FICA taxes.`,
    calc: overtimeForm({ year, state: st.slug }),
    body,
    faq,
    group: 'state-overtime',
    navLabel: `${st.name} overtime`,
    crumbs: [['Overtime calculator', '/overtime-calculator/'], [st.name, null]],
  };
}

export function stateLinkGrid(STATE_LIST, base, suffix) {
  return `<ul class="link-grid">${STATE_LIST.map((s) => `<li><a href="${base}${s.slug}/">${esc(s.name)} ${suffix}</a></li>`).join('')}</ul>`;
}
