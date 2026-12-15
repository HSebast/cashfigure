// Social Security and RMD figures.
// SOCIAL_SECURITY: SSA Office of the Chief Actuary, 2027 PIA formula bend points ($1,340 and $8,077) and the
//   2027 COLA fact sheet (taxable maximum $192,300; 3.6% COLA; maximum benefit at full retirement age $4,188;
//   average retired worker $2,170 a month in January 2027). Full retirement age is 67 for people born in 1960 or later.
// RMD_TABLE: IRS Uniform Lifetime Table (Publication 590-B, in effect since 2022), distribution period by age.
export const SOCIAL_SECURITY = {
  year: 2027, bendPoints: [1340, 8077], taxMax: 192300, fra: 67, cola: 3.6, maxAtFra: 4188, average: 2170,
};

export const RMD_TABLE = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5,
  83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1,
  94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6,
  106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9, 116: 2.8,
  117: 2.7, 118: 2.5, 119: 2.3, 120: 2.0,
};
