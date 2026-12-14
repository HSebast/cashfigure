// Minimum wage and overtime rules by province and territory (general rules for adult employees).
// Sources (checked December 2026): CFIB, "Minimum wage rates and overtime rules in Canada" (October 1, 2026);
// Littler, "Canada: minimum wage increases effective October 1, 2026"; Nova Scotia Labour Standards (overtime).
// Many jobs have special rules (managers, farm work, construction, oil and gas...), which these pages mention but
// do not model.

export const CA_LABOR_SOURCE = 'CFIB minimum wage and overtime table (October 1, 2026) and provincial labour standards';

export const CA_LABOR = {
  ontario: { minWage: 17.95, since: 'October 1, 2026', ot: { weekly: 44, basis: 'regular' } },
  quebec: { minWage: 16.60, ot: { weekly: 40, basis: 'regular' } },
  'british-columbia': { minWage: 18.25, ot: { weekly: 40, daily: 8, basis: 'regular', double: 'Double time is paid for hours over 12 in a day.' } },
  alberta: { minWage: 15.00, ot: { weekly: 44, daily: 8, basis: 'regular', note: 'Overtime is whichever is greater: hours over 8 in a day or over 44 in a week.' } },
  manitoba: { minWage: 16.40, since: 'October 1, 2026', ot: { weekly: 40, daily: 8, basis: 'regular' } },
  saskatchewan: { minWage: 15.70, since: 'October 1, 2026', ot: { weekly: 40, daily: 8, basis: 'regular', note: 'Daily overtime starts after 8 hours, or after 10 hours for employees scheduled for 10-hour days; workers get whichever of daily or weekly overtime is greater.' } },
  'nova-scotia': { minWage: 17.00, since: 'October 1, 2026', ot: { weekly: 48, basis: 'regular', note: 'Some groups, such as managers and supervisors, are paid overtime at 1.5 times the minimum wage instead.' } },
  'new-brunswick': { minWage: 15.90, ot: { weekly: 44, basis: 'minimum' } },
  'newfoundland-and-labrador': { minWage: 16.35, ot: { weekly: 40, basis: 'minimum' } },
  'prince-edward-island': { minWage: 17.30, since: 'October 1, 2026', next: [17.60, 'April 1, 2027'], ot: { weekly: 44, basis: 'regular', note: 'P.E.I. lowered its weekly overtime threshold from 48 to 44 hours in 2026.' } },
  'northwest-territories': { minWage: 17.20, ot: { weekly: 40, daily: 8, basis: 'regular' } },
  yukon: { minWage: 18.51, ot: { weekly: 40, daily: 8, basis: 'regular' } },
  nunavut: { minWage: 20.17, ot: { weekly: 40, daily: 8, basis: 'regular' } },
};

/** Weekly overtime pay for hours above the weekly threshold, following the province's rate basis. */
export function caOvertime({ province, rate, hoursPerWeek, basis = 'law', multiplier = 1.5 }) {
  const l = CA_LABOR[province];
  const otHours = Math.max(0, hoursPerWeek - l.ot.weekly);
  const regularHours = hoursPerWeek - otHours;
  // Minimum-wage-based provinces: at least 1.5x the minimum wage, and never less than the agreed hourly wage.
  const lawRate = l.ot.basis === 'minimum' ? Math.max(rate, 1.5 * l.minWage) : 1.5 * rate;
  const otRate = basis === 'law' ? lawRate : multiplier * rate;
  return { otHours, regularHours, otRate, lawRate, regularPay: regularHours * rate, otPay: otHours * otRate, weekly: regularHours * rate + otHours * otRate };
}
