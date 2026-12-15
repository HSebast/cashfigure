// Country versions that fill the gaps: mortgage overpayment / extra repayment (UK, AU, CA, IE, NZ), remortgage (UK),
// refinance (AU), affordability (IE, NZ), inflation and credit card interest (IE, NZ), student loans (UK, AU, NZ).
import { CA_MORTGAGE } from '../data/canada-housing.js';
import { AU_MORTGAGE } from '../data/australia-housing.js';
import { UK_MORTGAGE, UK_TAX, UK_YEAR } from '../data/uk.js';
import { IE_MORTGAGE } from '../data/ireland.js';
import { NZ_MORTGAGE, NZ_TAX, NZ_YEAR } from '../data/nz.js';
import { AU_TAX, AU_YEAR } from '../data/australia.js';
import { extraPayment, refinance, affordMultiple, studentLoanPayoff, STUDENT_WRITE_OFF } from '../tools.js';
import { studentLoan } from '../uk.js';
import { helpRepayment } from '../australia.js';
import { nzStudentLoan } from '../nz.js';
import { extraPaymentForm, refinanceForm, affordUkForm, studentLoanForm } from '../forms-tools.js';
import { inflationPage, cardPage, table, tr, linkList, yrs, CAD, AUD, GBP, EUR, NZD } from './tools.js';

export const LP = {
  ukOver: '/uk/mortgage-overpayment-calculator/', auExtra: '/au/extra-repayment-calculator/', caPrepay: '/ca/mortgage-prepayment-calculator/',
  ieOver: '/ie/mortgage-overpayment-calculator/', nzExtra: '/nz/extra-repayment-calculator/',
  ukRemortgage: '/uk/remortgage-calculator/', auRefi: '/au/refinance-calculator/',
  ieAfford: '/ie/mortgage-affordability-calculator/', nzAfford: '/nz/mortgage-affordability-calculator/',
  ieInflation: '/ie/inflation-calculator/', nzInflation: '/nz/inflation-calculator/', ieCard: '/ie/credit-card-interest-calculator/', nzCard: '/nz/credit-card-interest-calculator/',
  ukStudent: '/uk/student-loan-repayment-calculator/', auHelp: '/au/hecs-help-calculator/', nzStudent: '/nz/student-loan-calculator/',
};

const C = {
  uk: { name: 'UK', fmt: GBP, cur: 'gbp', hub: ['United Kingdom', '/uk/take-home-pay-calculator/'], links: [['UK take-home pay', '/uk/take-home-pay-calculator/'], ['UK mortgage calculator', '/uk/mortgage-calculator/'], ['Mortgage affordability', '/uk/mortgage-affordability-calculator/'], ['Mortgage overpayment', LP.ukOver], ['Remortgage calculator', LP.ukRemortgage], ['Student loan repayment', LP.ukStudent], ['Stamp Duty calculator', '/uk/stamp-duty-calculator/']] },
  au: { name: 'Australia', fmt: AUD, cur: 'aud', hub: ['Australia', '/au/pay-calculator/'], links: [['Australian pay calculator', '/au/pay-calculator/'], ['Mortgage calculator', '/au/mortgage-calculator/'], ['Borrowing power', '/au/borrowing-power-calculator/'], ['Extra repayment calculator', LP.auExtra], ['Refinance calculator', LP.auRefi], ['HECS-HELP calculator', LP.auHelp], ['Stamp duty calculator', '/au/stamp-duty-calculator/']] },
  ca: { name: 'Canada', fmt: CAD, cur: 'cad', hub: ['Canada', '/ca/paycheck-calculator/'], links: [['Canada paycheck calculator', '/ca/paycheck-calculator/'], ['Canada mortgage calculator', '/ca/mortgage-calculator/'], ['Mortgage affordability', '/ca/mortgage-affordability-calculator/'], ['Amortization calculator', '/ca/amortization-calculator/'], ['Mortgage prepayment', LP.caPrepay]] },
  ie: { name: 'Ireland', fmt: EUR, cur: 'eur', hub: ['Ireland', '/ie/take-home-pay-calculator/'], links: [['Ireland take-home pay', '/ie/take-home-pay-calculator/'], ['Ireland mortgage calculator', '/ie/mortgage-calculator/'], ['Mortgage affordability', LP.ieAfford], ['Mortgage overpayment', LP.ieOver], ['Inflation calculator', LP.ieInflation], ['Credit card interest', LP.ieCard], ['VAT calculator', '/ie/vat-calculator/']] },
  nz: { name: 'New Zealand', fmt: NZD, cur: 'nzd', hub: ['New Zealand', '/nz/take-home-pay-calculator/'], links: [['NZ take-home pay', '/nz/take-home-pay-calculator/'], ['NZ mortgage calculator', '/nz/mortgage-calculator/'], ['Mortgage affordability', LP.nzAfford], ['Extra repayment calculator', LP.nzExtra], ['Student loan calculator', LP.nzStudent], ['Inflation calculator', LP.nzInflation], ['KiwiSaver calculator', '/nz/kiwisaver-calculator/']] },
};
const crumbs = (c, name) => [c.hub, [name, null]];

