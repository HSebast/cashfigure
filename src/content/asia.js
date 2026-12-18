// More pages for /sg/ and /in/: CPF, GST, stamp duty, TDSR, HDB loan and SRS in Singapore; SIP, lumpsum, PPF, FD, RD, GST,
// HRA, gratuity, EPF, NPS and Sukanya Samriddhi in India. Each page targets the "<topic> calculator" phrase people type.
// Math in src/asia.js, figures and sources noted there.
import { select, num } from '../forms.js';
import { money, table, tr, form, headline, breakdown, schedule, warn, links } from './intl.js';
import {
  SG_CPF, sgCpfContribution, SG_GST, SG_BSD, SG_ABSD, sgStampDuty, SG_LOAN_RULES, sgTdsr, sgHdbLoan, SG_SRS, sgSrs,
  IN_RATES, sip, lumpsum, ppf, fd, rd, inGst, hra, gratuity, epf, nps, ssy,
} from '../asia.js';
import { SG_TAX } from '../emerging.js';
import { EP, EM_REGIONS } from './emerging.js';

export const AP = {
  sgCpf: '/sg/cpf-calculator/', sgGst: '/sg/gst-calculator/', sgStamp: '/sg/stamp-duty-calculator/', sgTdsr: '/sg/tdsr-calculator/', sgHdb: '/sg/hdb-loan-calculator/', sgSrs: '/sg/srs-calculator/',
  inSip: '/in/sip-calculator/', inLump: '/in/lumpsum-calculator/', inPpf: '/in/ppf-calculator/', inFd: '/in/fd-calculator/', inRd: '/in/rd-calculator/', inGst: '/in/gst-calculator/',
  inHra: '/in/hra-calculator/', inGratuity: '/in/gratuity-calculator/', inEpf: '/in/epf-calculator/', inNps: '/in/nps-calculator/', inSsy: '/in/sukanya-samriddhi-calculator/',
};
export const ASIA_LINKS = {
  sg: [['CPF contribution calculator', AP.sgCpf], ['GST calculator', AP.sgGst], ['Stamp duty calculator (BSD & ABSD)', AP.sgStamp], ['TDSR calculator', AP.sgTdsr], ['HDB loan calculator', AP.sgHdb], ['SRS tax savings calculator', AP.sgSrs]],
  in: [['SIP calculator', AP.inSip], ['Lumpsum calculator', AP.inLump], ['PPF calculator', AP.inPpf], ['FD calculator', AP.inFd], ['RD calculator', AP.inRd], ['GST calculator', AP.inGst], ['HRA calculator', AP.inHra], ['Gratuity calculator', AP.inGratuity], ['EPF calculator', AP.inEpf], ['NPS calculator', AP.inNps], ['Sukanya Samriddhi calculator', AP.inSsy]],
};
// Add the new pages to the country menu, footer and "More calculators" lists of the existing /sg/ and /in/ pages.
for (const c of ['sg', 'in']) for (const l of ASIA_LINKS[c]) if (!EM_REGIONS[c].links.some(([, h]) => h === l[1])) EM_REGIONS[c].links.push(l);

const SGD = money('$', 'en-SG'), INR = money('₹', 'en-IN');
const pct1 = (n) => n.toFixed(1) + '%';
const pct2 = (n) => n.toFixed(2) + '%';
const lakh = (n) => (n >= 10000000 ? `₹${+(n / 10000000).toFixed(2)} crore` : `₹${+(n / 100000).toFixed(2)} lakh`);
const SG_CRUMB = ['Singapore', EP.sgPay], IN_CRUMB = ['India', EP.inPay];
const sgMore = (self) => links('More Singapore calculators', EM_REGIONS.sg.links, self);
const inMore = (self) => links('More Indian calculators', EM_REGIONS.in.links, self);

// ======================= Singapore =======================

const SG_AGE_LABEL = { below55: '55 and below', age55: 'Above 55 to 60', age60: 'Above 60 to 65', age65: 'Above 65 to 70', over70: 'Above 70' };
const SG_AGE_SAMPLE = { below55: 30, age55: 58, age60: 62, age65: 68, over70: 72 };

function sgCpfPage() {
  const ex = sgCpfContribution({ monthly: 6000, age: 30 });
  const rateRows = Object.keys(SG_AGE_LABEL).map((k) => {
    const [a6, b6] = SG_CPF.rates[2026][k], [a7, b7] = SG_CPF.rates[2027][k];
    return tr([SG_AGE_LABEL[k], `${+(b7 * 100).toFixed(1)}%`, `${+(a7 * 100).toFixed(1)}%`, `<b>${+((a7 + b7) * 100).toFixed(1)}%</b>`, `${+((a6 + b6) * 100).toFixed(1)}%`]);
  }).join('');
  const salRows = [3000, 4000, 5000, 6000, 8000, 10000].map((m) => { const r = sgCpfContribution({ monthly: m, age: 30 }); return tr([SGD.m0(m), SGD.m0(r.monthly.employee), SGD.m0(r.monthly.employer), SGD.m0(r.monthly.total), SGD.m0(r.monthly.takeHome)]); }).join('');
  return {
    path: AP.sgCpf, title: 'CPF Contribution Calculator 2027 – Employee, Employer & Allocation', h1: 'CPF contribution calculator',
    description: `Free CPF calculator for 2026 and 2027. See your and your employer’s CPF contributions and how they are split between OA, SA/RA and MediSave. On $6,000 a month at 30: ${SGD.m0(ex.monthly.employee)} from you and ${SGD.m0(ex.monthly.employer)} from your employer.`,
    lead: 'Enter your monthly salary, bonus and age to see the CPF you and your employer pay, your take-home pay and the amount credited to each CPF account.',
    calc: form('sg-cpf', [
      num('monthly', 'Monthly salary (ordinary wages)', 6000, { prefix: '$', step: '100' }),
      num('bonus', 'Bonus for the year (additional wages)', 6000, { prefix: '$', step: '500' }),
      num('age', 'Your age', 30, { step: '1' }),
      select('cpfYear', 'Year', { 2027: '2027 (from 1 January)', 2026: '2026' }, 2027),
    ], [
      headline('Total CPF per month', 'total', 'You <span data-out="employee"></span> · employer <span data-out="employer"></span> · rates <span data-out="rates"></span>'),
      breakdown([['Take-home pay after CPF', 'takeHome', 'net'], ['Ordinary Account (OA)', 'oa'], ['<span data-out="saLabel">Special Account (SA)</span>', 'sa'], ['MediSave Account (MA)', 'ma'], ['CPF on your bonus', 'bonusCpf'], ['Total CPF for the year', 'annualTotal'], ['Your share for the year (tax relief)', 'annualEmployee']]),
      warn,
    ].join('\n')),
    body: `<section><h2>CPF contribution rates 2027</h2>${table(['Age', 'Employer', 'Employee', 'Total 2027', 'Total 2026'], rateRows)}<p class="note">For Singapore citizens and permanent residents from their 3rd year, with monthly wages above $750. Rates for workers above 55 to 65 go up again from 1 January 2027. Source: CPF Board, contribution rates from 1 January 2026 and 2027.</p></section>
<section><h2>CPF by salary (age 55 and below)</h2>${table(['Monthly salary', 'You pay (20%)', 'Employer (17%)', 'Total (37%)', 'Take-home'], salRows)}</section>
<section><h2>How CPF is worked out</h2><ul><li>CPF is paid on ordinary wages up to the <b>${SGD.m0(SG_CPF.owCeiling)} monthly ceiling</b>. Above it, no CPF is due on the extra.</li><li>Bonuses (additional wages) attract CPF only up to the <b>annual ceiling</b> of ${SGD.m0(SG_CPF.annualCeiling)} minus the ordinary wages for the year.</li><li>The total is rounded to the nearest dollar and your share is rounded down; your employer pays the rest.</li><li>From 55, the Special Account is closed: its share goes to the Retirement Account until you reach the Full Retirement Sum, then to the OA.</li><li>CPF interest: 2.5% on the OA and 4% on the SA, MA and RA, plus extra interest on the first $60,000.</li></ul><p>For tax and take-home pay together, use the <a href="${EP.sgPay}">take-home pay calculator</a>.</p></section>
${sgMore(AP.sgCpf)}`,
    faq: [
      { q: 'How much CPF do I pay?', a: `Up to age 55 you pay 20% of your salary and your employer adds 17%, on wages up to ${SGD.m0(SG_CPF.owCeiling)} a month. On $6,000 that is ${SGD.m0(ex.monthly.employee)} from you and ${SGD.m0(ex.monthly.employer)} from your employer.` },
      { q: 'What is the CPF salary ceiling in 2027?', a: `${SGD.m0(SG_CPF.owCeiling)} a month for ordinary wages and ${SGD.m0(SG_CPF.annualCeiling)} a year for all wages, including bonuses.` },
      { q: 'What changes in CPF rates in 2027?', a: 'For workers above 55 to 60 the total rate rises from 34% to 35.5%, and above 60 to 65 from 25% to 26%. Rates for workers 55 and below stay at 37%.' },
      { q: 'Do foreigners pay CPF?', a: 'No. CPF applies only to Singapore citizens and permanent residents. New PRs pay lower graduated rates in their first two years.' },
    ],
    crumbs: [SG_CRUMB, ['CPF calculator', null]],
  };
}

