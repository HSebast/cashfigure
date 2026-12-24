// Spanish-language salary pages by amount (built in src/content/sueldos.js). Kept free of imports so the country files can link to them.
// amounts: gross pay (yearly in Spain, monthly elsewhere). nets: monthly take-home pay, for the "net to gross" pages.
export const SUELDOS = {
  es: {
    net: '/es/sueldo-neto/', gross: '/es/sueldo-bruto/',
    amounts: [18000, 19000, 20000, 21000, 22000, 23000, 24000, 25000, 26000, 27000, 28000, 30000, 32000, 35000, 36000, 38000, 40000, 42000, 45000, 48000, 50000, 55000, 60000, 65000, 70000, 80000, 90000, 100000],
    nets: [1200, 1300, 1400, 1500, 1600, 1700, 1800, 2000, 2200, 2500, 3000, 3500, 4000],
  },
  mx: {
    net: '/mx/sueldo-neto/', gross: '/mx/sueldo-bruto/',
    amounts: [10000, 11000, 12000, 13000, 14000, 15000, 16000, 17000, 18000, 19000, 20000, 22000, 23000, 25000, 28000, 30000, 35000, 40000, 45000, 50000, 60000, 70000, 80000, 100000],
    nets: [10000, 12000, 14000, 15000, 16000, 18000, 20000, 25000, 30000, 35000, 40000, 50000],
  },
};