// ---------- overpayment / extra repayment ----------
function overpaymentPage({ path, c, region, rate, principal, years, semi = false, word, title, h1, intro, rules, faq }) {
  const f = c.fmt;
  const rowsHtml = [100, 200, 300, 500, 1000].map((x) => { const r = extraPayment({ principal, ratePct: rate, years, extraMonthly: x, compounding: semi ? 'semi' : 'monthly' }); return tr([f.m0(x), yrs(r.months), yrs(r.monthsSaved), f.m0(r.interestSaved)]); }).join('');
  const ex = extraPayment({ principal, ratePct: rate, years, extraMonthly: 200, compounding: semi ? 'semi' : 'monthly' });
  return {
    path, region, title, h1, group: region,
    description: `See how much interest and time you save by making ${word}s on your mortgage. ${f.m0(200)} extra a month on a ${f.m0(principal)} loan at ${rate}% saves ${f.m0(ex.interestSaved)} and ${yrs(ex.monthsSaved)}.`,
    lead: intro,
    calc: extraPaymentForm({ cur: c.cur, principal, rate, years, extra: 200, semi, word }),
    body: `<section><h2>What ${word}s save</h2>${table(['Extra per month', 'Paid off in', 'Time saved', 'Interest saved'], rowsHtml)}<p class="note">${f.m0(principal)} over ${years} years at ${rate}%${semi ? ', compounded semi-annually' : ''}.</p></section>
<section><h2>Rules to check first</h2><ul>${rules.map((x) => `<li>${x}</li>`).join('')}</ul></section>
${linkList(`More ${c.name} calculators`, c.links, path)}`,
    faq: [{ q: `How much does ${f.m0(200)} extra a month save?`, a: `On a ${f.m0(principal)} mortgage at ${rate}% over ${years} years, about ${f.m0(ex.interestSaved)} of interest, and the loan ends ${yrs(ex.monthsSaved)} early.` }, ...faq],
    crumbs: crumbs(c, h1.replace(/ \(.*\)$/, '')),
  };
}

// ---------- refinance ----------
function refiLocalPage({ path, c, region, title, h1, lead, current, rate, costs, costsLabel, costsHelp, body, faq }) {
  const f = c.fmt;
  const ex = refinance({ balance: 300000, currentRatePct: current, remainingYears: 22, newRatePct: rate, newYears: 22, closingCosts: costs });
  return {
    path, region, title, h1, group: region,
    description: `Compare your current mortgage with a new deal: monthly saving, break-even on ${costsLabel.toLowerCase()} and total interest. Moving ${f.m0(300000)} from ${current}% to ${rate}% saves about ${f.m0(ex.monthlySavings)} a month.`,
    lead,
    calc: refinanceForm({ cur: c.cur, current, rate, left: 22, terms: { 30: '30 years', 25: '25 years', 22: '22 years', 20: '20 years', 15: '15 years' }, term: 22, costs, costsLabel, costsHelp }),
    body: `${body}${linkList(`More ${c.name} calculators`, c.links, path)}`,
    faq: [{ q: 'Is it worth switching?', a: `Divide the switching costs by the monthly saving to get the break-even time. In the example, ${f.m0(costs)} of costs and ${f.m0(ex.monthlySavings)} a month saved pays back in ${ex.breakEven} months.` }, ...faq],
    crumbs: crumbs(c, h1.replace(/ \(.*\)$/, '')),
  };
}

