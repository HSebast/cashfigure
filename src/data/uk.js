// United Kingdom: income tax (rUK and Scotland), National Insurance, student loans, minimum wage,
// property transaction taxes (SDLT, LBTT, LTT) and mortgage defaults. Tax year 2026-27 (6 April 2026 to 5 April 2027).

export const UK_YEAR = '2026-27';

export const UK_TAX = {
  '2026-27': {
    label: '2026/27',
    personalAllowance: 12570,
    taperFrom: 100000, // allowance falls by £1 for every £2 above this
    // Bands on taxable income (after the personal allowance). HMRC, Income Tax rates and allowances 2026 to 2027.
    ruk: [[37700, 0.20], [125140, 0.40], [Infinity, 0.45]],
    // Scottish rate resolution 2026-27 (bands after the personal allowance; gross limits £16,537 / £29,526 / £43,662 / £75,000 / £125,140).
    scotland: [[16537 - 12570, 0.19], [29526 - 12570, 0.20], [43662 - 12570, 0.21], [75000 - 12570, 0.42], [125140, 0.45], [Infinity, 0.48]],
    // Employee Class 1 National Insurance: 8% between the primary threshold and upper earnings limit, 2% above.
    ni: { pt: 12570, uel: 50270, main: 0.08, upper: 0.02 },
    // Student Loans Company thresholds from 6 April 2026.
    studentLoans: {
      plan1: { label: 'Plan 1', threshold: 26900, rate: 0.09 },
      plan2: { label: 'Plan 2', threshold: 29385, rate: 0.09 },
      plan4: { label: 'Plan 4 (Scotland)', threshold: 33795, rate: 0.09 },
      plan5: { label: 'Plan 5', threshold: 25000, rate: 0.09 },
    },
    postgrad: { label: 'Postgraduate Loan', threshold: 21000, rate: 0.06 },
    // National Minimum Wage and National Living Wage from 1 April 2026.
    minWage: { nlw: 12.71, age18to20: 10.85, under18: 8.00, apprentice: 8.00, since: '1 April 2026' },
  },
};

export const UK_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  fourWeekly: { label: 'Every 4 weeks', perYear: 13 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Yearly', perYear: 1 },
};

export const UK_NATIONS = {
  england: { slug: 'england', name: 'England', taxRegion: 'ruk', tax: 'sdlt' },
  scotland: { slug: 'scotland', name: 'Scotland', taxRegion: 'scotland', tax: 'lbtt' },
  wales: { slug: 'wales', name: 'Wales', taxRegion: 'ruk', tax: 'ltt' },
  'northern-ireland': { slug: 'northern-ireland', name: 'Northern Ireland', taxRegion: 'ruk', tax: 'sdlt' },
};
export const UK_NATION_LIST = Object.values(UK_NATIONS);

// Bands are [up to price, rate], charged on the slice of the price in each band.
export const PROPERTY_TAX = {
  sdlt: {
    name: 'Stamp Duty Land Tax', short: 'Stamp Duty', office: 'HMRC',
    bands: [[125000, 0], [250000, 0.02], [925000, 0.05], [1500000, 0.10], [Infinity, 0.12]],
    firstTime: { maxPrice: 500000, bands: [[300000, 0], [500000, 0.05]] },
    additional: { surcharge: 0.05 },
    note: 'In England and Northern Ireland, Stamp Duty Land Tax is charged on the part of the price in each band: nothing up to £125,000, then 2%, 5%, 10% and 12%. First-time buyers pay nothing up to £300,000 and 5% on the part up to £500,000, if the price is £500,000 or less. Buyers of an additional home pay 5% more on every band.',
  },
  lbtt: {
    name: 'Land and Buildings Transaction Tax', short: 'LBTT', office: 'Revenue Scotland',
    bands: [[145000, 0], [250000, 0.02], [325000, 0.05], [750000, 0.10], [Infinity, 0.12]],
    // First-time buyer relief raises the nil-rate band to £175,000 (worth up to £600).
    firstTime: { bands: [[175000, 0], [250000, 0.02], [325000, 0.05], [750000, 0.10], [Infinity, 0.12]] },
    additional: { flat: 0.08 }, // Additional Dwelling Supplement: 8% of the whole price
    note: 'Scotland charges Land and Buildings Transaction Tax instead of Stamp Duty: nothing up to £145,000, then 2%, 5%, 10% and 12%. First-time buyers pay nothing on the first £175,000, saving up to £600. Buying an additional home adds the 8% Additional Dwelling Supplement on the whole price.',
  },
  ltt: {
    name: 'Land Transaction Tax', short: 'LTT', office: 'Welsh Revenue Authority',
    bands: [[225000, 0], [400000, 0.06], [750000, 0.075], [1500000, 0.10], [Infinity, 0.12]],
    firstTime: null,
    // Higher residential rates from 11 December 2024.
    additional: { bands: [[180000, 0.05], [250000, 0.085], [400000, 0.10], [750000, 0.125], [1500000, 0.15], [Infinity, 0.17]] },
    note: 'Wales charges Land Transaction Tax: nothing up to £225,000, then 6%, 7.5%, 10% and 12%. There is no separate relief for first-time buyers, because the nil band already covers most first homes. Additional homes pay the higher residential rates, starting at 5%.',
  },
};

export const UK_MORTGAGE = {
  rate: 6.0,
  rateSource: 'close to the Moneyfacts average five-year fixed rate (5.99%, November 2026)',
};

export const UK_SOURCES = 'HMRC Income Tax rates and allowances 2026 to 2027; Scottish Government Scottish Income Tax 2026 to 2027; HMRC National Insurance rates 2026 to 2027; Student Loans Company repayment thresholds from 6 April 2026; GOV.UK National Minimum Wage rates from 1 April 2026; GOV.UK Stamp Duty Land Tax residential rates; Revenue Scotland LBTT rates; Welsh Revenue Authority LTT rates';
