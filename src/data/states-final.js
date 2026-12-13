// Fourth batch: the remaining states and Washington, D.C. Same shape as states.js entries.
// Several states here need small rules that don't fit plain numbers; those use the optional hook functions
// that stateIncomeTax() calls with ctx = { wages, status, people, deps, children, fedTax, fedStd, year, ... }:
//   standardDeductionFn, exemptionsFn, federalTaxDeductionFn, addTaxFn, creditsFn.

const same = (b) => ({ single: b, mfj: b, hoh: b });
const prov = (cfg, note) => ({ ...cfg, provisional: true, source: note });
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const steps = (amount, start, size) => Math.max(0, Math.ceil((amount - start) / size));

// ---------- Connecticut helpers (CT-1040 TCS tables A, C, D, E) ----------
const CT_EXEMPTION = { single: [15000, 30000], mfj: [24000, 48000], hoh: [19000, 38000] };
const CT_ADDBACK = { single: [56500, 5000, 25, 250], mfj: [100500, 10000, 50, 500], hoh: [78500, 8000, 40, 400] };
const CT_RECAPTURE = { single: [105000, 5000, 25, 250], mfj: [210000, 10000, 50, 500], hoh: [168000, 8000, 40, 400] };
// Table E (single): personal tax credit decimal by Connecticut AGI ("up to" amounts).
const CT_CREDIT_SINGLE = [
  [18800, 0.75], [19300, 0.70], [19800, 0.65], [20300, 0.60], [20800, 0.55], [21300, 0.50], [21800, 0.45], [22300, 0.40],
  [25000, 0.35], [25500, 0.30], [26000, 0.25], [26500, 0.20], [31300, 0.15], [31800, 0.14], [32300, 0.13], [32800, 0.12],
  [33300, 0.11], [60000, 0.10], [60500, 0.09], [61000, 0.08], [61500, 0.07], [62000, 0.06], [62500, 0.05], [63000, 0.04],
  [63500, 0.03], [64000, 0.02], [64500, 0.01],
];
// Joint and head-of-household tables end at $100,500 and $78,500; scale the single table to those end points.
const CT_CREDIT_SCALE = { single: 1, mfj: 100500 / 64500, hoh: 78500 / 64500 };
function ctCreditDecimal(agi, status) {
  const scaled = agi / CT_CREDIT_SCALE[status];
  const row = CT_CREDIT_SINGLE.find(([max]) => scaled <= max);
  return row ? row[1] : 0;
}
const ctTieredAdd = ([start, size, per, max], agi) => Math.min(max, steps(agi, start, size) * per);
const ctConfig = {
  brackets: {
    single: [[10000, 0.02], [50000, 0.045], [100000, 0.055], [200000, 0.06], [250000, 0.065], [500000, 0.069], [Infinity, 0.0699]],
    mfj: [[20000, 0.02], [100000, 0.045], [200000, 0.055], [400000, 0.06], [500000, 0.065], [1000000, 0.069], [Infinity, 0.0699]],
    hoh: [[16000, 0.02], [80000, 0.045], [160000, 0.055], [320000, 0.06], [400000, 0.065], [800000, 0.069], [Infinity, 0.0699]],
  },
  exemptionsFn: ({ wages, status }) => {
    const [max, start] = CT_EXEMPTION[status];
    return Math.max(0, max - steps(wages, start, 1000) * 1000);
  },
  addTaxFn: ({ wages, status }) => ctTieredAdd(CT_ADDBACK[status], wages) + ctTieredAdd(CT_RECAPTURE[status], wages),
  creditsFn: ({ wages, status, tax }) => tax * ctCreditDecimal(wages, status),
};

// ---------- Wisconsin sliding standard deduction ----------
const wiSingle = (agi) => (agi <= 20120 ? 13960 : Math.max(0, 13960 - 0.12 * (agi - 20120)));
const wiConfig = {
  brackets: {
    single: [[15110, 0.035], [51950, 0.044], [332720, 0.053], [Infinity, 0.0765]],
    mfj: [[20150, 0.035], [69260, 0.044], [443630, 0.053], [Infinity, 0.0765]],
    hoh: [[15110, 0.035], [51950, 0.044], [332720, 0.053], [Infinity, 0.0765]],
  },
  standardDeductionFn: ({ wages, status }) => {
    if (status === 'mfj') return wages <= 29040 ? 25840 : Math.max(0, 25840 - 0.19778 * (wages - 29040));
    if (status === 'hoh') return Math.max(wiSingle(wages), wages <= 20120 ? 18030 : 18030 - 0.22515 * (wages - 20120));
    return wiSingle(wages);
  },
  personalExemption: 700, dependentExemption: 700,
};

