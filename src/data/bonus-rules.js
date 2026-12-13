// How states withhold income tax on bonuses (supplemental wages), and state rules for the self-employed.
//
// bonus.rate: the flat supplemental rate the state publishes for bonuses paid separately from regular wages.
// bonus.fedShare: Vermont withholds a share of the federal withholding instead of a flat rate.
// States not listed with a rate withhold on bonuses as regular wages (the aggregate method), or have a flat
// income tax, so the estimate uses the extra state tax the bonus causes at the worker's salary.
//
// Sources: state employer withholding guides as summarized in Patriot Software "Supplemental Tax Rates by State"
// (2026 edition, Jan. 9, 2026) and cross-checked with a second 2026 compilation; California EDD DE 44;
// New York NYS-50-T; only rates that both sources agree on are used.
//
// estimated: state estimated-tax due dates when they differ from the federal April/June/September/January schedule.

export const BONUS_RULES = {
  alabama: { rate: 0.05, how: 'Alabama lets employers withhold a flat 5% on bonuses paid separately from regular wages.' },
  california: { rate: 0.1023, how: 'California requires a flat 10.23% on bonuses and stock options (6.6% on other supplemental pay such as commissions) when they are paid separately.' },
  idaho: { rate: 0.053, how: 'Idaho lets employers withhold a flat 5.3% on a bonus paid separately, or add it to regular wages.' },
  iowa: { rate: 0.038, how: 'Iowa uses a flat 3.8% on bonuses paid separately when the employer uses the federal flat-rate method.' },
  kansas: { rate: 0.05, how: 'Kansas lets employers withhold a flat 5% on bonuses paid separately.' },
  maine: { rate: 0.05, how: 'Maine lets employers withhold a flat 5% on bonuses paid separately.' },
  minnesota: { rate: 0.0625, how: 'Minnesota uses a flat 6.25% on bonuses and other supplemental wages.' },
  missouri: { rate: 0.047, how: 'Missouri uses a flat 4.7% on bonuses paid separately.' },
  montana: { rate: 0.05, how: 'Montana uses a flat 5% on bonuses paid separately.' },
  nebraska: { rate: 0.035, how: 'Nebraska uses a flat 3.5% on bonuses paid separately.' },
  'new-mexico': { rate: 0.059, how: 'New Mexico uses a flat 5.9% on bonuses paid separately.' },
  'new-york': { rate: 0.117, how: 'New York uses a flat 11.7% on bonuses paid separately (plus 4.25% for New York City residents and 0.5% for Yonkers residents).' },
  'north-carolina': { rate: 0.0409, how: 'North Carolina uses a flat 4.09% on bonuses, which is the state income tax rate plus 0.1%.' },
  'north-dakota': { rate: 0.015, how: 'North Dakota uses a flat 1.5% on bonuses paid separately.' },
  oklahoma: { rate: 0.045, how: 'Oklahoma uses a flat 4.5% on bonuses paid separately.' },
  oregon: { rate: 0.08, how: 'Oregon uses a flat 8% on bonuses paid separately.' },
  'rhode-island': { rate: 0.0599, how: 'Rhode Island uses a flat 5.99% on bonuses paid separately.' },
  vermont: { fedShare: 0.3, how: 'Vermont withholds 30% of the federal withholding on the bonus. With the 22% federal flat rate, that is 6.6% of the bonus.' },
  virginia: { rate: 0.0575, how: 'Virginia lets employers withhold a flat 5.75% on bonuses when tax was already withheld from regular wages.' },
};

export const ESTIMATED_DATES = {
  california: 'California splits estimated tax unevenly: 30% by April 15, 40% by June 15, nothing in September, and 30% by January 15.',
  hawaii: 'Hawaii estimated payments are due April 20, June 20, September 20 and January 20.',
  iowa: 'Iowa estimated payments are due April 30, June 30, September 30 and January 31.',
  virginia: 'Virginia estimated payments are due May 1, June 15, September 15 and January 15.',
};
