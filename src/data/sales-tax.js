// U.S. sales tax by state: [state rate %, population-weighted average local rate %, highest local rate %].
// Source: Tax Foundation, "State and Local Sales Tax Rates, Midyear 2026" (rates as of July 1, 2026).
// California, Utah and Virginia include their mandatory statewide local add-ons (1.25%, 1.25%, 1%) in the state rate.
export const SALES_TAX_SOURCE = 'Tax Foundation, State and Local Sales Tax Rates, Midyear 2026 (rates as of July 1, 2026)';
export const SALES_TAX = {
  alabama: [4, 5.46, 8], alaska: [0, 1.82, 7.85], arizona: [5.6, 2.94, 5.3], arkansas: [6.5, 2.98, 6.125],
  california: [7.25, 1.78, 5.25], colorado: [2.9, 4.99, 9.1], connecticut: [6.35, 0, 0], delaware: [0, 0, 0],
  'washington-dc': [6, 0, 0], florida: [6, 0.98, 2], georgia: [4, 3.56, 5], hawaii: [4, 0.5, 0.5],
  idaho: [6, 0.03, 3], illinois: [6.25, 2.73, 4.75], indiana: [7, 0, 0], iowa: [6, 0.94, 1],
  kansas: [6.5, 2.21, 4.25], kentucky: [6, 0, 0], louisiana: [5, 5.13, 7], maine: [5.5, 0, 0],
  maryland: [6, 0, 0], massachusetts: [6.25, 0, 0], michigan: [6, 0, 0], minnesota: [6.875, 1.26, 3],
  mississippi: [7, 0.06, 1], missouri: [4.225, 4.22, 6.25], montana: [0, 0, 0], nebraska: [5.5, 1.48, 2],
  nevada: [6.85, 1.39, 1.53], 'new-hampshire': [0, 0, 0], 'new-jersey': [6.625, -0.02, 3.3125], 'new-mexico': [4.875, 2.8, 4.5625],
  'new-york': [4, 4.54, 4.875], 'north-carolina': [4.75, 2.35, 3.5], 'north-dakota': [5, 2.09, 3.75], ohio: [5.75, 1.54, 2.25],
  oklahoma: [4.5, 4.56, 7], oregon: [0, 0, 0], pennsylvania: [6, 0.34, 2], 'rhode-island': [7, 0, 0],
  'south-carolina': [6, 1.49, 3], 'south-dakota': [4.2, 1.91, 4.5], tennessee: [7, 2.61, 2.75], texas: [6.25, 1.95, 2],
  utah: [6.1, 1.32, 4.7], vermont: [6, 0.43, 1], virginia: [5.3, 0.47, 2.7], washington: [6.5, 3.07, 4.2],
  'west-virginia': [6, 0.6, 1], wisconsin: [5, 0.72, 2.9], wyoming: [4, 1.39, 3],
};
