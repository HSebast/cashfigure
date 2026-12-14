// Canadian home-buying rules: land transfer taxes and title fees by province, mortgage insurance, and a reference rate.
// Pure data, used by src/canada-mortgage.js in the browser and at build time.
//
// Sources (checked December 2026):
//   Ontario LTT and first-time refund: ontario.ca, Land transfer tax (refund up to $4,000 since 2017).
//   Toronto MLTT: toronto.ca, MLTT rates and fees (rates effective April 1, 2026) and rebate opportunities ($4,475).
//   B.C. PTT and first time home buyers' exemption: gov.bc.ca (rates; exemption amounts from April 1, 2024).
//   Manitoba LTT: gov.mb.ca, Land Transfer Tax.
//   Quebec duties on transfers of immovables: quebec.ca, 2027 bracket amounts ($64,400 / $322,600; indexation 2.4173%).
//   Other provinces and territories: provincial land titles fee schedules as compiled by WOWA and Loans Canada (2026).
//   Mortgage insurance premiums: CMHC, Mortgage loan insurance and premiums. $1.5M insured cap and 30-year
//     amortization for first-time buyers and new builds: Department of Finance Canada, December 15, 2024.
//   Reference rate: lowest 5-year fixed rate listed on Ratehub.ca, December 12, 2026.

export const CA_MORTGAGE = {
  rate: 4.39,
  rateSource: 'lowest 5-year fixed rate listed on Ratehub.ca, December 12, 2026',
  insuredPriceCap: 1500000,
  // Minimum down payment: 5% of the first $500,000, 10% of the rest (insured homes); 20% at $1.5M or more.
  minDown: { firstTier: 500000, firstRate: 0.05, secondRate: 0.10, uninsuredRate: 0.20 },
  // CMHC premium on the total loan, by loan-to-value. [max LTV, premium rate]
  premiums: [[0.65, 0.006], [0.75, 0.017], [0.80, 0.024], [0.85, 0.028], [0.90, 0.031], [0.95, 0.04]],
  amortizationSurcharge: 0.002, // insured amortization over 25 years (first-time buyers and new builds)
  // Provincial sales tax charged on the mortgage insurance premium, paid in cash at closing.
  premiumSalesTax: { ontario: 0.08, quebec: 0.09, saskatchewan: 0.06 },
};

const ON_BRACKETS = [[55000, 0.005], [250000, 0.01], [400000, 0.015], [2000000, 0.02], [Infinity, 0.025]];

export const TRANSFER_TAX = {
  ontario: {
    name: 'Ontario land transfer tax',
    type: 'brackets', brackets: ON_BRACKETS,
    firstTime: { refundMax: 4000 },
    toronto: {
      name: 'Toronto municipal land transfer tax',
      brackets: [[55000, 0.005], [250000, 0.01], [400000, 0.015], [2000000, 0.02], [3000000, 0.025], [4000000, 0.044], [5000000, 0.0545], [10000000, 0.065], [20000000, 0.0755], [Infinity, 0.086]],
      firstTime: { refundMax: 4475 },
    },
    note: 'Ontario charges land transfer tax from 0.5% to 2.5% of the price. First-time buyers get a refund of up to $4,000, which covers the whole tax on homes up to $368,000. Homes in the City of Toronto pay a second, municipal land transfer tax at similar rates, with its own first-time buyer rebate of up to $4,475.',
  },
  'british-columbia': {
    name: 'B.C. property transfer tax',
    type: 'brackets', brackets: [[200000, 0.01], [2000000, 0.02], [3000000, 0.03], [Infinity, 0.05]],
    firstTime: { fullUpTo: 500000, flat: 8000, flatUpTo: 835000, zeroAt: 860000 },
    note: 'B.C. charges property transfer tax of 1% on the first $200,000, 2% up to $2 million and 3% above that, plus another 2% on homes over $3 million. First-time buyers pay no tax on the first $500,000 of homes worth up to $835,000, a saving of up to $8,000, which phases out by $860,000.',
  },
  alberta: {
    name: 'Alberta land title fee',
    type: 'alberta',
    note: 'Alberta has no land transfer tax. Buyers pay a land title registration fee of $50 plus $5 for every $5,000 of the price, and a similar fee on the mortgage amount.',
  },
  saskatchewan: {
    name: 'Saskatchewan title transfer fee',
    type: 'saskatchewan',
    note: 'Saskatchewan has no land transfer tax. The land titles transfer fee is 0.4% of the value for properties above $6,300.',
  },
  manitoba: {
    name: 'Manitoba land transfer tax',
    type: 'brackets', brackets: [[30000, 0], [90000, 0.005], [150000, 0.01], [200000, 0.015], [Infinity, 0.02]],
    note: 'Manitoba charges no land transfer tax on the first $30,000, then 0.5% up to $90,000, 1% up to $150,000, 1.5% up to $200,000 and 2% above that.',
  },
  quebec: {
    name: 'Quebec welcome tax (transfer duties)',
    type: 'brackets', brackets: [[64400, 0.005], [322600, 0.01], [Infinity, 0.015]],
    note: 'Quebec municipalities charge transfer duties, often called the welcome tax: 0.5% up to $64,400, 1% up to $322,600 and 1.5% above that in 2027. Montreal, Quebec City and some other cities charge higher rates on the part of the price above about $550,000.',
  },
  'nova-scotia': {
    name: 'Nova Scotia deed transfer tax',
    type: 'flat', rate: 0.015,
    note: 'Nova Scotia municipalities charge a deed transfer tax of up to 1.5% of the price. This calculator uses the Halifax rate of 1.5%; many smaller municipalities charge less.',
  },
  'new-brunswick': {
    name: 'New Brunswick real property transfer tax',
    type: 'flat', rate: 0.01,
    note: 'New Brunswick charges a real property transfer tax of 1% of the greater of the price and the assessed value.',
  },
  'newfoundland-and-labrador': {
    name: 'Newfoundland and Labrador registration fee',
    type: 'newfoundland',
    note: 'Newfoundland and Labrador has no land transfer tax. The deed registration fee is $100 plus 40 cents for every $100 of value above $500.',
  },
  'prince-edward-island': {
    name: 'P.E.I. real property transfer tax',
    type: 'flat', rate: 0.01,
    firstTime: { exempt: true },
    note: 'Prince Edward Island charges a real property transfer tax of 1% of the greater of the price and the assessed value. Eligible first-time buyers who live in P.E.I. are fully exempt.',
  },
  'northwest-territories': {
    name: 'Northwest Territories transfer fee',
    type: 'nwt',
    note: 'The Northwest Territories has no land transfer tax. The land titles fee is $2 per $1,000 of value (minimum $100) up to $1 million, and $1.50 per $1,000 above that.',
  },
  yukon: {
    name: 'Yukon land titles fee',
    type: 'none',
    note: 'Yukon has no land transfer tax. Buyers pay only land titles registration fees, from $50 to $750 depending on the value.',
  },
  nunavut: {
    name: 'Nunavut land titles fee',
    type: 'none',
    note: 'Nunavut has no land transfer tax. Buyers pay only land titles registration fees based on the value of the property.',
  },
};
