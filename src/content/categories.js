// Category hub pages (/calculators/<topic>/) and the home page "Most popular" list.
// Category hubs group the calculators by topic, with links to each country's version, so every calculator
// is two clicks from the home page and Google sees clear topic clusters.
import { INVEST_LINKS } from './invest.js';
import { BIZ_LINKS, B } from './biz.js';
import { P } from './tools.js';
import { L, PAIRS, pairPath } from './life.js';
import { LP } from './local.js';
import { EP } from './emerging.js';
import { UT } from './ustax.js';
import { GP } from './gaps.js';
import { OP } from './oceania.js';
import { AP } from './asia.js';
import { XP } from './ph-ae.js';
import { HP } from './hk.js';
import { GEP } from './germany.js';
import { CHP } from './switzerland.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const CATEGORIES = [
  {
    slug: 'paycheck-and-tax', name: 'Paycheck & tax calculators', short: 'Paycheck & tax',
    intro: 'Take-home pay after federal, state and local taxes, hourly and overtime pay, bonuses, self-employment tax and sales tax.',
    us: ['/paycheck-calculator/', '/salary-after-tax/', UT.refund, UT.cgt, GP.usEstate, '/hourly-paycheck-calculator/', '/salary-to-hourly-calculator/', '/hourly-to-salary-calculator/', '/overtime-calculator/', '/no-tax-on-overtime-calculator/', '/bonus-tax-calculator/', '/self-employment-tax-calculator/', '/federal-income-tax-calculator/', B.raise, P.sales],
    intl: ['/ca/paycheck-calculator/', '/ca/salary-after-tax/', GP.caTax, GP.caEi, GP.auTax, GP.auSacrifice, GP.ukTax, GP.ukIht, GP.ukHoliday, GP.ukProRata, GP.ukMaternity, '/ca/sales-tax-calculator/', '/ca/capital-gains-tax-calculator/', '/au/pay-calculator/', '/au/salary-after-tax/', '/au/gst-calculator/', '/au/capital-gains-tax-calculator/', '/uk/take-home-pay-calculator/', '/uk/salary-after-tax/', '/uk/vat-calculator/', '/uk/self-employed-tax-calculator/', '/uk/dividend-tax-calculator/', '/uk/capital-gains-tax-calculator/', '/ie/take-home-pay-calculator/', '/ie/vat-calculator/', '/nz/take-home-pay-calculator/', '/nz/gst-calculator/'],
  },
  {
    slug: 'mortgage-and-home', name: 'Mortgage & home calculators', short: 'Mortgage & home',
    intro: 'Monthly mortgage payments with property tax, how much house you can afford, amortization schedules, refinancing, paying off early and renting versus buying.',
    us: ['/mortgage-calculator/', UT.prop, P.afford, P.amort, P.refi, P.payoff, '/rent-vs-buy-calculator/'],
    intl: ['/ca/mortgage-calculator/', P.caAfford, P.caAmort, '/au/mortgage-calculator/', P.auBorrow, '/au/stamp-duty-calculator/', '/uk/mortgage-calculator/', P.ukAfford, '/uk/stamp-duty-calculator/', '/ie/mortgage-calculator/', '/nz/mortgage-calculator/', LP.caPrepay, LP.auExtra, LP.auRefi, LP.ukOver, LP.ukRemortgage, LP.ieOver, LP.ieAfford, LP.nzExtra, LP.nzAfford],
  },
  {
    slug: 'loans-and-debt', name: 'Loan & debt calculators', short: 'Loans & debt',
    intro: 'Loan and car payments, credit card interest and payoff time, and the debt-to-income ratio lenders look at.',
    us: ['/loan-calculator/', '/auto-loan-calculator/', '/credit-card-payoff-calculator/', P.card, P.dti],
    intl: ['/ca/car-loan-calculator/', GP.auNovated, P.caCard, '/au/car-loan-calculator/', P.auCard, '/uk/car-finance-calculator/', P.ukCard, '/ie/car-loan-calculator/', '/nz/car-loan-calculator/', LP.ieCard, LP.nzCard, LP.ukStudent, LP.auHelp, LP.nzStudent],
  },
  {
    slug: 'investing-and-savings', name: 'Investing, savings & retirement calculators', short: 'Investing & retirement',
    intro: 'Compound interest, investment growth, retirement and 401(k) savings, Social Security, Roth IRA, RMDs, how long savings last, financial independence and inflation.',
    us: [...INVEST_LINKS.map(([, h]) => h), '/401k-calculator/', L.ss, L.roth, L.rmd, L.withdrawal, P.inflation],
    intl: ['/ca/compound-interest-calculator/', GP.caFhsa, GP.caResp, '/ca/rrsp-calculator/', '/ca/tfsa-calculator/', P.caInflation, '/au/compound-interest-calculator/', '/au/super-calculator/', P.auInflation, '/uk/compound-interest-calculator/', '/uk/pension-calculator/', P.ukInflation, '/ie/compound-interest-calculator/', '/nz/compound-interest-calculator/', '/nz/kiwisaver-calculator/', LP.ieInflation, LP.nzInflation],
  },
  {
    slug: 'budget-and-everyday', name: 'Budget & everyday money calculators', short: 'Budget',
    intro: 'A 50/30/20 budget, the 52-week savings challenge, your emergency fund, what appliances cost to run and whether an electric car saves money.',
    us: [L.budget, L.challenge, L.emergency, L.electricity, L.ev, '/savings-calculator/'],
    intl: [],
  },
  {
    slug: 'currency', name: 'Currency converter & exchange rates', short: 'Currency',
    intro: 'Convert dollars, euros, pounds, pesos, rupees and more at daily exchange rates, and work out forex pip values.',
    us: [L.fx, L.pip, ...PAIRS.map(([a, b]) => pairPath(a, b))],
    intl: [],
  },
  {
    slug: 'business', name: 'Business & side hustle calculators', short: 'Business',
    intro: 'Seller fees on PayPal, eBay and Etsy, YouTube earnings, freelance rates, break-even point, and NPV and IRR for investment decisions.',
    us: BIZ_LINKS.map(([, h]) => h),
    intl: ['/uk/redundancy-pay-calculator/'],
  },
];
const OC_EXTRA = {
  'paycheck-and-tax': [OP.auReturn, OP.auMls, OP.auSole, OP.auRedundancy, OP.nzTax, OP.nzSecondary, OP.nzRefund, OP.nzHoliday, OP.nzRedundancy],
  'mortgage-and-home': [OP.auOffset, OP.auGearing, OP.auYield, OP.nzYield],
  'loans-and-debt': [OP.auPersonal],
  'investing-and-savings': [OP.nzPie],
};
for (const c of CATEGORIES) if (OC_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...OC_EXTRA[c.slug]];
const ASIA_EXTRA = {
  'paycheck-and-tax': [AP.sgCpf, AP.sgSrs, AP.sgGst, AP.inHra, AP.inGratuity, AP.inGst],
  'mortgage-and-home': [AP.sgStamp, AP.sgTdsr, AP.sgHdb],
  'investing-and-savings': [AP.inSip, AP.inLump, AP.inPpf, AP.inFd, AP.inRd, AP.inEpf, AP.inNps, AP.inSsy],
};
for (const c of CATEGORIES) if (ASIA_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...ASIA_EXTRA[c.slug]];
const EM_EXTRA = {
  'paycheck-and-tax': [EP.inPay, EP.inTax, EP.zaPay, EP.zaTax, EP.sgPay, EP.sgTax, EP.nlPay, EP.nlRuling, EP.nlSalary, EP.nlTax, EP.nlBox2, EP.nlBox3],
  'mortgage-and-home': [EP.inHome, EP.zaBond, EP.sgHome, EP.nlHome],
  'loans-and-debt': [EP.inCar, EP.inEmi, EP.zaCar, EP.sgCar, EP.nlCar],
  'investing-and-savings': [EP.inCompound, EP.zaCompound, EP.sgCompound, EP.nlCompound],
};
for (const c of CATEGORIES) if (EM_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...EM_EXTRA[c.slug]];
const PA = (k) => XP[k];
const PHAE_EXTRA = {
  'paycheck-and-tax': ['phPay', 'phSalary', 'phTax', 'phEight', 'ph13', 'phSss', 'phHealth', 'phPagibig', 'phOvertime', 'phSeparation', 'phRetirement', 'phVat', 'aeGratuity', 'aeSalary', 'aeVat', 'aeCt', 'aeOvertime', 'aeLeave'].map(PA),
  'mortgage-and-home': ['phHome', 'phPagibigLoan', 'aeMortgage', 'aeDld'].map(PA),
  'loans-and-debt': ['phCar', 'aeCar', 'aePersonal'].map(PA),
  'investing-and-savings': ['phCompound', 'aeCompound', 'aeZakat'].map(PA),
};
for (const c of CATEGORIES) if (PHAE_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...PHAE_EXTRA[c.slug]];
const HK_EXTRA = {
  'paycheck-and-tax': [HP.hkTax, HP.hkPay, HP.hkMpf, HP.hkSeverance, HP.hkLsp, HP.hkProfits, HP.hkProperty],
  'mortgage-and-home': [HP.hkMortgage, HP.hkStamp],
  'loans-and-debt': [HP.hkLoan],
  'investing-and-savings': [HP.hkCompound],
};
for (const c of CATEGORIES) if (HK_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...HK_EXTRA[c.slug]];
const DE_EXTRA = {
  'paycheck-and-tax': [GEP.pay, GEP.salary, GEP.tax, GEP.minijob, GEP.unemployment, GEP.vat],
  'mortgage-and-home': [GEP.mortgage, GEP.buying],
  'loans-and-debt': [GEP.car],
  'investing-and-savings': [GEP.gains, GEP.compound],
};
for (const c of CATEGORIES) if (DE_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...DE_EXTRA[c.slug]];
const CH_EXTRA = {
  'paycheck-and-tax': [CHP.pay, CHP.salary, CHP.withholding, CHP.unemployment, CHP.vat],
  'mortgage-and-home': [CHP.mortgage],
  'loans-and-debt': [CHP.car],
  'investing-and-savings': [CHP.p3a, CHP.fund, CHP.compound],
};
for (const c of CATEGORIES) if (CH_EXTRA[c.slug]) c.intl = [...(c.intl || []), ...CH_EXTRA[c.slug]];
export const catPath = (c) => `/calculators/${c.slug}/`;

