// Australia: income tax, Medicare levy, low income tax offset, study loan (HELP) repayments, super and minimum wage.
// Income year 2026-27 (1 July 2026 to 30 June 2027). Sources are listed with each figure.

export const AU_YEAR = '2026-27';

export const AU_TAX = {
  '2026-27': {
    label: '2026–27',
    // ATO, Individual income tax rates (resident), 2026-27: the 16% rate falls to 15%.
    brackets: [[18200, 0], [45000, 0.15], [135000, 0.30], [190000, 0.37], [Infinity, 0.45]],
    bracketSource: 'ATO resident tax rates 2026–27',
    // Medicare levy 2%. Low-income reduction: nil up to the lower threshold, then 10c per $1 above it until 2% is reached.
    // Singles thresholds $28,011 / $35,013 (latest set by law, for 2025-26; the ATO applies the new ones when you lodge).
    medicare: { rate: 0.02, lower: 28011, upper: 35013, shadeIn: 0.10 },
    // Low income tax offset: $700, less 5c per $1 over $37,500, then 1.5c per $1 over $45,000 (nil at $66,667).
    lito: { max: 700, t1: 37500, r1: 0.05, t2: 45000, r2: 0.015 },
    // HELP / study loans compulsory repayment 2026-27 (marginal system): ATO table 1.
    help: { threshold: 69528, r1: 0.15, t2: 129717, base2: 9028, r2: 0.17, t3: 186050, flatRate: 0.10 },
    // Super guarantee: 12% of ordinary time earnings, paid by the employer on top of salary.
    superRate: 0.12,
    // Fair Work Commission Annual Wage Review 2026: from 1 July 2026.
    minWage: { hourly: 26.44, weekly: 1004.90, hours: 38, since: '1 July 2026', increase: '4.75%' },
    casualLoading: 0.25,
  },
};

export const AU_FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  fortnightly: { label: 'Fortnightly', perYear: 26 },
  monthly: { label: 'Monthly', perYear: 12 },
  annual: { label: 'Yearly', perYear: 1 },
};

// States and territories, largest population first.
export const AU_STATES = {
  'new-south-wales': { slug: 'new-south-wales', name: 'New South Wales', abbr: 'NSW', capital: 'Sydney' },
  victoria: { slug: 'victoria', name: 'Victoria', abbr: 'VIC', capital: 'Melbourne' },
  queensland: { slug: 'queensland', name: 'Queensland', abbr: 'QLD', capital: 'Brisbane' },
  'western-australia': { slug: 'western-australia', name: 'Western Australia', abbr: 'WA', capital: 'Perth' },
  'south-australia': { slug: 'south-australia', name: 'South Australia', abbr: 'SA', capital: 'Adelaide' },
  tasmania: { slug: 'tasmania', name: 'Tasmania', abbr: 'TAS', capital: 'Hobart' },
  'australian-capital-territory': { slug: 'australian-capital-territory', name: 'Australian Capital Territory', abbr: 'ACT', capital: 'Canberra' },
  'northern-territory': { slug: 'northern-territory', name: 'Northern Territory', abbr: 'NT', capital: 'Darwin' },
};
export const AU_STATE_LIST = Object.values(AU_STATES);
