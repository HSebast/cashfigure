// State labor rules used by the per-state hourly and overtime pages.
//
// minWage[year]: the statewide minimum wage in effect on January 1 of that year (for 2026, the rate in
// effect in December 2026, which includes mid-year increases). Where a state has no minimum wage or one
// below $7.25, the federal $7.25 applies to most jobs; `wage` is the rate that applies to most workers.
// minWageNote: regional rates, mid-year changes and other details.
// overtime: { weekly, daily, seventhDay, doubleTime, note } — the state's overtime rule for most workers.
// exempt: salary needed for the overtime exemption, where the state sets one above the federal $684/week.
//
// Sources: U.S. Department of Labor "Consolidated Minimum Wage Table" (rev. July 1, 2026); Economic Policy
// Institute table of January 1, 2027 increases (from state agencies), checked against MN DLI, NY Governor,
// WA L&I, Nebraska DOL (LB 258 fixed 1.75% increase), Ohio, and Virginia (HB 1, 2026) announcements.

const FED = 7.25;
const flsa = { weekly: 40 };

const s = (min2026, min2027, extra = {}) => ({ minWage: { 2026: min2026, 2027: min2027 }, overtime: flsa, ...extra });

export const LABOR = {
  alabama: s(FED, FED, { minWageNote: 'Alabama has no state minimum wage law, so the federal minimum of $7.25 an hour applies.' }),
  alaska: s(14.0, 14.0, {
    minWageNote: 'Alaska\'s minimum wage rises to $15.00 an hour on July 1, 2027 under Ballot Measure 1 (2024).',
    overtime: { weekly: 40, daily: 8, note: 'Alaska requires time and a half after 8 hours in a day or 40 hours in a week for employers with 4 or more employees.' },
    exempt: 'Salaried employees must earn at least twice the state minimum wage for a 40-hour week ($1,120 a week at the 2026 rate) to be exempt from overtime.',
  }),
  arizona: s(15.15, 15.65, { minWageNote: 'Arizona adjusts its minimum wage for inflation every January 1. Flagstaff sets a higher local minimum.' }),
  arkansas: s(11.0, 11.0),
  california: s(16.9, 17.4, {
    minWageNote: 'California adjusts its minimum wage for inflation every January 1. Many cities (such as Los Angeles, San Francisco and San Jose) and some industries (fast food, health care) have higher minimums.',
    overtime: { weekly: 40, daily: 8, seventhDay: true, doubleTime: true, note: 'California requires time and a half after 8 hours in a workday, after 40 hours in a workweek and for the first 8 hours on the seventh consecutive day of work. Double time is due after 12 hours in a day and after 8 hours on the seventh consecutive day.' },
    exempt: 'Salaried employees must earn at least twice the state minimum wage for full-time work to be exempt: $70,304 a year in 2026 and $72,384 in 2027.',
  }),
  colorado: s(15.16, 15.71, {
    minWageNote: 'Colorado adjusts its minimum wage for inflation every January 1. Denver sets a higher local minimum.',
    overtime: { weekly: 40, daily: 12, note: 'Colorado requires time and a half after 40 hours in a workweek, after 12 hours in a workday, and after 12 consecutive hours of work regardless of when the workday starts (COMPS Order).' },
    exempt: 'Salaried employees must earn at least $1,151.23 a week ($59,864 a year) in 2027 to be exempt from overtime.',
  }),
  connecticut: s(16.94, 17.48, { minWageNote: 'Connecticut ties its minimum wage to the federal employment cost index and adjusts it every January 1.' }),
  delaware: s(15.0, 15.0),
  'washington-dc': s(18.4, 18.4, { minWageNote: 'Washington, D.C. adjusts its minimum wage for inflation every July 1. The $18.40 rate took effect July 1, 2026.' }),
  florida: s(15.0, 15.0, { minWageNote: 'Florida\'s minimum wage reached $15.00 an hour on September 30, 2026 under Amendment 2 (2020). Starting September 30, 2027 it is adjusted for inflation each year.' }),
  georgia: s(FED, FED, { minWageNote: 'Georgia\'s state minimum wage is $5.15, but the federal minimum of $7.25 applies to almost every job.' }),
  hawaii: s(16.0, 16.0, { minWageNote: 'Hawaii\'s minimum wage rises to $18.00 an hour on January 1, 2028 (Act 114, 2022).' }),
  idaho: s(FED, FED),
  illinois: s(15.0, 15.0, { minWageNote: 'Illinois reached $15.00 an hour in 2025. Chicago and Cook County set higher local minimums.' }),
  indiana: s(FED, FED, { overtimeStateTax: 'For 2026, Indiana lets workers deduct qualified overtime on the state return, following the federal deduction, so your actual Indiana tax on overtime may be lower than shown.' }),
  iowa: s(FED, FED),
  kansas: s(FED, FED, {
    overtime: { weekly: 46, note: 'Kansas state law requires overtime only after 46 hours a week, but almost every employer is covered by the federal Fair Labor Standards Act, which requires overtime after 40 hours.' },
  }),
  kentucky: s(FED, FED, {
    overtime: { weekly: 40, seventhDay: true, note: 'Kentucky requires time and a half after 40 hours a week. An employee who works all seven days of a workweek must also be paid time and a half for the hours worked on the seventh day.' },
  }),
  louisiana: s(FED, FED, { minWageNote: 'Louisiana has no state minimum wage law, so the federal minimum of $7.25 an hour applies.' }),
  maine: s(15.1, 15.7, {
    minWageNote: 'Maine adjusts its minimum wage for inflation every January 1. Portland sets a higher local minimum.',
    exempt: 'Salaried employees must earn more than 3,000 times the state minimum wage divided by 52 weeks ($905.79 a week in 2027) to be exempt from overtime.',
  }),
  maryland: s(15.0, 15.0, { minWageNote: 'Maryland reached $15.00 an hour in 2024. Montgomery County sets a higher local minimum.' }),
  massachusetts: s(15.0, 15.0),
  michigan: s(13.73, 15.0, {
    overtimeStateTax: 'For 2026, Michigan lets workers deduct qualified overtime on the state return, following the federal deduction, so your actual Michigan tax on overtime may be lower than shown.', minWageNote: 'Michigan\'s minimum wage rises to $15.00 an hour on January 1, 2027 under the 2025 minimum wage law (Senate Bill 8).' }),
  minnesota: s(11.41, 11.87, {
    minWageNote: 'Minnesota adjusts its minimum wage for inflation every January 1 (capped at 5%). Minneapolis and St. Paul set higher local minimums.',
    overtime: { weekly: 48, note: 'Minnesota state law requires overtime after 48 hours a week, but most employers are covered by the federal Fair Labor Standards Act, which requires overtime after 40 hours.' },
  }),
  mississippi: s(FED, FED, { minWageNote: 'Mississippi has no state minimum wage law, so the federal minimum of $7.25 an hour applies.' }),
  missouri: s(15.0, 15.0, { minWageNote: 'Missouri reached $15.00 an hour on January 1, 2026 (Proposition A). A 2025 law ended the yearly inflation increases that were to follow.' }),
  montana: s(10.85, 11.2, { minWageNote: 'Montana adjusts its minimum wage for inflation every January 1. Small businesses with $110,000 or less in sales may pay $4.00 an hour, but the federal $7.25 applies to most of their workers.' }),
  nebraska: s(15.0, 15.26, { minWageNote: 'Nebraska reached $15.00 an hour in 2026. Under LB 258 (2026), the minimum now rises by a fixed 1.75% a year instead of with inflation.' }),
  nevada: s(12.0, 12.0, {
    overtime: { weekly: 40, daily: 8, note: 'Nevada requires time and a half after 40 hours a week. Workers paid less than 1.5 times the minimum wage ($18.00 an hour) also get time and a half after 8 hours in any 24-hour period, unless they agree to a 4-day, 10-hour schedule.' },
  }),
  'new-hampshire': s(FED, FED),
  'new-jersey': s(15.92, 16.48, { minWageNote: 'New Jersey adjusts its minimum wage for inflation every January 1. Seasonal and small employers (fewer than 6 workers) pay a slightly lower rate.' }),
  'new-mexico': s(12.0, 12.0, { minWageNote: 'Santa Fe city and county and Las Cruces set higher local minimums.' }),
  'new-york': s(16.0, 16.0, {
    minWageNote: 'New York sets regional minimums: $17.00 an hour in New York City, Long Island and Westchester, and $16.00 in the rest of the state. Both stay the same on January 1, 2027; a proposed increase to $17.60 and $16.55 would need legislative approval.',
    exempt: 'Executive and administrative employees must earn at least $1,275 a week in New York City, Long Island and Westchester, or $1,199.10 a week elsewhere, to be exempt from overtime.',
  }),
  'north-carolina': s(FED, FED),
  'north-dakota': s(FED, FED),
  ohio: s(11.0, 11.4, { minWageNote: 'Ohio adjusts its minimum wage for inflation every January 1. It applies to employers with yearly gross receipts above a threshold set each year; smaller employers may pay the federal $7.25.' }),
  oklahoma: s(FED, FED),
  oregon: s(15.55, 15.55, {
    minWageNote: 'Oregon sets three regional minimums each July 1. From July 1, 2026: $16.80 an hour in the Portland metro area, $15.55 standard, and $14.55 in nonurban counties. The next change is July 1, 2027.',
  }),
  pennsylvania: s(FED, FED),
  'rhode-island': s(16.0, 17.0, { minWageNote: 'Rhode Island\'s minimum wage rises to $17.00 an hour on January 1, 2027 under a 2025 law.' }),
  'south-carolina': s(FED, FED, { minWageNote: 'South Carolina has no state minimum wage law, so the federal minimum of $7.25 an hour applies.' }),
  'south-dakota': s(11.85, 12.3, { minWageNote: 'South Dakota adjusts its minimum wage for inflation every January 1.' }),
  tennessee: s(FED, FED, { minWageNote: 'Tennessee has no state minimum wage law, so the federal minimum of $7.25 an hour applies.' }),
  texas: s(FED, FED, { minWageNote: 'Texas follows the federal minimum wage of $7.25 an hour, and state law bars cities from setting a higher one for private employers.' }),
  utah: s(FED, FED),
  vermont: s(14.42, 14.91, { minWageNote: 'Vermont adjusts its minimum wage for inflation every January 1.' }),
  virginia: s(12.77, 13.75, { minWageNote: 'Virginia\'s minimum wage rises to $13.75 on January 1, 2027 and to $15.00 on January 1, 2028 under a 2026 law.' }),
  washington: s(17.13, 17.73, {
    minWageNote: 'Washington adjusts its minimum wage for inflation every January 1 and has the highest state minimum in the country. Seattle, SeaTac, Tukwila and other cities set higher local minimums.',
    exempt: 'Salaried employees must earn at least 2.25 times the state minimum wage for a 40-hour week to be exempt ($1,541.70 a week in 2026). In 2027 it is $1,595.70 a week for employers with 50 or fewer workers and $1,773 for larger employers.',
  }),
  'west-virginia': s(8.75, 8.75),
  wisconsin: s(FED, FED),
  wyoming: s(FED, FED, { minWageNote: 'Wyoming\'s state minimum wage is $5.15, but the federal minimum of $7.25 applies to almost every job.' }),
};

/** Minimum wage that applies to most workers in a state for a given tax year. */
export function minimumWage(slug, year) {
  const l = LABOR[slug];
  if (!l) return FED;
  const years = Object.keys(l.minWage).map(Number);
  const y = l.minWage[year] !== undefined ? year : Math.max(...years.filter((v) => v <= year), Math.min(...years));
  return Math.max(FED, l.minWage[y]);
}

export const FEDERAL_MIN_WAGE = FED;
