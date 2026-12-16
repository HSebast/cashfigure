// U.S. figures for the tax refund, capital gains and property tax calculators.
// Sources:
//   2026: IRS Rev. Proc. 2025-32 (section 3: capital gain rate thresholds, earned income credit); child tax credit refundable part $1,700.
//   2027: IRS Rev. Proc. 2026-35 (same sections); child tax credit refundable part $1,800.
//   Net investment income tax: IRC section 1411 (thresholds are not indexed for inflation).
//   State capital gains rules: state revenue departments, Tax Foundation "State Capital Gains Tax Rates" (Jan. 1, 2026),
//   Massachusetts DOR (2026 rates), Washington DOR (capital gains excise tax).
import { PROPERTY_TAX } from './housing.js';

export const US_TAX = {
  2026: {
    gainsZero: { single: 49450, mfj: 98900, hoh: 66200 },
    gainsFifteen: { single: 545500, mfj: 613700, hoh: 579600 },
    refundableCtc: 1700,
    eitc: {
      earned: [8680, 13020, 18290, 18290],
      max: [664, 4427, 7316, 8231],
      startSingle: [10860, 23890, 23890, 23890],
      startJoint: [18140, 31160, 31160, 31160],
      endSingle: [19540, 51593, 58629, 62974],
      endJoint: [26820, 58863, 65899, 70244],
      investmentLimit: 12200,
    },
    source: 'IRS Rev. Proc. 2025-32',
  },
  2027: {
    gainsZero: { single: 51050, mfj: 102100, hoh: 68350 },
    gainsFifteen: { single: 563200, mfj: 633600, hoh: 598400 },
    refundableCtc: 1800,
    eitc: {
      earned: [8960, 13450, 18880, 18880],
      max: [685, 4573, 7552, 8496],
      startSingle: [11210, 24660, 24660, 24660],
      startJoint: [18730, 32170, 32170, 32170],
      endSingle: [20164, 53277, 60519, 65002],
      endJoint: [27684, 60787, 68029, 72512],
      investmentLimit: 12600,
    },
    source: 'IRS Rev. Proc. 2026-35',
  },
};
export const EITC_PHASE_IN = [0.0765, 0.34, 0.4, 0.45];
export const EITC_PHASE_OUT = [0.0765, 0.1598, 0.2106, 0.2106];
export const ACTC_RATE = 0.15;
export const ACTC_FLOOR = 2500;

export const NIIT = { rate: 0.038, threshold: { single: 200000, mfj: 250000, hoh: 200000 } };
export const HOME_EXCLUSION = { single: 250000, hoh: 250000, mfj: 500000 };
export const LOSS_LIMIT = 3000;

export const usTax = (year) => US_TAX[year] || US_TAX[Math.max(...Object.keys(US_TAX).map(Number))];

// How each state taxes capital gains. States not listed tax gains like other income (the same brackets).
//   none:    no tax on these gains (states with no income tax, plus Missouri, which repealed it for 2025 on)
//   exclude: a share of long-term gains is excluded before the normal rates apply
//   cap:     long-term gains are taxed at the lower of the normal rate and this top rate
//   flat:    separate flat rates on long-term and short-term gains (Massachusetts)
//   wa:      Washington's excise tax on long-term gains instead of an income tax
//   surtax:  normal rates plus an extra tax on large gains (Maryland, Minnesota)
export const STATE_GAINS = {
  arizona: { type: 'exclude', share: 0.25, note: 'Arizona subtracts 25% of net long-term capital gains from income before the 2.5% flat tax, a top rate of 1.875% on long-term gains.' },
  arkansas: { type: 'exclude', share: 0.5, note: 'Arkansas excludes 50% of net long-term capital gains (and all of the part of a gain above $10 million).' },
  'north-dakota': { type: 'exclude', share: 0.4, note: 'North Dakota excludes 40% of net long-term capital gains.' },
  'south-carolina': { type: 'exclude', share: 0.44, note: 'South Carolina deducts 44% of net long-term capital gains.' },
  wisconsin: { type: 'exclude', share: 0.3, note: 'Wisconsin deducts 30% of net long-term capital gains (60% for farm assets).' },
  hawaii: { type: 'cap', rate: 0.0725, note: 'Hawaii caps the rate on long-term capital gains at 7.25%, below its top rate of 11%.' },
  montana: { type: 'cap', rate: 0.041, note: 'Montana taxes long-term capital gains at a top rate of 4.1%, lower than its regular top rate.' },
  massachusetts: { type: 'flat', long: 0.05, short: 0.085, surtax: { threshold: 1107750, rate: 0.04 }, note: 'Massachusetts taxes long-term capital gains at 5% and short-term gains at 8.5% (2026), plus a 4% surtax on income over $1,107,750.' },
  washington: { type: 'wa', deduction: 278000, rate: 0.07, upper: 1000000, upperRate: 0.099, note: 'Washington has no income tax, but charges a capital gains excise tax on long-term gains: 7% on taxable gains up to $1 million and 9.9% above. A standard deduction (about $278,000) applies, and real estate is exempt.' },
  maryland: { type: 'surtax', threshold: 350000, rate: 0.02, note: 'Maryland adds a 2% surtax on capital gains when federal adjusted gross income is over $350,000.' },
  minnesota: { type: 'surtax', threshold: 1000000, rate: 0.01, note: 'Minnesota adds a 1% tax on net investment income over $1 million.' },
  'new-mexico': { type: 'ordinary', note: 'New Mexico taxes gains like other income. Its 40% exclusion applies only to gains from selling a New Mexico business.' },
  vermont: { type: 'ordinary', note: 'Vermont taxes gains like other income, with a capped exclusion of up to 40% of adjusted net capital gain, up to $5,000.' },
  missouri: { type: 'none', note: 'Missouri repealed its state tax on capital gains starting in 2025.' },
};

