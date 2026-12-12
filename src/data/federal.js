// Federal payroll tax data by tax year.
// Sources:
//   2026: IRS Rev. Proc. 2025-32 (IRB 2025-45), SSA 2026 wage base announcement.
//   2027: IRS Rev. Proc. 2026-35 (newsroom release Nov 2026), SSA 2027 wage base announcement (Oct 2026).
// Brackets are [upper bound of taxable income, marginal rate]. Last bound is Infinity.

export const FEDERAL = {
  2026: {
    source: 'IRS Rev. Proc. 2025-32; SSA wage base 2026',
    standardDeduction: { single: 16100, mfj: 32200, hoh: 24150 },
    brackets: {
      single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
      mfj: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
      hoh: [[17700, 0.10], [67450, 0.12], [105700, 0.22], [201750, 0.24], [256200, 0.32], [640600, 0.35], [Infinity, 0.37]],
    },
    childTaxCredit: 2200,
    otherDependentCredit: 500,
    ctcPhaseoutStart: { single: 200000, mfj: 400000, hoh: 200000 },
    socialSecurityRate: 0.062,
    socialSecurityWageBase: 184500,
    medicareRate: 0.0145,
    additionalMedicareRate: 0.009,
    additionalMedicareThreshold: 200000, // employer withholding threshold, any filing status
    supplementalRate: 0.22,
    // "No tax on overtime" deduction (2025-2028): qualified overtime premium.
    overtimeDeductionCap: { single: 12500, mfj: 25000, hoh: 12500 },
    overtimePhaseoutStart: { single: 150000, mfj: 300000, hoh: 150000 },
  },
  2027: {
    source: 'IRS Rev. Proc. 2026-35; SSA wage base 2027',
    standardDeduction: { single: 16600, mfj: 33200, hoh: 24925 },
    brackets: {
      single: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [661375, 0.35], [Infinity, 0.37]],
      mfj: [[25600, 0.10], [104050, 0.12], [218250, 0.22], [416650, 0.24], [529100, 0.32], [793650, 0.35], [Infinity, 0.37]],
      hoh: [[18250, 0.10], [69650, 0.12], [109100, 0.22], [208300, 0.24], [264550, 0.32], [661350, 0.35], [Infinity, 0.37]],
    },
    childTaxCredit: 2300,
    otherDependentCredit: 500,
    ctcPhaseoutStart: { single: 200000, mfj: 400000, hoh: 200000 },
    socialSecurityRate: 0.062,
    socialSecurityWageBase: 192300,
    medicareRate: 0.0145,
    additionalMedicareRate: 0.009,
    additionalMedicareThreshold: 200000,
    supplementalRate: 0.22,
    overtimeDeductionCap: { single: 12500, mfj: 25000, hoh: 12500 },
    overtimePhaseoutStart: { single: 150000, mfj: 300000, hoh: 150000 },
  },
};

export const YEARS = Object.keys(FEDERAL).map(Number).sort();