// ---------- Alabama ----------
const AL_STD = { single: [3000, 25, 2500], mfj: [8500, 175, 5000], hoh: [5200, 135, 2500] };
const alConfig = {
  brackets: {
    single: [[500, 0.02], [3000, 0.04], [Infinity, 0.05]],
    mfj: [[1000, 0.02], [6000, 0.04], [Infinity, 0.05]],
    hoh: [[500, 0.02], [3000, 0.04], [Infinity, 0.05]],
  },
  standardDeductionFn: ({ wages, status }) => {
    const [max, per, min] = AL_STD[status];
    return Math.max(min, max - steps(wages, 26000, 500) * per);
  },
  exemptionsFn: ({ wages, status, deps }) => (status === 'single' ? 1500 : 3000) + deps * (wages <= 50000 ? 1000 : wages <= 100000 ? 500 : 300),
  federalTaxDeductionFn: ({ fedTax }) => fedTax,
};

// ---------- Oregon ----------
const OR_SUB = { single: [125000, 5000], mfj: [250000, 10000], hoh: [250000, 10000] };
const orConfig = {
  brackets: {
    single: [[4550, 0.0475], [11400, 0.0675], [125000, 0.0875], [Infinity, 0.099]],
    mfj: [[9100, 0.0475], [22800, 0.0675], [250000, 0.0875], [Infinity, 0.099]],
    hoh: [[9100, 0.0475], [22800, 0.0675], [250000, 0.0875], [Infinity, 0.099]],
  },
  standardDeduction: { single: 2910, mfj: 5820, hoh: 4685 },
  // Federal income tax subtraction: up to $8,750, cut 20% per step above the start of the phase-out.
  federalTaxDeductionFn: ({ fedTax, wages, status }) => {
    const [start, size] = OR_SUB[status];
    return Math.min(fedTax, 8750) * clamp01(1 - 0.2 * steps(wages, start, size));
  },
  creditsFn: ({ wages, status, people, deps }) => ((status === 'single' ? wages > 100000 : wages > 200000) ? 0 : 263 * (people + deps)),
};

// ---------- South Carolina (H.4216) ----------
const SC_DED = { single: [15000, 40000, 95000], mfj: [30000, 80000, 190000], hoh: [22500, 60000, 142500] };
const scConfig = {
  brackets: same([[30000, 0.0199], [Infinity, 0.0521]]),
  standardDeductionFn: ({ wages, status }) => {
    const [amount, start, end] = SC_DED[status];
    return amount * clamp01((end - wages) / (end - start));
  },
  dependentExemption: 4930,
};

