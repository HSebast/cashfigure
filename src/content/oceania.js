// More pages for /au/ and /nz/: tax return, Medicare levy surcharge, sole trader tax, negative gearing, mortgage
// offset, personal loan, redundancy and rental yield in Australia; income tax, secondary tax codes, redundancy,
// holiday pay, rental yield, tax refund and PIE tax in New Zealand. Each page targets the "<topic> calculator" phrase
// people type. Math in src/oceania.js, figures noted next to each constant there.
import { select, num } from '../forms.js';
import { money, table, tr, form, headline, breakdown, warn, links } from './intl.js';
import {
  auTaxReturn, medicareSurcharge, AU_MLS, soleTraderTax, AU_SBITO, negativeGearing, mortgageOffset, personalLoan,
  auRedundancy, AU_REDUNDANCY_WEEKS, AU_GENUINE, rentalYield, nzIncomeTaxSummary, NZ_SECONDARY, secondaryTax,
  nzRedundancy, nzHolidayPay, NZ_HOLIDAY, nzTaxRefund, pieTax, NZ_PIR,
} from '../oceania.js';
import { AU_TAX, AU_YEAR } from '../data/australia.js';
import { NZ_TAX, NZ_YEAR } from '../data/nz.js';
import { AU_PAY, AU_SALARY, AU_MORTGAGE_BASE } from './australia.js';
import { NZ_PAY, NZ_KIWISAVER, NZ_MORTGAGE_PATH, NZ_LINKS } from './nz.js';
import { GP } from './gaps.js';

export const OP = {
  auReturn: '/au/tax-return-calculator/', auMls: '/au/medicare-levy-surcharge-calculator/', auSole: '/au/sole-trader-tax-calculator/',
  auGearing: '/au/negative-gearing-calculator/', auOffset: '/au/mortgage-offset-calculator/', auPersonal: '/au/personal-loan-calculator/',
  auRedundancy: '/au/redundancy-calculator/', auYield: '/au/rental-yield-calculator/',
  nzTax: '/nz/income-tax-calculator/', nzSecondary: '/nz/secondary-tax-calculator/', nzRedundancy: '/nz/redundancy-calculator/',
  nzHoliday: '/nz/holiday-pay-calculator/', nzYield: '/nz/rental-yield-calculator/', nzRefund: '/nz/tax-refund-calculator/', nzPie: '/nz/pie-tax-calculator/',
};
export const OCEANIA_LINKS = {
  au: [['Tax return calculator', OP.auReturn], ['Medicare levy surcharge', OP.auMls], ['Sole trader tax calculator', OP.auSole], ['Negative gearing calculator', OP.auGearing], ['Mortgage offset calculator', OP.auOffset], ['Personal loan calculator', OP.auPersonal], ['Redundancy calculator', OP.auRedundancy], ['Rental yield calculator', OP.auYield]],
  nz: [['Income tax calculator', OP.nzTax], ['Secondary tax calculator', OP.nzSecondary], ['Tax refund calculator', OP.nzRefund], ['Holiday pay calculator', OP.nzHoliday], ['Redundancy calculator', OP.nzRedundancy], ['PIE tax (PIR) calculator', OP.nzPie], ['Rental yield calculator', OP.nzYield]],
};

const AUD = money('$', 'en-AU'), NZD = money('$', 'en-NZ');
const pct1 = (n) => n.toFixed(1) + '%';
const pct2 = (n) => n.toFixed(2) + '%';
const AU_LABEL = AU_TAX[AU_YEAR].label, NZ_LABEL = NZ_TAX[NZ_YEAR].label;
const AU_RELATED = [['Pay calculator', AU_PAY], ['Income tax calculator', GP.auTax], ['Salary after tax', AU_SALARY], ['Mortgage calculator', AU_MORTGAGE_BASE], ['Capital gains tax calculator', '/au/capital-gains-tax-calculator/'], ['Super calculator', '/au/super-calculator/'], ...OCEANIA_LINKS.au];
const NZ_RELATED = [...NZ_LINKS.slice(0, 5), ...OCEANIA_LINKS.nz];
const AU_CRUMB = ['Australia', AU_PAY], NZ_CRUMB = ['New Zealand', NZ_PAY];
const auMore = (self) => links('More Australian calculators', AU_RELATED, self);
const nzMore = (self) => links('More New Zealand calculators', NZ_RELATED, self);

// ======================= Australia =======================

