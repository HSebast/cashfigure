// New Zealand: PAYE income tax, ACC earners' levy, KiwiSaver, student loans, IETC, minimum wage, GST and mortgage defaults.
// Tax year 2026/27 (1 April 2026 to 31 March 2027).

export const NZ_YEAR = '2026-27';

export const NZ_TAX = {
  '2026-27': {
    label: '2026/27',
    // Income tax rates from 31 July 2024 (unchanged for 2026/27).
    brackets: [[15600, 0.105], [53500, 0.175], [78100, 0.30], [180000, 0.33], [Infinity, 0.39]],
    // ACC earners' levy $1.75 per $100 of earnings up to the maximum liable earnings, from 1 April 2026.
    acc: { rate: 0.0175, max: 156641 },
    // Student loan: 12% of earnings over the repayment threshold.
    studentLoan: { threshold: 24128, rate: 0.12 },
    // Independent earner tax credit: $520 a year for $24,000 to $66,000, reduced by 13 cents a dollar above $66,000.
    ietc: { amount: 520, from: 24000, fullTo: 66000, abate: 0.13 },
    // KiwiSaver: default minimum 3.5% employee and employer from 1 April 2026. Government contribution
    // 25 cents per dollar up to $260.72 a year from 1 July 2025, none if income is over $180,000.
    kiwisaver: { rates: [3, 3.5, 4, 6, 8, 10], defaultRate: 3.5, employer: 3.5, govRate: 0.25, govMax: 260.72, govIncomeCap: 180000 },
    // Employer superannuation contribution tax, on salary plus employer contributions in the previous year.
    esct: [[18720, 0.105], [64200, 0.175], [93720, 0.30], [216000, 0.33], [Infinity, 0.39]],
    minWage: { adult: 23.95, starting: 19.16, since: '1 April 2026' },
  },
};

export const NZ_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  fortnightly: { label: 'Fortnightly', perYear: 26 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Yearly', perYear: 1 },
};

export const NZ_GST = 15;

export const NZ_MORTGAGE = {
  rate: 4.9,
  rateSource: 'close to the average rate New Zealand borrowers pay (about 4.8%, Reserve Bank, November 2026)',
};

export const NZ_SOURCES = 'Inland Revenue tax rates for individuals, PAYE and ESCT rates, student loan repayment threshold and independent earner tax credit; ACC levy rates 2026/27; Inland Revenue KiwiSaver contribution rates from 1 April 2026; Employment New Zealand minimum wage rates from 1 April 2026; Reserve Bank of New Zealand mortgage rate statistics';