export const FINAL_STATES = {
  alabama: {
    name: 'Alabama', abbr: 'AL', slug: 'alabama',
    tax: { type: 'general', years: {
      2026: { ...alConfig, source: 'Alabama Department of Revenue: 2% / 4% / 5% brackets, standard deduction chart, exemptions; federal income tax is deductible' },
      2027: prov(alConfig, 'Alabama figures are set in law and assumed unchanged for 2027'),
    } },
    localTax: { default: 0 },
    localHelp: 'Some Alabama cities and counties charge an occupational tax on wages, such as 1% in Birmingham. Leave 0 if yours does not.',
    facts: [
      'Alabama taxes income at 2%, 4% and 5%. The 5% rate starts at just $3,000 of taxable income ($6,000 for married couples), so most income is taxed at 5%.',
      'Alabama is one of the few states that lets you deduct the federal income tax you pay, which lowers your Alabama taxable income.',
      'Alabama\'s standard deduction shrinks as income rises (for single filers from $3,000 down to $2,500), and some cities, such as Birmingham, add a 1% occupational tax.',
    ],
  },
  arkansas: {
    name: 'Arkansas', abbr: 'AR', slug: 'arkansas',
    tax: { type: 'general', years: {
      2026: {
        brackets: same([[5599, 0], [11199, 0.02], [15999, 0.03], [26399, 0.034], [Infinity, 0.037]]),
        standardDeduction: { single: 2470, mfj: 4940, hoh: 2470 },
        personalCredit: { single: 29, mfj: 58, hoh: 29 }, dependentCredit: 29,
        source: 'Arkansas DFA 2026 withholding formula, with the 3.7% top rate from H.B. 1001 (2026)',
      },
      2027: prov({
        brackets: same([[5599, 0], [11199, 0.02], [15999, 0.03], [26399, 0.034], [Infinity, 0.037]]),
        standardDeduction: { single: 2470, mfj: 4940, hoh: 2470 },
        personalCredit: { single: 29, mfj: 58, hoh: 29 }, dependentCredit: 29,
      }, 'Arkansas 2026 figures reused for 2027'),
    } },
    facts: [
      'Arkansas lowered its top income tax rate from 3.9% to 3.7% in 2026, applied back to January 1.',
      'The first $5,600 or so of Arkansas taxable income is taxed at 0%. After a $2,470 standard deduction, rates step up from 2% to 3.7%.',
      'Arkansas gives a $29 tax credit for each person and dependent. Higher earners (above about $95,000) lose part of the benefit of the lower brackets, which this estimate does not include.',
    ],
  },
  connecticut: {
    name: 'Connecticut', abbr: 'CT', slug: 'connecticut',
    tax: { type: 'general', years: {
      2026: { ...ctConfig, source: 'Connecticut DRS: rates under Conn. Gen. Stat. 12-700; CT-1040 TCS tables A, C, D (first tier) and E' },
      2027: prov(ctConfig, 'Connecticut 2026 figures reused for 2027'),
    } },
    payroll: { 2026: [{ label: 'CT Paid Leave (0.5%)', rate: 0.005, wageCap: 184500 }], 2027: [{ label: 'CT Paid Leave (0.5%)', rate: 0.005, wageCap: 192300 }] },
    facts: [
      'Connecticut has seven income tax brackets from 2% to 6.99%. The two lowest rates were cut to 2% and 4.5% in 2024.',
      'Connecticut\'s personal exemption ($15,000 single, $24,000 married) disappears as income rises, and lower-income workers get a personal tax credit of up to 75% of their tax.',
      'Connecticut workers pay 0.5% of wages (up to the Social Security wage base) for the state Paid Leave program.',
    ],
  },
  delaware: {
    name: 'Delaware', abbr: 'DE', slug: 'delaware',
    tax: { type: 'general', years: {
      2026: {
        brackets: same([[2000, 0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]]),
        standardDeduction: { single: 3250, mfj: 6500, hoh: 3250 },
        personalCredit: { single: 110, mfj: 220, hoh: 110 }, dependentCredit: 110,
        source: 'Delaware Division of Revenue: rates from 2.2% to 6.6%, standard deduction, $110 personal credits',
      },
      2027: prov({
        brackets: same([[2000, 0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]]),
        standardDeduction: { single: 3250, mfj: 6500, hoh: 3250 },
        personalCredit: { single: 110, mfj: 220, hoh: 110 }, dependentCredit: 110,
      }, 'Delaware 2026 figures reused for 2027'),
    } },
    payroll: { 2026: [{ label: 'DE Paid Leave (0.4%)', rate: 0.004, wageCap: 184500 }], 2027: [{ label: 'DE Paid Leave (0.4%)', rate: 0.004, wageCap: 192300 }] },
    localTax: { default: 0 },
    localHelp: 'Wilmington charges a 1.25% earned income tax on residents and on people who work in the city. Leave 0 elsewhere in Delaware.',
    facts: [
      'Delaware taxes income from 2.2% to 6.6%. The first $2,000 of taxable income is tax-free, and the 6.6% rate starts at $60,000.',
      'Delaware has no sales tax. Employers may pass up to half of the state Paid Leave premium to workers (about 0.4% of wages), which is included here.',
      'Wilmington adds a 1.25% city wage tax. Use the local tax box if you live or work there.',
    ],
  },
  'washington-dc': {
    name: 'Washington, D.C.', abbr: 'DC', slug: 'washington-dc',
    tax: { type: 'general', years: {
      2026: {
        brackets: same([[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1000000, 0.0975], [Infinity, 0.1075]]),
        standardDeduction: 'federal',
        source: 'D.C. Office of Tax and Revenue: rates from 4% to 10.75%; standard deduction follows the federal amount',
      },
      2027: prov({
        brackets: same([[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1000000, 0.0975], [Infinity, 0.1075]]),
        standardDeduction: 'federal',
      }, 'D.C. 2026 rates reused for 2027'),
    } },
    facts: [
      'Washington, D.C. taxes income from 4% to 10.75%, with the same brackets for every filing status.',
      'D.C. uses the federal standard deduction ($16,100 single, $32,200 married filing jointly in 2026).',
      'D.C.\'s paid family leave program is paid entirely by employers, so nothing comes out of your check for it.',
    ],
  },
  hawaii: {
    name: 'Hawaii', abbr: 'HI', slug: 'hawaii',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[9600, 0.014], [14400, 0.032], [19200, 0.055], [24000, 0.064], [36000, 0.068], [48000, 0.072], [125000, 0.076], [175000, 0.079], [225000, 0.0825], [275000, 0.09], [325000, 0.10], [Infinity, 0.11]],
          mfj: [[19200, 0.014], [28800, 0.032], [38400, 0.055], [48000, 0.064], [72000, 0.068], [96000, 0.072], [250000, 0.076], [350000, 0.079], [450000, 0.0825], [550000, 0.09], [650000, 0.10], [Infinity, 0.11]],
          hoh: [[14400, 0.014], [21600, 0.032], [28800, 0.055], [36000, 0.064], [54000, 0.068], [72000, 0.072], [187500, 0.076], [262500, 0.079], [337500, 0.0825], [412500, 0.09], [487500, 0.10], [Infinity, 0.11]],
        },
        standardDeduction: { single: 8000, mfj: 16000, hoh: 12000 },
        personalExemption: 1144, dependentExemption: 1144,
        source: 'Hawaii Department of Taxation, Announcement 2024-03 (Act 46): 2025-2026 brackets and 2026 standard deduction',
      },
      2027: {
        brackets: {
          single: [[14400, 0.014], [19200, 0.032], [24000, 0.055], [36000, 0.064], [48000, 0.068], [125000, 0.072], [175000, 0.076], [225000, 0.079], [275000, 0.0825], [325000, 0.09], [400000, 0.10], [Infinity, 0.11]],
          mfj: [[28800, 0.014], [38400, 0.032], [48000, 0.055], [72000, 0.064], [96000, 0.068], [250000, 0.072], [350000, 0.076], [450000, 0.079], [550000, 0.0825], [650000, 0.09], [800000, 0.10], [Infinity, 0.11]],
          hoh: [[21600, 0.014], [28800, 0.032], [36000, 0.055], [54000, 0.064], [72000, 0.068], [187500, 0.072], [262500, 0.076], [337500, 0.079], [412500, 0.0825], [487500, 0.09], [600000, 0.10], [Infinity, 0.11]],
        },
        standardDeduction: { single: 8000, mfj: 16000, hoh: 12000 },
        personalExemption: 1144, dependentExemption: 1144,
        source: 'Hawaii Department of Taxation, Announcement 2024-03 (Act 46): 2027-2028 brackets',
      },
    } },
    payroll: {
      // Hawaii TDI: employee share up to 0.5% of wages, at most $7.50 a week ($390 a year).
      2026: [{ label: 'HI TDI (0.5%, max $7.50/week)', rate: 0.005, wageCap: 78000 }],
    },
    facts: [
      'Hawaii has 12 income tax brackets from 1.4% to 11%. A 2024 law (Act 46) is widening the brackets in steps, with the next step in 2027.',
      'Hawaii\'s standard deduction doubled in 2026 to $8,000 for single filers and $16,000 for married couples, plus a $1,144 exemption per person and dependent.',
      'Hawaii employers may deduct up to 0.5% of wages, at most $7.50 a week, for Temporary Disability Insurance.',
    ],
  },
  maine: {
    name: 'Maine', abbr: 'ME', slug: 'maine',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[27400, 0.058], [64850, 0.0675], [Infinity, 0.0715]],
          mfj: [[54850, 0.058], [129750, 0.0675], [Infinity, 0.0715]],
          hoh: [[41100, 0.058], [97300, 0.0675], [Infinity, 0.0715]],
        },
        surtax: { threshold: { single: 1000000, mfj: 1500000, hoh: 1500000 }, rate: 0.02 },
        standardDeduction: { single: 15700, mfj: 31400, hoh: 23550 },
        personalExemption: 5300, dependentCredit: 305,
        source: 'Maine Revenue Services, 2026 individual income tax rate schedules (rev. May 2026)',
      },
      2027: prov({
        brackets: {
          single: [[27400, 0.058], [64850, 0.0675], [Infinity, 0.0715]],
          mfj: [[54850, 0.058], [129750, 0.0675], [Infinity, 0.0715]],
          hoh: [[41100, 0.058], [97300, 0.0675], [Infinity, 0.0715]],
        },
        surtax: { threshold: { single: 1000000, mfj: 1500000, hoh: 1500000 }, rate: 0.02 },
        standardDeduction: { single: 15700, mfj: 31400, hoh: 23550 },
        personalExemption: 5300, dependentCredit: 305,
      }, 'Maine 2026 figures reused until 2027 schedules are published'),
    } },
    payroll: { 2026: [{ label: 'ME Paid Leave (0.5%)', rate: 0.005, wageCap: 184500 }], 2027: [{ label: 'ME Paid Leave (0.5%)', rate: 0.005, wageCap: 192300 }] },
    facts: [
      'Maine has three income tax brackets: 5.8%, 6.75% and 7.15%. Starting in 2026, a 2% surcharge applies to taxable income over $1 million ($1.5 million for couples).',
      'Maine\'s 2026 standard deduction is $15,700 for single filers and $31,400 for married couples, plus a $5,300 personal exemption each and a credit for each dependent.',
      'Maine workers usually pay half of the 1% Paid Family and Medical Leave premium, or 0.5% of wages.',
    ],
  },
  maryland: {
    name: 'Maryland', abbr: 'MD', slug: 'maryland',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[1000, 0.02], [2000, 0.03], [3000, 0.04], [100000, 0.0475], [125000, 0.05], [150000, 0.0525], [250000, 0.055], [500000, 0.0575], [1000000, 0.0625], [Infinity, 0.065]],
          mfj: [[1000, 0.02], [2000, 0.03], [3000, 0.04], [150000, 0.0475], [175000, 0.05], [225000, 0.0525], [300000, 0.055], [600000, 0.0575], [1200000, 0.0625], [Infinity, 0.065]],
          hoh: [[1000, 0.02], [2000, 0.03], [3000, 0.04], [150000, 0.0475], [175000, 0.05], [225000, 0.0525], [300000, 0.055], [600000, 0.0575], [1200000, 0.0625], [Infinity, 0.065]],
        },
        standardDeduction: { single: 3350, mfj: 6700, hoh: 6700 },
        exemptionsFn: ({ wages, status, people, deps }) => {
          const base = status === 'single' ? 100000 : 150000;
          const each = wages <= base ? 3200 : wages <= base + 25000 ? 1600 : wages <= base + 50000 ? 800 : 0;
          return each * (people + deps);
        },
        source: 'Comptroller of Maryland Tax Alert (2025 session): new 6.25% / 6.5% brackets and flat $3,350 / $6,700 standard deduction',
      },
    } },
    localTax: { default: 3.2, onTaxable: true, help: 'Every Maryland county and Baltimore City adds a local income tax from 2.25% to 3.3%. Most large counties (Montgomery, Prince George\'s, Baltimore City) charge 3.2%. Change it to your county\'s rate.' },
    facts: [
      'Maryland\'s state income tax tops out at 5.75% for most workers, with new 6.25% and 6.5% brackets for income above $500,000 ($600,000 for couples).',
      'Every Maryland county also charges a local income tax of 2.25% to 3.3%, so most Marylanders pay about 7.5% to 8% in total. This calculator starts with 3.2%, the rate in the largest counties.',
      'Maryland\'s paid family leave deductions are scheduled to start in 2027 and are not included yet.',
    ],
  },
  massachusetts: {
    name: 'Massachusetts', abbr: 'MA', slug: 'massachusetts',
    tax: { type: 'general', years: {
      2026: {
        rate: 0.05, surtax: { threshold: 1107750, rate: 0.04 },
        personalExemption: { single: 4400, mfj: 8800, hoh: 6800 }, dependentExemption: 1000,
        // Massachusetts lets you deduct up to $2,000 of Social Security and Medicare withheld from your pay.
        federalTaxDeductionFn: ({ wages }) => Math.min(2000, wages * 0.0765),
        source: 'Massachusetts DOR: 5% rate; 4% surtax over $1,107,750 for 2026',
      },
      2027: prov({
        rate: 0.05, surtax: { threshold: 1107750, rate: 0.04 },
        personalExemption: { single: 4400, mfj: 8800, hoh: 6800 }, dependentExemption: 1000,
        federalTaxDeductionFn: ({ wages }) => Math.min(2000, wages * 0.0765),
      }, 'Massachusetts 2026 figures reused for 2027'),
    } },
    payroll: { 2026: [{ label: 'MA PFML (0.46%)', rate: 0.0046, wageCap: 184500 }] },
    facts: [
      'Massachusetts has a flat 5% income tax, plus a 4% surtax on income over $1,107,750 in 2026 (the "millionaires tax").',
      'Massachusetts gives a $4,400 personal exemption ($8,800 for married couples) and $1,000 per dependent, and lets you deduct up to $2,000 of the Social Security and Medicare taxes you pay.',
      'Workers pay about 0.46% of wages toward the state Paid Family and Medical Leave program.',
    ],
  },
  minnesota: {
    name: 'Minnesota', abbr: 'MN', slug: 'minnesota',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[33310, 0.0535], [109430, 0.068], [203150, 0.0785], [Infinity, 0.0985]],
          mfj: [[48700, 0.0535], [193480, 0.068], [337930, 0.0785], [Infinity, 0.0985]],
          hoh: [[41010, 0.0535], [164800, 0.068], [270060, 0.0785], [Infinity, 0.0985]],
        },
        standardDeduction: { single: 15300, mfj: 30600, hoh: 23000 },
        dependentExemption: 5300,
        source: 'Minnesota Department of Revenue, tax year 2026 brackets, standard deduction and dependent exemption (Dec. 2025)',
      },
      2027: prov({
        brackets: {
          single: [[33310, 0.0535], [109430, 0.068], [203150, 0.0785], [Infinity, 0.0985]],
          mfj: [[48700, 0.0535], [193480, 0.068], [337930, 0.0785], [Infinity, 0.0985]],
          hoh: [[41010, 0.0535], [164800, 0.068], [270060, 0.0785], [Infinity, 0.0985]],
        },
        standardDeduction: { single: 15300, mfj: 30600, hoh: 23000 },
        dependentExemption: 5300,
      }, 'Minnesota 2026 figures reused until 2027 amounts are published'),
    } },
    payroll: { 2026: [{ label: 'MN Paid Leave (0.44%)', rate: 0.0044, wageCap: 185000 }] },
    facts: [
      'Minnesota has four income tax brackets: 5.35%, 6.8%, 7.85% and 9.85%.',
      'Minnesota\'s 2026 standard deduction is $15,300 for single filers and $30,600 for married couples, plus $5,300 for each dependent.',
      'Minnesota Paid Leave started in 2026. Employers may deduct up to half of the 0.88% premium, or 0.44% of wages.',
    ],
  },
  'new-jersey': {
    name: 'New Jersey', abbr: 'NJ', slug: 'new-jersey',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[20000, 0.014], [35000, 0.0175], [40000, 0.035], [75000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
          mfj: [[20000, 0.014], [50000, 0.0175], [70000, 0.0245], [80000, 0.035], [150000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
          hoh: [[20000, 0.014], [50000, 0.0175], [70000, 0.0245], [80000, 0.035], [150000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
        },
        personalExemption: 1000, dependentExemption: 1500,
        source: 'New Jersey Division of Taxation: gross income tax rate schedules and exemptions',
      },
      2027: prov({
        brackets: {
          single: [[20000, 0.014], [35000, 0.0175], [40000, 0.035], [75000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
          mfj: [[20000, 0.014], [50000, 0.0175], [70000, 0.0245], [80000, 0.035], [150000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
          hoh: [[20000, 0.014], [50000, 0.0175], [70000, 0.0245], [80000, 0.035], [150000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]],
        },
        personalExemption: 1000, dependentExemption: 1500,
      }, 'New Jersey 2026 figures reused for 2027'),
    } },
    payroll: {
      2026: [
        { label: 'NJ unemployment (0.425%)', rate: 0.00425, wageCap: 44800 },
        { label: 'NJ disability (0.19%)', rate: 0.0019, wageCap: 171100 },
        { label: 'NJ family leave (0.23%)', rate: 0.0023, wageCap: 171100 },
      ],
    },
    facts: [
      'New Jersey taxes income from 1.4% to 10.75%. Most middle-income workers pay 5.525% or 6.37% on their top dollars.',
      'New Jersey has no standard deduction, only a $1,000 exemption per person and $1,500 per dependent.',
      'New Jersey workers also pay three small payroll deductions: unemployment (0.425% up to $44,800), disability (0.19%) and family leave insurance (0.23%), the last two up to $171,100 of wages.',
    ],
  },
  'new-york': {
    name: 'New York', abbr: 'NY', slug: 'new-york',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [215400, 0.059], [1077550, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
          mfj: [[17150, 0.039], [23600, 0.044], [27900, 0.0515], [161550, 0.054], [323200, 0.059], [2155350, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
          hoh: [[12800, 0.039], [17650, 0.044], [20900, 0.0515], [107650, 0.054], [269300, 0.059], [1616450, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
        },
        standardDeduction: { single: 8000, mfj: 16050, hoh: 11200 },
        dependentExemption: 1000,
        source: 'New York State Department of Taxation and Finance, 2026 rate schedules (IT-2105-I, NYS-50-T-NYS)',
      },
      2027: prov({
        brackets: {
          single: [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [215400, 0.059], [1077550, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
          mfj: [[17150, 0.039], [23600, 0.044], [27900, 0.0515], [161550, 0.054], [323200, 0.059], [2155350, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
          hoh: [[12800, 0.039], [17650, 0.044], [20900, 0.0515], [107650, 0.054], [269300, 0.059], [1616450, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]],
        },
        standardDeduction: { single: 8000, mfj: 16050, hoh: 11200 },
        dependentExemption: 1000,
      }, 'New York 2026 schedules reused until 2027 schedules are published'),
    } },
    payroll: {
      2026: [
        { label: 'NY disability (max $0.60/week)', rate: 0.005, wageCap: 6240 },
        { label: 'NY Paid Family Leave (0.432%)', rate: 0.00432, wageCap: 95347.22 },
      ],
    },
    localTax: { default: 0, onTaxable: true, help: 'New York City residents pay 3.078% to 3.876% city income tax (enter about 3.8% for most full-time workers). Yonkers residents pay a surcharge of 16.75% of their state tax. Leave 0 elsewhere.' },
    facts: [
      'New York cut its middle-class tax rates for 2026: the lowest five rates are now 3.9%, 4.4%, 5.15%, 5.4% and 5.9%, up to a top rate of 10.9%.',
      'New York City residents pay an extra city income tax of 3.078% to 3.876%. Use the local tax box if you live in NYC.',
      'New York workers also pay for state disability insurance (at most $0.60 a week) and Paid Family Leave (0.432% of wages, at most $411.91 in 2026).',
    ],
  },
  oregon: {
    name: 'Oregon', abbr: 'OR', slug: 'oregon',
    tax: { type: 'general', years: {
      2026: { ...orConfig, source: 'Oregon Department of Revenue: ORS 316.037 brackets, standard deduction, $263 exemption credit, federal tax subtraction (ORS 316.680)' },
      2027: prov(orConfig, 'Oregon 2026 figures reused for 2027'),
    } },
    payroll: {
      2026: [
        { label: 'OR transit tax (0.1%)', rate: 0.001 },
        { label: 'Paid Leave Oregon (0.6%)', rate: 0.006, wageCap: 184500 },
      ],
    },
    facts: [
      'Oregon has some of the highest income tax rates in the country: 4.75%, 6.75%, 8.75% and 9.9%. The 8.75% rate starts at just $11,400 of taxable income for single filers.',
      'Oregon lets you subtract part of the federal income tax you pay (up to $8,750) and gives a $263 credit for each person and dependent at most income levels.',
      'Oregon workers also pay a 0.1% statewide transit tax and 0.6% for Paid Leave Oregon. Oregon has no sales tax.',
    ],
  },
  'rhode-island': {
    name: 'Rhode Island', abbr: 'RI', slug: 'rhode-island',
    tax: { type: 'general', years: {
      2026: {
        brackets: same([[82050, 0.0375], [186450, 0.0475], [Infinity, 0.0599]]),
        standardDeduction: { single: 11200, mfj: 22400, hoh: 16800 },
        personalExemption: 5250, dependentExemption: 5250,
        source: 'Rhode Island Division of Taxation, ADV 2025-22 (tax year 2026 inflation adjustments)',
      },
      2027: prov({
        brackets: same([[82050, 0.0375], [186450, 0.0475], [Infinity, 0.0599]]),
        standardDeduction: { single: 11200, mfj: 22400, hoh: 16800 },
        personalExemption: 5250, dependentExemption: 5250,
      }, 'Rhode Island 2026 figures reused for 2027'),
    } },
    payroll: { 2026: [{ label: 'RI TDI (1.1%)', rate: 0.011, wageCap: 100000 }] },
    facts: [
      'Rhode Island has three income tax brackets: 3.75%, 4.75% and 5.99%. The same brackets apply to every filing status.',
      'Rhode Island gives a 2026 standard deduction of $11,200 for single filers and $22,400 for married couples, plus $5,250 per person and dependent. These phase out above about $261,000 of income.',
      'Rhode Island workers pay 1.1% of wages for Temporary Disability Insurance, which also funds paid family leave.',
    ],
  },
  'south-carolina': {
    name: 'South Carolina', abbr: 'SC', slug: 'south-carolina',
    tax: { type: 'general', years: {
      2026: { ...scConfig, source: 'South Carolina H.4216 (2026): 1.99% / 5.21% and the SC individual adjustment deduction, per SC DOR and the signed fiscal impact statement' },
      2027: prov(scConfig, 'South Carolina 2026 figures reused for 2027 (the top rate may fall further if revenue targets are met)'),
    } },
    facts: [
      'Starting in 2026, South Carolina has just two rates: 1.99% on the first $30,000 of taxable income and 5.21% above that (down from a 6% top rate).',
      'South Carolina replaced the federal standard deduction with its own deduction: $15,000 for single filers, $22,500 for heads of household and $30,000 for married couples. It shrinks as income rises and is gone above $95,000 (single) or $190,000 (married).',
      'South Carolina has no city or county income taxes.',
    ],
  },
  vermont: {
    name: 'Vermont', abbr: 'VT', slug: 'vermont',
    tax: { type: 'general', years: {
      2026: {
        brackets: {
          single: [[49400, 0.0335], [119700, 0.066], [249700, 0.076], [Infinity, 0.0875]],
          mfj: [[82500, 0.0335], [199450, 0.066], [304000, 0.076], [Infinity, 0.0875]],
          hoh: [[66200, 0.0335], [170900, 0.066], [277000, 0.076], [Infinity, 0.0875]],
        },
        standardDeduction: { single: 7850, mfj: 15700, hoh: 11800 },
        personalExemption: 5400, dependentExemption: 5400,
        // Filers with income over $150,000 pay at least 3% of income.
        addTaxFn: ({ wages, tax }) => (wages > 150000 ? Math.max(0, 0.03 * wages - tax) : 0),
        source: 'Vermont Department of Taxes: 2026 standard deduction and $5,400 exemption; brackets use the latest published widths',
      },
    } },
    payroll: { 2026: [{ label: 'VT child care contribution (0.11%)', rate: 0.0011 }] },
    facts: [
      'Vermont taxes income at 3.35%, 6.6%, 7.6% and 8.75%. People earning over $150,000 pay at least 3% of their income.',
      'Vermont\'s 2026 standard deduction is $7,850 for single filers and $15,700 for married couples, plus a $5,400 exemption for each person and dependent.',
      'Employers may deduct up to 0.11% of wages for Vermont\'s child care contribution, which is included here.',
    ],
  },
  wisconsin: {
    name: 'Wisconsin', abbr: 'WI', slug: 'wisconsin',
    tax: { type: 'general', years: {
      2026: { ...wiConfig, source: 'Wisconsin DOR: 2026 rate schedules (2025 Act 15) and sliding standard deduction (Form 1 instructions)' },
      2027: prov(wiConfig, 'Wisconsin 2026 figures reused for 2027'),
    } },
    facts: [
      'Wisconsin has four income tax brackets: 3.5%, 4.4%, 5.3% and 7.65%. A 2025 law widened the 4.4% bracket.',
      'Wisconsin\'s standard deduction is large for low earners ($13,960 single, $25,840 married) but shrinks as income rises and disappears above about $136,000 (single).',
      'Wisconsin gives a $700 exemption for each person and dependent and has no city income taxes.',
    ],
  },
};
