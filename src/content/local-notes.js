// Sections that only make sense in one place: city taxes on bonuses, cross-border workers, and how a state bills property tax.
// Used by the bonus tax pages (state-money.js) and the property tax pages (ustax.js).
import { calculateBonus } from '../engine.js';

const usd0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (n) => +(n * 100).toFixed(2) + '%';
const table = (heads, rows) => `<div class="table-wrap"><table class="data"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const bonusNet = (year, state, bonus = 5000, ytdWages = 50000) => calculateBonus({ year, state, bonus, ytdWages, salary: 60000 });
const EXAMPLE = 'single filer with a $60,000 salary and $50,000 earned so far this year';

// Resident and nonresident rates. Source: City of Grand Rapids, "Other Michigan cities with income tax" (read Dec 28, 2026).
const MI_CITIES = [['Detroit', 0.024, 0.012], ['Highland Park', 0.02, 0.01], ['Grand Rapids', 0.015, 0.0075], ['Lansing, Flint, Pontiac, Saginaw and most others', 0.01, 0.005]];

const compare = (year, slugs) => table(['Where', 'State tax and payroll premiums', 'You keep of $5,000'], slugs.map(([slug, name]) => { const r = bonusNet(year, slug); return [name, usd0(r.state), `<b>${usd0(r.net)}</b>`]; }));

export const BONUS_LOCAL = {
  'new-york': (year) => {
    const rows = [1000, 5000, 10000, 25000].map((b) => { const n = bonusNet(year, 'new-york', b).net; return [usd0(b), usd0(n), `<b>${usd0(n - b * 0.0425)}</b>`, usd0(n - b * 0.005)]; });
    return `<section><h2>Bonus after taxes in New York City and Yonkers</h2><p>City residents have more withheld from a bonus: 4.25% in New York City and 0.5% in Yonkers, on top of the 11.7% state rate. If you live in the city, a $5,000 bonus loses another ${usd0(212.5)}.</p>
${table(['Bonus', 'Outside the city', 'New York City resident', 'Yonkers resident'], rows)}<p class="note">What you keep after federal, FICA, state and city withholding. ${year}, ${EXAMPLE}. People who work in New York City but live elsewhere do not pay the city resident tax.</p></section>`;
  },
  michigan: (year) => {
    const n = bonusNet(year, 'michigan').net;
    return `<section><h2>Bonus after city tax in Detroit, Grand Rapids and other cities</h2><p>About two dozen Michigan cities tax wages, and that includes bonuses. Residents pay the full rate; people who work in the city but live outside it pay half.</p>
${table(['City', 'Resident rate', 'Kept of $5,000 (resident)', 'Nonresident rate', 'Kept of $5,000 (nonresident)'], MI_CITIES.map(([c, r, nr]) => [c, pct(r), `<b>${usd0(n - 5000 * r)}</b>`, pct(nr), usd0(n - 5000 * nr)]))}<p class="note">After federal, FICA, Michigan and city tax, before any city exemption. ${year}, ${EXAMPLE}. City rates from the City of Grand Rapids list of Michigan cities with an income tax.</p></section>`;
  },
  'new-jersey': (year) => `<section><h2>Live in New Jersey, work in New York?</h2><p>New York taxes pay earned there, so a New York employer usually withholds New York's 11.7% on your bonus instead of New Jersey tax. You then file in both states, and New Jersey gives you a credit for tax paid to New York on the same income.</p>
