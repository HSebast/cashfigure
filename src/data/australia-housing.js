// Australia: transfer (stamp) duty on a home purchase by state and territory, and mortgage defaults.
// Each band is [up to value, base amount, rate per $1, applied above this value].
// per100: duty is charged per $100 "or part", so the amount above the band start is rounded up to the next $100.

export const AU_MORTGAGE = {
  rate: 6.5,
  rateSource: 'an assumed variable rate with the Reserve Bank cash rate at 4.85% (December 2026)',
  lmiFrom: 0.20, // lenders charge lenders mortgage insurance (LMI) below a 20% deposit
};

const INF = Infinity;

export const STAMP_DUTY = {
  'new-south-wales': {
    name: 'Transfer duty', office: 'Revenue NSW', per100: true, min: 20,
    // Thresholds indexed 1 July 2026 (contracts 1 July 2026 to 30 June 2027).
    bands: [[18000, 0, 0.0125, 0], [38000, 225, 0.015, 18000], [103000, 525, 0.0175, 38000], [387000, 1662, 0.035, 103000], [1290000, 11602, 0.045, 387000], [3870000, 52237, 0.055, 1290000], [INF, 194137, 0.07, 3870000]],
    firstHome: { type: 'nsw', exemptUpTo: 800000, concessionTo: 1000000 },
    note: 'NSW charges transfer duty on a sliding scale, with thresholds indexed every 1 July. Homes over $3.87 million pay premium property duty of 7% on the excess. First home buyers pay no duty up to $800,000 and reduced duty up to $1 million (First Home Buyers Assistance Scheme).',
  },
  victoria: {
    name: 'Land transfer duty', office: 'State Revenue Office Victoria', per100: false,
    bands: [[25000, 0, 0.014, 0], [130000, 350, 0.024, 25000], [960000, 2870, 0.06, 130000], [2000000, 0, 0.055, 0], [INF, 110000, 0.065, 2000000]],
    // Principal place of residence concession, homes up to $550,000.
    home: { upTo: 550000, bands: [[25000, 0, 0.014, 0], [130000, 350, 0.024, 25000], [440000, 2870, 0.05, 130000], [550000, 18370, 0.06, 440000]] },
    firstHome: { type: 'taper', exemptUpTo: 600000, concessionTo: 750000 },
    note: 'Victoria charges land transfer duty on the full price. If you will live in the home, a lower principal place of residence rate applies up to $550,000. First home buyers pay no duty up to $600,000 and reduced duty up to $750,000.',
  },
  queensland: {
    name: 'Transfer duty', office: 'Queensland Revenue Office', per100: true,
    bands: [[5000, 0, 0, 0], [75000, 0, 0.015, 5000], [540000, 1050, 0.035, 75000], [1000000, 17325, 0.045, 540000], [INF, 38025, 0.0575, 1000000]],
    // Home concession rate when you will live in the home.
    home: { upTo: INF, bands: [[350000, 0, 0.01, 0], [540000, 3500, 0.035, 350000], [1000000, 10150, 0.045, 540000], [INF, 30850, 0.0575, 1000000]] },
    firstHome: { type: 'qld' },
    note: 'Queensland gives a home concession rate if you will live in the property. First home buyers of an existing home get a further concession that removes the duty up to $700,000 and phases out at $800,000. Since 1 May 2025, first home buyers of a brand new home pay no duty at any price.',
  },
  'western-australia': {
    name: 'Transfer duty', office: 'RevenueWA', per100: true,
    bands: [[120000, 0, 0.019, 0], [150000, 2280, 0.0285, 120000], [360000, 3135, 0.038, 150000], [725000, 11115, 0.0475, 360000], [INF, 28453, 0.0515, 725000]],
    firstHome: { type: 'rate', exemptUpTo: 600000, concessionTo: 800000, rate: 0.1615 },
    note: 'Western Australia charges transfer duty on a sliding scale. From 7 May 2026 first home buyers pay no duty on homes up to $600,000 and a concessional rate up to $800,000, anywhere in the state.',
  },
  'south-australia': {
    name: 'Stamp duty', office: 'RevenueSA', per100: true,
    bands: [[12000, 0, 0.01, 0], [30000, 120, 0.02, 12000], [50000, 480, 0.03, 30000], [100000, 1080, 0.035, 50000], [200000, 2830, 0.04, 100000], [250000, 6830, 0.0425, 200000], [300000, 8955, 0.0475, 250000], [500000, 11330, 0.05, 300000], [INF, 21330, 0.055, 500000]],
    firstHome: null,
    note: 'South Australia charges stamp duty on a sliding scale. First home buyers pay no stamp duty on a new home or vacant land to build on, at any price, but there is no relief when buying an existing home.',
  },
  tasmania: {
    name: 'Transfer duty', office: 'State Revenue Office of Tasmania', per100: true, min: 50,
    bands: [[3000, 50, 0, 0], [25000, 50, 0.0175, 3000], [75000, 435, 0.0225, 25000], [200000, 1560, 0.035, 75000], [375000, 5935, 0.04, 200000], [725000, 12935, 0.0425, 375000], [INF, 27810, 0.045, 725000]],
    firstHome: null,
    note: 'Tasmania charges transfer duty on a sliding scale. The duty exemption for first home buyers of existing homes ended on 30 June 2026; instead the First Home Owner Grant for new homes is $20,000 for 12 months from 1 July 2026.',
  },
  'australian-capital-territory': {
    name: 'Conveyance duty', office: 'ACT Revenue Office', per100: true,
    // Non-owner-occupier (investor) rates; owner-occupiers use the home rates below.
    bands: [[200000, 0, 0.012, 0], [300000, 2400, 0.022, 200000], [500000, 4600, 0.034, 300000], [750000, 11400, 0.0432, 500000], [1000000, 22200, 0.059, 750000], [1455000, 36950, 0.064, 1000000], [INF, 0, 0.0454, 0]],
    home: { upTo: INF, bands: [[260000, 0, 0.0028, 0], [300000, 728, 0.022, 260000], [500000, 1608, 0.034, 300000], [750000, 8408, 0.0432, 500000], [1000000, 19208, 0.059, 750000], [1455000, 33958, 0.064, 1000000], [INF, 0, 0.0454, 0]] },
    firstHome: { type: 'exempt' },
    note: 'The ACT has lower conveyance duty rates for owner-occupiers. Under the Home Buyer Concession Scheme, buyers who have not owned property in the past five years pay no duty; from 1 July 2026 the income test and price cap were removed.',
  },
  'northern-territory': {
    name: 'Stamp duty', office: 'Territory Revenue Office', per100: false,
    formula: 'nt',
    firstHome: null,
    note: 'The Northern Territory uses a formula for homes up to $525,000 and a flat 4.95% of the price from $525,000 to $3 million. There is no stamp duty concession for first home buyers of an existing home, but eligible buyers of a new house-and-land package pay no duty and can get the $50,000 HomeGrown Territory Grant.',
  },
};

export const AU_DUTY_SOURCE = 'Revenue NSW, State Revenue Office Victoria, Queensland Revenue Office, RevenueWA, RevenueSA, State Revenue Office of Tasmania, ACT Revenue Office and Territory Revenue Office duty schedules in force in December 2026';
