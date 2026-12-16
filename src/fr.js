// French (Canada) number formats for the Quebec pages: "1 234,56 $" and "14,5 %". Shared by the build and the browser.
export const fr2 = (n) => (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
export const fr0 = (n) => Math.round(n).toLocaleString('fr-CA') + ' $';
export const frNum = (n, d = 0) => n.toLocaleString('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Rate as a percentage with a French decimal comma. n is a fraction (0.145) unless pctValue is true (14.5). */
export const frPct = (n, d = 1, pctValue = false) => (pctValue ? n : n * 100).toLocaleString('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';

// Pay frequencies in French, keyed like CA_FREQUENCIES in canada.js.
export const QC_FREQ = {
  weekly: 'chaque semaine',
  biweekly: 'aux deux semaines',
  semimonthly: 'deux fois par mois',
  monthly: 'chaque mois',
  annual: 'par année',
};
export const QC_PAY_FREQ = {
  monthly: 'mensuel',
  biweekly: 'aux deux semaines',
  accelerated: 'aux deux semaines accéléré',
};