// ---------- affordability by income multiple ----------
function multiplePage({ path, c, region, title, h1, rate, multiples, multiple, years, deposit, rules, faq, lead }) {
  const f = c.fmt;
  const keys = Object.keys(multiples).map(Number).slice(0, 3);
  const rowsHtml = [50000, 70000, 90000, 120000, 150000].map((income) => tr([f.m0(income), ...keys.map((m) => f.m0(income * m)), f.m0(affordMultiple({ income, multiple, ratePct: rate, years }).payment)])).join('');
  const ex = affordMultiple({ income: 80000, multiple, deposit, ratePct: rate, years });
  return {
    path, region, title, h1, group: region,
    description: `How much can you borrow for a mortgage in ${c.name}? Lenders cap loans at about ${multiple} times income. On ${f.m0(80000)} that is ${f.m0(ex.loan)}, about ${f.m0(ex.payment)} a month at ${rate}%.`,
    lead,
    calc: affordUkForm({ rate, cur: c.cur, income: 80000, deposit, years, multiples, multiple }),
    body: `<section><h2>How much you can borrow by income</h2>${table(['Income', ...keys.map((m) => `${m}× income`), `Repayment at ${multiple}×`], rowsHtml)}<p class="note">${years}-year mortgage at ${rate}%.</p></section>
<section><h2>Lending rules in ${c.name}</h2><ul>${rules.map((x) => `<li>${x}</li>`).join('')}</ul></section>
${linkList(`More ${c.name} calculators`, c.links, path)}`,
    faq: [{ q: `How much can I borrow on ${f.m0(80000)}?`, a: `About ${f.m0(ex.loan)} at ${multiple} times income. With a ${f.m0(deposit)} deposit that buys a home of about ${f.m0(ex.price)}, with repayments of ${f.m0(ex.payment)} a month.` }, ...faq],
    crumbs: crumbs(c, h1.replace(/ \(.*\)$/, '')),
  };
}

// ---------- student loans ----------
function studentPage({ path, c, region, title, h1, lead, plans, plan, repayFor, rate, balance, writeOff, rulesHtml, faq, thresholdRows, income = 45000 }) {
  const f = c.fmt;
  const ex = studentLoanPayoff({ balance, income, ratePct: rate, repayFor, writeOffYears: writeOff });
  const rowsHtml = [30000, 40000, 50000, 60000, 80000, 100000].map((i) => tr([f.m0(i), f.m0(repayFor(i)), f.m2(repayFor(i) / 12)])).join('');
  return {
    path, region, title, h1, group: region,
    description: `Work out your ${h1.replace(/ calculator.*$/i, '')} repayments from your income, and how long until it is paid off. On ${f.m0(income)} a year you repay about ${f.m0(repayFor(income))} a year.`,
    lead,
    calc: studentLoanForm({ country: region, plans, plan, cur: c.cur, balance, income, rate }),
    body: `<section><h2>Repayments by income</h2>${table(['Income per year', 'Repayment per year', 'Per month'], rowsHtml)}${thresholdRows || ''}</section>
${rulesHtml}
${linkList(`More ${c.name} calculators`, c.links, path)}`,
    faq: [{ q: `How much will I repay on ${f.m0(income)}?`, a: `About ${f.m0(repayFor(income))} a year (${f.m2(repayFor(income) / 12)} a month). With a ${f.m0(balance)} balance and 3% pay rises, ${ex.cleared ? `it is paid off in about ${ex.years} years` : `${f.m0(ex.writtenOff)} would be written off after ${ex.years} years`}.` }, ...faq],
    crumbs: crumbs(c, h1.replace(/ \(.*\)$/, '')),
  };
}