function sgGstPage() {
  const rows = [10, 50, 100, 500, 1000, 5000].map((a) => tr([SGD.m2(a), SGD.m2(a * SG_GST / 100), SGD.m2(a * (1 + SG_GST / 100)), SGD.m2(a - a / (1 + SG_GST / 100))])).join('');
  return {
    path: AP.sgGst, title: 'GST Calculator Singapore (9%) – Add or Remove GST', h1: 'GST calculator (Singapore)',
    description: 'Free Singapore GST calculator at the 9% rate. Add GST to a price or work out the GST included in a total. $100 plus GST is $109; the GST in $109 is $9.',
    lead: 'Add 9% GST to a price, or remove it from a GST-inclusive amount to find the price before tax.',
    calc: form('sg-gst', [
      num('amount', 'Amount', 100, { prefix: '$', step: '0.01' }),
      `<input type="hidden" name="rate" value="${SG_GST}">`,
      select('mode', 'The amount is', { add: 'Before GST (add GST)', remove: 'Including GST (remove GST)' }, 'add'),
    ], [
      headline('<span data-out="grossLabel">Total</span>', 'headline'),
      breakdown([['Price before GST', 'net'], ['GST (9%)', 'tax'], ['Price including GST', 'gross', 'net']]),
    ].join('\n')),
    body: `<section><h2>GST at 9%</h2>${table(['Price before GST', 'GST', 'Price with GST', 'GST inside that price'], rows)}<p class="note">To remove GST, divide the total by 1.09; the GST included is 9/109 of the total. Source: IRAS, current GST rates.</p></section>
<section><h2>GST in Singapore</h2><ul><li>The standard rate has been <b>9% since 1 January 2024</b> (8% in 2023, 7% before).</li><li>Businesses must register for GST once their taxable turnover exceeds $1 million a year.</li><li>Prices shown to consumers must include GST.</li><li>Exports and international services are zero-rated; residential rent, sale of homes and most financial services are exempt.</li><li>Tourists can claim back GST on purchases of $100 or more at shops in the eTRS scheme.</li></ul></section>
${sgMore(AP.sgGst)}`,
    faq: [
      { q: 'How do I calculate 9% GST?', a: 'Multiply the price by 0.09 for the GST, or by 1.09 for the total. $250 plus GST: $22.50 GST, $272.50 total.' },
      { q: 'How do I remove GST from a price?', a: 'Divide the GST-inclusive price by 1.09. The GST in $109 is $9.' },
      { q: 'When did GST go up to 9%?', a: 'On 1 January 2024. It went from 7% to 8% on 1 January 2023 and to 9% a year later.' },
    ],
    crumbs: [SG_CRUMB, ['GST calculator', null]],
  };
}