const COUNTRY = [['/ca/', 'Canada'], ['/au/', 'Australia'], ['/uk/', 'United Kingdom'], ['/ie/', 'Ireland'], ['/nz/', 'New Zealand'], ['/in/', 'India'], ['/za/', 'South Africa'], ['/sg/', 'Singapore'], ['/nl/', 'Netherlands'], ['/ph/', 'Philippines'], ['/ae/', 'United Arab Emirates'], ['/hk/', 'Hong Kong'], ['/de/', 'Germany'], ['/ch/', 'Switzerland']];

export function buildCategoryPages(byPath, card) {
  return CATEGORIES.map((c) => {
    const us = [...new Set(c.us)].map((p) => byPath[p]).filter(Boolean);
    const intl = COUNTRY.map(([pre, name]) => [name, c.intl.filter((p) => p.startsWith(pre)).map((p) => byPath[p]).filter(Boolean)]).filter(([, l]) => l.length);
    const others = CATEGORIES.filter((o) => o !== c);
    return {
      path: catPath(c),
      title: `${c.name} – Free Online Tools | CashFigure`,
      h1: c.name,
      description: `Free ${c.name.toLowerCase()}: ${c.intro.charAt(0).toLowerCase()}${c.intro.slice(1)}`,
      lead: c.intro,
      schemaType: 'none',
      crumbs: [[c.name, null]],
      main: `<section><h2>${c.intl.length ? 'United States' : 'Calculators'}</h2><ul class="cards">${us.map(card).join('')}</ul></section>
${intl.map(([name, list]) => `<section><h2>${esc(name)}</h2><ul class="link-grid">${list.map((p) => `<li><a href="${p.path}">${esc(p.h1)}</a></li>`).join('')}</ul></section>`).join('\n')}
<section><h2>Other categories</h2><ul class="link-grid">${others.map((o) => `<li><a href="${catPath(o)}">${esc(o.name)}</a></li>`).join('')}</ul></section>`,
    };
  });
}

// Most popular: pages with the most Google clicks, then impressions (from the panel's Search Console data).
// Until there is enough data, a hand-picked list of the calculators with the biggest search demand fills the gaps.
const DEFAULT_POPULAR = ['/paycheck-calculator/', '/mortgage-calculator/', P.afford, '/hourly-paycheck-calculator/', P.sales, '/compound-interest-calculator/', P.amort, B.paypal];
export function popularPages(stats, byPath, n = 8) {
  const rows = (stats?.google?.topPages || []).map((r) => ({ ...r, path: String(r.page).replace(/^https?:\/\/[^/]+/, '') || '/' }));
  const ranked = rows.filter((r) => r.path !== '/' && byPath[r.path] && (r.clicks > 0 || r.impressions >= 5))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).map((r) => r.path);
  return [...new Set([...ranked, ...DEFAULT_POPULAR])].slice(0, n).map((p) => byPath[p]).filter(Boolean);
}
