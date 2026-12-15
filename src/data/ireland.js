// Ireland: income tax, USC, PRSI, minimum wage, stamp duty, VAT and mortgage defaults.
// The Irish tax year is the calendar year. 2027 figures are from Budget 2027 (7 October 2026).

export const IE_YEARS = [2026, 2027];
export const IE_YEAR = 2027;

export const IE_TAX = {
  2026: {
    label: '2026',
    // 20% up to the standard rate band, 40% above.
    band: { single: 44000, married: 53000, singleParent: 48000, twoIncomesMax: 88000 },
    credits: { personal: 2000, employee: 2000, singleParent: 1900, rent: 1000 },
    // Universal Social Charge: nothing if total income is €13,000 or less.
    usc: { exempt: 13000, bands: [[12012, 0.005], [28700, 0.02], [70044, 0.03], [Infinity, 0.08]] },
    // Employee PRSI (Class A1): 4.2% to 30 September, 4.35% from 1 October 2026 (averaged over the year).
    prsi: { rate: (4.2 * 39 + 4.35 * 13) / 52 / 100, note: '4.2% to 30 September and 4.35% from 1 October 2026', exemptWeekly: 352, creditMax: 12, creditTo: 424 },
    minWage: { adult: 14.15, since: '1 January 2026' },
  },
  2027: {
    label: '2027',
    band: { single: 46500, married: 55500, singleParent: 50500, twoIncomesMax: 93000 },
    credits: { personal: 2125, employee: 2125, singleParent: 1900, rent: 1150 },
    usc: { exempt: 13000, bands: [[12012, 0.005], [30300, 0.02], [70044, 0.03], [Infinity, 0.08]] },
    // 4.35% to 30 September and 4.5% from 1 October 2027 (averaged over the year).
    prsi: { rate: (4.35 * 39 + 4.5 * 13) / 52 / 100, note: '4.35% to 30 September and 4.5% from 1 October 2027', exemptWeekly: 352, creditMax: 12, creditTo: 424 },
    minWage: { adult: 14.94, since: '1 January 2027' },
  },
};

export const IE_STATUSES = {
  single: 'Single',
  married: 'Married or civil partner, one income',
  singleParent: 'Single parent (child carer credit)',
};

export const IE_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  fortnightly: { label: 'Fortnightly', perYear: 26 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Yearly', perYear: 1 },
};

// Residential stamp duty: [up to price, rate] on each slice of the price (Finance Act 2024, from 2 October 2024).
export const IE_STAMP_DUTY = [[1000000, 0.01], [1500000, 0.02], [Infinity, 0.06]];

export const IE_MORTGAGE = {
  rate: 3.6,
  rateSource: 'close to the Central Bank of Ireland average rate on new mortgages (3.52%, September 2026)',
  // Central Bank mortgage measures: loan-to-income and loan-to-value limits.
  lti: { firstTime: 4, secondTime: 3.5 },
  ltv: { firstTime: 0.9, secondTime: 0.9, investor: 0.7 },
  helpToBuy: 35000,
};

export const IE_VAT_RATES = { 23: '23% standard rate', 13.5: '13.5% reduced rate', 9: '9% second reduced rate', 4.8: '4.8% livestock rate', 0: '0% zero rate' };

export const IE_SOURCES = 'Revenue Commissioners tax rates, bands and reliefs; Department of Finance Budget 2026 and Budget 2027; Department of Social Protection PRSI Class A rates; National Minimum Wage Order 2025 and Budget 2027; Revenue stamp duty and VAT rates; Central Bank of Ireland retail interest rate statistics and mortgage measures';
