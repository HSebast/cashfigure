// Canadian payroll and income tax data, by tax year. Pure data: used by src/canada.js in the browser and at build time.
//
// Sources (2027):
//   Federal and provinces/territories except Quebec: CRA T4127 Payroll Deductions Formulas, 124th edition,
//     effective January 1, 2027 (Tables 8.1 to 8.8).
//   Quebec income tax and QPP/QPIP: Revenu Quebec, "Principal changes for 2027" (employers), indexation 3.15%.
//
// Brackets are [upper bound of taxable income, rate]. The last bound is Infinity.
// bpa = provincial basic personal amount (non-refundable credit, claimed at the lowest provincial rate).

export const CA_FEDERAL = {
  2027: {
    source: 'CRA T4127 Payroll Deductions Formulas, 124th edition (January 1, 2027)',
    brackets: [[60044, 0.14], [120088, 0.205], [186157, 0.26], [265203, 0.29], [Infinity, 0.33]],
    creditRate: 0.14,
    // Basic personal amount: full amount up to the 4th bracket threshold, then reduced to the minimum at the 5th.
    bpa: { max: 16879, min: 15214, phaseStart: 186157, phaseEnd: 265203 },
    canadaEmploymentAmount: 1540,
    quebecAbatement: 0.165,
    cpp: { ympe: 76700, exemption: 3500, rate: 0.0575, baseRate: 0.0475, yampe: 87400, rate2: 0.04 },
    qpp: { ympe: 76700, exemption: 3500, rate: 0.063, baseRate: 0.053, yampe: 87400, rate2: 0.04 },
    ei: { maxInsurable: 70800, rate: 0.0164, quebecRate: 0.0129 },
    qpip: { maxInsurable: 106000, rate: 0.0043 },
  },
};

export const CA_YEARS = Object.keys(CA_FEDERAL).map(Number).sort();

const T4127 = 'CRA T4127, 124th edition (January 1, 2027)';

