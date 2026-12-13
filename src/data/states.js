// State income tax data. Each state is a "factory" entry: adding a state = adding one object here.
//
// tax.type:
//   'none'            -> no state tax on wages
//   'ohio'            -> zero bracket + flat rate above a threshold, exemptions phased by MAGI
//   'flat-exemption'  -> flat rate on (wages - exemptions * count)
//   'general'         -> flat rate or brackets, with any mix of standard deduction, per-person
//                        exemptions, dependent exemptions, personal/dependent credits and a surtax
//
// payroll[year]: employee-paid state payroll premiums (e.g. CA SDI, WA Paid Leave), each { label, rate, wageCap? }.
// retirementTaxable: true if the state taxes 401(k) deferrals (Pennsylvania).
//
// years[Y].provisional = true means the state had not published that year's figures when this was
// built, so the previous year's figures are reused. Check and update before relying on them.

import { MORE_STATES } from './states-more.js';
import { FINAL_STATES } from './states-final.js';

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
  california: {
    name: 'California', abbr: 'CA', slug: 'california',
    tax: {
      type: 'general',
      years: {
        // FTB Tax News, October 2026: 2026 tax rate schedules, standard deduction and exemption credits.
        2026: {
          brackets: {
            single: [[11456, 0.01], [27157, 0.02], [42861, 0.04], [59498, 0.06], [75197, 0.08], [384109, 0.093], [460927, 0.103], [768213, 0.113], [Infinity, 0.123]],
            mfj: [[22912, 0.01], [54314, 0.02], [85722, 0.04], [118996, 0.06], [150394, 0.08], [768218, 0.093], [921854, 0.103], [1536426, 0.113], [Infinity, 0.123]],
            hoh: [[22927, 0.01], [54316, 0.02], [70018, 0.04], [86654, 0.06], [102356, 0.08], [522385, 0.093], [626864, 0.103], [1044771, 0.113], [Infinity, 0.123]],
          },
          surtax: { threshold: 1000000, rate: 0.01 }, // Mental Health Services Tax
          standardDeduction: { single: 5900, mfj: 11800, hoh: 11800 },
          personalCredit: { single: 158, mfj: 316, hoh: 158 },
          dependentCredit: 491,
          supplementalRate: 0.1023,
          source: 'California Franchise Tax Board, 2026 tax rate schedules (Tax News, Oct 2026)',
        },
        2027: {
          brackets: {
            single: [[11456, 0.01], [27157, 0.02], [42861, 0.04], [59498, 0.06], [75197, 0.08], [384109, 0.093], [460927, 0.103], [768213, 0.113], [Infinity, 0.123]],
            mfj: [[22912, 0.01], [54314, 0.02], [85722, 0.04], [118996, 0.06], [150394, 0.08], [768218, 0.093], [921854, 0.103], [1536426, 0.113], [Infinity, 0.123]],
            hoh: [[22927, 0.01], [54316, 0.02], [70018, 0.04], [86654, 0.06], [102356, 0.08], [522385, 0.093], [626864, 0.103], [1044771, 0.113], [Infinity, 0.123]],
          },
          surtax: { threshold: 1000000, rate: 0.01 },
          standardDeduction: { single: 5900, mfj: 11800, hoh: 11800 },
          personalCredit: { single: 158, mfj: 316, hoh: 158 },
          dependentCredit: 491,
          supplementalRate: 0.1023,
          provisional: true,
          source: 'California 2026 brackets reused until FTB publishes 2027 schedules',
        },
      },
    },
    payroll: {
      2026: [{ label: 'CA SDI (1.3%)', rate: 0.013 }],
      2027: [{ label: 'CA SDI (1.4%)', rate: 0.014 }],
    },
    facts: [
      'California has nine income tax brackets from 1% to 12.3%, plus a 1% Mental Health Services Tax on taxable income over $1 million.',
      'California workers also pay State Disability Insurance (SDI): 1.3% of all wages in 2026 and 1.4% in 2027, with no wage cap. It funds disability and Paid Family Leave benefits.',
      'California has its own standard deduction ($5,900 single, $11,800 married in 2026) and exemption credits of $158 per person and $491 per dependent, which come straight off your tax.',
    ],
  },
  pennsylvania: {
    name: 'Pennsylvania', abbr: 'PA', slug: 'pennsylvania',
    retirementTaxable: true,
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.0307, source: 'Pennsylvania Department of Revenue: flat 3.07% personal income tax' },
        2027: { rate: 0.0307, source: 'Pennsylvania Department of Revenue: flat 3.07% personal income tax' },
      },
    },
    payroll: { 2026: [{ label: 'PA unemployment (0.07%)', rate: 0.0007 }] },
    localTax: { default: 0 },
    localHelp: 'Most Pennsylvania towns and school districts charge a local earned income tax, often around 1%. Philadelphia residents pay about 3.7%. Enter your rate to include it.',
    facts: [
      'Pennsylvania has a flat 3.07% income tax with no standard deduction or personal exemption, so it applies from the first dollar you earn.',
      'Unlike most states, Pennsylvania taxes the money you put into a 401(k) or 403(b). Pre-tax health insurance is still excluded.',
      'Almost every Pennsylvania municipality also charges a local earned income tax (often around 1%, about 3.7% for Philadelphia residents), and workers pay a small 0.07% unemployment tax. Use the local tax box to include your local rate.',
    ],
  },
  'north-carolina': {
    name: 'North Carolina', abbr: 'NC', slug: 'north-carolina',
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.0399, standardDeduction: { single: 12750, mfj: 25500, hoh: 19125 }, source: 'N.C. Department of Revenue: 3.99% for 2026' },
        2027: { rate: 0.0349, standardDeduction: { single: 12750, mfj: 25500, hoh: 19125 }, source: 'N.C. S.B. 257 schedule: 3.49% for 2027' },
      },
    },
    facts: [
      'North Carolina has a flat income tax of 3.99% in 2026, dropping to 3.49% in 2027 under the state budget law.',
      'North Carolina gives its own standard deduction: $12,750 for single filers, $25,500 for married couples filing jointly and $19,125 for heads of household.',
      'North Carolina has no city or county income taxes.',
    ],
  },
  georgia: {
    name: 'Georgia', abbr: 'GA', slug: 'georgia',
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.0499, standardDeduction: { single: 15000, mfj: 30000, hoh: 15000 }, dependentExemption: 4000, source: 'Georgia Department of Revenue: 4.99% flat rate for 2026' },
        2027: { rate: 0.0499, standardDeduction: { single: 15000, mfj: 30000, hoh: 15000 }, dependentExemption: 4000, provisional: true, source: 'Georgia 2026 figures reused until 2027 figures are published' },
      },
    },
    facts: [
      'Georgia has a flat income tax of 4.99% for 2026.',
      'The Georgia standard deduction is $15,000 for single filers and heads of household and $30,000 for married couples filing jointly, plus $4,000 for each dependent.',
      'Georgia has no city or county income taxes.',
    ],
  },
  michigan: {
    name: 'Michigan', abbr: 'MI', slug: 'michigan',
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.0425, personalExemption: 5900, dependentExemption: 5900, source: 'Michigan Treasury: 4.25% rate and $5,900 exemption for 2026' },
        2027: { rate: 0.0425, personalExemption: 5900, dependentExemption: 5900, provisional: true, source: 'Michigan 2026 figures reused until Treasury publishes 2027 figures' },
      },
    },
    localTax: { default: 0 },
    localHelp: 'About two dozen Michigan cities tax wages. Detroit residents pay 2.4%; most other cities charge 1% for residents. Leave 0 if your city has none.',
    facts: [
      'Michigan has a flat income tax of 4.25% in 2026.',
      'Each person on your return (you, your spouse and each dependent) gets a $5,900 personal exemption in 2026.',
      'Some Michigan cities add their own income tax, such as Detroit at 2.4% for residents. Use the local tax box to include yours.',
    ],
  },
  arizona: {
    name: 'Arizona', abbr: 'AZ', slug: 'arizona',
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.025, standardDeduction: { single: 16100, mfj: 32200, hoh: 24150 }, childCredit: 125, dependentCredit: 25, source: 'A.R.S. 43-1011 (2.5%); standard deduction and dependent credit per H.B. 4168 (2026)' },
        2027: { rate: 0.025, standardDeduction: { single: 16600, mfj: 33200, hoh: 24925 }, childCredit: 125, dependentCredit: 25, provisional: true, source: 'Arizona standard deduction assumed to follow the 2027 federal amount' },
      },
    },
    facts: [
      'Arizona has a flat 2.5% income tax, one of the lowest in the country.',
      'Arizona uses the same standard deduction as the IRS ($16,100 single and $32,200 married filing jointly in 2026).',
      'Arizona gives a $125 tax credit for each dependent under 17 and $25 for other dependents.',
    ],
  },
  indiana: {
    name: 'Indiana', abbr: 'IN', slug: 'indiana',
    tax: {
      type: 'general',
      years: {
        2026: { rate: 0.0295, personalExemption: 1000, dependentExemption: 1000, childExemptionExtra: 1500, source: 'Indiana Department of Revenue: 2.95% for 2026' },
        2027: { rate: 0.029, personalExemption: 1000, dependentExemption: 1000, childExemptionExtra: 1500, source: 'Indiana Department of Revenue: 2.90% for 2027' },
      },
    },
    localTax: { default: 0 },
    localHelp: 'Every Indiana county charges its own income tax, usually between about 1% and 3% (Marion County / Indianapolis is about 2%). Enter your county rate.',
    facts: [
      'Indiana has a flat state income tax of 2.95% in 2026, falling to 2.90% in 2027.',
      'Every Indiana county adds its own local income tax, usually between 1% and 3%. Use the local tax box to include your county rate.',
      'Indiana gives a $1,000 exemption for each person on your return, plus an extra $1,500 for each dependent child.',
    ],
  },
  virginia: {
    name: 'Virginia', abbr: 'VA', slug: 'virginia',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: { single: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]], mfj: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]], hoh: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]] },
          standardDeduction: { single: 8750, mfj: 17500, hoh: 8750 }, personalExemption: 930, dependentExemption: 930, supplementalRate: 0.0575,
          source: 'Virginia Department of Taxation: brackets, $8,750/$17,500 standard deduction, $930 exemption',
        },
        2027: {
          brackets: { single: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]], mfj: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]], hoh: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]] },
          standardDeduction: { single: 8750, mfj: 17500, hoh: 8750 }, personalExemption: 930, dependentExemption: 930, supplementalRate: 0.0575,
          provisional: true, source: 'Virginia 2026 figures reused until 2027 figures are confirmed',
        },
      },
    },
    facts: [
      'Virginia has four income tax brackets, from 2% to 5.75%. The top rate starts at just $17,000 of taxable income, so most workers pay 5.75% on most of their income.',
      'Virginia gives a standard deduction of $8,750 for single filers and $17,500 for married couples filing jointly, plus a $930 exemption for each person and dependent.',
      'Virginia has no city or county income taxes.',
    ],
  },
  washington: {
    name: 'Washington', abbr: 'WA', slug: 'washington',
    tax: noTax,
    payroll: {
      // ESD: Paid Leave premium 1.13% in 2026 (employees pay 71.43%), 1.2% in 2027; capped at the Social Security wage base.
      2026: [{ label: 'WA Paid Leave (0.81%)', rate: 0.0113 * 0.7143, wageCap: 184500 }, { label: 'WA Cares (0.58%)', rate: 0.0058 }],
      2027: [{ label: 'WA Paid Leave (0.86%)', rate: 0.012 * 0.7143, wageCap: 192300 }, { label: 'WA Cares (0.58%)', rate: 0.0058 }],
    },
    facts: [
      'Washington has no state income tax on wages.',
      'Washington workers do pay two small payroll premiums: Paid Family & Medical Leave (about 0.81% of wages in 2026, as employees pay 71.43% of the 1.13% premium) and WA Cares long-term care (0.58% of all wages).',
      'Some workers have an approved exemption from WA Cares. If you do, your take-home pay will be 0.58% higher than shown.',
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

Object.assign(STATES, MORE_STATES, FINAL_STATES);

export const STATE_LIST = Object.values(STATES).sort((a, b) => a.name.localeCompare(b.name));