export const WA_GAINS_NOTE = 'Washington taxes long-term gains only; short-term gains are not subject to the excise tax.';

// Property tax: facts that change how the tax bill is figured, for states where a rule matters.
export const PROPERTY_FACTS = {
  california: 'Proposition 13 sets the base rate at 1% of the purchase price and limits the yearly rise in assessed value to 2%, so long-time owners often pay far less than new buyers. Local bonds add about 0.1% to 0.3%.',
  texas: 'Texas has no state income tax and relies on local property taxes. School district taxes give homeowners a $140,000 homestead exemption, and homestead assessments are capped at 10% growth a year.',
  florida: 'The Save Our Homes cap limits growth in the assessed value of a homestead to 3% a year (or inflation, if lower), and homesteads get an exemption of at least $50,000.',
  'new-jersey': 'New Jersey has the highest effective property tax rate in the country. The ANCHOR program gives homeowners with income under $150,000 a property tax relief payment.',
  illinois: 'Illinois homeowners pay some of the highest rates in the country. A general homestead exemption reduces the taxable value (up to $10,000 in Cook County).',
  hawaii: 'Hawaii has the lowest effective rate in the country, set by each county. Homeowners get a homestead exemption that varies by county.',
  alabama: 'Alabama has among the lowest property tax rates in the country; residential property is assessed at 10% of its market value.',
  michigan: 'Proposal A limits the yearly growth of taxable value to 5% or inflation, whichever is lower, until the home is sold. The principal residence exemption removes school operating taxes.',
  arizona: 'Arizona limits the yearly increase in the limited property value used for taxes to 5%.',
  colorado: 'Colorado assesses homes at a small fraction of market value (under 10%), which keeps effective rates low, and local rates are then applied to that assessed value.',
  'new-york': 'New York rates vary widely by county and school district, and the STAR program reduces school taxes for primary residences.',
  connecticut: 'Connecticut taxes homes at 70% of market value, and rates (mill rates) are set by each town.',
  nebraska: 'Nebraska relies heavily on property tax; homestead exemptions are available for seniors and disabled homeowners.',
  louisiana: 'Louisiana gives every homestead an exemption of $7,500 of assessed value from parish taxes.',
  oklahoma: 'Oklahoma limits the yearly increase in the taxable value of a home to 3%, and homesteads get a $1,000 exemption.',
  oregon: 'Oregon Measure 50 limits the yearly increase in assessed value to 3%, so assessed value is usually well below market value.',
  washington: 'Washington has no state income tax; state and local property taxes vary by county, with a state levy for schools.',
  'washington-dc': 'D.C. gives homeowners a homestead deduction on the assessed value of a primary residence, and caps yearly increases in taxable value for owners.',
  pennsylvania: 'Pennsylvania counties and school districts set their own rates, and the homestead exclusion reduces the taxable value of a primary residence in many districts.',
  ohio: 'Ohio homes are assessed at 35% of market value, and a 10% rollback and homestead exemption can reduce the bill for qualifying owners.',
  georgia: 'Georgia homes are assessed at 40% of market value, and homestead exemptions lower the taxable value of a primary residence.',
};

export const propertyRate = (slug) => PROPERTY_TAX[slug][0];