function auReturnPage() {
  const ex = auTaxReturn({});
  const rows = [50000, 70000, 90000, 120000, 150000].map((inc) => { const r = auTaxReturn({ income: inc, deductions: 0, withheld: 0 }); return tr([AUD.m0(inc), AUD.m0(r.tax), AUD.m0(r.medicare), AUD.m0(r.payable)]); }).join('');
  return {
    path: OP.auReturn, title: `Tax Return Calculator Australia ${AU_LABEL} – Estimate Your Refund`, h1: 'Tax return calculator',
    description: `Free Australian tax return calculator for ${AU_LABEL}. Enter your income, the tax withheld and your deductions to estimate your ATO refund or the tax you owe. $85,000 with $18,000 withheld and $1,500 of deductions: about ${AUD.m0(ex.refund)} back.`,
    lead: 'Estimate your tax refund (or the tax you owe) from your payment summary: income, tax withheld, work deductions, HELP and private health cover.',
    calc: form('au-return', [
      num('income', 'Total income (salary, interest, other)', 85000, { prefix: '$', step: '1000' }),
      num('withheld', 'Tax withheld by your employer', 18000, { prefix: '$', step: '100', help: 'On your income statement in myGov.' }),
      num('deductions', 'Deductions', 1500, { prefix: '$', step: '100', help: 'Work expenses, donations, tax agent fees.' }),
      select('privateCover', 'Private hospital cover all year', { yes: 'Yes', no: 'No' }, 'yes'),
      select('help', 'HELP or other study loan', { no: 'No', yes: 'Yes' }, 'no'),
    ], [
      headline('<span data-out="label">Estimated refund</span>', 'refund', 'Tax payable <span data-out="payable"></span> on taxable income of <span data-out="taxable"></span>'),
      breakdown([['Income tax (after low income offset)', 'tax'], ['Low income tax offset', 'lito'], ['Medicare levy (2%)', 'medicare'], ['Medicare levy surcharge', 'mls'], ['HELP repayment', 'help'], ['Tax your deductions save', 'deductionSaving', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>How your tax refund is worked out</h2><ol class="steps"><li><b>Taxable income</b> = all your income minus deductions.</li><li>Tax on that income at the ${AU_LABEL} resident rates, minus the low income tax offset (up to $700).</li><li>Plus the 2% Medicare levy, the Medicare levy surcharge if you have no private hospital cover and earn over ${AUD.m0(AU_MLS.single[0])}, and any compulsory HELP repayment.</li><li><b>Refund</b> = the tax your employer withheld minus the tax payable. If it is negative, you owe the ATO.</li></ol></section>
<section><h2>Tax payable by income, ${AU_LABEL}</h2>${table(['Taxable income', 'Income tax', 'Medicare levy', 'Total'], rows)}<p class="note">Resident rates, with the low income tax offset. Compare the total with the tax withheld on your income statement. Source: ATO, individual income tax rates.</p></section>
<section><h2>Why you might get a refund</h2><ul><li>Work-related deductions your employer's withholding does not know about.</li><li>You worked only part of the year: pay-as-you-go withholding assumes you earn the same all year.</li><li>Two jobs where both claimed the tax-free threshold usually mean you <b>owe</b> tax instead.</li></ul><p>For tax on each pay, use the <a href="${AU_PAY}">pay calculator</a>.</p></section>
${auMore(OP.auReturn)}`,
    faq: [
      { q: 'How much tax will I get back in Australia?', a: `It is the tax withheld minus the tax payable on your taxable income. On $85,000 of income with $1,500 of deductions, the tax payable is about ${AUD.m0(ex.payable)}, so $18,000 withheld gives a refund of about ${AUD.m0(ex.refund)}.` },
      { q: 'When can I lodge my tax return?', a: 'From 1 July. The deadline to lodge yourself is 31 October; a registered tax agent can lodge later.' },
      { q: 'Why do I owe tax this year?', a: 'Common reasons are a second job, investment income or capital gains without tax withheld, a HELP debt or no private hospital cover above the surcharge threshold.' },
    ],
    crumbs: [AU_CRUMB, ['Tax return calculator', null]],
  };
}

function auMlsPage() {
  const ex = medicareSurcharge({ income: 130000 });
  const s = AU_MLS.single, f = AU_MLS.family;
  const tiers = tr(['Base tier', `${AUD.m0(s[0])} or less`, `${AUD.m0(f[0])} or less`, '0%']) + tr(['Tier 1', `${AUD.m0(s[0] + 1)} – ${AUD.m0(s[1])}`, `${AUD.m0(f[0] + 1)} – ${AUD.m0(f[1])}`, '1%']) + tr(['Tier 2', `${AUD.m0(s[1] + 1)} – ${AUD.m0(s[2])}`, `${AUD.m0(f[1] + 1)} – ${AUD.m0(f[2])}`, '1.25%']) + tr(['Tier 3', `${AUD.m0(s[2] + 1)} or more`, `${AUD.m0(f[2] + 1)} or more`, '1.5%']);
  const rows = [110000, 130000, 170000, 200000].map((inc) => { const r = medicareSurcharge({ income: inc }); return tr([AUD.m0(inc), pct2(r.rate * 100), AUD.m0(r.surcharge)]); }).join('');
  return {
    path: OP.auMls, title: `Medicare Levy Surcharge Calculator ${AU_MLS.year} – MLS Thresholds`, h1: 'Medicare levy surcharge calculator',
    description: `Free Medicare levy surcharge calculator for ${AU_MLS.year}. Singles earning over ${AUD.m0(s[0])} (families ${AUD.m0(f[0])}) without private hospital cover pay 1% to 1.5% extra. On $130,000 that is ${AUD.m0(ex.surcharge)}: compare it with a basic hospital policy.`,
    lead: 'See if you pay the Medicare levy surcharge, how much, and whether a basic private hospital policy would cost less.',
    calc: form('au-mls', [
      num('income', 'Your income for MLS purposes', 130000, { prefix: '$', step: '1000', help: 'Taxable income plus reportable fringe benefits, salary-sacrificed super and net investment losses.' }),
      select('family', 'Single or family', { single: 'Single', family: 'Couple or family' }, 'single'),
      num('partnerIncome', 'Partner’s income (families)', 0, { prefix: '$', step: '1000' }),
      num('children', 'Dependent children', 0, { step: '1' }),
      num('premium', 'Cost of a basic hospital policy per year', 1200, { prefix: '$', step: '50', help: 'Your quote, after the private health insurance rebate.' }),
    ], [
      headline('Medicare levy surcharge', 'total', 'Rate <span data-out="rate"></span> · <span data-out="tierLabel"></span>'),
      breakdown([['Your surcharge', 'surcharge'], ['Partner’s surcharge', 'partner'], ['Your threshold (base tier)', 'threshold'], ['Hospital cover would save you', 'saving', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>MLS thresholds and rates ${AU_MLS.year}</h2>${table(['Tier', 'Singles', 'Families', 'Surcharge'], tiers)}<p class="note">Family thresholds go up by ${AUD.m0(AU_MLS.perChild)} for each dependent child after the first. Source: ATO, Medicare levy surcharge income, thresholds and rates.</p></section>
<section><h2>Surcharge for a single person without cover</h2>${table(['Income for MLS purposes', 'Rate', 'Surcharge per year'], rows)}</section>
<section><h2>How the surcharge works</h2><ul><li>It is charged on top of the 2% Medicare levy for each day you (and your dependants) had no appropriate private <b>hospital</b> cover. Extras-only cover does not count.</li><li>For families, the combined income decides the tier, and each partner pays the rate on their own income.</li><li>A hospital policy with an excess of up to $750 for singles ($1,500 for families) counts.</li><li>Young people who buy hospital cover early also avoid Lifetime Health Cover loading, which adds 2% a year to premiums for each year after age 30.</li></ul></section>
${auMore(OP.auMls)}`,
    faq: [
      { q: `What is the Medicare levy surcharge threshold for ${AU_MLS.year}?`, a: `${AUD.m0(s[0])} for singles and ${AUD.m0(f[0])} for families, plus ${AUD.m0(AU_MLS.perChild)} for each child after the first.` },
      { q: 'How much is the Medicare levy surcharge?', a: '1%, 1.25% or 1.5% of your income for MLS purposes, depending on the tier, on top of the 2% Medicare levy.' },
      { q: 'Is it cheaper to get private health insurance?', a: `Often, yes. On $130,000 the surcharge is ${AUD.m0(ex.surcharge)} a year, more than many basic hospital policies cost after the rebate.` },
    ],
    crumbs: [AU_CRUMB, ['Medicare levy surcharge calculator', null]],
  };
}

function auSolePage() {
  const ex = soleTraderTax({});
  const rows = [40000, 60000, 80000, 100000, 150000].map((p) => { const r = soleTraderTax({ profit: p }); return tr([AUD.m0(p), AUD.m0(r.sbito), AUD.m0(r.total), pct1(r.setAside)]); }).join('');
  return {
    path: OP.auSole, title: `Sole Trader Tax Calculator Australia ${AU_LABEL} – ABN Income`, h1: 'Sole trader tax calculator',
    description: `Free sole trader tax calculator for Australia (${AU_LABEL}). Tax and Medicare levy on your ABN business profit, with the small business income tax offset. On $80,000 of profit you pay about ${AUD.m0(ex.total)}, so set aside ${pct1(ex.setAside)}.`,
    lead: 'Work out the tax on your ABN or sole trader profit, how much to set aside, and your quarterly PAYG instalments.',
    calc: form('au-sole', [
      num('profit', 'Business profit (income minus expenses)', 80000, { prefix: '$', step: '1000' }),
      num('otherIncome', 'Other taxable income (salary, interest)', 0, { prefix: '$', step: '1000' }),
      select('smallBusiness', 'Turnover under $5 million', { yes: 'Yes', no: 'No' }, 'yes'),
    ], [
      headline('Tax on your business profit', 'onBusiness', 'Set aside <span data-out="setAside"></span> of your profit · about <span data-out="quarterly"></span> a quarter'),
      breakdown([['Income tax (after offsets)', 'incomeTax'], ['Medicare levy', 'medicare'], ['Small business income tax offset', 'sbito'], ['Total tax for the year', 'total'], ['Profit you keep', 'net', 'net']]),
    ].join('\n')),
    body: `<section><h2>How sole traders are taxed</h2><ol class="steps"><li>Your business profit is added to any other income and taxed at the normal resident rates. There is no separate business tax rate.</li><li>The 2% Medicare levy applies too.</li><li>The <b>small business income tax offset</b> cuts the tax on your business profit by ${AU_SBITO.rate * 100}%, up to ${AUD.m0(AU_SBITO.max)} a year, if your turnover is under $5 million.</li><li>Nobody withholds tax, so you pay it when you lodge, then through quarterly <b>PAYG instalments</b> once the ATO sets them up.</li></ol></section>
<section><h2>Tax by profit, ${AU_LABEL}</h2>${table(['Profit', 'Small business offset', 'Total tax', 'Set aside'], rows)}<p class="note">No other income. GST is separate: register once your turnover reaches $75,000. Super for yourself is optional but deductible. Source: ATO, small business income tax offset; resident tax rates.</p></section>
${auMore(OP.auSole)}`,
    faq: [
      { q: 'How much tax does a sole trader pay in Australia?', a: `The same rates as an employee on the total of business profit and other income, plus Medicare levy, less the small business offset. On $80,000 of profit it is about ${AUD.m0(ex.total)}.` },
      { q: 'How much should I put aside for tax as a sole trader?', a: `About ${pct1(ex.setAside)} of profit at $80,000. A simple rule is 25% to 30% once your profit is above about $60,000.` },
      { q: 'Do sole traders get the tax-free threshold?', a: 'Yes. The first $18,200 of your total taxable income is tax-free, as for any Australian resident.' },
    ],
    crumbs: [AU_CRUMB, ['Sole trader tax calculator', null]],
  };
}

function auGearingPage() {
  const ex = negativeGearing({});
  const rows = [60000, 100000, 150000, 200000].map((s) => { const r = negativeGearing({ salary: s }); return tr([AUD.m0(s), AUD.m0(r.taxSaved), AUD.m0(-r.afterTax), AUD.m0(-r.afterTax / 52)]); }).join('');
  return {
    path: OP.auGearing, title: `Negative Gearing Calculator Australia ${AU_LABEL} – Tax Benefit`, h1: 'Negative gearing calculator',
    description: `Free negative gearing calculator for Australia. See the tax you save when a rental property makes a loss, and what the property really costs you each week. On a $100,000 salary the example loss saves about ${AUD.m0(ex.taxSaved)} in tax.`,
    lead: 'Enter your salary and the property’s rent and costs to see your rental loss, the tax refund it creates and your real weekly cost.',
    calc: form('au-gearing', [
      num('salary', 'Your taxable income before the property', 100000, { prefix: '$', step: '1000' }),
      num('weeklyRent', 'Rent per week', 550, { prefix: '$', step: '10' }),
      num('interest', 'Loan interest per year', 30000, { prefix: '$', step: '500' }),
      num('expenses', 'Other costs per year', 6000, { prefix: '$', step: '100', help: 'Rates, insurance, strata, repairs, property management.' }),
      num('depreciation', 'Depreciation per year', 5000, { prefix: '$', step: '500', help: 'From a quantity surveyor’s schedule. A paper cost, not cash.' }),
    ], [
      headline('Tax saved per year', 'taxSaved', 'Your marginal rate <span data-out="marginal"></span>'),
      breakdown([['Rent per year', 'rent'], ['Cash flow before tax', 'cash'], ['Rental profit or loss for tax', 'net'], ['Cash flow after tax', 'afterTax'], ['After tax, per week', 'weekly', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>How negative gearing works</h2><ol class="steps"><li>A property is <b>negatively geared</b> when its deductible costs (interest, rates, insurance, repairs, depreciation) are more than the rent.</li><li>The loss is deducted from your salary and other income, so you pay less tax at your marginal rate.</li><li>You still lose money each year after tax. The bet is that the property's growth, taxed later at the 50% capital gains discount, is worth more.</li></ol></section>
<section><h2>Same property, different salaries</h2>${table(['Salary', 'Tax saved', 'After-tax cost per year', 'Per week'], rows)}<p class="note">$550 a week rent, $30,000 interest, $6,000 costs and $5,000 depreciation. Uses ${AU_LABEL} resident rates and Medicare levy. Negative gearing rules are unchanged for ${AU_LABEL}; check the ATO for any change announced after this page was updated.</p></section>
<section><h2>Before you buy</h2><p>Compare the after-tax cost with the expected growth using the <a href="/au/capital-gains-tax-calculator/">capital gains tax calculator</a>, check the <a href="${OP.auYield}">rental yield</a> and your <a href="/au/borrowing-power-calculator/">borrowing power</a>.</p></section>
${auMore(OP.auGearing)}`,
    faq: [
      { q: 'How much tax do you save with negative gearing?', a: `Your rental loss times your marginal rate. A loss of about ${AUD.m0(-ex.net)} on a $100,000 salary saves about ${AUD.m0(ex.taxSaved)}.` },
      { q: 'Is negative gearing worth it?', a: 'Only if the property grows in value. The tax saving never covers the whole loss: at a 32% marginal rate (with Medicare) you still pay 68 cents of every dollar lost.' },
      { q: 'Can I negatively gear depreciation?', a: 'Yes. Depreciation on the building and fixtures is deductible even though no cash is spent, which is why it improves the after-tax result.' },
    ],
    crumbs: [AU_CRUMB, ['Negative gearing calculator', null]],
  };
}

function auOffsetPage() {
  const ex = mortgageOffset({});
  const rows = [10000, 30000, 50000, 100000].map((o) => { const r = mortgageOffset({ offset: o, monthlyAdd: 0 }); return tr([AUD.m0(o), AUD.m0(r.saved), `${Math.floor(r.monthsSaved / 12)} yrs ${r.monthsSaved % 12} mths`]); }).join('');
  return {
    path: OP.auOffset, title: 'Mortgage Offset Calculator Australia – Interest & Time Saved', h1: 'Mortgage offset calculator',
    description: `Free offset account calculator. See how much interest and time you save by keeping savings in an offset account against your home loan. $30,000 in offset (plus $500 a month) on a $600,000 loan at 6% saves about ${AUD.m0(ex.saved)}.`,
    lead: 'See how an offset account cuts your interest and how many years earlier you pay off your home loan.',
    calc: form('au-offset', [
      num('loan', 'Loan balance', 600000, { prefix: '$', step: '10000' }),
      num('ratePct', 'Interest rate', 6, { suffix: '%', step: '0.05' }),
      num('years', 'Years left on the loan', 30, { step: '1' }),
      num('offset', 'Offset account balance', 30000, { prefix: '$', step: '1000' }),
      num('monthlyAdd', 'Added to the offset each month', 500, { prefix: '$', step: '100' }),
    ], [
      headline('Interest saved', 'saved', 'Loan paid off <span data-out="timeSaved"></span> sooner'),
      breakdown([['Monthly repayment (unchanged)', 'payment'], ['Interest without offset', 'interest'], ['Interest with offset', 'interestWith'], ['Interest saved in the first year', 'firstYear', 'net']]),
    ].join('\n')),
    body: `<section><h2>How an offset account works</h2><p>The bank subtracts your offset balance from the loan before it charges interest. With $30,000 in offset on a $600,000 loan you pay interest on $570,000. Your repayment stays the same, so more of it goes to the principal and the loan ends sooner. Every dollar in offset "earns" your mortgage rate, tax-free, and you can still spend it.</p></section>
<section><h2>Savings by offset balance</h2>${table(['Offset balance', 'Interest saved', 'Time saved'], rows)}<p class="note">$600,000 loan at 6% over 30 years, balance kept steady. Adding money each month saves much more.</p></section>
<section><h2>Offset or redraw?</h2><ul><li><b>Offset:</b> a separate transaction account; easy to use and the money stays yours if you later turn the home into an investment property.</li><li><b>Redraw:</b> extra repayments into the loan itself. Same interest saving, but withdrawals can be limited and a later redraw counts as new borrowing for tax.</li><li>Offset accounts often come with a package fee (around $300 to $400 a year) or a slightly higher rate. Check that the saving beats the cost.</li></ul><p>To compare with lump-sum extra repayments, use the <a href="/au/extra-repayment-calculator/">extra repayment calculator</a>.</p></section>
${auMore(OP.auOffset)}`,
    faq: [
      { q: 'How much does an offset account save?', a: `On a $600,000 loan at 6%, $30,000 in offset plus $500 a month saves about ${AUD.m0(ex.saved)} of interest and ends the loan ${Math.floor(ex.monthsSaved / 12)} years earlier.` },
      { q: 'Is interest saved by an offset account taxed?', a: 'No. Unlike interest on a savings account, the interest you save is not income, so it is worth more than a savings rate of the same size.' },
      { q: 'Does an offset account reduce my repayments?', a: 'Usually not. The repayment stays the same and the loan is paid off sooner. Some lenders let you lower the repayment instead.' },
    ],
    crumbs: [AU_CRUMB, ['Mortgage offset calculator', null]],
  };
}

function auPersonalPage() {
  const ex = personalLoan({});
  const rows = [5000, 10000, 20000, 30000, 50000].map((a) => tr([AUD.m0(a), ...[36, 60, 84].map((m) => AUD.m0(personalLoan({ amount: a, months: m, establishmentFee: 0, monthlyFee: 0 }).payment))])).join('');
  return {
    path: OP.auPersonal, title: 'Personal Loan Calculator Australia – Repayments & Real Rate', h1: 'Personal loan calculator',
    description: `Free personal loan calculator for Australia. Weekly, fortnightly or monthly repayments, total interest and the real rate with fees. $20,000 over 5 years at 11% costs about ${AUD.m0(ex.payment)} a month plus fees.`,
    lead: 'Work out your personal loan repayments and how much the fees add to the real cost of borrowing.',
    calc: form('au-personal', [
      num('amount', 'Loan amount', 20000, { prefix: '$', step: '500' }),
      num('ratePct', 'Interest rate', 11, { suffix: '%', step: '0.1' }),
      select('months', 'Loan term', { 12: '1 year', 24: '2 years', 36: '3 years', 48: '4 years', 60: '5 years', 84: '7 years' }, 60),
      num('establishmentFee', 'Establishment fee', 250, { prefix: '$', step: '10' }),
      num('monthlyFee', 'Monthly account fee', 10, { prefix: '$', step: '1' }),
      select('frequency', 'Repayments', { weekly: 'Weekly', fortnightly: 'Fortnightly', monthly: 'Monthly' }, 'monthly'),
    ], [
      headline('Repayment <span data-out="freqLabel">per month</span>', 'perPeriod', 'Includes the monthly fee · real rate with fees <span data-out="realRate"></span>'),
      breakdown([['Loan repayment per month (no fees)', 'payment'], ['Total interest', 'totalInterest'], ['Total fees', 'fees'], ['Total you repay', 'totalRepaid', 'net']]),
    ].join('\n')),
    body: `<section><h2>Monthly repayments at 11%</h2>${table(['Loan', '3 years', '5 years', '7 years'], rows)}<p class="note">Interest only, no fees. Unsecured personal loan rates in Australia usually run from about 7% for excellent credit to over 20%.</p></section>
<section><h2>Comparison rate vs real rate</h2><p>Lenders must show a <b>comparison rate</b>, which adds standard fees to the advertised rate for a set example ($30,000 over 5 years for personal loans). This calculator works out the real rate for your loan and your fees. A $250 fee matters much more on a small, short loan.</p></section>
<section><h2>Ways to pay less</h2><ul><li>A <b>secured</b> loan (against a car) is usually 2 to 4 points cheaper than an unsecured one.</li><li>Check for early repayment and break fees before paying extra.</li><li>For a car, compare with the <a href="/au/car-loan-calculator/">car loan calculator</a> and a <a href="${GP.auNovated}">novated lease</a>.</li></ul></section>
${auMore(OP.auPersonal)}`,
    faq: [
      { q: 'What are the repayments on a $20,000 personal loan?', a: `About ${AUD.m0(ex.payment)} a month over 5 years at 11%, before fees. Total interest is about ${AUD.m0(ex.totalInterest)}.` },
      { q: 'What is a good personal loan rate in Australia?', a: 'Under about 9% is good for an unsecured loan; secured car loans can be lower. Your credit score decides the rate you are offered.' },
      { q: 'Is weekly or fortnightly repayment cheaper?', a: 'Slightly, because the balance falls sooner. Most of the difference comes from paying more often, not the frequency itself.' },
    ],
    crumbs: [AU_CRUMB, ['Personal loan calculator', null]],
  };
}

function auRedundancyPage() {
  const ex = auRedundancy({});
  const weeksRows = AU_REDUNDANCY_WEEKS.map(([y, w], i) => tr([i === AU_REDUNDANCY_WEEKS.length - 1 ? `${y} years or more` : `${y} to less than ${y + 1} ${y + 1 === 1 ? 'year' : 'years'}`, `${w} weeks`])).join('');
  const freeRows = [1, 3, 5, 10, 20].map((y) => tr([y, AUD.m0(AU_GENUINE.base + AU_GENUINE.perYear * y)])).join('');
  return {
    path: OP.auRedundancy, title: `Redundancy Calculator Australia ${AU_GENUINE.year} – Pay & Tax`, h1: 'Redundancy calculator',
    description: `Free redundancy calculator for Australia (${AU_GENUINE.year}). Your National Employment Standards redundancy pay, the tax-free amount ($${AU_GENUINE.base.toLocaleString()} plus $${AU_GENUINE.perYear.toLocaleString()} a year of service) and the tax on the rest. 6 years on $1,800 a week: ${AUD.m0(ex.total)}, ${ex.tax === 0 ? 'all of it tax-free' : `${AUD.m0(ex.taxFree)} tax-free`}.`,
    lead: 'See how many weeks of redundancy pay you are owed, how much is tax-free and what you take home.',
    calc: form('au-redundancy', [
      num('weeklyPay', 'Base pay per week', 1800, { prefix: '$', step: '50', help: 'Ordinary hours, without overtime or bonuses.' }),
      num('years', 'Complete years of service', 6, { step: '1' }),
      num('payout', 'Redundancy offered (if more than the minimum)', 0, { prefix: '$', step: '1000', help: 'Leave at 0 to use the legal minimum.' }),
      select('age60', 'Age on 30 June 2027', { no: 'Under 60', yes: '60 or over' }, 'no'),
    ], [
      headline('Take-home redundancy pay', 'net', '<span data-out="weeks"></span> weeks minimum · tax <span data-out="tax"></span>'),
      breakdown([['Legal minimum (NES)', 'nes'], ['Redundancy payment', 'total'], ['Tax-free limit', 'taxFreeLimit'], ['Tax-free part', 'taxFree'], ['Taxable part (ETP)', 'etp'], ['Tax on the ETP', 'tax', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Minimum redundancy pay (National Employment Standards)</h2>${table(['Continuous service', 'Redundancy pay'], weeksRows)}<p class="note">Paid at your base rate for ordinary hours. Employers with fewer than 15 employees do not have to pay it, and an award or agreement can give more. Source: Fair Work Ombudsman.</p></section>
<section><h2>Tax-free amount ${AU_GENUINE.year}</h2>${table(['Complete years of service', 'Tax-free limit'], freeRows)}<p class="note">${AUD.m0(AU_GENUINE.base)} plus ${AUD.m0(AU_GENUINE.perYear)} for each complete year. Only for a genuine redundancy before age 67. The rest is an employment termination payment (ETP), taxed at 32% (17% from age 60), including Medicare levy, up to the ${AUD.m0(AU_GENUINE.etpCap)} ETP cap, and 47% above. Unused annual and long service leave are paid and taxed separately. Source: ATO, genuine redundancy payments and key superannuation rates and thresholds.</p></section>
${auMore(OP.auRedundancy)}`,
    faq: [
      { q: 'How much redundancy pay am I entitled to?', a: 'Between 4 and 16 weeks of base pay under the National Employment Standards, depending on your years of service. After 10 years it drops to 12 weeks because long service leave applies.' },
      { q: 'Is redundancy pay tax-free in Australia?', a: `Up to ${AUD.m0(AU_GENUINE.base)} plus ${AUD.m0(AU_GENUINE.perYear)} for each complete year of service, for a genuine redundancy in ${AU_GENUINE.year}. The rest is taxed at 32% or less.` },
      { q: 'Do small businesses have to pay redundancy?', a: 'No. Employers with fewer than 15 employees are exempt from NES redundancy pay, unless an award or agreement says otherwise.' },
    ],
    crumbs: [AU_CRUMB, ['Redundancy calculator', null]],
  };
}

const yieldForm = (calc, sym, price, rent, exp) => form(calc, [
  num('price', 'Property price', price, { prefix: sym, step: '10000' }),
  num('weeklyRent', 'Rent per week', rent, { prefix: sym, step: '10' }),
  num('expenses', 'Costs per year', exp, { prefix: sym, step: '100', help: 'Rates, insurance, body corporate or strata, repairs, management fees. Not loan interest.' }),
  num('vacancyWeeks', 'Weeks empty per year', 2, { step: '1' }),
], [
  headline('Net rental yield', 'netPct', 'Gross yield <span data-out="grossPct"></span>'),
  breakdown([['Rent per year (full)', 'gross'], ['Rent collected', 'collected'], ['Net income before interest and tax', 'net'], ['Per month', 'monthly'], ['Weekly rent for a 5% gross yield', 'rentFor5', 'net']]),
].join('\n'));

function auYieldPage() {
  const ex = rentalYield({});
  const rows = [[500000, 450], [750000, 650], [1000000, 750], [1500000, 950]].map(([p, r]) => { const y = rentalYield({ price: p, weeklyRent: r, expenses: 0, vacancyWeeks: 0 }); return tr([AUD.m0(p), AUD.m0(r), pct2(y.grossPct)]); }).join('');
  return {
    path: OP.auYield, title: 'Rental Yield Calculator Australia – Gross & Net Yield', h1: 'Rental yield calculator',
    description: `Free rental yield calculator for Australian investment properties. Work out the gross and net yield from the price, weekly rent and costs. A $750,000 property renting for $650 a week has a ${pct2(ex.grossPct)} gross yield.`,
    lead: 'Compare investment properties by gross and net rental yield, and see the weekly rent you need for the yield you want.',
    calc: yieldForm('au-yield', '$', 750000, 650, 9000),
    body: `<section><h2>Rental yield formulas</h2><ul><li><b>Gross yield</b> = weekly rent × 52 ÷ price × 100.</li><li><b>Net yield</b> = (rent collected − costs) ÷ price × 100. Costs include council rates, insurance, strata, repairs, land tax and property management (usually 5% to 8% of rent plus fees). Loan interest is left out so that properties can be compared.</li></ul></section>
<section><h2>Gross yield examples</h2>${table(['Price', 'Rent per week', 'Gross yield'], rows)}<p class="note">Houses in capital cities often yield 3% to 4% gross; units and regional areas 4% to 6%.</p></section>
<section><h2>Yield is not the whole story</h2><p>Low-yield properties often rely on growth and <a href="${OP.auGearing}">negative gearing</a>. Check your cash flow with the <a href="${AU_MORTGAGE_BASE}">mortgage calculator</a> and the stamp duty on the purchase.</p></section>
${auMore(OP.auYield)}`,
    faq: [
      { q: 'How do you calculate rental yield?', a: 'Gross yield is the yearly rent divided by the property price. For net yield, subtract the yearly costs from the rent first.' },
      { q: 'What is a good rental yield in Australia?', a: 'Around 4% to 5% gross is decent for a capital city house; above 6% is high and usually found in regional areas or units.' },
      { q: 'Does rental yield include mortgage interest?', a: 'No. Yield compares properties regardless of how they are financed. Use cash flow to include interest.' },
    ],
    crumbs: [AU_CRUMB, ['Rental yield calculator', null]],
  };
}

// ======================= New Zealand =======================

function nzTaxPage() {
  const ex = nzIncomeTaxSummary({});
  const t = NZ_TAX[NZ_YEAR];
  let lower = 0;
  const bandRows = t.brackets.map(([upper, rate]) => { const row = tr([`${NZD.m0(lower === 0 ? 0 : lower + 1)} – ${upper === Infinity ? 'and over' : NZD.m0(upper)}`, `${(rate * 100).toFixed(1)}%`]); lower = upper; return row; }).join('');
  const rows = [30000, 50000, 65000, 80000, 100000, 150000].map((i) => { const r = nzIncomeTaxSummary({ income: i }); return tr([NZD.m0(i), NZD.m0(r.tax), NZD.m0(r.acc), pct1(r.avgPct)]); }).join('');
  return {
    path: OP.nzTax, title: `Income Tax Calculator NZ ${NZ_LABEL} – IRD Tax Rates`, h1: 'NZ income tax calculator',
    description: `Free New Zealand income tax calculator for ${NZ_LABEL}. Tax by bracket, ACC levy, average and marginal rate. On $75,000 you pay ${NZD.m0(ex.tax)} income tax plus ${NZD.m0(ex.acc)} ACC levy.`,
    lead: 'See how much income tax you pay in New Zealand, bracket by bracket, with the ACC earners’ levy and the independent earner tax credit.',
    calc: form('nz-tax', [
      num('income', 'Income per year', 75000, { prefix: '$', step: '1000' }),
      select('ietcEligible', 'Independent earner tax credit (IETC)', { no: 'No', yes: 'Yes, I qualify' }, 'no'),
    ], [
      headline('Income tax', 'tax', 'Average rate <span data-out="avg"></span> · marginal <span data-out="marginal"></span>'),
      breakdown([['ACC earners’ levy', 'acc'], ['IETC (reduces tax)', 'ietc'], ['Total tax and ACC', 'total'], ['Income after tax', 'net', 'net'], ['Per month', 'monthly']]),
      '  <div class="table-wrap"><table class="data"><thead><tr><th>Bracket</th><th>Rate</th><th>Income in bracket</th><th>Tax</th></tr></thead><tbody data-out-html="schedule"></tbody></table></div>',
    ].join('\n')),
    body: `<section><h2>NZ income tax rates ${NZ_LABEL}</h2>${table(['Taxable income', 'Rate'], bandRows)}<p class="note">Rates from 31 July 2024, unchanged for ${NZ_LABEL} (1 April 2026 to 31 March 2027). The ACC earners’ levy is ${(t.acc.rate * 100).toFixed(2)}% of earnings up to ${NZD.m0(t.acc.max)}. Source: Inland Revenue, tax rates for individuals; ACC levy rates.</p></section>
<section><h2>Tax by income</h2>${table(['Income', 'Income tax', 'ACC levy', 'Average rate (with ACC)'], rows)}</section>
<section><h2>Independent earner tax credit</h2><p>If you earn between $24,000 and $70,000 and get no benefits, Working for Families or NZ Super, you can get up to $${t.ietc.amount} a year off your tax (tax code ME). It reduces by 13 cents for each dollar over ${NZD.m0(t.ietc.fullTo)}. For pay per week or fortnight with KiwiSaver and student loan, use the <a href="${NZ_PAY}">take-home pay calculator</a>.</p></section>
${nzMore(OP.nzTax)}`,
    faq: [
      { q: 'How much tax do I pay on $75,000 in NZ?', a: `${NZD.m0(ex.tax)} of income tax plus ${NZD.m0(ex.acc)} ACC levy, so you keep ${NZD.m0(ex.net)}.` },
      { q: 'What are the NZ tax brackets?', a: '10.5% up to $15,600, 17.5% to $53,500, 30% to $78,100, 33% to $180,000 and 39% above that.' },
      { q: 'Is ACC part of income tax?', a: 'No, the ACC earners’ levy is separate, but it is taken from your pay with PAYE.' },
    ],
    crumbs: [NZ_CRUMB, ['Income tax calculator', null]],
  };
}

function nzSecondaryPage() {
  const ex = secondaryTax({});
  const accPct = NZ_TAX[NZ_YEAR].acc.rate * 100;
  const codeRows = NZ_SECONDARY.map((c, i) => tr([`<b>${c.code}</b>`, `${i === 0 ? '$0' : NZD.m0(NZ_SECONDARY[i - 1].upTo + 1)} – ${c.upTo === Infinity ? 'and over' : NZD.m0(c.upTo)}`, `${(c.rate * 100).toFixed(1)}%`, `${(c.rate * 100 + accPct).toFixed(2)}%`])).join('');
  return {
    path: OP.nzSecondary, title: `Secondary Tax Code Calculator NZ ${NZ_LABEL} – SB, S, SH, ST, SA`, h1: 'Secondary tax calculator',
    description: `Free NZ secondary tax calculator. Find the right secondary tax code for a second job (SB, S, SH, ST or SA) and see if you will pay too much or too little tax. $50,000 main job + $15,000 second job: use code ${ex.best}.`,
    lead: 'Pick the right tax code for your second job and see how much tax comes off it, and whether you end up with a refund or a bill.',
    calc: form('nz-secondary', [
      num('mainIncome', 'Main job income per year', 50000, { prefix: '$', step: '1000' }),
      num('secondIncome', 'Second job income per year', 15000, { prefix: '$', step: '500' }),
      select('code', 'Secondary tax code', { auto: 'The right code for me', SB: 'SB', S: 'S', SH: 'SH', ST: 'ST', SA: 'SA' }, 'auto'),
    ], [
      headline('Your secondary tax code', 'best', 'Based on total income of <span data-out="total"></span>'),
      breakdown([['Code used', 'code'], ['Tax rate on the second job (with ACC)', 'rateWithAcc'], ['Tax taken from the second job', 'secondTax'], ['Second job pay after tax', 'secondNet'], ['Tax you owe for the year', 'owed'], ['<span data-out="diffLabel">Over-deducted (refund)</span>', 'diff', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>Secondary tax codes ${NZ_LABEL}</h2>${table(['Code', 'Total income from all jobs', 'Rate', 'Rate with ACC levy'], codeRows)}<p class="note">Your secondary code is set by your <b>total</b> yearly income from all jobs, not by the second job alone. The main job uses code M (or ME, M SL). Source: Inland Revenue, tax codes for individuals; lump sum and secondary rates from 1 April 2025, ACC levy ${accPct.toFixed(2)}% from 1 April 2026.</p></section>
<section><h2>Too much or too little tax?</h2><ul><li>Secondary codes tax every dollar of the second job at one flat rate. If your total income sits low in a band, a higher code takes too much and you get a refund after 31 March.</li><li>If the code is too low, you get a tax bill. Choosing the code for your total income avoids both.</li><li>If no code fits well, you can ask Inland Revenue for a <b>tailored tax code</b>.</li></ul></section>
${nzMore(OP.nzSecondary)}`,
    faq: [
      { q: 'What secondary tax code should I use?', a: 'Add up your income from all jobs for the year. Up to $15,600: SB; $15,601 to $53,500: S; $53,501 to $78,100: SH; $78,101 to $180,000: ST; over $180,000: SA.' },
      { q: 'Why is my second job taxed so much?', a: 'Because the code taxes it all at the rate of the band your total income reaches. With code SH, every dollar is taxed at 30% plus ACC levy.' },
      { q: 'Will I get the overpaid secondary tax back?', a: 'Yes. Inland Revenue squares up after 31 March and refunds any over-deduction automatically.' },
    ],
    crumbs: [NZ_CRUMB, ['Secondary tax calculator', null]],
  };
}

function nzRedundancyPage() {
  const ex = nzRedundancy({});
  const rows = [2, 5, 10, 15].map((y) => tr([y, ...[60000, 90000, 120000].map((s) => NZD.m0(nzRedundancy({ salary: s, years: y }).net))])).join('');
  return {
    path: OP.nzRedundancy, title: 'Redundancy Calculator NZ – Payout & Tax', h1: 'NZ redundancy calculator',
    description: `Free New Zealand redundancy calculator. Work out your payout from your employment agreement and the PAYE on it (no ACC levy). 5 years on $80,000 with 4 weeks + 2 weeks a year: ${NZD.m0(ex.total)}, about ${NZD.m0(ex.net)} after tax.`,
    lead: 'Estimate your redundancy payout and the tax taken from it. Enter the formula in your employment agreement or the amount offered.',
    calc: form('nz-redundancy', [
      num('salary', 'Salary per year', 80000, { prefix: '$', step: '1000' }),
      num('years', 'Complete years of service', 5, { step: '1' }),
      num('weeksFirst', 'Weeks for the first year', 4, { step: '0.5', help: 'From your employment agreement. A common formula is 4 weeks, then 2 weeks a year.' }),
      num('weeksPerYear', 'Weeks for each further year', 2, { step: '0.5' }),
      num('maxWeeks', 'Maximum weeks (0 = no cap)', 0, { step: '1' }),
      num('payout', 'Or the amount offered', 0, { prefix: '$', step: '1000' }),
    ], [
      headline('Redundancy after tax', 'net', '<span data-out="weeks"></span> weeks of pay · tax rate <span data-out="rate"></span>'),
      breakdown([['Redundancy payment', 'total'], ['Weekly pay', 'weekly'], ['PAYE (no ACC levy)', 'tax'], ['Tax at year-end square-up', 'yearEnd', 'net']]),
    ].join('\n')),
    body: `<section><h2>Is there a legal minimum redundancy pay in NZ?</h2><p>No. New Zealand law does not set redundancy compensation. What you get depends on your employment agreement. A common formula is 4 weeks for the first year and 2 weeks for each further year, often capped at 20 to 30 weeks. You still get your notice period, final pay and holiday pay (see the <a href="${OP.nzHoliday}">holiday pay calculator</a>).</p></section>
<section><h2>How redundancy pay is taxed</h2><ul><li>It is taxed as a lump sum: your employer adds the payment to your annual earnings and uses the extra-pay rate for that total (10.5%, 17.5%, 30%, 33% or 39%).</li><li>No ACC earners’ levy is taken from redundancy pay.</li><li>The whole payment is taxed at that one rate, so the year-end tax can differ a little; Inland Revenue squares it up after 31 March.</li></ul><p class="note">Source: Inland Revenue, taxing employee redundancy and lump sum payments.</p></section>
<section><h2>After tax with 4 weeks + 2 weeks a year</h2>${table(['Years', '$60,000 salary', '$90,000 salary', '$120,000 salary'], rows)}</section>
${nzMore(OP.nzRedundancy)}`,
    faq: [
      { q: 'How much redundancy will I get in NZ?', a: 'Whatever your employment agreement says. With the common 4 weeks + 2 weeks a year, 5 years of service is 12 weeks of pay.' },
      { q: 'How is redundancy pay taxed in NZ?', a: 'At the extra-pay rate for your annual earnings plus the payment, without ACC levy. On an $80,000 salary that is usually 33%.' },
      { q: 'Can I put my redundancy into KiwiSaver?', a: 'You can make a voluntary contribution, but it is from after-tax money and earns no extra tax break apart from the government contribution.' },
    ],
    crumbs: [NZ_CRUMB, ['Redundancy calculator', null]],
  };
}

function nzHolidayPage() {
  const ex = nzHolidayPay({});
  return {
    path: OP.nzHoliday, title: 'Holiday Pay Calculator NZ – Annual Leave & 8% Final Pay', h1: 'NZ holiday pay calculator',
    description: `Free New Zealand holiday pay calculator. Annual leave paid at the greater of ordinary weekly pay or average weekly earnings, and 8% holiday pay when you leave. With $1,300 a week and $70,000 earned in 12 months, a week of leave pays ${NZD.m0(ex.pay)}.`,
    lead: 'Work out what a week of annual leave should pay, or the holiday pay owed in your final pay when you leave.',
    calc: form('nz-holiday', [
      select('mode', 'What do you want to work out?', { leave: 'Pay for annual leave I take', final: 'Holiday pay in my final pay' }, 'leave'),
      num('ordinaryWeekly', 'Ordinary weekly pay', 1300, { prefix: '$', step: '10', help: 'What you normally get for a week, including regular overtime and allowances.' }),
      num('earnings12', 'Gross earnings in the last 12 months', 70000, { prefix: '$', step: '1000' }),
      num('weeksTaken', 'Weeks of leave taken', 1, { step: '0.2', help: 'One day = 0.2 weeks for a 5-day week.' }),
      num('untakenWeeks', 'Untaken weeks of leave (final pay)', 0, { step: '0.2' }),
      num('sinceAnniversary', 'Gross earnings since your last anniversary or start (final pay)', 20000, { prefix: '$', step: '500' }),
    ], [
      headline('Holiday pay', 'pay', 'Weekly rate <span data-out="weeklyRate"></span> · <span data-out="basis"></span>'),
      breakdown([['Average weekly earnings (12 months ÷ 52)', 'awe'], ['Pay per day of leave', 'daily'], ['Untaken leave paid out', 'untaken'], ['8% of earnings since anniversary', 'accrued', 'net']]),
    ].join('\n')),
    body: `<section><h2>Annual holidays in New Zealand</h2><ul><li>You get <b>${NZ_HOLIDAY.weeks} weeks</b> of paid annual holidays after each 12 months of work, plus ${NZ_HOLIDAY.publicHolidays} public holidays.</li><li>Leave is paid at the <b>greater</b> of your ordinary weekly pay and your average weekly earnings over the last 12 months.</li><li>If you leave before your first anniversary, or for the time since your last anniversary, you get <b>8% of your gross earnings</b> in that period.</li><li>Casual and fixed-term workers of under 12 months can be paid 8% with each pay ("pay as you go"), if agreed in writing.</li></ul></section>
<section><h2>The new Employment Leave Act</h2><p>The Employment Leave Act replaces the Holidays Act 2003 from <b>${NZ_HOLIDAY.newLawStarts}</b>. Leave will build up in hours from day one, and extra or casual hours will earn a 12.5% leave payment. Until then the rules above apply. Source: MBIE and Employment New Zealand.</p></section>
${nzMore(OP.nzHoliday)}`,
    faq: [
      { q: 'How is holiday pay calculated in NZ?', a: 'At the greater of your ordinary weekly pay and your average weekly earnings for the last 12 months (gross earnings divided by 52).' },
      { q: 'Do I get 8% holiday pay when I leave?', a: 'Yes, on your gross earnings since your last anniversary (or since you started, if under a year), plus any untaken leave from earlier years.' },
      { q: 'How many weeks of annual leave do you get in NZ?', a: 'At least 4 weeks after 12 months with the same employer, plus 12 public holidays.' },
    ],
    crumbs: [NZ_CRUMB, ['Holiday pay calculator', null]],
  };
}

function nzYieldPage() {
  const ex = rentalYield({ price: 800000, weeklyRent: 650, expenses: 8000 });
  const rows = [[600000, 550], [800000, 650], [1000000, 750], [1300000, 900]].map(([p, r]) => tr([NZD.m0(p), NZD.m0(r), pct2(rentalYield({ price: p, weeklyRent: r, expenses: 0, vacancyWeeks: 0 }).grossPct)])).join('');
  return {
    path: OP.nzYield, title: 'Rental Yield Calculator NZ – Gross & Net Yield', h1: 'NZ rental yield calculator',
    description: `Free New Zealand rental yield calculator. Gross and net yield from the price, weekly rent and costs. An $800,000 property renting for $650 a week has a ${pct2(ex.grossPct)} gross yield.`,
    lead: 'Compare New Zealand rental properties by gross and net yield and find the rent you need for the yield you want.',
    calc: yieldForm('nz-yield', '$', 800000, 650, 8000),
    body: `<section><h2>How to calculate rental yield</h2><ul><li><b>Gross yield</b> = weekly rent × 52 ÷ price × 100.</li><li><b>Net yield</b> = (rent collected − rates, insurance, body corporate, maintenance and management fees) ÷ price × 100. Mortgage interest is left out so that properties can be compared.</li></ul></section>
<section><h2>Gross yield examples</h2>${table(['Price', 'Rent per week', 'Gross yield'], rows)}</section>
<section><h2>Tax rules for NZ landlords</h2><ul><li>Mortgage interest on residential rentals is fully deductible again from 1 April 2025.</li><li>The bright-line test taxes gains on a residential property sold within <b>2 years</b> (from 1 July 2024).</li><li>Rental losses are ring-fenced: they can only be used against future rental income, not your salary.</li></ul><p>Check repayments with the <a href="${NZ_MORTGAGE_PATH}">NZ mortgage calculator</a>.</p></section>
${nzMore(OP.nzYield)}`,
    faq: [
      { q: 'What is a good rental yield in NZ?', a: 'Many Auckland and Wellington houses yield 3% to 4% gross; 5% to 6% or more is found in some regional towns.' },
      { q: 'How do you calculate rental yield NZ?', a: 'Multiply the weekly rent by 52, divide by the price and multiply by 100 for the gross yield.' },
      { q: 'Can I offset rental losses against my salary in NZ?', a: 'No. Since 2019 residential rental losses are ring-fenced and carried forward against future rental profits.' },
    ],
    crumbs: [NZ_CRUMB, ['Rental yield calculator', null]],
  };
}

function nzRefundPage() {
  const ex = nzTaxRefund({ mode: 'partyear' });
  const partRows = [50000, 70000, 90000, 120000].map((salary) => tr([NZD.m0(salary), ...[13, 26, 39, 47].map((weeksWorked) => NZD.m0(nzTaxRefund({ mode: 'partyear', salary, weeksWorked }).refund))])).join('');
  return {
    path: OP.nzRefund, title: `Tax Refund Calculator NZ ${NZ_LABEL} – IRD Refund Estimate`, h1: 'NZ tax refund calculator',
    description: `Free New Zealand tax refund calculator. Compare the PAYE taken from your pay with the tax you actually owe, including donations. Working 30 weeks on a $90,000 salary gives a refund of about ${NZD.m0(ex.refund)}.`,
    lead: 'Estimate the refund (or bill) Inland Revenue will work out after 31 March, from your income and the PAYE taken.',
    calc: form('nz-refund', [
      select('mode', 'How do you want to estimate?', { known: 'I know my income and PAYE', partyear: 'I worked only part of the year' }, 'known'),
      num('income', 'Total income for the year', 60000, { prefix: '$', step: '1000' }),
      num('paye', 'PAYE taken (includes ACC levy)', 12500, { prefix: '$', step: '100', help: 'In myIR, under income summary.' }),
      num('salary', 'Usual salary (part year)', 90000, { prefix: '$', step: '1000' }),
      num('weeksWorked', 'Weeks worked (part year)', 30, { step: '1' }),
      num('donations', 'Donations to approved charities', 0, { prefix: '$', step: '50', help: 'You get a third back.' }),
      select('ietcEligible', 'Independent earner tax credit', { no: 'No', yes: 'Yes' }, 'no'),
    ], [
      headline('<span data-out="label">Estimated refund</span>', 'refund', 'Tax and ACC owed <span data-out="owed"></span> on <span data-out="income"></span>'),
      breakdown([['PAYE taken', 'deducted'], ['Tax and ACC levy owed', 'owed'], ['Independent earner tax credit', 'ietc'], ['Donations tax credit', 'donation', 'net']]),
    ].join('\n')),
    body: `<section><h2>When do you get a tax refund in NZ?</h2><ul><li><b>You worked part of the year.</b> PAYE assumes each pay is earned all year, so a high salary for a few months is over-taxed.</li><li><b>Wrong tax code</b>, such as a secondary code too high for your total income (see the <a href="${OP.nzSecondary}">secondary tax calculator</a>).</li><li><b>Donations</b>: claim a third back in myIR.</li><li>The independent earner tax credit was not included in your pay.</li></ul></section>
<section><h2>Refund if you worked only part of the year</h2>${table(['Yearly salary', '13 weeks', '26 weeks', '39 weeks', '47 weeks'], partRows)}<p class="note">Estimated refund for the ${NZ_LABEL} tax year with one job on the M tax code, no other income, no benefit and no donations.</p></section>
<section><h2>Key dates</h2>${table(['When', 'What happens'], [['31 March', 'The tax year ends'], ['Late May to the end of July', 'Inland Revenue processes assessments and pays refunds'], ['7 February', 'Last day to pay if you owe tax (7 April with a tax agent)']].map(tr).join(''))}</section>
<section><h2>How Inland Revenue squares up</h2><p>After the tax year ends on 31 March, Inland Revenue works out most people's tax automatically (an income tax assessment) from late May. Refunds are paid into your bank account. A bill of $50 or less is usually written off. This calculator uses the ${NZ_LABEL} tax rates and ACC levy; for earlier years, the result is close but not exact.</p></section>
${nzMore(OP.nzRefund)}`,
    faq: [
      { q: 'How much tax refund will I get NZ?', a: 'The PAYE taken minus the tax and ACC levy on your actual income for the year, plus a third of donations.' },
      { q: 'When do NZ tax refunds come?', a: 'Inland Revenue pays refunds into your bank account from late May to the end of July, as it processes each assessment. Make sure your bank account number is up to date in myIR.' },
      { q: 'Why did I get a tax bill from IRD?', a: 'Usually a secondary tax code that was too low, or income without tax taken, such as from a side business or overseas.' },
    ],
    crumbs: [NZ_CRUMB, ['Tax refund calculator', null]],
  };
}

function nzPiePage() {
  const ex = pieTax({});
  const pirRows = NZ_PIR.map((p, i) => tr([`<b>${(p.rate * 100).toFixed(1)}%</b>`, i === 2 ? 'Everyone else (and the default if you do not tell your provider)' : `Taxable income ${NZD.m0(p.taxable)} or less and taxable + PIE income ${NZD.m0(p.total)} or less`])).join('');
  return {
    path: OP.nzPie, title: 'PIE Tax Calculator NZ – Find Your PIR (Prescribed Investor Rate)', h1: 'PIE tax and PIR calculator',
    description: `Free PIR calculator for New Zealand. Find your prescribed investor rate (10.5%, 17.5% or 28%) for KiwiSaver and managed funds, and the tax on your PIE income. $50,000 income with $2,000 of PIE income: PIR ${(ex.pir * 100).toFixed(1)}%.`,
    lead: 'Work out the right PIR for your KiwiSaver or managed fund, the tax on your returns and what a wrong rate costs you.',
    calc: form('nz-pie', [
      num('taxable', 'Taxable income (salary, interest, rent)', 50000, { prefix: '$', step: '1000', help: 'Use the lower of your last two tax years.' }),
      num('pieIncome', 'PIE income for the year', 2000, { prefix: '$', step: '100', help: 'Your fund’s taxable returns, roughly the balance × return.' }),
      select('chosen', 'PIR your fund uses now', { auto: 'Same as the right one', '0.105': '10.5%', '0.175': '17.5%', '0.28': '28%' }, 'auto'),
    ], [
      headline('Your PIR', 'pir', 'Tax on PIE income <span data-out="tax"></span>'),
      breakdown([['Tax at the right PIR', 'correct'], ['Tax at your marginal rate', 'marginal'], ['Saved by the PIE rate cap', 'saved'], ['Returns after tax', 'net', 'net']]),
      warn,
    ].join('\n')),
    body: `<section><h2>PIR rates for NZ residents</h2>${table(['PIR', 'Who qualifies (in either of the last 2 tax years)'], pirRows)}<p class="note">Thresholds from 1 April 2025. Source: Inland Revenue, prescribed investor rates.</p></section>
<section><h2>Why the right PIR matters</h2><ul><li>PIE tax is a final tax: if your PIR is <b>too high</b>, the extra tax is not refunded.</li><li>If it is <b>too low</b>, Inland Revenue adds the shortfall to your end-of-year tax bill.</li><li>The top PIR is 28%, so if you earn over $78,100 your fund returns are taxed less than your 33% or 39% marginal rate.</li><li>Tell your KiwiSaver provider your PIR and IRD number, or they must use 28%.</li></ul><p>Project your balance with the <a href="${NZ_KIWISAVER}">KiwiSaver calculator</a>.</p></section>
${nzMore(OP.nzPie)}`,
    faq: [
      { q: 'What is my PIR rate?', a: 'Look at your last two tax years. If in either year your taxable income was $15,600 or less and with PIE income $53,500 or less, it is 10.5%. If $53,500 or less and with PIE income $78,100 or less, 17.5%. Otherwise 28%.' },
      { q: 'What happens if my PIR is wrong?', a: 'Too high: you lose the extra tax. Too low: you pay the difference at the end of the year, and may get a bill.' },
      { q: 'Does my PIR change for KiwiSaver?', a: 'It is the same for all your PIE investments. Check it each year, especially after a pay rise or a year with lower income.' },
    ],
    crumbs: [NZ_CRUMB, ['PIE tax calculator', null]],
  };
}

export function buildOceaniaPages() {
  return {
    au: [auReturnPage(), auMlsPage(), auSolePage(), auGearingPage(), auOffsetPage(), auPersonalPage(), auRedundancyPage(), auYieldPage()].map((p) => ({ ...p, region: 'au', group: 'au' })),
    nz: [nzTaxPage(), nzSecondaryPage(), nzRefundPage(), nzHolidayPage(), nzRedundancyPage(), nzPiePage(), nzYieldPage()].map((p) => ({ ...p, region: 'nz', group: 'nz' })),
  };
}
