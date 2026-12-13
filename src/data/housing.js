// Housing and savings figures used by the money calculators.
//
// PROPERTY_TAX: mean effective property tax rate on owner-occupied homes (property taxes paid as a share of
// home value), calendar year 2024, with the state's rank (1 = highest, D.C. not ranked).
// Source: Tax Foundation, "Facts & Figures 2026: How Does Your State Compare?", Table 33 (U.S. Census Bureau
// American Community Survey data). U.S. average: 0.90%.
//
// MORTGAGE_RATES: Freddie Mac Primary Mortgage Market Survey, week of November 25, 2026 (held on December 3).
// RETIREMENT_LIMITS: IRS 401(k)/IRA limits for 2026 (IR-2025) and 2027 (IRS news release, November 2026).

export const US_PROPERTY_TAX = 0.009;

export const PROPERTY_TAX = {
  alabama: [0.0037, 49], alaska: [0.0094, 20], arizona: [0.0048, 47], arkansas: [0.0056, 37],
  california: [0.007, 32], colorado: [0.005, 44], connecticut: [0.0154, 3], delaware: [0.0054, 39],
  florida: [0.0078, 27], georgia: [0.0079, 25], hawaii: [0.0029, 50], idaho: [0.005, 45],
  illinois: [0.0188, 2], indiana: [0.0076, 29], iowa: [0.0133, 9], kansas: [0.0121, 13],
  kentucky: [0.0074, 31], louisiana: [0.0055, 38], maine: [0.0098, 19], maryland: [0.0092, 21],
  massachusetts: [0.01, 16], michigan: [0.0119, 14], minnesota: [0.01, 17], mississippi: [0.0058, 36],
  missouri: [0.0089, 23], montana: [0.0061, 35], nebraska: [0.0144, 6], nevada: [0.005, 43],
  'new-hampshire': [0.015, 5], 'new-jersey': [0.0188, 1], 'new-mexico': [0.0063, 34], 'new-york': [0.013, 11],
  'north-carolina': [0.0066, 33], 'north-dakota': [0.0092, 22], ohio: [0.0136, 8], oklahoma: [0.0079, 26],
  oregon: [0.0081, 24], pennsylvania: [0.0126, 12], 'rhode-island': [0.0112, 15], 'south-carolina': [0.0049, 46],
  'south-dakota': [0.01, 18], tennessee: [0.0052, 41], texas: [0.014, 7], utah: [0.0048, 48],
  vermont: [0.0151, 4], virginia: [0.0078, 28], washington: [0.0075, 30], 'west-virginia': [0.0051, 42],
  wisconsin: [0.0132, 10], wyoming: [0.0053, 40], 'washington-dc': [0.006, null],
};

export const MORTGAGE_RATES = { thirty: 7.21, fifteen: 6.54, asOf: 'November 25, 2026', source: 'Freddie Mac Primary Mortgage Market Survey' };

export const RETIREMENT_LIMITS = {
  2026: { k401: 24500, catchUp50: 8000, catchUp60to63: 11250, ira: 7500, iraCatchUp: 1100 },
  2027: { k401: 25500, catchUp50: 8500, catchUp60to63: 11750, ira: 7500, iraCatchUp: 1100 },
};
