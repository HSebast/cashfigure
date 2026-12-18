// Norway: income tax for wage earners, folketrygdens grunnbeløp, lending rules and holiday pay.
// Sources: Regjeringen "Skattesatser 2027" (2026 and 2027 columns, 2027 = budget agreement, excluding Finnmark/Nord-Troms),
// NAV grunnbeløp (1 May 2026), utlånsforskriften (Finansdepartementet, 90 % loan-to-value from 31 Dec 2024),
// ferieloven § 10 (Virke, Sticos). Update each December when the next year's budget is adopted.
export const NO_TAX = {
  2026: {
    ordinaryRate: 0.22, // skatt på alminnelig inntekt
    personalAllowance: 114540, // personfradrag
    minDeduction: { rate: 0.46, max: 95700 }, // minstefradrag i lønnsinntekt
    bracket: [[226100, 0.017], [318300, 0.04], [725050, 0.137], [980100, 0.168], [1467200, 0.178]], // trinnskatt
    insurance: { rate: 0.076, floor: 99650, phaseIn: 0.25 }, // trygdeavgift på lønnsinntekt
  },
  2027: {
    ordinaryRate: 0.22,
    personalAllowance: 121155,
    minDeduction: { rate: 0.46, max: 99550 },
    bracket: [[235150, 0.017], [331050, 0.04], [754050, 0.137], [1019300, 0.169], [1525900, 0.179]],
    insurance: { rate: 0.075, floor: 99650, phaseIn: 0.25 },
  },
};
export const NO_YEARS = Object.keys(NO_TAX).map(Number);
export const noDefaultYear = (date = new Date()) => Math.min(Math.max(date.getFullYear(), NO_YEARS[0]), NO_YEARS[NO_YEARS.length - 1]);

// Folketrygdens grunnbeløp (G) from 1 May 2026 (NAV).
export const NO_G = 136549;

// Utlånsforskriften: boliglån and forbrukslån.
export const NO_LENDING = {
  maxLtv: 0.9, // minimum 10 % egenkapital
  debtToIncome: 5, // samlet gjeld maks 5 x brutto årsinntekt
  stressAdd: 3, // tåle en renteøkning på 3 prosentpoeng ...
  stressMin: 7, // ... og minst 7 % rente
  consumerMaxYears: 5, // forbrukslån nedbetales innen 5 år
};
// Typical rate on new mortgages (SSB, October 2026: 5,39 %). Users can change it.
export const NO_MORTGAGE_RATE = 5.4;
export const NO_MORTGAGE_RATE_SOURCE = 'gjennomsnitt for nye boliglån, SSB oktober 2026';

// Ferieloven § 10: holiday pay as a share of last year's pay (feriepengegrunnlag).
export const NO_HOLIDAY = { legal: 10.2, fiveWeeks: 12, over60Extra: 2.3, over60CapG: 6 };

// Consumer price index (KPI), annual average, 2015 = 100. SSB table 03014 (data.ssb.no), downloaded December 2026.
// Add each new year in January when SSB publishes the annual average.
export const NO_KPI = { 1979: 25.9, 1980: 28.7, 1981: 32.6, 1982: 36.3, 1983: 39.4, 1984: 41.9, 1985: 44.2, 1986: 47.4, 1987: 51.6, 1988: 55, 1989: 57.5, 1990: 59.9, 1991: 61.9, 1992: 63.4, 1993: 64.8, 1994: 65.7, 1995: 67.3, 1996: 68.2, 1997: 69.9, 1998: 71.5, 1999: 73.2, 2000: 75.5, 2001: 77.7, 2002: 78.7, 2003: 80.7, 2004: 81, 2005: 82.3, 2006: 84.2, 2007: 84.8, 2008: 88, 2009: 89.9, 2010: 92.1, 2011: 93.3, 2012: 93.9, 2013: 95.9, 2014: 97.9, 2015: 100, 2016: 103.6, 2017: 105.5, 2018: 108.4, 2019: 110.8, 2020: 112.2, 2021: 116.1, 2022: 122.8, 2023: 129.6, 2024: 133.6, 2025: 137.7 };
export const NO_KPI_SOURCE = 'SSB, tabell 03014';