export const PROVINCES = {
  ontario: {
    name: 'Ontario', abbr: 'ON', slug: 'ontario',
    years: {
      2027: {
        source: T4127,
        brackets: [[55023, 0.0505], [110049, 0.0915], [150000, 0.1116], [220000, 0.1216], [Infinity, 0.1316]],
        bpa: 13261,
        surtax: [[5940, 0.20], [7603, 0.36]],
        healthPremium: true,
        taxReduction: { basic: 306, perDependant: 566 },
      },
    },
    facts: [
      'Ontario has five income tax brackets in 2027, from 5.05% on the first $55,023 of taxable income to 13.16% above $220,000.',
      'Ontario adds a surtax when your basic Ontario tax goes over $5,940 (20%) and $7,603 (another 36%), so its real top rate is higher than the bracket table suggests.',
      'The Ontario Health Premium is collected through payroll: nothing below $20,000 of taxable income, rising in steps to a maximum of $900 a year above $200,600.',
      'Low-income workers get the Ontario tax reduction, which can cut their Ontario tax to zero.',
    ],
  },
  quebec: {
    name: 'Quebec', abbr: 'QC', slug: 'quebec',
    years: {
      2027: {
        source: 'Revenu Quebec, principal changes for 2027 (indexation 3.15%)',
        brackets: [[56055, 0.14], [112105, 0.19], [136410, 0.24], [Infinity, 0.2575]],
        bpa: 19549,
        quebec: { workerDeductionRate: 0.06, workerDeductionMax: 1495 },
      },
    },
    facts: [
      'Quebec runs its own income tax, collected by Revenu Quebec, with rates from 14% on the first $56,055 to 25.75% above $136,410 in 2027.',
      'Because Quebec collects its own tax, residents get a 16.5% abatement (reduction) of their basic federal tax.',
      'Quebec workers pay into the Quebec Pension Plan (QPP, 6.30% up to $76,700) instead of the CPP, plus Quebec Parental Insurance Plan premiums (0.43%).',
      'Employment Insurance premiums are lower in Quebec (1.29% instead of 1.64%) because QPIP pays parental benefits.',
    ],
  },
  'british-columbia': {
    name: 'British Columbia', abbr: 'BC', slug: 'british-columbia',
    years: {
      2027: {
        source: T4127,
        brackets: [[50363, 0.056], [100728, 0.077], [115648, 0.105], [140430, 0.1229], [190405, 0.147], [265545, 0.168], [Infinity, 0.205]],
        bpa: 13216,
        bcReduction: { max: 690, phaseStart: 25570, rate: 0.0356 },
      },
    },
    facts: [
      'British Columbia has seven income tax brackets in 2027, from 5.60% on the first $50,363 to 20.50% above $265,545.',
      'B.C. paused the yearly inflation adjustment of its brackets for 2027 to 2030, so the 2027 thresholds stay at their 2026 levels.',
      'Lower-income workers get the B.C. tax reduction of up to $690, which phases out between about $25,570 and $44,952 of net income.',
    ],
  },
  alberta: {
    name: 'Alberta', abbr: 'AB', slug: 'alberta',
    years: {
      2027: {
        source: T4127,
        brackets: [[62424, 0.08], [157344, 0.10], [188813, 0.12], [251750, 0.13], [377625, 0.14], [Infinity, 0.15]],
        bpa: 23225,
        // Supplemental credit: 25% of non-refundable credits (at 8%) above $4,993.92.
        albertaSupplemental: { threshold: 4993.92, rate: 0.25 },
      },
    },
    facts: [
      'Alberta added a new 8% bracket on the first $62,424 of taxable income (2027 amount); income above that is taxed from 10% up to 15%.',
      'Alberta has the highest provincial basic personal amount in Canada: $23,225 in 2027.',
      'Alberta has no provincial sales tax and no provincial health premium deducted from your pay.',
    ],
  },
  manitoba: {
    name: 'Manitoba', abbr: 'MB', slug: 'manitoba',
    years: {
      2027: {
        source: T4127,
        brackets: [[47000, 0.108], [100000, 0.1275], [Infinity, 0.174]],
        bpa: 15780,
        // Basic personal amount phased out between $200,000 and $400,000 of net income.
        bpaPhaseOut: { start: 200000, end: 400000 },
      },
    },
    facts: [
      'Manitoba has three income tax brackets: 10.8% up to $47,000, 12.75% up to $100,000 and 17.4% above that.',
      'Manitoba froze its brackets and its $15,780 basic personal amount, so they are not adjusted for inflation.',
      'Manitoba reduces the basic personal amount for net income between $200,000 and $400,000, and removes it above $400,000.',
    ],
  },
  saskatchewan: {
    name: 'Saskatchewan', abbr: 'SK', slug: 'saskatchewan',
    years: {
      2027: {
        source: T4127,
        brackets: [[55950, 0.105], [159856, 0.125], [Infinity, 0.145]],
        bpa: 21411,
      },
    },
    facts: [
      'Saskatchewan has three income tax brackets in 2027: 10.5% up to $55,950, 12.5% up to $159,856 and 14.5% above that.',
      'Under the Saskatchewan Affordability Act, the basic personal amount rises by an extra $500 a year on top of inflation; it is $21,411 in 2027.',
    ],
  },
  'nova-scotia': {
    name: 'Nova Scotia', abbr: 'NS', slug: 'nova-scotia',
    years: {
      2027: {
        source: T4127,
        brackets: [[32080, 0.0879], [64160, 0.1495], [100827, 0.1667], [162624, 0.175], [Infinity, 0.21]],
        bpa: 12350,
      },
    },
    facts: [
      'Nova Scotia has five income tax brackets in 2027, from 8.79% on the first $32,080 to 21% above $162,624.',
      'Nova Scotia now adjusts its brackets and basic personal amount for inflation each year; the basic personal amount is $12,350 in 2027.',
    ],
  },
  'new-brunswick': {
    name: 'New Brunswick', abbr: 'NB', slug: 'new-brunswick',
    years: {
      2027: {
        source: T4127,
        brackets: [[53693, 0.094], [107388, 0.14], [198902, 0.16], [Infinity, 0.195]],
        bpa: 14019,
      },
    },
    facts: [
      'New Brunswick has four income tax brackets in 2027: 9.4% up to $53,693, 14% up to $107,388, 16% up to $198,902 and 19.5% above that.',
      'The New Brunswick basic personal amount is $14,019 in 2027.',
    ],
  },
  'newfoundland-and-labrador': {
    name: 'Newfoundland and Labrador', abbr: 'NL', slug: 'newfoundland-and-labrador',
    years: {
      2027: {
        source: T4127,
        brackets: [[46152, 0.087], [92303, 0.145], [164792, 0.158], [230710, 0.178], [294734, 0.198], [589469, 0.208], [1178938, 0.213], [Infinity, 0.218]],
        bpa: 15495,
      },
    },
    facts: [
      'Newfoundland and Labrador has eight income tax brackets, more than any other province, from 8.7% up to 21.8% above $1,178,938.',
      'The basic personal amount rises to $15,495 in 2027.',
    ],
  },
  'prince-edward-island': {
    name: 'Prince Edward Island', abbr: 'PE', slug: 'prince-edward-island',
    years: {
      2027: {
        source: T4127,
        brackets: [[33928, 0.095], [65820, 0.1347], [106890, 0.166], [142520, 0.1762], [200000, 0.19], [Infinity, 0.20]],
        bpa: 15000,
      },
    },
    facts: [
      'Prince Edward Island has six income tax brackets in 2027, from 9.5% on the first $33,928 to 20% above $200,000.',
      'The P.E.I. basic personal amount is $15,000 in 2027.',
    ],
  },
  yukon: {
    name: 'Yukon', abbr: 'YT', slug: 'yukon',
    years: {
      2027: {
        source: T4127,
        brackets: [[60044, 0.064], [120088, 0.09], [186157, 0.109], [500000, 0.128], [Infinity, 0.15]],
        bpa: 'federal',
        canadaEmploymentAmount: true,
      },
    },
    facts: [
      'Yukon uses the same bracket thresholds as the federal government up to $186,157, with rates from 6.4% to 15% above $500,000.',
      'Yukon matches the federal basic personal amount and also gives the Canada employment amount as a territorial credit.',
    ],
  },
  'northwest-territories': {
    name: 'Northwest Territories', abbr: 'NT', slug: 'northwest-territories',
    years: {
      2027: {
        source: T4127,
        brackets: [[54381, 0.059], [108765, 0.086], [176827, 0.122], [Infinity, 0.1405]],
        bpa: 18672,
      },
    },
    facts: [
      'The Northwest Territories has four income tax brackets in 2027, from 5.9% on the first $54,381 to 14.05% above $176,827.',
      'The territorial basic personal amount is $18,672 in 2027.',
    ],
  },
  nunavut: {
    name: 'Nunavut', abbr: 'NU', slug: 'nunavut',
    years: {
      2027: {
        source: T4127,
        brackets: [[57252, 0.04], [114503, 0.07], [186156, 0.09], [Infinity, 0.115]],
        bpa: 20170,
      },
    },
    facts: [
      'Nunavut has the lowest territorial income tax rates in Canada: 4% on the first $57,252 of taxable income, up to 11.5% above $186,156.',
      'The Nunavut basic personal amount is $20,170 in 2027.',
    ],
  },
};

// Display order: by population.
export const PROVINCE_LIST = ['ontario', 'quebec', 'british-columbia', 'alberta', 'manitoba', 'saskatchewan', 'nova-scotia', 'new-brunswick', 'newfoundland-and-labrador', 'prince-edward-island', 'northwest-territories', 'yukon', 'nunavut'].map((s) => PROVINCES[s]);
