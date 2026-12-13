// Third batch of states. Same shape as entries in states.js (see the header comment there).
// Helpers keep each entry short: `same` = one bracket table for every filing status,
// `prov` = reuse a year's figures for the next year, flagged provisional until the state publishes.

const same = (b) => ({ single: b, mfj: b, hoh: b });
const prov = (cfg, note) => ({ ...cfg, provisional: true, source: note });
const flat = (rate) => same([[Infinity, rate]]);

export const MORE_STATES = {
  alaska: {
    name: 'Alaska', abbr: 'AK', slug: 'alaska',
    tax: { type: 'none' },
    payroll: {
      // Alaska Department of Labor: 2026 employee UI rate 0.50% on wages up to $54,200.
      2026: [{ label: 'AK unemployment (0.5%)', rate: 0.005, wageCap: 54200 }],
    },
    facts: [
      'Alaska has no state income tax and no statewide sales tax.',
      'Alaska is one of the few states where employees pay unemployment insurance: 0.5% of wages up to $54,200 in 2026 (at most $271 a year).',
      'Many Alaska residents also receive the yearly Permanent Fund Dividend, which is not part of your paycheck and is not included here.',
    ],
  },
  colorado: {
    name: 'Colorado', abbr: 'CO', slug: 'colorado',
    qbiFlowsThrough: true, // starts from federal taxable income, which already reflects the QBI deduction
    tax: {
      type: 'general',
      years: {
        2026: { brackets: flat(0.044), standardDeduction: 'federal', source: 'Colorado Department of Revenue: 4.4% flat rate on federal taxable income' },
        2027: prov({ brackets: flat(0.044), standardDeduction: 'federal' }, 'Colorado 4.4% statutory rate assumed for 2027'),
      },
    },
    payroll: {
      // FAMLI Division: 2026 premium 0.88% of wages; employers may deduct up to half from employees.
      2026: [{ label: 'CO FAMLI (0.44%)', rate: 0.0044 }],
    },
    facts: [
      'Colorado has a flat 4.4% income tax. It starts from your federal taxable income, so the federal standard deduction applies.',
      'Colorado workers usually pay half of the FAMLI paid family and medical leave premium: 0.44% of wages in 2026 (the total premium is 0.88%).',
      'In some years Colorado temporarily lowers the rate or sends TABOR refunds when state revenue runs above its limit. Those are settled when you file, not in your paycheck.',
    ],
  },
  idaho: {
    name: 'Idaho', abbr: 'ID', slug: 'idaho',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: { single: [[4811, 0], [Infinity, 0.053]], mfj: [[9622, 0], [Infinity, 0.053]], hoh: [[9622, 0], [Infinity, 0.053]] },
          standardDeduction: 'federal',
          source: 'Idaho State Tax Commission: 5.3% rate; zero-rate bracket uses the latest published widths',
        },
        2027: prov({ brackets: { single: [[4811, 0], [Infinity, 0.053]], mfj: [[9622, 0], [Infinity, 0.053]], hoh: [[9622, 0], [Infinity, 0.053]] }, standardDeduction: 'federal' }, 'Idaho 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Idaho has a single income tax rate of 5.3% on taxable income above a small zero-rate amount (about $4,800 for single filers).',
      'Idaho uses the federal standard deduction, so the first $16,100 of a single filer\'s wages in 2026 is not taxed.',
      'Idaho\'s $205-per-child tax credit expired after 2025, so families see slightly higher Idaho withholding in 2026.',
    ],
  },
  iowa: {
    name: 'Iowa', abbr: 'IA', slug: 'iowa',
    tax: {
      type: 'general',
      years: {
        2026: { brackets: flat(0.038), standardDeduction: 'federal', personalCredit: { single: 40, mfj: 80, hoh: 40 }, dependentCredit: 40, source: 'Iowa Department of Revenue: flat 3.8% for 2026 (S.F. 2442)' },
        2027: prov({ brackets: flat(0.038), standardDeduction: 'federal', personalCredit: { single: 40, mfj: 80, hoh: 40 }, dependentCredit: 40 }, 'Iowa 3.8% flat rate assumed for 2027'),
      },
    },
    facts: [
      'Iowa has a flat 3.8% income tax for 2026, down from a top rate of 8.53% a few years ago.',
      'Iowa starts from federal taxable income, so the federal standard deduction applies, and gives a $40 credit for each person and dependent.',
      'Some Iowa school districts add a small school district surtax that is paid when you file. It is not included here.',
    ],
  },
  kansas: {
    name: 'Kansas', abbr: 'KS', slug: 'kansas',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: { single: [[23000, 0.052], [Infinity, 0.0558]], mfj: [[46000, 0.052], [Infinity, 0.0558]], hoh: [[23000, 0.052], [Infinity, 0.0558]] },
          standardDeduction: { single: 3605, mfj: 8240, hoh: 6180 },
          personalExemption: { single: 9160, mfj: 18320, hoh: 9160 }, dependentExemption: 2320,
          source: 'Kansas Department of Revenue: 5.2% / 5.58% brackets and exemptions under S.B. 1 (2024)',
        },
        2027: prov({
          brackets: { single: [[23000, 0.052], [Infinity, 0.0558]], mfj: [[46000, 0.052], [Infinity, 0.0558]], hoh: [[23000, 0.052], [Infinity, 0.0558]] },
          standardDeduction: { single: 3605, mfj: 8240, hoh: 6180 },
          personalExemption: { single: 9160, mfj: 18320, hoh: 9160 }, dependentExemption: 2320,
        }, 'Kansas 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Kansas has two income tax brackets: 5.2% on the first $23,000 of taxable income ($46,000 for married couples) and 5.58% above that.',
      'Kansas gives a $9,160 personal exemption ($18,320 for married couples) plus $2,320 for each dependent, on top of its standard deduction.',
      'Kansas has no city or county income taxes on wages.',
    ],
  },
  kentucky: {
    name: 'Kentucky', abbr: 'KY', slug: 'kentucky',
    tax: {
      type: 'general',
      years: {
        2026: { brackets: flat(0.035), standardDeduction: same(3360), source: 'Kentucky Department of Revenue, 2026 withholding formula: 3.5%, $3,360 standard deduction' },
        2027: prov({ brackets: flat(0.035), standardDeduction: same(3360) }, 'Kentucky 2026 figures reused until 2027 figures are published'),
      },
    },
    localTax: { default: 0 },
    localHelp: 'Many Kentucky cities and counties charge an occupational license tax on wages, such as about 2.2% in Louisville and 2.25% in Lexington. Enter your rate.',
    facts: [
      'Kentucky has a flat income tax of 3.5% in 2026, after several rounds of cuts.',
      'Kentucky gives a small standard deduction of $3,360 per return in 2026.',
      'Many Kentucky cities and counties also charge an occupational license tax on wages (for example about 2.2% in Louisville). Use the local tax box to include yours.',
    ],
  },
  louisiana: {
    name: 'Louisiana', abbr: 'LA', slug: 'louisiana',
    tax: {
      type: 'general',
      years: {
        2026: { brackets: flat(0.03), standardDeduction: { single: 12875, mfj: 25750, hoh: 25750 }, source: 'Louisiana Department of Revenue: flat 3% (Act 11 of 2024), inflation-adjusted standard deduction' },
        2027: prov({ brackets: flat(0.03), standardDeduction: { single: 12875, mfj: 25750, hoh: 25750 } }, 'Louisiana 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Since 2025, Louisiana has a flat 3% income tax, replacing its old three-bracket system.',
      'Louisiana now gives a large standard deduction of $12,875 for single filers and $25,750 for married couples and heads of household in 2026.',
      'Louisiana has no city or parish income taxes on wages.',
    ],
  },
  mississippi: {
    name: 'Mississippi', abbr: 'MS', slug: 'mississippi',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: same([[10000, 0], [Infinity, 0.04]]),
          standardDeduction: { single: 2300, mfj: 4600, hoh: 3400 },
          personalExemption: { single: 6000, mfj: 12000, hoh: 9500 }, dependentExemption: 1500,
          source: 'Mississippi Department of Revenue: 0% on the first $10,000, 4.0% above (H.B. 1, 2025)',
        },
        2027: prov({
          brackets: same([[10000, 0], [Infinity, 0.04]]),
          standardDeduction: { single: 2300, mfj: 4600, hoh: 3400 },
          personalExemption: { single: 6000, mfj: 12000, hoh: 9500 }, dependentExemption: 1500,
        }, 'Mississippi 2026 figures reused until 2027 figures are confirmed'),
      },
    },
    facts: [
      'Mississippi does not tax the first $10,000 of taxable income and charges 4.0% above that in 2026. The rate is scheduled to keep falling in later years.',
      'Mississippi gives a $6,000 personal exemption ($12,000 married, $9,500 head of household) and $1,500 per dependent, plus a standard deduction.',
      'Mississippi has no city or county income taxes.',
    ],
  },
  missouri: {
    name: 'Missouri', abbr: 'MO', slug: 'missouri',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: same([[1348, 0], [2696, 0.02], [4044, 0.025], [5392, 0.03], [6740, 0.035], [8088, 0.04], [9436, 0.045], [Infinity, 0.047]]),
          standardDeduction: 'federal',
          source: 'Missouri Department of Revenue, 2026 withholding formula (Form 4282)',
        },
        2027: prov({
          brackets: same([[1348, 0], [2696, 0.02], [4044, 0.025], [5392, 0.03], [6740, 0.035], [8088, 0.04], [9436, 0.045], [Infinity, 0.047]]),
          standardDeduction: 'federal',
        }, 'Missouri 2026 brackets reused for 2027'),
      },
    },
    localTax: { default: 0 },
    localHelp: 'Kansas City and St. Louis charge a 1% earnings tax on residents and on people who work there. Leave 0 elsewhere in Missouri.',
    facts: [
      'Missouri\'s top income tax rate is 4.7%, reached at just $9,436 of taxable income, so most workers pay 4.7% on most of their income.',
      'Missouri uses the same standard deduction as the IRS ($16,100 single, $32,200 married filing jointly in 2026).',
      'Kansas City and St. Louis charge an extra 1% earnings tax. Use the local tax box if you live or work there.',
    ],
  },
  montana: {
    name: 'Montana', abbr: 'MT', slug: 'montana',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: { single: [[47500, 0.047], [Infinity, 0.0565]], mfj: [[95000, 0.047], [Infinity, 0.0565]], hoh: [[71250, 0.047], [Infinity, 0.0565]] },
          standardDeduction: 'federal',
          source: 'Montana Department of Revenue: 4.7% / 5.65% brackets for 2026 (H.B. 337, 2025)',
        },
        2027: prov({
          brackets: { single: [[47500, 0.047], [Infinity, 0.0565]], mfj: [[95000, 0.047], [Infinity, 0.0565]], hoh: [[71250, 0.047], [Infinity, 0.0565]] },
          standardDeduction: 'federal',
        }, 'Montana 2026 brackets reused for 2027'),
      },
    },
    facts: [
      'Montana has two income tax brackets in 2026: 4.7% on taxable income up to $47,500 ($95,000 for married couples) and 5.65% above.',
      'Montana starts from federal taxable income, so the federal standard deduction applies.',
      'Montana has no sales tax and no local income taxes.',
    ],
  },
  nebraska: {
    name: 'Nebraska', abbr: 'NE', slug: 'nebraska',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: {
            single: [[4130, 0.0246], [24760, 0.0351], [Infinity, 0.0455]],
            mfj: [[8250, 0.0246], [49530, 0.0351], [Infinity, 0.0455]],
            hoh: [[7700, 0.0246], [39620, 0.0351], [Infinity, 0.0455]],
          },
          standardDeduction: { single: 8850, mfj: 17700, hoh: 13000 },
          personalCredit: { single: 176, mfj: 352, hoh: 176 }, dependentCredit: 176,
          source: 'Nebraska Department of Revenue, 2026 tax calculation schedule; standard deduction and exemption credit per Tax Foundation (head of household deduction estimated)',
        },
        2027: prov({
          brackets: {
            single: [[4130, 0.0246], [24760, 0.0351], [Infinity, 0.0455]],
            mfj: [[8250, 0.0246], [49530, 0.0351], [Infinity, 0.0455]],
            hoh: [[7700, 0.0246], [39620, 0.0351], [Infinity, 0.0455]],
          },
          standardDeduction: { single: 8850, mfj: 17700, hoh: 13000 },
          personalCredit: { single: 176, mfj: 352, hoh: 176 }, dependentCredit: 176,
        }, 'Nebraska 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Nebraska has three income tax brackets in 2026: 2.46%, 3.51% and 4.55%. The top rate starts at $24,760 of taxable income for single filers.',
      'Nebraska gives a $176 personal exemption credit for each person and dependent, which comes straight off your tax.',
      'Nebraska has no city or county income taxes on wages.',
    ],
  },
  'new-mexico': {
    name: 'New Mexico', abbr: 'NM', slug: 'new-mexico',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: {
            single: [[5500, 0.015], [16500, 0.032], [33500, 0.043], [66500, 0.047], [210000, 0.049], [Infinity, 0.059]],
            mfj: [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]],
            hoh: [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]],
          },
          standardDeduction: 'federal', dependentExemption: 4000, dependentExemptionSkipFirst: true,
          source: 'New Mexico Taxation and Revenue: brackets under H.B. 252 (2024), federal standard deduction',
        },
        2027: prov({
          brackets: {
            single: [[5500, 0.015], [16500, 0.032], [33500, 0.043], [66500, 0.047], [210000, 0.049], [Infinity, 0.059]],
            mfj: [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]],
            hoh: [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]],
          },
          standardDeduction: 'federal', dependentExemption: 4000, dependentExemptionSkipFirst: true,
        }, 'New Mexico 2026 brackets reused for 2027'),
      },
    },
    facts: [
      'New Mexico has six income tax brackets from 1.5% to 5.9%. The new lowest rate of 1.5% took effect in 2025.',
      'New Mexico uses the federal standard deduction and gives a $4,000 deduction for every dependent after the first.',
      'New Mexico has no city or county income taxes.',
    ],
  },
  'north-dakota': {
    name: 'North Dakota', abbr: 'ND', slug: 'north-dakota',
    qbiFlowsThrough: true, // starts from federal taxable income, which already reflects the QBI deduction
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: {
            single: [[48475, 0], [244825, 0.0195], [Infinity, 0.025]],
            mfj: [[80975, 0], [298075, 0.0195], [Infinity, 0.025]],
            hoh: [[64950, 0], [271450, 0.0195], [Infinity, 0.025]],
          },
          standardDeduction: 'federal',
          source: 'North Dakota Office of State Tax Commissioner: 0% / 1.95% / 2.5% brackets (latest published widths)',
        },
        2027: prov({
          brackets: {
            single: [[48475, 0], [244825, 0.0195], [Infinity, 0.025]],
            mfj: [[80975, 0], [298075, 0.0195], [Infinity, 0.025]],
            hoh: [[64950, 0], [271450, 0.0195], [Infinity, 0.025]],
          },
          standardDeduction: 'federal',
        }, 'North Dakota brackets reused for 2027'),
      },
    },
    facts: [
      'North Dakota has the lowest income tax of any state that has one: 0% on the first $48,475 of taxable income for single filers, then 1.95%, and 2.5% at high incomes.',
      'North Dakota starts from federal taxable income, so most workers earning up to about $64,000 a year owe no North Dakota income tax.',
      'North Dakota has no city or county income taxes.',
    ],
  },
  oklahoma: {
    name: 'Oklahoma', abbr: 'OK', slug: 'oklahoma',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: {
            single: [[3750, 0], [4900, 0.025], [7200, 0.035], [Infinity, 0.045]],
            mfj: [[7500, 0], [9800, 0.025], [14400, 0.035], [Infinity, 0.045]],
            hoh: [[7500, 0], [9800, 0.025], [14400, 0.035], [Infinity, 0.045]],
          },
          standardDeduction: { single: 6350, mfj: 12700, hoh: 9350 },
          personalExemption: 1000, dependentExemption: 1000,
          source: 'Oklahoma H.B. 2764 (2025): three brackets with a 4.5% top rate starting with tax year 2026',
        },
        2027: prov({
          brackets: {
            single: [[3750, 0], [4900, 0.025], [7200, 0.035], [Infinity, 0.045]],
            mfj: [[7500, 0], [9800, 0.025], [14400, 0.035], [Infinity, 0.045]],
            hoh: [[7500, 0], [9800, 0.025], [14400, 0.035], [Infinity, 0.045]],
          },
          standardDeduction: { single: 6350, mfj: 12700, hoh: 9350 },
          personalExemption: 1000, dependentExemption: 1000,
        }, 'Oklahoma 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Starting in 2026, Oklahoma cut its top income tax rate from 4.75% to 4.5% and reduced its six brackets to three (2.5%, 3.5% and 4.5%).',
      'Oklahoma gives a standard deduction of $6,350 for single filers and $12,700 for married couples, plus a $1,000 exemption for each person and dependent.',
      'Oklahoma has no city or county income taxes.',
    ],
  },
  utah: {
    name: 'Utah', abbr: 'UT', slug: 'utah',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: flat(0.0445),
          utahCredit: { rate: 0.06, dependentExemption: 2111, phaseRate: 0.013, threshold: { single: 18213, mfj: 36426, hoh: 27320 } },
          source: 'Utah S.B. 60 (2026): 4.45% retroactive to January 1, 2026; taxpayer credit uses the latest published thresholds',
        },
        2027: prov({
          brackets: flat(0.0445),
          utahCredit: { rate: 0.06, dependentExemption: 2111, phaseRate: 0.013, threshold: { single: 18213, mfj: 36426, hoh: 27320 } },
        }, 'Utah 2026 figures reused for 2027'),
      },
    },
    facts: [
      'Utah has a flat income tax of 4.45% for 2026, lowered from 4.5% by a 2026 law that applies back to January 1.',
      'Instead of a standard deduction, Utah gives a taxpayer credit worth 6% of your federal standard deduction (plus an amount per dependent). The credit shrinks by 1.3 cents for every dollar of income above about $18,000 ($36,000 for married couples).',
      'Utah has no city or county income taxes.',
    ],
  },
  'west-virginia': {
    name: 'West Virginia', abbr: 'WV', slug: 'west-virginia',
    tax: {
      type: 'general',
      years: {
        2026: {
          brackets: same([[10000, 0.0211], [25000, 0.0281], [40000, 0.0316], [60000, 0.0422], [Infinity, 0.0458]]),
          personalExemption: 2000, dependentExemption: 2000,
          source: 'W. Va. Code 11-21-4j as amended by S.B. 392 (2026), retroactive to January 1, 2026',
        },
        2027: prov({
          brackets: same([[10000, 0.0211], [25000, 0.0281], [40000, 0.0316], [60000, 0.0422], [Infinity, 0.0458]]),
          personalExemption: 2000, dependentExemption: 2000,
        }, 'West Virginia 2026 rates reused for 2027'),
      },
    },
    localTax: { default: 0 },
    localHelp: 'Some West Virginia cities charge a flat weekly city service fee (for example Charleston and Huntington), which is not a percentage of pay. Leave 0 for most workers.',
    facts: [
      'West Virginia cut its income tax rates again in 2026. The five brackets now run from 2.11% to 4.58%, with the top rate starting at $60,000 of taxable income.',
      'West Virginia gives a $2,000 exemption for each person and dependent on your return and has no standard deduction.',
      'Some West Virginia cities charge a small weekly city service fee to people who work there, which is not included here.',
    ],
  },
};
