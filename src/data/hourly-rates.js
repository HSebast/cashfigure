// Hourly rates and Scottish salaries that have their own "after tax" page (built in src/content/hourly-after-tax.js).
// Kept free of imports so the country files can link to those pages.
export const HOURLY_RATES = {
  uk: [13, 14, 15, 16, 17, 18, 19, 20, 22, 25, 28, 30, 35, 40, 50],
  au: [27, 28, 30, 32, 35, 38, 40, 42, 45, 50, 55, 60, 65, 70, 80, 100],
  nz: [24, 25, 26, 27, 28, 30, 32, 35, 38, 40, 45, 50, 55, 60, 70, 80],
  ie: [15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 28, 30, 35, 40, 50],
};
export const SCOTLAND_AMOUNTS = [20000, 25000, 28000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 100000];
export const UK_SCOTLAND_SALARY = '/uk/salary-after-tax/scotland/';

const SYMBOL = { uk: '£', au: '$', nz: '$', ie: '€' };
const grid = (title, items) => `<section><h2>${title}</h2><ul class="link-grid">${items.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></section>`;
/** Links to every hourly rate page of a country, for its hourly calculator. */
export const hourlyRateLinks = (region) => grid('After-tax pay by hourly rate', HOURLY_RATES[region].map((x) => [`${SYMBOL[region]}${x} an hour after tax`, `/${region}/hourly-pay-calculator/${x}/`]));
export const scotlandSalaryLinks = () => grid('Salary after tax in Scotland', SCOTLAND_AMOUNTS.map((x) => [`£${x.toLocaleString('en-GB')} after tax in Scotland`, `${UK_SCOTLAND_SALARY}${x}/`]));