export function buildLocalPages() {
  const uk = UK_TAX[UK_YEAR], au = AU_TAX[AU_YEAR], nz = NZ_TAX[NZ_YEAR];
  const sl = uk.studentLoans;
  const ukPlans = { plan1: `Plan 1 (threshold £${sl.plan1.threshold.toLocaleString('en-GB')})`, plan2: `Plan 2 (£${sl.plan2.threshold.toLocaleString('en-GB')})`, plan4: `Plan 4 Scotland (£${sl.plan4.threshold.toLocaleString('en-GB')})`, plan5: `Plan 5 (£${sl.plan5.threshold.toLocaleString('en-GB')})`, postgrad: `Postgraduate Loan (£${uk.postgrad.threshold.toLocaleString('en-GB')}, 6%)` };
  const pages = {
    uk: [
      overpaymentPage({ path: LP.ukOver, c: C.uk, region: 'uk', rate: UK_MORTGAGE.rate, principal: 200000, years: 25, word: 'overpayment',
        title: 'Mortgage Overpayment Calculator UK – Interest & Time Saved', h1: 'Mortgage overpayment calculator (UK)',
        intro: 'See how regular or one-off overpayments shorten your mortgage and cut the interest you pay.',
        rules: ['Most fixed and tracker deals let you overpay up to <b>10% of the balance a year</b> without an early repayment charge (ERC). Above that, ERCs are usually 1% to 5% of the extra amount.', 'Ask your lender whether overpayments reduce the term or the monthly payment.', 'Compare with saving: if a cash ISA pays more than your mortgage rate after tax, saving may beat overpaying.'],
        faq: [{ q: 'How much can I overpay on my mortgage without a penalty?', a: 'Usually up to 10% of the outstanding balance each year during a fixed or tracker deal. On a standard variable rate there is normally no limit.' }] }),
      refiLocalPage({ path: LP.ukRemortgage, c: C.uk, region: 'uk', title: 'Remortgage Calculator UK – Should I Switch Mortgage Deal?', h1: 'Remortgage calculator (UK)',
        lead: 'Compare your current mortgage with a new deal, including arrangement and legal fees, to see whether remortgaging saves money.', current: 7.5, rate: UK_MORTGAGE.rate, costs: 1500, costsLabel: 'Arrangement and other fees', costsHelp: 'Arrangement fee, valuation and legal costs. Many deals offer free legal work.',
        body: `<section><h2>When to remortgage</h2><ul><li><b>Before your fixed deal ends.</b> Lenders move you to their standard variable rate (SVR), often several points higher. You can usually lock in a new deal up to 6 months ahead.</li><li><b>Check early repayment charges</b> if your deal has not ended yet.</li><li><b>A product transfer</b> with your current lender is quicker and has no legal fees, but compare it with the whole market.</li></ul><p>Average five-year fixed rates are around ${UK_MORTGAGE.rate}% (${UK_MORTGAGE.rateSource}).</p></section>`,
        faq: [{ q: 'What happens when my fixed rate ends?', a: 'You move onto your lender’s standard variable rate, which is usually much higher. Remortgaging or a product transfer before the deal ends avoids that jump.' }] }),
      studentPage({ path: LP.ukStudent, c: C.uk, region: 'uk', title: `Student Loan Repayment Calculator UK ${UK_YEAR} – Plan 1, 2, 4, 5`, h1: 'Student loan repayment calculator (UK)',
        lead: 'See what you repay each month on Plan 1, 2, 4, 5 or a Postgraduate Loan, and whether it will be paid off or written off.',
        plans: ukPlans, plan: 'plan2', repayFor: (i) => studentLoan(i, 'plan2'), rate: 6, balance: 50000, writeOff: STUDENT_WRITE_OFF.plan2,
        thresholdRows: `<p class="note">Plan 2, ${UK_YEAR}. Repayments are 9% of income above the threshold (6% for Postgraduate Loans), taken through PAYE.</p>`,
        rulesHtml: `<section><h2>UK student loan plans (${UK_YEAR})</h2>${table(['Plan', 'Who has it', 'Threshold', 'Written off after'], [tr(['Plan 1', 'England/Wales before 2012, Northern Ireland', `£${sl.plan1.threshold.toLocaleString('en-GB')}`, '25 years']), tr(['Plan 2', 'England/Wales 2012 to 2022', `£${sl.plan2.threshold.toLocaleString('en-GB')}`, '30 years']), tr(['Plan 4', 'Scotland', `£${sl.plan4.threshold.toLocaleString('en-GB')}`, '30 years']), tr(['Plan 5', 'England from August 2023', `£${sl.plan5.threshold.toLocaleString('en-GB')}`, '40 years']), tr(['Postgraduate', 'Master’s and doctoral loans', `£${uk.postgrad.threshold.toLocaleString('en-GB')}`, '30 years'])].join(''))}
<p>Interest from 1 September 2026: 4.1% on Plans 1, 4 and 5; 4.1% to 6% on Plan 2 depending on income (capped at 6%); 6% on Postgraduate Loans. Many Plan 2 borrowers never repay in full, so paying extra only makes sense if you expect to clear the balance before write-off.</p></section>`,
        faq: [{ q: 'Is it worth paying off my student loan early?', a: 'Only if you are likely to repay it in full before it is written off. Many Plan 2 and Plan 5 borrowers will not, so extra payments would be money lost.' }] }),
    ],
    au: [
      overpaymentPage({ path: LP.auExtra, c: C.au, region: 'au', rate: AU_MORTGAGE.rate, principal: 600000, years: 30, word: 'extra repayment',
        title: 'Extra Repayment Calculator Australia – Pay Off Your Home Loan Faster', h1: 'Extra repayment calculator (Australia)',
        intro: 'See how extra repayments or a lump sum cut years and interest off your home loan.',
        rules: ['Variable rate loans usually allow unlimited extra repayments. Fixed rate loans often cap them (for example $10,000 to $30,000 a year) or charge break costs.', 'An <b>offset account</b> saves the same interest as an extra repayment while keeping the money available.', 'Ask whether extra repayments become <b>redraw</b>, and whether redraw has fees or limits.'],
        faq: [{ q: 'Is it better to make extra repayments or use an offset account?', a: 'They save the same interest. An offset keeps the money easier to reach and is better if the property may become an investment later; extra repayments suit loans without an offset.' }] }),
      refiLocalPage({ path: LP.auRefi, c: C.au, region: 'au', title: 'Refinance Calculator Australia – Home Loan Switching Savings', h1: 'Refinance calculator (Australia)',
        lead: 'Compare your home loan with a lower rate, including discharge and application fees, to see how much switching saves.', current: 7, rate: AU_MORTGAGE.rate - 0.5, costs: 800, costsLabel: 'Switching costs', costsHelp: 'Discharge fee, application and settlement fees, government registration fees.',
        body: `<section><h2>Before you refinance</h2><ul><li><b>Ask your bank for a better rate first.</b> Lenders often match a competitor's offer to keep you.</li><li><b>Watch for LMI:</b> if you owe more than 80% of the property's value, you may pay lenders mortgage insurance again.</li><li><b>Cashback offers</b> can cover switching costs, but the rate matters more over time.</li><li><b>Fixed loans</b> may have break costs if you switch before the fixed term ends.</li></ul></section>`,
        faq: [{ q: 'How much does it cost to refinance a home loan in Australia?', a: 'Usually a few hundred to about $1,000: a discharge fee from your old lender, government mortgage registration fees and sometimes an application fee. Break costs on fixed loans can be much higher.' }] }),
      studentPage({ path: LP.auHelp, c: C.au, region: 'au', income: 85000, title: `HECS-HELP Repayment Calculator ${AU_YEAR}`, h1: 'HECS-HELP repayment calculator',
        lead: 'See your compulsory HELP repayment for the year and how long until your study debt is gone, including indexation.', plans: null, repayFor: (i) => helpRepayment(i), rate: 2.8, balance: 30000, writeOff: 0,
        thresholdRows: `<p class="note">${AU_YEAR} marginal system: 15% of income above $${au.help.threshold.toLocaleString('en-AU')}, then 17% above $${au.help.t2.toLocaleString('en-AU')}; above $${au.help.t3.toLocaleString('en-AU')}, 10% of total repayment income.</p>`,
        rulesHtml: `<section><h2>How HELP repayments work</h2><ul><li>Repayments are based on your <b>repayment income</b> (taxable income plus some extras such as reportable super) and are worked out when you lodge your tax return. Employers withhold an estimate through PAYG.</li><li>Since 2025-26 you only repay on income above the threshold, not on your whole income.</li><li>The debt is <b>indexed</b> on 1 June each year (2.8% in 2026). There is no interest.</li><li>Voluntary repayments made before 1 June avoid that year's indexation on the amount paid.</li></ul></section>`,
        faq: [{ q: 'When do I have to start repaying HECS?', a: `When your repayment income is above $${au.help.threshold.toLocaleString('en-AU')} in ${AU_YEAR}.` }] }),
    ],
    ca: [
      overpaymentPage({ path: LP.caPrepay, c: C.ca, region: 'ca', rate: CA_MORTGAGE.rate, principal: 500000, years: 25, semi: true, word: 'prepayment',
        title: 'Mortgage Prepayment Calculator Canada – Interest Saved', h1: 'Mortgage prepayment calculator (Canada)',
        intro: 'See how prepayments, extra monthly amounts or a yearly lump sum shorten your amortization and cut interest. Uses semi-annual compounding like Canadian fixed-rate mortgages.',
        rules: ['Most closed mortgages let you prepay <b>10% to 20% of the original amount each year</b> as a lump sum, and raise regular payments by 10% to 20%, without penalty.', 'Going over the limit triggers a penalty: usually three months of interest or the interest rate differential (IRD), whichever is higher.', 'Accelerated bi-weekly payments add about one extra monthly payment a year.'],
        faq: [{ q: 'How much can I prepay on my mortgage in Canada?', a: 'It depends on the lender, typically 10% to 20% of the original principal each year as a lump sum, plus a payment increase of up to 10% to 20%. Open mortgages allow unlimited prepayments.' }] }),
    ],
    ie: [
      overpaymentPage({ path: LP.ieOver, c: C.ie, region: 'ie', rate: IE_MORTGAGE.rate, principal: 300000, years: 30, word: 'overpayment',
        title: 'Mortgage Overpayment Calculator Ireland', h1: 'Mortgage overpayment calculator (Ireland)',
        intro: 'See how much interest and time you save by overpaying your mortgage each month or with a lump sum.',
        rules: ['On a <b>variable rate</b> you can usually overpay any amount without a fee.', 'On a <b>fixed rate</b>, many lenders allow about 10% of the balance a year; above that a breakage fee may apply.', 'Ask whether the overpayment shortens the term or lowers the monthly repayment.'],
        faq: [] }),
      multiplePage({ path: LP.ieAfford, c: C.ie, region: 'ie', title: 'Mortgage Affordability Calculator Ireland – How Much Can I Borrow?', h1: 'Mortgage affordability calculator (Ireland)',
        lead: 'See how much you can borrow under the Central Bank mortgage rules, and the home you could buy with your deposit.', rate: IE_MORTGAGE.rate, multiples: { 4: '4 times income (first-time buyers)', 3.5: '3.5 times (second and later buyers)' }, multiple: 4, years: 30, deposit: 35000,
        rules: [`<b>Loan-to-income limit:</b> ${IE_MORTGAGE.lti.firstTime} times gross income for first-time buyers and ${IE_MORTGAGE.lti.secondTime} times for second and subsequent buyers. Banks can make some exceptions each year.`, `<b>Deposit:</b> at least 10% for owner-occupiers (90% loan-to-value) and 30% for buy-to-let.`, `<b>Help to Buy</b> can give first-time buyers of new homes up to €${IE_MORTGAGE.helpToBuy.toLocaleString('en-IE')} toward the deposit.`, `Rates average about ${IE_MORTGAGE.rate}% (${IE_MORTGAGE.rateSource}).`],
        faq: [{ q: 'How much can I borrow on €80,000 in Ireland?', a: 'First-time buyers can usually borrow up to 4 times gross income: €320,000. Second-time buyers are limited to 3.5 times: €280,000.' }] }),
      inflationPage({ path: LP.ieInflation, country: 'ie', region: 'ie', title: 'Inflation Calculator Ireland – Value of the Euro (and Punt) Over Time', h1: 'Inflation calculator (Ireland)', crumbs: crumbs(C.ie, 'Inflation calculator'), links: C.ie.links,
        extra: '<section><h2>Inflation in Ireland</h2><p>Ireland’s official measures are the CSO Consumer Price Index and the EU-harmonised HICP. The European Central Bank targets 2% inflation for the euro area. Amounts before 2002 were in Irish pounds (punts): €1 = IR£0.787564.</p></section>' }),
      cardPage({ path: LP.ieCard, region: 'ie', cur: 'eur', fmt: EUR, apr: 22.6, title: 'Credit Card Interest Calculator Ireland', h1: 'Credit card interest calculator (Ireland)', crumbs: crumbs(C.ie, 'Credit card interest calculator'), links: C.ie.links, aprNote: 'Irish credit cards typically charge 13.8% to 23% APR; there is also a €30 government stamp duty on each card every year.' }),
    ],
    nz: [
      overpaymentPage({ path: LP.nzExtra, c: C.nz, region: 'nz', rate: NZ_MORTGAGE.rate, principal: 600000, years: 30, word: 'extra repayment',
        title: 'Extra Repayment Calculator NZ – Pay Off Your Mortgage Faster', h1: 'Extra repayment calculator (New Zealand)',
        intro: 'See how extra repayments or a lump sum shorten your home loan and cut interest.',
        rules: ['<b>Floating</b> loans allow unlimited extra repayments. <b>Fixed</b> loans usually allow a limited amount (often 5% of the loan a year or a few hundred dollars more a week) without break fees.', 'Many borrowers split the loan: part fixed for certainty, part floating or offset for extra repayments.', 'Revolving credit and offset accounts save interest like extra repayments while keeping access to the money.'],
        faq: [] }),
      multiplePage({ path: LP.nzAfford, c: C.nz, region: 'nz', title: 'Mortgage Affordability Calculator NZ – How Much Can I Borrow?', h1: 'Mortgage affordability calculator (New Zealand)',
        lead: 'See how much New Zealand banks may lend under the debt-to-income rules, and what the repayments would be.', rate: NZ_MORTGAGE.rate, multiples: { 5: '5 times income', 6: '6 times income (owner-occupier DTI limit)', 7: '7 times (investors limit)' }, multiple: 6, years: 30, deposit: 120000,
        rules: ['<b>Debt-to-income (DTI) limits:</b> since July 2024 the Reserve Bank lets banks make only a small share of owner-occupier loans above 6 times income (7 times for investors).', '<b>Deposit:</b> usually 20% for owner-occupiers; low-deposit lending below 20% is limited.', 'Banks also test repayments at a higher rate than the one you pay, and include your living costs.', `Average rates are about ${NZ_MORTGAGE.rate}% (${NZ_MORTGAGE.rateSource}).`],
        faq: [{ q: 'How much can I borrow on $80,000 in NZ?', a: 'Banks rarely go above 6 times income for a home to live in: about $480,000, before checking your expenses and the test rate.' }] }),
      inflationPage({ path: LP.nzInflation, country: 'nz', region: 'nz', title: 'Inflation Calculator NZ – Value of the New Zealand Dollar', h1: 'Inflation calculator (New Zealand)', crumbs: crumbs(C.nz, 'Inflation calculator'), links: C.nz.links,
        extra: '<section><h2>Inflation in New Zealand</h2><p>The Reserve Bank of New Zealand aims to keep inflation between 1% and 3% a year, near the 2% midpoint. NZ Super and many benefits are adjusted every April using prices and wages.</p></section>' }),
      cardPage({ path: LP.nzCard, region: 'nz', cur: 'nzd', fmt: NZD, apr: 20.95, title: 'Credit Card Interest Calculator NZ', h1: 'Credit card interest calculator (New Zealand)', crumbs: crumbs(C.nz, 'Credit card interest calculator'), links: C.nz.links, aprNote: 'Standard New Zealand credit cards charge about 20% to 23% on purchases.' }),
      studentPage({ path: LP.nzStudent, c: C.nz, region: 'nz', title: `Student Loan Calculator NZ ${NZ_YEAR} – Repayments`, h1: 'Student loan calculator (New Zealand)',
        lead: 'See your student loan deductions and how long it will take to repay, at 12% of earnings above the threshold.', plans: null, repayFor: (i) => nzStudentLoan(i), rate: 0, balance: 35000, writeOff: 0,
        thresholdRows: `<p class="note">${NZ_YEAR}: 12% of income above $${nz.studentLoan.threshold.toLocaleString('en-NZ')} a year, deducted from pay.</p>`,
        rulesHtml: '<section><h2>How NZ student loans work</h2><ul><li>Loans are <b>interest-free</b> while you live in New Zealand.</li><li>Repayments are 12% of every dollar you earn above the threshold, taken through PAYE (or paid with your tax if self-employed).</li><li>Borrowers living overseas pay interest and a fixed yearly amount based on the balance.</li><li>Voluntary repayments are allowed at any time.</li></ul></section>',
        faq: [] }),
    ],
  };
  return pages;
}