const SG_BUYERS = { citizen: 'Singapore citizen', pr: 'Permanent resident', foreigner: 'Foreigner', entity: 'Company or trust' };
function sgStampPage() {
  const ex = sgStampDuty({ price: 1500000 });
  const bandRows = SG_BSD.map(([upper, rate], i) => { const lower = i ? SG_BSD[i - 1][0] : 0; return tr([upper === Infinity ? `Above ${SGD.m0(lower)}` : `${i ? 'Next' : 'First'} ${SGD.m0(upper - lower)}`, `${rate * 100}%`]); }).join('');
  const absdRows = Object.entries(SG_ABSD).map(([k, r]) => tr([SG_BUYERS[k], `${r[0] * 100}%`, `${r[1] * 100}%`, `${r[2] * 100}%`])).join('');
  const priceRows = [500000, 800000, 1000000, 1500000, 2000000, 3000000].map((p) => { const c = sgStampDuty({ price: p }), s = sgStampDuty({ price: p, count: 2 }), pr = sgStampDuty({ price: p, buyer: 'pr' }); return tr([SGD.m0(p), SGD.m0(c.bsd), SGD.m0(s.total), SGD.m0(pr.total)]); }).join('');
  return {
    path: AP.sgStamp, title: 'Stamp Duty Calculator Singapore 2027 – BSD & ABSD', h1: 'Stamp duty calculator (BSD and ABSD)',
    description: `Free Singapore stamp duty calculator for residential property. Buyer’s stamp duty (BSD) and additional buyer’s stamp duty (ABSD) for citizens, PRs and foreigners. A $1.5 million home costs ${SGD.m0(ex.bsd)} in BSD for a citizen’s first property.`,
    lead: 'Enter the price and your profile to see the buyer’s stamp duty, any ABSD and the total you must pay within 14 days of signing.',
    calc: form('sg-stamp', [
      num('price', 'Purchase price (or market value, if higher)', 1500000, { prefix: '$', step: '10000' }),
      select('buyer', 'Buyer', SG_BUYERS, 'citizen'),
      select('count', 'This is my', { 1: '1st residential property', 2: '2nd residential property', 3: '3rd or later property' }, 1),
    ], [
      headline('Total stamp duty', 'total', '<span data-out="pct"></span> of the price'),
      breakdown([['Buyer’s stamp duty (BSD)', 'bsd'], ['Additional buyer’s stamp duty (ABSD)', 'absd'], ['ABSD rate', 'absdRate']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Buyer’s stamp duty rates (residential)</h2>${table(['Portion of the price', 'BSD rate'], bandRows)}<p class="note">For residential property bought on or after 15 February 2023. BSD is rounded down to the nearest dollar. Source: IRAS, buyer’s stamp duty.</p></section>
<section><h2>ABSD rates</h2>${table(['Buyer', '1st property', '2nd property', '3rd and later'], absdRows)}<p class="note">Rates from 27 April 2023. Married couples with at least one citizen pay no ABSD on their first joint home, and a couple buying a second home can claim the ABSD back if they sell the first within 6 months. Citizens of the US, Switzerland, Liechtenstein, Norway and Iceland are treated like citizens under free trade agreements. Source: IRAS, additional buyer’s stamp duty.</p></section>
<section><h2>Stamp duty by price</h2>${table(['Price', 'Citizen, 1st home', 'Citizen, 2nd home', 'PR, 1st home'], priceRows)}</section>
<section><h2>Paying stamp duty</h2><ul><li>Pay within <b>14 days</b> of signing the option to purchase (or the sale agreement) if signed in Singapore.</li><li>You can use CPF Ordinary Account savings for BSD: pay it first, then ask CPF to reimburse you.</li><li>Stamp duty is worked out on the higher of the price and the market value.</li></ul><p>Then check your loan with the <a href="${AP.sgTdsr}">TDSR calculator</a>.</p></section>
${sgMore(AP.sgStamp)}`,
    faq: [
      { q: 'How much is stamp duty on a $1 million property in Singapore?', a: `BSD is ${SGD.m0(sgStampDuty({ price: 1000000 }).bsd)}. A citizen buying a second home adds 20% ABSD (${SGD.m0(200000)}), and a PR buying a first home adds 5% (${SGD.m0(50000)}).` },
      { q: 'Do Singapore citizens pay ABSD on their first home?', a: 'No. Citizens pay ABSD from the second residential property: 20% on the second and 30% on the third and later.' },
      { q: 'How much ABSD do foreigners pay?', a: '60% of the price on any residential property, on top of BSD, unless a free trade agreement gives them the same treatment as citizens.' },
    ],
    crumbs: [SG_CRUMB, ['Stamp duty calculator', null]],
  };
}

const SG_LOAN_TYPES = { private: 'Private property (bank loan)', 'hdb-bank': 'HDB flat or new EC (bank loan)', 'hdb-hdb': 'HDB flat (HDB loan)' };
function sgTdsrPage() {
  const ex = sgTdsr({ income: 10000 });
  const rows = [5000, 8000, 10000, 15000, 20000].map((inc) => { const p = sgTdsr({ income: inc }), h = sgTdsr({ income: inc, type: 'hdb-bank', years: 25 }); return tr([SGD.m0(inc), SGD.m0(p.maxPayment), SGD.m0(p.maxLoan), SGD.m0(h.maxLoan)]); }).join('');
  return {
    path: AP.sgTdsr, title: 'TDSR Calculator Singapore 2027 – Maximum Home Loan (TDSR & MSR)', h1: 'TDSR calculator',
    description: `Free TDSR and MSR calculator for Singapore. See the biggest home loan banks can give you under the 55% total debt servicing ratio, tested at the ${SG_LOAN_RULES.bankFloor}% floor rate. $10,000 a month with no other debt: up to ${SGD.m0(ex.maxLoan)} over 30 years.`,
    lead: 'Enter your gross monthly income and other debts to see the maximum monthly instalment and loan the TDSR (and MSR for HDB flats) allow.',
    calc: form('sg-tdsr', [
      num('income', 'Gross monthly income', 10000, { prefix: '$', step: '100', help: 'Joint income for joint borrowers. Variable pay counts at 70%.' }),
      num('debts', 'Other monthly debt repayments', 0, { prefix: '$', step: '50', help: 'Car loan, other home loans, personal loans, credit card minimums.' }),
      select('type', 'Property and loan', SG_LOAN_TYPES, 'private'),
      num('rate', 'Your loan interest rate', 3, { suffix: '%', step: '0.05' }),
      num('years', 'Loan tenure', 30, { suffix: 'years', step: '1' }),
    ], [
      headline('Maximum home loan', 'maxLoan', 'Tested at <span data-out="stress"></span> · limited by <span data-out="limitedBy"></span>'),
      breakdown([['Maximum monthly instalment (at the test rate)', 'maxPayment'], ['TDSR room (55% of income minus debts)', 'tdsrRoom'], ['MSR limit (30% of income)', 'msrRoom'], ['Your actual instalment at your rate', 'actualPayment', 'net'], ['Property price at 75% loan-to-value', 'priceAt75']]),
      warn,
    ].join('\n')),
    body: `<section><h2>TDSR and MSR rules</h2><ul><li><b>TDSR:</b> all monthly debt repayments, with the new home loan worked out at the higher of its rate and the <b>${SG_LOAN_RULES.bankFloor}% medium-term rate</b>, may not exceed <b>55%</b> of gross monthly income.</li><li><b>MSR:</b> for HDB flats and new executive condominiums, the home loan alone may not exceed <b>30%</b> of gross monthly income.</li><li>HDB loans are tested at ${SG_LOAN_RULES.hdbFloor}%.</li><li>Variable income (bonus, commission) counts at 70%; rental income at 70%.</li></ul></section>
<section><h2>Maximum loan by income</h2>${table(['Gross monthly income', 'Max instalment (TDSR)', 'Private, 30 years', 'HDB flat, bank loan, 25 years'], rows)}<p class="note">No other debts, tested at ${SG_LOAN_RULES.bankFloor}%. Sources: MAS, total debt servicing ratio; HDB, mortgage servicing ratio.</p></section>
<section><h2>Loan-to-value limits</h2><p>Banks lend up to 75% of the price for your first housing loan (45% for a second, 35% for a third), less if the tenure is over 30 years (25 for HDB flats) or runs past age 65. HDB loans also go up to ${SG_LOAN_RULES.hdbLtv}%. See the <a href="${AP.sgHdb}">HDB loan calculator</a>.</p></section>
${sgMore(AP.sgTdsr)}`,
    faq: [
      { q: 'What is TDSR in Singapore?', a: 'The total debt servicing ratio caps your monthly debt repayments, including the new home loan, at 55% of your gross monthly income.' },
      { q: 'How much home loan can I get with a $10,000 salary?', a: `About ${SGD.m0(ex.maxLoan)} over 30 years with no other debts, because the loan is tested at ${SG_LOAN_RULES.bankFloor}% and the instalment may not exceed $5,500.` },
      { q: 'What is the difference between TDSR and MSR?', a: 'TDSR counts all your debts and applies to every property loan. MSR counts only the home loan, is 30%, and applies to HDB flats and new ECs.' },
    ],
    crumbs: [SG_CRUMB, ['TDSR calculator', null]],
  };
}

function sgHdbPage() {
  const ex = sgHdbLoan({});
  const rows = [300000, 400000, 500000, 600000, 700000, 800000].map((p) => { const r = sgHdbLoan({ price: p }); return tr([SGD.m0(p), SGD.m0(r.loan), SGD.m0(r.payment), SGD.m0(r.incomeNeeded)]); }).join('');
  return {
    path: AP.sgHdb, title: `HDB Loan Calculator 2027 – Monthly Instalment at ${SG_TAX.hdbRate}%`, h1: 'HDB loan calculator',
    description: `Free HDB loan calculator. Monthly instalment, downpayment and the income you need under the 30% MSR, at the ${SG_TAX.hdbRate}% HDB concessionary rate and ${SG_LOAN_RULES.hdbLtv}% loan-to-value. A $500,000 flat: ${SGD.m0(ex.payment)} a month over 25 years.`,
    lead: 'Enter the flat price to see the HDB loan you can get, your downpayment, the monthly instalment and whether it fits the mortgage servicing ratio.',
    calc: form('sg-hdb', [
      num('price', 'Flat price', 500000, { prefix: '$', step: '5000' }),
      num('ltv', 'Loan-to-value', SG_LOAN_RULES.hdbLtv, { suffix: '%', step: '1', help: 'Up to 75% for an HDB loan.' }),
      num('rate', 'Interest rate', SG_TAX.hdbRate, { suffix: '%', step: '0.05' }),
      num('years', 'Tenure', 25, { suffix: 'years', step: '1', help: 'Up to 25 years.' }),
      num('income', 'Gross monthly household income', 7000, { prefix: '$', step: '100' }),
    ], [
      headline('Monthly instalment', 'payment', 'Loan <span data-out="loan"></span> · MSR <span data-out="msr"></span>'),
      breakdown([['Downpayment (cash or CPF OA)', 'downpayment'], ['Total interest', 'totalInterest'], ['Total repaid', 'totalPaid'], ['Income needed for the 30% MSR', 'incomeNeeded', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>HDB loan by flat price</h2>${table(['Flat price', 'HDB loan (75%)', 'Monthly (25 years)', 'Income needed (MSR)'], rows)}<p class="note">At ${SG_TAX.hdbRate}% a year, 25 years. Source: HDB, housing loan from HDB; CPF Board, HDB concessionary rate.</p></section>
<section><h2>HDB loan rules</h2><ul><li><b>Rate:</b> ${SG_TAX.hdbRate}% a year, 0.1% above the CPF Ordinary Account rate, reviewed each quarter. It has stayed at ${SG_TAX.hdbRate}% for years.</li><li><b>Loan-to-value:</b> up to ${SG_LOAN_RULES.hdbLtv}% of the price or value, whichever is lower (cut from 80% on 20 August 2024). The other 25% can be paid with CPF OA savings, cash or both.</li><li><b>Tenure:</b> up to 25 years, and not past age 65.</li><li><b>MSR:</b> the instalment may not exceed 30% of gross monthly household income.</li><li>You need an HDB Flat Eligibility (HFE) letter. Household income must be $14,000 a month or less ($21,000 for extended families).</li></ul></section>
<section><h2>HDB loan or bank loan?</h2><p>An HDB loan has a stable rate, a smaller cash requirement (no minimum cash downpayment) and lenient penalties. A bank loan can be cheaper when SORA is low, but floats. You can refinance from HDB to a bank, but not back. Compare with the <a href="${EP.sgHome}">mortgage calculator</a>.</p></section>
${sgMore(AP.sgHdb)}`,
    faq: [
      { q: 'What is the HDB loan interest rate?', a: `${SG_TAX.hdbRate}% a year, pegged at 0.1% above the CPF Ordinary Account interest rate.` },
      { q: 'How much HDB loan can I get?', a: `Up to ${SG_LOAN_RULES.hdbLtv}% of the flat price, as long as the instalment stays within 30% of your gross monthly income. For a $500,000 flat that is a $375,000 loan at ${SGD.m0(ex.payment)} a month, which needs about ${SGD.m0(ex.incomeNeeded)} of income.` },
      { q: 'Can I pay the HDB downpayment with CPF?', a: 'Yes. With an HDB loan, the 25% downpayment can be paid fully with CPF Ordinary Account savings.' },
    ],
    crumbs: [SG_CRUMB, ['HDB loan calculator', null]],
  };
}

function sgSrsPage() {
  const ex = sgSrs({});
  const rows = [60000, 80000, 100000, 150000, 200000, 300000].map((inc) => { const r = sgSrs({ income: inc, reliefs: Math.min(inc / 12, SG_CPF.owCeiling) * 12 * 0.2 }); return tr([SGD.m0(inc), pct1(r.marginalPct), SGD.m0(r.saving), SGD.m0(sgSrs({ income: inc, reliefs: 0, residency: 'foreigner', contribution: SG_SRS.foreigner }).saving)]); }).join('');
  return {
    path: AP.sgSrs, title: 'SRS Tax Savings Calculator Singapore – How Much Tax You Save', h1: 'SRS tax savings calculator',
    description: `Free SRS calculator for Singapore. See how much income tax you save by topping up your Supplementary Retirement Scheme account, up to ${SGD.m0(SG_SRS.citizen)} for citizens and PRs (${SGD.m0(SG_SRS.foreigner)} for foreigners). On $120,000 a full top-up saves about ${SGD.m0(ex.saving)}.`,
    lead: 'Enter your income, reliefs and SRS top-up to see the tax you save this year. Contribute by 31 December to claim relief in the next year of assessment.',
    calc: form('sg-srs', [
      num('income', 'Assessable income for the year', 120000, { prefix: '$', step: '1000' }),
      num('reliefs', 'Reliefs already claimed (CPF relief, spouse, child…)', 19200, { prefix: '$', step: '100', help: 'Employee CPF: 20% of your salary up to $8,000 a month. Earned income relief is added for you.' }),
      select('residency', 'You are a', { citizen: 'Singapore citizen or PR', foreigner: 'Foreigner' }, 'citizen'),
      num('contribution', 'SRS contribution', SG_SRS.citizen, { prefix: '$', step: '100' }),
    ], [
      headline('Tax saved', 'saving', '<span data-out="savingPct"></span> of what you put in · cap <span data-out="cap"></span>'),
      breakdown([['Tax without SRS', 'taxBefore'], ['Tax with SRS', 'taxAfter', 'net'], ['Contribution that gets relief', 'used'], ['Your marginal tax rate', 'marginal']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Tax saved with a full SRS top-up</h2>${table(['Income', 'Marginal rate', 'Saved, citizen/PR', `Saved, foreigner (${SGD.m0(SG_SRS.foreigner)})`], rows)}<p class="note">Citizen rows assume employee CPF relief on salary up to $8,000 a month; foreigner rows have no CPF. Resident tax rates for ${SG_TAX.label}. Sources: IRAS, SRS contributions and tax relief; MOF, Supplementary Retirement Scheme.</p></section>
<section><h2>How SRS works</h2><ul><li>Every dollar you put in reduces your chargeable income, so you save tax at your <b>marginal rate</b>: 11.5% at $100,000, 18% at $180,000, up to 24%.</li><li>Yearly caps: <b>${SGD.m0(SG_SRS.citizen)}</b> for citizens and PRs, <b>${SGD.m0(SG_SRS.foreigner)}</b> for foreigners.</li><li>All personal reliefs together are capped at <b>${SGD.m0(SG_TAX.reliefCap)}</b> a year.</li><li>At or after the statutory retirement age, only <b>50%</b> of each withdrawal is taxed, and you can spread withdrawals over 10 years. Withdrawing $40,000 a year with no other income is then tax-free.</li><li>Early withdrawals are fully taxed and pay a ${SG_SRS.penalty * 100}% penalty.</li><li>Money left in cash earns only 0.05%: invest it to make the most of it.</li></ul></section>
${sgMore(AP.sgSrs)}`,
    faq: [
      { q: 'How much tax can I save with SRS?', a: `Your contribution × your marginal tax rate. On $120,000 of income, ${SGD.m0(SG_SRS.citizen)} saves about ${SGD.m0(ex.saving)}.` },
      { q: 'What is the SRS contribution limit?', a: `${SGD.m0(SG_SRS.citizen)} a year for Singapore citizens and permanent residents, and ${SGD.m0(SG_SRS.foreigner)} for foreigners.` },
      { q: 'Is SRS worth it if I earn less?', a: 'Below about $40,000 your marginal rate is 3.5% or less, so the tax saving is small and the money is locked until retirement. It pays off most from the 11.5% band up.' },
    ],
    crumbs: [SG_CRUMB, ['SRS calculator', null]],
  };
}

// ======================= India =======================

function inSipPage() {
  const ex = sip({});
  const rows = [1000, 5000, 10000, 25000].map((m) => tr([INR.m0(m), ...[5, 10, 15, 20].map((y) => lakh(sip({ monthly: m, years: y }).value))])).join('');
  return {
    path: AP.inSip, title: 'SIP Calculator – Mutual Fund SIP Returns (with Step-Up)', h1: 'SIP calculator',
    description: `Free SIP calculator for mutual funds in India. See what a monthly SIP grows to, with an optional yearly step-up. ₹10,000 a month for 10 years at 12% grows to about ${lakh(ex.value)} on ${lakh(ex.invested)} invested.`,
    lead: 'Enter your monthly SIP, expected return and period to see the future value, your gains and the year-by-year growth.',
    calc: form('in-sip', [
      num('monthly', 'Monthly SIP', 10000, { prefix: '₹', step: '500' }),
      num('rate', 'Expected return per year', 12, { suffix: '%', step: '0.5' }),
      num('years', 'Period', 10, { suffix: 'years', step: '1' }),
      num('stepUp', 'Yearly step-up', 0, { suffix: '%', step: '1', help: 'Increase the SIP by this much each year.' }),
    ], [
      headline('Future value', 'value', 'Invested <span data-out="invested"></span> · gains <span data-out="returns"></span>'),
      schedule(['Year', 'Invested', 'Value']),
    ].join('\n')),
    body: `<section><h2>SIP returns at 12% a year</h2>${table(['Monthly SIP', '5 years', '10 years', '15 years', '20 years'], rows)}<p class="note">Instalments at the start of each month, returns compounded monthly (the formula AMCs use). Returns from equity funds are not guaranteed; 12% is a long-run assumption, not a promise.</p></section>
<section><h2>The SIP formula</h2><p><b>FV = P × [(1 + i)<sup>n</sup> − 1] / i × (1 + i)</b>, where P is the monthly SIP, i the monthly return (12% ÷ 12 = 1%) and n the number of months. A step-up raises P once a year.</p></section>
<section><h2>Tax on mutual fund gains</h2><ul><li><b>Equity funds:</b> gains on units held over 12 months are long-term and taxed at 12.5% above ₹1.25 lakh a year; short-term gains at 20%.</li><li><b>Debt funds</b> bought after 1 April 2023: gains are taxed at your slab rate.</li><li>ELSS funds give a section 80C deduction in the old regime, with a 3-year lock-in.</li></ul><p>For a one-time investment use the <a href="${AP.inLump}">lumpsum calculator</a>.</p></section>
${inMore(AP.inSip)}`,
    faq: [
      { q: 'How much will ₹10,000 a month in SIP become in 10 years?', a: `About ${lakh(ex.value)} at 12% a year, on ${lakh(ex.invested)} invested.` },
      { q: 'What is a step-up SIP?', a: 'A SIP that increases by a fixed percentage each year, usually in line with your salary. A 10% step-up makes a big difference over 15 to 20 years.' },
      { q: 'Is SIP return guaranteed?', a: 'No. Mutual fund returns depend on the market. Use a lower rate (8% to 10%) to be conservative.' },
    ],
    crumbs: [IN_CRUMB, ['SIP calculator', null]],
  };
}

function inLumpPage() {
  const ex = lumpsum({});
  const rows = [8, 10, 12, 15].map((r) => tr([`${r}%`, ...[5, 10, 15, 20].map((y) => lakh(lumpsum({ amount: 100000, rate: r, years: y }).value))])).join('');
  return {
    path: AP.inLump, title: 'Lumpsum Calculator – One-Time Mutual Fund Investment Returns', h1: 'Lumpsum calculator',
    description: `Free lumpsum calculator for mutual funds and one-time investments in India. ₹1 lakh at 12% for 10 years grows to about ${lakh(ex.value)}, ${ex.multiple.toFixed(1)} times your money.`,
    lead: 'Enter a one-time investment, expected return and period to see what it grows to.',
    calc: form('in-lump', [
      num('amount', 'Amount invested', 100000, { prefix: '₹', step: '1000' }),
      num('rate', 'Expected return per year', 12, { suffix: '%', step: '0.5' }),
      num('years', 'Period', 10, { suffix: 'years', step: '1' }),
    ], [
      headline('Future value', 'value', 'Gains <span data-out="returns"></span> · <span data-out="multiple"></span> your money'),
      schedule(['Year', 'Invested', 'Value']),
    ].join('\n')),
    body: `<section><h2>What ₹1 lakh grows to</h2>${table(['Return', '5 years', '10 years', '15 years', '20 years'], rows)}<p class="note">Compounded yearly: FV = amount × (1 + r)<sup>years</sup>. Equity returns are not guaranteed.</p></section>
<section><h2>Lumpsum or SIP?</h2><p>Investing all at once earns more when markets rise steadily; a SIP spreads your entry over time and lowers the risk of buying at a peak. Many investors put a lump sum in a liquid fund and move it to equity with a systematic transfer plan (STP). Compare with the <a href="${AP.inSip}">SIP calculator</a>.</p></section>
${inMore(AP.inLump)}`,
    faq: [
      { q: 'How much will ₹1 lakh become in 10 years?', a: `About ${lakh(ex.value)} at 12% a year, ${lakh(lumpsum({ rate: 8 }).value)} at 8%.` },
      { q: 'How long does it take to double money?', a: 'Divide 72 by the yearly return: about 6 years at 12%, 9 years at 8%.' },
    ],
    crumbs: [IN_CRUMB, ['Lumpsum calculator', null]],
  };
}

function inPpfPage() {
  const ex = ppf({});
  const rows = [12000, 50000, 100000, 150000].map((d) => tr([INR.m0(d), ...[15, 20, 25].map((y) => lakh(ppf({ yearly: d, years: y }).value))])).join('');
  return {
    path: AP.inPpf, title: `PPF Calculator ${IN_RATES.ppf}% – Public Provident Fund Maturity`, h1: 'PPF calculator',
    description: `Free PPF calculator at the current ${IN_RATES.ppf}% rate. ₹1.5 lakh a year for 15 years matures to about ${lakh(ex.value)}, with ${lakh(ex.interest)} of tax-free interest. Includes 5-year extensions.`,
    lead: 'Enter your yearly PPF deposit and period to see the maturity value and tax-free interest.',
    calc: form('in-ppf', [
      num('yearly', 'Yearly deposit', 150000, { prefix: '₹', step: '1000', help: '₹500 to ₹1.5 lakh a financial year.' }),
      num('rate', 'Interest rate', IN_RATES.ppf, { suffix: '%', step: '0.1' }),
      select('years', 'Period', { 15: '15 years', 20: '20 years (one extension)', 25: '25 years (two extensions)', 30: '30 years' }, 15),
    ], [
      headline('Maturity value', 'value', 'Invested <span data-out="invested"></span> · interest <span data-out="interest"></span>'),
      schedule(['Year', 'Deposit', 'Balance']),
      warn,
    ].join('\n')),
    body: `<section><h2>PPF maturity at ${IN_RATES.ppf}%</h2>${table(['Yearly deposit', '15 years', '20 years', '25 years'], rows)}<p class="note">Deposit made by 5 April each year, so it earns interest for the full year. Rate for the ${IN_RATES.quarter} quarter, set by the Ministry of Finance each quarter. Source: Ministry of Finance, small savings scheme rates; National Savings Institute.</p></section>
<section><h2>PPF rules</h2><ul><li>Deposit ₹${IN_RATES.ppfMin} to ₹1.5 lakh each financial year, in up to 12 instalments.</li><li>Interest is worked out monthly on the lowest balance between the 5th and the end of the month, and added once a year on 31 March.</li><li>Matures after 15 full financial years; extend in blocks of 5 years, with or without new deposits.</li><li><b>EEE tax status:</b> deposits qualify for the ₹1.5 lakh section 80C deduction in the old regime; interest and maturity are tax-free under both regimes.</li><li>Partial withdrawals from year 7; loans from year 3 to 6.</li></ul></section>
${inMore(AP.inPpf)}`,
    faq: [
      { q: 'What is the PPF interest rate now?', a: `${IN_RATES.ppf}% a year for ${IN_RATES.quarter}, compounded yearly.` },
      { q: 'How much will I get if I deposit ₹1.5 lakh a year in PPF for 15 years?', a: `About ${lakh(ex.value)}: ${lakh(ex.invested)} deposited and ${lakh(ex.interest)} of tax-free interest.` },
      { q: 'Is PPF interest taxable?', a: 'No. PPF interest and the maturity amount are fully tax-free.' },
    ],
    crumbs: [IN_CRUMB, ['PPF calculator', null]],
  };
}

function inFdPage() {
  const ex = fd({ amount: 100000, rate: 7, months: 12 });
  const rows = [100000, 500000, 1000000].map((a) => tr([INR.m0(a), ...[12, 36, 60].map((m) => INR.m0(fd({ amount: a, rate: 7, months: m }).value))])).join('');
  return {
    path: AP.inFd, title: 'FD Calculator – Fixed Deposit Maturity & Interest', h1: 'FD calculator',
    description: `Free FD calculator for Indian banks. Maturity amount and interest on a fixed deposit compounded quarterly. ₹1 lakh at 7% for 1 year matures to ${INR.m0(ex.value)} (effective yield ${pct2(ex.effectiveYield)}).`,
    lead: 'Enter the deposit, interest rate and tenure to see the maturity amount, the interest and whether TDS applies.',
    calc: form('in-fd', [
      num('amount', 'Deposit amount', 100000, { prefix: '₹', step: '1000' }),
      num('rate', 'Interest rate', 7, { suffix: '%', step: '0.05' }),
      num('months', 'Tenure', 12, { suffix: 'months', step: '1' }),
      select('senior', 'Senior citizen (60+)', { no: 'No', yes: 'Yes' }, 'no'),
    ], [
      headline('Maturity amount', 'value', 'Interest <span data-out="interest"></span> · effective yield <span data-out="yield"></span>'),
      breakdown([['Interest per year (for TDS)', 'perYear']]),
      warn,
    ].join('\n')),
    body: `<section><h2>FD maturity at 7%</h2>${table(['Deposit', '1 year', '3 years', '5 years'], rows)}<p class="note">Cumulative FD, compounded quarterly: A = P × (1 + r/4)<sup>4t</sup>. Senior citizens usually get 0.25% to 0.5% more.</p></section>
<section><h2>Tax on FD interest</h2><ul><li>FD interest is added to your income and taxed at your slab rate.</li><li>Banks deduct <b>10% TDS</b> when your interest with that bank exceeds ${INR.m0(IN_RATES.fdTds)} a year (${INR.m0(IN_RATES.fdTdsSenior)} for senior citizens). Submit Form 15G/15H if your income is below the taxable limit.</li><li>A 5-year tax-saver FD qualifies for section 80C in the old regime.</li><li>Deposits are insured by DICGC up to ₹5 lakh per bank.</li></ul><p>Saving monthly? Use the <a href="${AP.inRd}">RD calculator</a>.</p></section>
${inMore(AP.inFd)}`,
    faq: [
      { q: 'How is FD interest calculated?', a: 'Most banks compound quarterly. ₹1 lakh at 7% for a year earns ' + INR.m0(ex.interest) + ', slightly more than 7% simple interest.' },
      { q: 'When is TDS deducted on FD?', a: `When the interest from one bank goes over ${INR.m0(IN_RATES.fdTds)} in a financial year (${INR.m0(IN_RATES.fdTdsSenior)} for senior citizens).` },
    ],
    crumbs: [IN_CRUMB, ['FD calculator', null]],
  };
}

function inRdPage() {
  const ex = rd({});
  const rows = [1000, 5000, 10000].map((m) => tr([INR.m0(m), ...[12, 36, 60].map((n) => INR.m0(rd({ monthly: m, months: n }).value))])).join('');
  return {
    path: AP.inRd, title: 'RD Calculator – Recurring Deposit Maturity (Bank & Post Office)', h1: 'RD calculator',
    description: `Free RD calculator. Maturity value of a recurring deposit compounded quarterly, as banks and the post office calculate it. ₹5,000 a month for 1 year at 7% matures to ${INR.m0(ex.value)}.`,
    lead: 'Enter your monthly deposit, interest rate and tenure to see what your recurring deposit pays at maturity.',
    calc: form('in-rd', [
      num('monthly', 'Monthly deposit', 5000, { prefix: '₹', step: '500' }),
      num('rate', 'Interest rate', 7, { suffix: '%', step: '0.05', help: 'Post office 5-year RD: 6.7%.' }),
      num('months', 'Tenure', 12, { suffix: 'months', step: '1' }),
    ], [
      headline('Maturity value', 'value', 'Deposited <span data-out="invested"></span> · interest <span data-out="interest"></span>'),
    ].join('\n')),
    body: `<section><h2>RD maturity at 7%</h2>${table(['Monthly deposit', '1 year', '3 years', '5 years'], rows)}<p class="note">Each instalment compounds quarterly until maturity: M = Σ R × (1 + r/400)<sup>months left / 3</sup>.</p></section>
<section><h2>RD facts</h2><ul><li>Bank RDs run from 6 months to 10 years; the post office RD runs 5 years at 6.7% (set quarterly by the Ministry of Finance).</li><li>Interest is taxed at your slab rate, and TDS applies above the same limits as FDs.</li><li>Missing an instalment usually costs a small penalty.</li></ul><p>Have a lump sum? Use the <a href="${AP.inFd}">FD calculator</a>.</p></section>
${inMore(AP.inRd)}`,
    faq: [
      { q: 'How much will ₹5,000 a month in RD give in 5 years?', a: `About ${INR.m0(rd({ months: 60 }).value)} at 7%, on ₹3,00,000 deposited.` },
      { q: 'Is RD better than SIP?', a: 'An RD gives a fixed, guaranteed return; an equity SIP can grow more over 5+ years but its value goes up and down.' },
    ],
    crumbs: [IN_CRUMB, ['RD calculator', null]],
  };
}

const IN_GST_RATES = { 5: '5% (essentials, many foods, medicines)', 18: '18% (standard rate)', 40: '40% (luxury and sin goods)', 3: '3% (gold, silver)', 0.25: '0.25% (rough diamonds)', 0: '0% (exempt)' };
function inGstPage() {
  const rows = [100, 1000, 10000, 100000].map((a) => tr([INR.m0(a), ...[5, 18, 40].map((r) => INR.m2(inGst({ amount: a, rate: r }).gross))])).join('');
  return {
    path: AP.inGst, title: 'GST Calculator India – Add or Remove GST (5%, 18%, 40%)', h1: 'GST calculator (India)',
    description: 'Free GST calculator for India with the new 5%, 18% and 40% rates. Add GST to a price or remove it, with the CGST and SGST split. ₹1,000 plus 18% GST is ₹1,180 (₹90 CGST + ₹90 SGST).',
    lead: 'Add GST to a price or find the GST included in a total, with the CGST/SGST split for sales within a state.',
    calc: form('in-gst', [
      num('amount', 'Amount', 1000, { prefix: '₹', step: '0.01' }),
      select('rate', 'GST rate', IN_GST_RATES, 18),
      select('mode', 'The amount is', { add: 'Before GST (add GST)', remove: 'Including GST (remove GST)' }, 'add'),
    ], [
      headline('<span data-out="grossLabel">Total</span>', 'headline'),
      breakdown([['Price before GST', 'net'], ['CGST (half)', 'cgst'], ['SGST (half)', 'sgst'], ['Total GST (IGST if inter-state)', 'tax'], ['Price including GST', 'gross', 'net']]),
    ].join('\n')),
    body: `<section><h2>GST rates from 22 September 2025</h2><ul><li><b>5%:</b> everyday goods such as packaged food, soaps, medicines and many services.</li><li><b>18%:</b> the standard rate for most goods and services, including small cars, ACs and TVs.</li><li><b>40%:</b> luxury and sin goods: pan masala, tobacco, aerated drinks, large cars and motorcycles over 350cc.</li><li>Special rates: 3% on gold and silver, 0.25% on rough diamonds; many basics (fresh food, health and life insurance) are exempt.</li></ul><p class="note">The 12% and 28% slabs were removed by the GST Council in September 2025. Source: GST Council, 56th meeting; CBIC rate notifications.</p></section>
<section><h2>GST on common amounts</h2>${table(['Price before GST', 'With 5%', 'With 18%', 'With 40%'], rows)}</section>
<section><h2>CGST, SGST and IGST</h2><p>Within a state, GST is split equally: at 18%, 9% CGST goes to the centre and 9% SGST to the state. On sales between states the whole 18% is charged as IGST. To remove GST from a total, divide by (1 + rate ÷ 100): the GST in ₹1,180 at 18% is ₹180.</p></section>
${inMore(AP.inGst)}`,
    faq: [
      { q: 'How do I calculate GST?', a: 'GST = price × rate ÷ 100. ₹2,000 at 18%: ₹360 GST, ₹2,360 total, split into ₹180 CGST and ₹180 SGST.' },
      { q: 'How do I remove GST from a price?', a: 'Price before GST = total ÷ (1 + rate ÷ 100). At 18%, divide by 1.18.' },
      { q: 'What are the GST slabs now?', a: '5%, 18% and 40%, plus 3% for gold and 0.25% for rough diamonds. The 12% and 28% slabs ended on 22 September 2025.' },
    ],
    crumbs: [IN_CRUMB, ['GST calculator', null]],
  };
}

function inHraPage() {
  const ex = hra({ basic: 50000, hraReceived: 25000, rent: 30000, metro: true });
  const rows = [[40000, 16000, 20000], [50000, 25000, 30000], [80000, 40000, 35000], [100000, 50000, 60000]].map(([b, h, r]) => tr([INR.m0(b), INR.m0(h), INR.m0(r), INR.m0(hra({ basic: b, hraReceived: h, rent: r, metro: true }).annual.exempt), INR.m0(hra({ basic: b, hraReceived: h, rent: r, metro: false }).annual.exempt)])).join('');
  return {
    path: AP.inHra, title: 'HRA Calculator 2026-27 – HRA Exemption (8 Metro Cities)', h1: 'HRA exemption calculator',
    description: `Free HRA calculator for FY 2026-27. Works out the tax-free part of your house rent allowance, with the 50% limit now covering 8 cities (Bengaluru, Hyderabad, Pune and Ahmedabad added). Basic ₹50,000, HRA ₹25,000, rent ₹30,000: ${INR.m0(ex.annual.exempt)} a year exempt.`,
    lead: 'Enter your basic salary, HRA and rent to see how much HRA is tax-free under the old regime.',
    calc: form('in-hra', [
      num('basic', 'Basic salary + DA per month', 50000, { prefix: '₹', step: '1000' }),
      num('hraReceived', 'HRA received per month', 25000, { prefix: '₹', step: '500' }),
      num('rent', 'Rent paid per month', 30000, { prefix: '₹', step: '500' }),
      select('metro', 'City', { yes: 'Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad', no: 'Any other city' }, 'yes'),
    ], [
      headline('HRA exempt per year', 'exempt', 'Taxable HRA <span data-out="taxable"></span> a year · limited by <span data-out="which"></span>'),
      breakdown([['1. Actual HRA received', 'actual'], ['2. Rent minus 10% of salary', 'rentMinus'], ['3. 50% (metro) or 40% of salary', 'pctSalary'], ['Exempt per month', 'exemptMonthly', 'net']]),
    ].join('\n')),
    body: `<section><h2>The HRA exemption rule</h2><p>The tax-free part of HRA is the <b>least</b> of:</p><ol class="steps"><li>The HRA your employer actually pays you.</li><li>Rent paid minus 10% of your salary (basic + DA).</li><li>50% of salary if you live in one of the 8 metro cities, or 40% elsewhere.</li></ol><p>The rest of the HRA is taxed as salary.</p></section>
<section><h2>Exempt HRA per year</h2>${table(['Basic + DA / month', 'HRA / month', 'Rent / month', 'Exempt (metro)', 'Exempt (non-metro)'], rows)}</section>
<section><h2>What changed for 2026-27</h2><ul><li>From 1 April 2026 the Income-tax Rules 2026 add <b>Bengaluru, Hyderabad, Pune and Ahmedabad</b> to Delhi, Mumbai, Kolkata and Chennai for the 50% limit.</li><li>HRA exemption is only available in the <b>old regime</b>. In the new regime HRA is fully taxable; compare both with the <a href="${EP.inTax}">income tax calculator</a>.</li><li>Give your employer the landlord’s PAN if rent is over ₹1 lakh a year, and disclose if the landlord is a relative.</li></ul><p class="note">Sources: Income-tax Act 2025 and Income-tax Rules 2026 (CBDT, March 2026).</p></section>
${inMore(AP.inHra)}`,
    faq: [
      { q: 'How is HRA exemption calculated?', a: 'It is the lowest of actual HRA, rent minus 10% of basic + DA, and 50% (metro) or 40% (other cities) of basic + DA.' },
      { q: 'Which cities are metro for HRA in 2026-27?', a: 'Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad.' },
      { q: 'Can I claim HRA in the new tax regime?', a: 'No. HRA exemption is available only if you choose the old regime.' },
    ],
    crumbs: [IN_CRUMB, ['HRA calculator', null]],
  };
}

function inGratuityPage() {
  const ex = gratuity({});
  const rows = [25000, 50000, 100000, 200000].map((s) => tr([INR.m0(s), ...[5, 10, 20, 30].map((y) => INR.m0(gratuity({ salary: s, years: y }).amount))])).join('');
  return {
    path: AP.inGratuity, title: 'Gratuity Calculator 2026 – New Labour Code Formula', h1: 'Gratuity calculator',
    description: `Free gratuity calculator for India under the new labour codes. Gratuity = 15/26 × last monthly basic + DA × years of service, tax-free up to ₹20 lakh. ₹50,000 a month for 10 years: ${INR.m0(ex.amount)}.`,
    lead: 'Enter your last basic salary + DA and years of service to see your gratuity, how much is tax-free and whether you qualify.',
    calc: form('in-gratuity', [
      num('salary', 'Last monthly basic salary + DA', 50000, { prefix: '₹', step: '1000', help: 'Under the labour codes, at least 50% of your total pay counts as wages.' }),
      num('years', 'Years of service', 10, { step: '1' }),
      num('months', 'Extra months', 0, { step: '1' }),
      select('covered', 'Employer covered by the gratuity law', { yes: 'Yes (10 or more employees)', no: 'No' }, 'yes'),
      select('fixedTerm', 'Fixed-term contract', { no: 'No', yes: 'Yes' }, 'no'),
    ], [
      headline('Gratuity', 'amount', 'Service counted <span data-out="counted"></span> years · <span data-out="perYear"></span> per year'),
      breakdown([['Tax-free (up to ₹20 lakh)', 'taxFree', 'net'], ['Taxable at your slab rate', 'taxable']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Gratuity formula</h2><p><b>Gratuity = 15 × last drawn monthly wages × years of service ÷ 26.</b> Wages are basic pay plus dearness allowance. A part year of more than 6 months counts as a full year: 10 years 7 months counts as 11.</p><p>If your employer is not covered by the law, gratuity is half a month’s average wages (last 10 months) for each completed year.</p></section>
<section><h2>Gratuity by salary and service</h2>${table(['Basic + DA / month', '5 years', '10 years', '20 years', '30 years'], rows)}<p class="note">Up to ₹20 lakh is tax-free over your career. Government employees’ gratuity is fully tax-free.</p></section>
<section><h2>New rules under the labour codes</h2><ul><li>The Code on Social Security 2020, in force from 21 November 2025, replaced the Payment of Gratuity Act 1972.</li><li><b>Fixed-term employees</b> qualify after 1 year, pro rata. Permanent employees still need 5 years (except on death or disability).</li><li>Allowances above 50% of total pay are added back to wages, so many employees get a <b>higher gratuity</b>.</li><li>Tax: exempt up to ₹20 lakh over your career under both regimes; the rest is taxed as salary.</li></ul><p class="note">Sources: Ministry of Labour and Employment, Code on Social Security 2020; Income-tax Act 2025.</p></section>
${inMore(AP.inGratuity)}`,
    faq: [
      { q: 'How is gratuity calculated?', a: `15/26 × last monthly basic + DA × years of service. ₹50,000 for 10 years gives ${INR.m0(ex.amount)}.` },
      { q: 'Is gratuity paid before 5 years?', a: 'For permanent employees, only on death or disability. Fixed-term employees qualify after 1 year under the new labour codes.' },
      { q: 'Is gratuity taxable?', a: 'Up to ₹20 lakh in your career is tax-free for private sector employees, in both regimes. Anything above is taxed at your slab rate.' },
    ],
    crumbs: [IN_CRUMB, ['Gratuity calculator', null]],
  };
}

function inEpfPage() {
  const ex = epf({});
  const rows = [15000, 25000, 50000, 100000].map((b) => { const r = epf({ basic: b }); return tr([INR.m0(b), INR.m0(r.monthly.employee), INR.m0(r.monthly.employer), lakh(r.value)]); }).join('');
  return {
    path: AP.inEpf, title: `EPF Calculator – PF Balance at Retirement (${IN_RATES.epf}%)`, h1: 'EPF calculator',
    description: `Free EPF calculator. Your PF corpus at retirement from 12% employee and 3.67% employer contributions at the ${IN_RATES.epf}% EPF rate. Basic ₹30,000 at age 30 with 5% raises: about ${lakh(ex.value)} at 58.`,
    lead: 'Enter your basic salary, age and expected raises to see your monthly PF contributions and the EPF balance when you retire.',
    calc: form('in-epf', [
      num('basic', 'Monthly basic salary + DA', 30000, { prefix: '₹', step: '1000' }),
      num('age', 'Your age', 30, { step: '1' }),
      num('retireAge', 'Retirement age', 58, { step: '1' }),
      num('raise', 'Yearly salary increase', 5, { suffix: '%', step: '0.5' }),
      num('balance', 'Current EPF balance', 0, { prefix: '₹', step: '1000' }),
      num('rate', 'EPF interest rate', IN_RATES.epf, { suffix: '%', step: '0.05' }),
    ], [
      headline('EPF balance at retirement', 'value', 'Interest earned <span data-out="interest"></span>'),
      breakdown([['Your contribution per month (12%)', 'employee'], ['Employer to EPF per month', 'employer'], ['Employer to EPS (pension) per month', 'eps'], ['Your total contributions', 'employeeTotal'], ['Employer total to EPF', 'employerTotal']]),
      schedule(['Year', 'Age', 'Balance']),
    ].join('\n')),
    body: `<section><h2>How EPF contributions work</h2><ul><li>You pay <b>12%</b> of basic + DA into EPF.</li><li>Your employer also pays 12%: <b>8.33% of wages up to ₹15,000 (max ₹1,250 a month)</b> goes to the Employees’ Pension Scheme (EPS), the rest (3.67% or more) to your EPF.</li><li>EPF earns <b>${IN_RATES.epf}%</b> for FY 2025-26, worked out monthly and credited once a year.</li><li>Interest is tax-free, except on your own contributions above ₹2.5 lakh a year. Employer contributions to EPF, NPS and super above ₹7.5 lakh a year are taxable.</li></ul></section>
<section><h2>EPF at 58 by starting salary</h2>${table(['Basic + DA / month', 'You / month', 'Employer to EPF / month', 'Balance at 58'], rows)}<p class="note">Starting at 30 with 5% yearly raises and ${IN_RATES.epf}% interest. Source: EPFO; Ministry of Labour, EPF interest rate for 2025-26.</p></section>
${inMore(AP.inEpf)}`,
    faq: [
      { q: 'What is the EPF interest rate?', a: `${IN_RATES.epf}% for FY 2025-26, the same as the two years before.` },
      { q: 'How much does my employer contribute to PF?', a: '12% of basic + DA, but 8.33% of wages up to ₹15,000 (₹1,250 a month) goes to your pension (EPS). Only the rest reaches your EPF balance.' },
      { q: 'Can I withdraw EPF before retirement?', a: 'Yes, partly, for housing, education, marriage, illness or after unemployment. The full balance is paid at 58 or after 2 months without a job.' },
    ],
    crumbs: [IN_CRUMB, ['EPF calculator', null]],
  };
}

function inNpsPage() {
  const ex = nps({});
  const rows = [2000, 5000, 10000, 20000].map((m) => { const r = nps({ monthly: m }); return tr([INR.m0(m), lakh(r.corpus), lakh(r.lumpSum), INR.m0(r.pension)]); }).join('');
  return {
    path: AP.inNps, title: 'NPS Calculator 2026 – Pension & Lump Sum (New 80% Rule)', h1: 'NPS calculator',
    description: `Free NPS calculator with the new exit rules: take up to 80% as a lump sum and buy an annuity with at least 20%. ₹5,000 a month from 30 to 60 at 10%: about ${lakh(ex.corpus)}, ${INR.m0(ex.pension)} a month pension with 40% in an annuity.`,
    lead: 'Enter your monthly NPS contribution, age and expected return to see your corpus at 60, the lump sum and the monthly pension.',
    calc: form('in-nps', [
      num('monthly', 'Monthly contribution', 5000, { prefix: '₹', step: '500' }),
      num('age', 'Your age', 30, { step: '1' }),
      num('retireAge', 'Exit age', 60, { step: '1' }),
      num('rate', 'Expected return per year', 10, { suffix: '%', step: '0.5' }),
      num('annuityPct', 'Share used for the annuity', 40, { suffix: '%', step: '5', help: 'At least 20% for non-government subscribers.' }),
      num('annuityRate', 'Annuity rate', 6, { suffix: '%', step: '0.25' }),
    ], [
      headline('Corpus at exit', 'corpus', 'Invested <span data-out="invested"></span> · gains <span data-out="returns"></span>'),
      breakdown([['Lump sum you can withdraw', 'lumpSum', 'net'], ['Used to buy an annuity', 'annuity'], ['Monthly pension', 'pension']]),
      warn,
    ].join('\n')),
    body: `<section><h2>NPS at 60 by monthly contribution</h2>${table(['Monthly', 'Corpus at 60', 'Lump sum (60%)', 'Pension / month (40% at 6%)'], rows)}<p class="note">From age 30, 10% return. Equity-heavy NPS schemes have returned about 10% to 12% a year over the long run; returns are not guaranteed.</p></section>
<section><h2>NPS exit rules (from December 2025)</h2><ul><li>Non-government subscribers can take <b>up to 80%</b> of the corpus as a lump sum at 60 and must buy an annuity with <b>at least 20%</b>.</li><li>If the corpus is ${lakh(IN_RATES.npsFullWithdrawal)} or less, you can take it all.</li><li>60% of the corpus is tax-free at exit; the annuity income is taxed at your slab rate each year.</li><li>Tax benefits while you save: up to 14% of salary as employer contribution under the new regime, plus an extra ₹50,000 deduction for your own contributions in the old regime.</li></ul><p class="note">Source: PFRDA (Exits and Withdrawals under NPS) Amendment Regulations, December 2025.</p></section>
${inMore(AP.inNps)}`,
    faq: [
      { q: 'How much pension will I get from NPS?', a: `It depends on the corpus and the annuity rate. ₹5,000 a month from 30 to 60 at 10% builds about ${lakh(ex.corpus)}; 40% at a 6% annuity pays about ${INR.m0(ex.pension)} a month.` },
      { q: 'How much can I withdraw from NPS at 60?', a: `Up to 80% as a lump sum, with at least 20% used for an annuity. Up to ${lakh(IN_RATES.npsFullWithdrawal)} can be withdrawn in full.` },
    ],
    crumbs: [IN_CRUMB, ['NPS calculator', null]],
  };
}

function inSsyPage() {
  const ex = ssy({});
  const rows = [12000, 50000, 100000, 150000].map((d) => { const r = ssy({ yearly: d }); return tr([INR.m0(d), lakh(r.invested), lakh(r.value)]); }).join('');
  return {
    path: AP.inSsy, title: `Sukanya Samriddhi Calculator ${IN_RATES.ssy}% – SSY Maturity`, h1: 'Sukanya Samriddhi Yojana calculator',
    description: `Free Sukanya Samriddhi (SSY) calculator at the current ${IN_RATES.ssy}% rate. ₹1.5 lakh a year for 15 years matures to about ${lakh(ex.value)} after 21 years, all tax-free.`,
    lead: 'Enter your yearly deposit and your daughter’s age to see the maturity value of her Sukanya Samriddhi account.',
    calc: form('in-ssy', [
      num('yearly', 'Yearly deposit', 150000, { prefix: '₹', step: '1000', help: '₹250 to ₹1.5 lakh a financial year.' }),
      num('girlAge', 'Daughter’s age when the account is opened', 1, { step: '1', help: 'Under 10 years.' }),
      num('startYear', 'Year opened', 2026, { step: '1' }),
      num('rate', 'Interest rate', IN_RATES.ssy, { suffix: '%', step: '0.1' }),
    ], [
      headline('Maturity value', 'value', 'Matures in <span data-out="maturityYear"></span>, at age <span data-out="maturityAge"></span>'),
      breakdown([['Total deposited (15 years)', 'invested'], ['Tax-free interest', 'interest', 'net']]),
      schedule(['Year', 'Deposit', 'Balance']),
      warn,
    ].join('\n')),
    body: `<section><h2>SSY maturity at ${IN_RATES.ssy}%</h2>${table(['Yearly deposit', 'Deposited', 'At maturity (21 years)'], rows)}<p class="note">Deposits for the first 15 years; the balance keeps earning interest until year 21. Rate for ${IN_RATES.quarter}, revised each quarter. Source: Ministry of Finance, small savings scheme rates.</p></section>
<section><h2>Sukanya Samriddhi rules</h2><ul><li>Open for a girl under 10, at a post office or bank; up to two accounts per family (three for twins or triplets).</li><li>Deposit ₹${IN_RATES.ssyMin} to ₹1.5 lakh each financial year for 15 years.</li><li>The account matures 21 years after opening. Up to 50% can be withdrawn after she turns 18 for education, and it can be closed early for her marriage after 18.</li><li><b>Tax:</b> deposits get the section 80C deduction in the old regime; interest and maturity are tax-free.</li></ul><p>Compare with the <a href="${AP.inPpf}">PPF calculator</a>.</p></section>
${inMore(AP.inSsy)}`,
    faq: [
      { q: 'What is the Sukanya Samriddhi interest rate?', a: `${IN_RATES.ssy}% a year for ${IN_RATES.quarter}, compounded yearly.` },
      { q: 'How much will I get if I deposit ₹1.5 lakh a year in SSY?', a: `About ${lakh(ex.value)} after 21 years, on ${lakh(ex.invested)} deposited.` },
      { q: 'SSY or PPF?', a: `SSY pays more (${IN_RATES.ssy}% vs ${IN_RATES.ppf}%) and both are tax-free, but SSY is only for a daughter under 10 and the money is meant for her education or marriage.` },
    ],
    crumbs: [IN_CRUMB, ['Sukanya Samriddhi calculator', null]],
  };
}

export function buildAsiaPages() {
  return {
    sg: [sgCpfPage(), sgGstPage(), sgStampPage(), sgTdsrPage(), sgHdbPage(), sgSrsPage()].map((p) => ({ ...p, region: 'sg', group: 'sg' })),
    in: [inSipPage(), inLumpPage(), inPpfPage(), inFdPage(), inRdPage(), inGstPage(), inHraPage(), inGratuityPage(), inEpfPage(), inNpsPage(), inSsyPage()].map((p) => ({ ...p, region: 'in', group: 'in' })),
  };
}