${compare(year, [['new-jersey', 'Bonus from a New Jersey job'], ['new-york', 'Bonus from a New York job']])}<p class="note">Withheld from the bonus, not the final bill. ${year}, ${EXAMPLE}.</p></section>
<section><h2>Late-year bonuses and New Jersey payroll deductions</h2><p>New Jersey unemployment (0.425%) stops once you have earned $44,800 in the year. Disability and family leave stop at $171,100. A December bonus is often past the first limit, so slightly more of it reaches you than one paid in January.</p>
${table(['Earned so far this year', 'New Jersey tax and premiums on $5,000', 'You keep'], [10000, 50000, 175000].map((y) => { const r = bonusNet(year, 'new-jersey', 5000, y); return [usd0(y), usd0(r.state), `<b>${usd0(r.net)}</b>`]; }))}<p class="note">${year}, single filer, New Jersey income tax figured at a $60,000 salary.</p></section>`,
  massachusetts: (year) => `<section><h2>Massachusetts bonus vs. New Hampshire, Rhode Island and Connecticut</h2><p>Where the job is matters. New Hampshire has no tax on wages, but New Hampshire residents who work in Massachusetts still owe Massachusetts tax on pay for that work.</p>
${compare(year, [['massachusetts', 'Massachusetts'], ['new-hampshire', 'New Hampshire'], ['rhode-island', 'Rhode Island'], ['connecticut', 'Connecticut']])}<p class="note">${year}, ${EXAMPLE}.</p></section>
<section><h2>Large bonuses and the 4% surtax</h2><p>Massachusetts adds a 4% surtax on yearly income above $1,107,750 in 2026. A bonus that takes you over that line is taxed at 9% on the part above it. Paid Family and Medical Leave (0.46%) also comes out of bonuses until your wages reach $184,500.</p></section>`,
  'washington-dc': (year) => `<section><h2>Working in D.C. but living in Maryland or Virginia</h2><p>D.C. taxes only its residents' wages. If you commute from Maryland or Virginia, your bonus is taxed by the state where you live, not by D.C.</p>
${compare(year, [['washington-dc', 'Washington, D.C. resident'], ['maryland', 'Maryland resident (before county tax)'], ['virginia', 'Virginia resident']])}<p class="note">${year}, ${EXAMPLE}. Maryland counties and Baltimore City add their own income tax.</p></section>`,
};

export const PROPERTY_LOCAL = {
  california: () => {
    const rows = [0, 5, 10, 20, 30].map((y) => { const v = 500000 * 1.02 ** y; return [y ? `After ${y} years` : 'Year of purchase', usd0(v), `<b>${usd0(v * 0.011)}</b>`]; });
    return `<section><h2>How Proposition 13 changes your bill over time</h2><p>Your tax follows the price you paid, not today's market value. The assessed value can rise at most 2% a year until the home changes owners or you build something new. For a home bought at $500,000:</p>
${table(['Time since purchase', 'Highest assessed value', 'Tax at 1.1%'], rows)}<p class="note">1% base rate plus an example 0.1% for local bonds. Enter your assessed value, not the market price, to estimate your own bill.</p></section>
<section><h2>California property tax due dates</h2>${table(['Installment', 'Due', 'Late after'], [['First', 'November 1', 'December 10'], ['Second', 'February 1', 'April 10']])}<ul><li><b>Homeowners' exemption:</b> takes $7,000 off the assessed value of your main home, about $70 a year. File with the county assessor by February 15.</li><li><b>Just bought?</b> Expect a separate supplemental bill for the difference between the seller's assessed value and your price. It is usually not paid from your mortgage escrow account.</li></ul><p class="note">Dates from the State of California property tax calendar.</p></section>`;
  },
  wisconsin: () => `<section><h2>Credits that lower a Wisconsin property tax bill</h2><ul><li><b>Lottery and gaming credit:</b> for Wisconsin residents who own and live in the home on January 1. The amount changes every year and depends on your school tax rate. If it is missing from your bill, apply with your local treasurer by January 31, or file a late claim with the Department of Revenue by October 1.</li><li><b>First dollar credit:</b> applied automatically to properties with a building on them.</li><li><b>School levy tax credit:</b> already included in the bill you receive.</li><li><b>Homestead credit:</b> an income-based credit for homeowners and renters, claimed with your state tax return.</li></ul><p class="note">Lottery credit rules from the Wisconsin Department of Revenue. The averages on this page do not subtract credits you claim yourself.</p></section>`,
};
