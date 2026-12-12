// State income tax data. Each state is a "factory" entry: adding a state = adding one object here.
//
// tax.type:
//   'none'            -> no state tax on wages
//   'ohio'            -> zero bracket + flat rate above a threshold, exemptions phased by MAGI
//   'flat-exemption'  -> flat rate on (wages - exemptions * count)
//   'brackets'        -> progressive brackets per filing status (ready for future states)
//
// years[Y].provisional = true means the state had not published that year's figures when this was
// built, so the previous year's figures are reused. Check and update before relying on them.

const noTax = { type: 'none' };

export const STATES = {
  texas: {
    name: 'Texas', abbr: 'TX', slug: 'texas',
    tax: noTax,
    facts: [
      'Texas has no personal income tax, and the Texas Constitution bars the Legislature from adding one without voter approval (Proposition 4, 2019).',
      'Your paycheck in Texas is only reduced by federal income tax, Social Security, Medicare and any deductions you choose (401(k), insurance, etc.).',
      'Texas funds its budget mainly with sales tax (6.25% state rate plus local rates) and property taxes, which do not come out of your paycheck.',
    ],
  },
  florida: {
    name: 'Florida', abbr: 'FL', slug: 'florida',
    tax: noTax,
    facts: [
      'Florida has no personal income tax. The Florida Constitution prohibits a state tax on the income of individuals.',
      'Florida workers only see federal income tax, Social Security and Medicare withheld, plus any voluntary deductions.',
      'Florida has no local (city or county) income taxes either, so your take-home pay is the same anywhere in the state.',
    ],
  },
  nevada: {
    name: 'Nevada', abbr: 'NV', slug: 'nevada',
    tax: noTax,
    facts: [
      'Nevada does not tax personal income, and its constitution prohibits a personal income tax.',
      'Nevada employers pay a payroll tax (Modified Business Tax), but it is paid by the employer and is not withheld from your check.',
      'Your Nevada paycheck is reduced only by federal income tax, Social Security, Medicare and the deductions you elect.',
    ],
  },
  tennessee: {
    name: 'Tennessee', abbr: 'TN', slug: 'tennessee',
    tax: noTax,
    facts: [
      'Tennessee does not tax wages. Its former "Hall tax" on interest and dividends was fully repealed starting with 2021.',
      'Tennessee workers only have federal income tax, Social Security and Medicare withheld, plus voluntary deductions.',
      'Tennessee relies heavily on sales tax, which has one of the highest combined state and local rates in the country.',
    ],
  },
  wyoming: {
    name: 'Wyoming', abbr: 'WY', slug: 'wyoming',
    tax: noTax,
    facts: [
      'Wyoming has no personal income tax and no corporate income tax.',
      'Your Wyoming paycheck is reduced only by federal income tax, Social Security, Medicare and the deductions you choose.',
      'Wyoming has no local income taxes, so take-home pay is the same in Cheyenne, Casper or anywhere else in the state.',
    ],
  },
  'south-dakota': {
    name: 'South Dakota', abbr: 'SD', slug: 'south-dakota',
    tax: noTax,
    facts: [
      'South Dakota has no personal income tax on wages.',
      'South Dakota workers only see federal income tax, Social Security and Medicare withheld, plus voluntary deductions.',
      'There are no city or county income taxes in South Dakota.',
    ],
  },
  'new-hampshire': {
    name: 'New Hampshire', abbr: 'NH', slug: 'new-hampshire',
    tax: noTax,
    facts: [
      'New Hampshire does not tax wages. Its old tax on interest and dividends was repealed starting with tax year 2025.',
      'Your New Hampshire paycheck is reduced only by federal income tax, Social Security, Medicare and any deductions you elect.',
      'Many people who live in New Hampshire but work in Massachusetts still owe Massachusetts tax on those wages, which this calculator does not include.',
    ],
  },
  ohio: {
    name: 'Ohio', abbr: 'OH', slug: 'ohio',
    tax: {
      type: 'ohio',
      years: {
        // Ohio IT 1040 2026 instructions (draft): 0% up to $26,050, then $332 + 2.75% of the excess (H.B. 96).
        2026: {
          zeroBracket: 26050, baseTax: 332, rate: 0.0275,
          exemptions: [[40000, 2400], [80000, 2150], [499999, 1900], [Infinity, 0]],
          source: 'Ohio Department of Taxation, 2026 IT 1040 instructions; Ohio H.B. 96',
        },
        2027: {
          zeroBracket: 26050, baseTax: 332, rate: 0.0275,
          exemptions: [[40000, 2400], [80000, 2150], [499999, 1900], [Infinity, 0]],
          provisional: true,
          source: 'Ohio 2026 figures reused until Ohio publishes 2027 figures',
        },
      },
    },
    localTax: {
      label: 'Ohio city / school district income tax rate (%)',
      help: 'Most Ohio cities tax wages (for example, Columbus and Cleveland charge 2.5%). Enter your city rate to include it.',
      default: 0,
    },
    facts: [
      'Starting in 2026, Ohio moved to a flat 2.75% income tax on income above $26,050 (Ohio House Bill 96). Income up to that amount is taxed at 0%.',
      'Ohio gives a personal exemption for you, your spouse and each dependent: $2,400 each if your income is $40,000 or less, $2,150 up to $80,000, and $1,900 above that.',
      'Most Ohio cities and many school districts charge their own income tax on wages. Columbus and Cleveland, for example, charge 2.5%. Use the local tax box to include yours.',
    ],
  },
  illinois: {
    name: 'Illinois', abbr: 'IL', slug: 'illinois',
    tax: {
      type: 'flat-exemption',
      years: {
        // IDOR IL-700-T (2026): 4.95%, $2,925 per IL-W-4 line 1 allowance.
        2026: {
          rate: 0.0495, exemption: 2925,
          exemptionIncomeLimit: { single: 250000, mfj: 500000, hoh: 250000 },
          source: 'Illinois Department of Revenue, IL-700-T (2026)',
        },
        2027: {
          rate: 0.0495, exemption: 2925,
          exemptionIncomeLimit: { single: 250000, mfj: 500000, hoh: 250000 },
          provisional: true,
          source: 'Illinois 2026 figures reused until IDOR publishes 2027 figures',
        },
      },
    },
    facts: [
      'Illinois has a flat 4.95% income tax on wages, the same rate for every income level.',
      'Each exemption you claim on Form IL-W-4 (you, your spouse and each dependent) shields $2,925 of yearly wages from Illinois tax in 2026.',
      'Illinois does not allow the exemption once federal adjusted gross income is above $250,000 ($500,000 for married couples filing jointly). Illinois has no city income taxes.',
    ],
  },
};

export const STATE_LIST = Object.values(STATES).sort((a, b) => a.name.localeCompare(b.name));
