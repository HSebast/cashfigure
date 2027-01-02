# CashFigure

Fast, free, SEO-first paycheck calculators for the US market — **cashfigure.com**.

Static site, zero dependencies. A small generator (`build.mjs`) turns data files into pages, so adding a state is adding one entry in `src/data/states.js`.

## Commands

```bash
npm run build   # writes the site to dist/
npm test        # checks the tax math against hand-worked IRS examples
```

## Cloudflare deploy (Workers static assets)

Workers & Pages → Create application → From Git repository → Connect GitHub → `cashfigure`.

| Setting | Value |
|---|---|
| Project name | `cashfigure` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Production branch | `main` |

`wrangler.jsonc` serves `dist/` as static assets (no Worker script). `_headers` and `_redirects` in `dist/` are honored.

Optional environment variables: `CF_BEACON_TOKEN` (Cloudflare Web Analytics, if not enabled with the one-click option) and `GSC_VERIFICATION` (Google Search Console HTML tag).

## Structure

```
src/data/federal.js   IRS brackets, standard deduction, FICA, credits per tax year
src/data/states.js    State tax rules + unique facts per state  <- add states here
src/engine.js         Pure paycheck math (used by the browser AND the build)
src/forms.js          Calculator form HTML
src/content/pages.js  Page factory: titles, copy, FAQs, examples tables
assets/               CSS, browser script, favicon, Cloudflare _headers/_redirects
src/data/canada.js    Canada: CRA / Revenu Québec rates for each province and territory  <- add years here
src/content/salary-after-tax.js  "$70,000 after tax" pages for the US and Canada: by salary, and by salary × state/province  <- add amounts or places here
src/content/hourly-after-tax.js  "$35 an hour after tax" pages for the UK, Australia, NZ and Ireland, and salary after tax in Scotland  <- add rates or amounts in src/data/hourly-rates.js
src/content/sueldos.js  Spanish salary pages by amount, gross to net and net to gross  <- add amounts in src/data/sueldos.js
src/canada.js         Canadian paycheck math (CPP/QPP, EI, QPIP, federal + provincial tax)
src/content/canada.js Canada pages under /ca/ (hub, 13 provinces/territories, hourly)
src/data/canada-housing.js  Canada: land transfer taxes by province, CMHC premiums, reference rate
src/canada-mortgage.js      Canadian mortgage math (semi-annual compounding, CMHC, minimum down, LTT)
src/content/canada-mortgage.js  /ca/mortgage-calculator/ pages
src/data/australia.js         Australia: ATO tax rates, Medicare, HELP, super, minimum wage  <- update each 1 July
src/data/australia-housing.js Australia: stamp duty schedules by state, default mortgage rate
src/australia.js              Australian pay, stamp duty and mortgage math
src/content/australia.js      Pages under /au/ (pay, hourly, salary after tax, stamp duty, mortgage)
src/data/uk.js                UK: HMRC + Scottish tax bands, NI, student loans, minimum wage, SDLT/LBTT/LTT  <- update each 6 April
src/uk.js                     UK take-home pay, property tax and mortgage math
src/content/uk.js             Pages under /uk/ (take-home pay, Scotland, hourly, salary after tax, stamp duty, mortgage)
src/data/ireland.js           Ireland: income tax bands and credits, USC, PRSI, minimum wage, stamp duty, VAT  <- update after each October Budget
src/ireland.js                Irish take-home pay, stamp duty and mortgage math
src/content/ireland.js        Pages under /ie/ (take-home pay, hourly, salary after tax, mortgage, VAT, car loan, compound interest)
src/data/nz.js                New Zealand: PAYE brackets, ACC levy, KiwiSaver, student loan, IETC, minimum wage  <- update each 1 April
src/nz.js                     NZ take-home pay, KiwiSaver projection and mortgage math
src/content/nz.js             Pages under /nz/ (take-home pay, hourly, salary after tax, GST, KiwiSaver, mortgage, car loan, compound interest)
src/fr.js                     French (Canada) number formats and pay-frequency labels for the Quebec pages
src/content/quebec.js         Quebec in French under /qc/ (net salary, tax, mortgage, welcome tax, car loan, compound interest, GST/QST, salary pages)
src/data/norway.js            Norway: tax rates (2026, 2027), G, utlånsforskriften, ferieloven, KPI from SSB  <- update each December
src/norway.js                 Norwegian tax, holiday pay, loans, effective rate, borrowing capacity, nb-NO formats
src/content/norway.js         Norway in Norwegian under /no/ (14 calculators)
src/intl.js                   Canada/Australia/UK tools: GST/HST, GST, VAT, car loans, RRSP, TFSA, super, UK pension, redundancy
src/content/intl.js           Their pages (/ca/, /au/, /uk/)
src/oceania.js                Australia + NZ extras: tax return, MLS, sole trader, negative gearing, offset, personal loan, redundancy, rental yield, NZ income/secondary tax, holiday pay, tax refund, PIE tax
src/content/oceania.js        Their pages (/au/, /nz/)
src/asia.js                   Singapore + India extras: CPF, stamp duty (BSD/ABSD), TDSR/MSR, HDB loan, SRS; SIP, lumpsum, PPF, FD, RD, GST, HRA, gratuity, EPF, NPS, Sukanya Samriddhi  <- update PPF/SSY rates each quarter
src/content/asia.js           Their pages (/sg/, /in/)
src/invest.js                 Investing math: investment, retirement plan, savings goal, CD, APY, simple interest, ROI, CAGR, dividends, FIRE
src/forms-invest.js           Forms for those calculators
src/tools.js                  Amortization, affordability (US/CA/AU/UK), refinance, mortgage payoff, DTI, card interest, inflation, sales tax
src/forms-tools.js            Forms for those calculators
src/content/tools.js          Their pages (US, sales tax by state, and /ca/ /au/ /uk/ versions)
src/data/sales-tax.js         State + average local sales tax rates (Tax Foundation, July 2026)  <- update each January and July
src/data/state-local.js       Neighboring states, grocery and clothing rules, sales tax holidays (Tax Foundation, Stripe, TaxJar)  <- update holidays each year
src/data/property-counties.js  Property tax by county (Census ACS)  <- each December: scripts/property-counties.py
scripts/projects.mjs          Private page /proyectos/ (Google, Bing, YouTube, TikTok and Instagram of every project): data is saved encrypted; secrets are listed in the file
data/noindex.txt              Published pages by amount kept out of Google (noindex, not in sitemap.xml); delete a line to let Google index a page
data/merged.txt               Pages merged into another one (301 redirect, links rewritten); delete a line to bring a page back
data/sitemap-hold.txt         Published pages left out of sitemap.xml for now; delete a line to put a page back
src/data/cpi.js               CPI by year for the inflation calculators (BLS; World Bank for CA/AU/UK)  <- add each year
src/gaps.js                   Income tax (CA/UK/AU), FHSA, RESP, EI, UK inheritance tax, holiday/pro rata/maternity pay, AU salary sacrifice and novated lease, US estate tax
src/content/gaps.js           Their pages (figures: CRA, Service Canada, HMRC, GOV.UK, ATO, IRS)  <- update each tax year
src/content/invest.js         Their pages (one per "X calculator" search), plus the shared investing links
src/ph-ae.js                  Philippines + UAE: BIR/SSS/PhilHealth/Pag-IBIG, 13th month, overtime, separation, retirement; UAE gratuity, mortgage + DLD fees, flat-rate loans, corporate tax, leave, zakat  <- update each January
src/content/ph-ae.js          Their pages (/ph/, /ae/)
src/hk-dk.js                  Hong Kong + Denmark: salaries tax, MPF, stamp duty (Scale 2), severance/LSP, profits and property tax; Danish skat (AM-bidrag, mellemskat, topskat), feriepenge, realkredit, ÅOP  <- update each April (HK) and January (DK)
src/content/hk.js             Hong Kong pages (/hk/, English)
src/content/denmark.js        Denmark pages (/dk/, Danish draft: needs a native reviewer before promoting)
src/germany.js                Germany: wage tax (BMF program), social insurance, midijob, ALG 1, transfer tax by state, annuity mortgage, Abgeltungsteuer  <- update each January, and when the BMF publishes the 2027 wage tax program
src/content/germany.js        Germany pages (/de/, English), with salary after tax by amount
src/switzerland.js            Switzerland: tax at source, AHV/ALV/BVG, pillar 3a, affordability, unemployment  <- update each December
src/data/ch-tariffs.js        Official tariffs of the 26 cantons, built by scripts/ch-tariffs.mjs (instructions in the script)  <- rebuild each December
src/content/switzerland.js    Switzerland pages (/ch/, English): 26 cantons and salary after tax by amount
src/es-mx.js                  Spain + Mexico: IRPF, Seguridad Social, RETA tramos, ITP, despido, paro; ISR (Anexo 8), subsidio, IMSS, aguinaldo, vacaciones, finiquito/liquidación, PTU  <- update each January (ES: Orden de cotización; MX: Anexo 8, UMA (each 1 February, with subsidy.pct), salario mínimo)
src/content/spain.js          Spain pages (/es/, Spanish from Spain, euros)
src/content/mexico.js         Mexico pages (/mx/, Mexican Spanish, pesos)
src/cl-pe.js                  Chile + Peru: AFP, impuesto único, gratificación, finiquito; quinta categoría, CTS, liquidación  <- update each January (CL: UTM, UF, minimum wage, AFP fees; PE: UIT, insurance premium 1.12% from 2027, RAM, minimum wage; PENDING Jan 2027: CL minimum wage decree and February caps, PE RAM for January-March)
src/content/chile.js          Chile pages (/cl/)
src/content/peru.js           Peru pages (/pe/)
src/colombia.js               Colombia: health, pension, retención en la fuente, prima, cesantías, liquidación, overtime  <- update each January, and on 1 April 2027 (pension reform: solidarity fund rates)
src/content/colombia.js       Colombia pages (/co/)
test/                 node:test checks
```

## Updating each year

1. Add the new year to `src/data/federal.js` (IRS publishes in Oct/Nov).
2. Update state years in `src/data/states.js` (mark `provisional: true` until the state publishes).
3. Australia: update `src/data/australia.js` and the stamp duty thresholds in `src/data/australia-housing.js` after 1 July (NSW indexes its thresholds every year).
4. UK: update `src/data/uk.js` after the Budget and the Scottish Budget, for the tax year starting 6 April.
5. Ireland: add the new calendar year to `src/data/ireland.js` after the October Budget and set `IE_YEAR`.
6. New Zealand: update `src/data/nz.js` for the tax year starting 1 April (ACC levy, student loan threshold, minimum wage, KiwiSaver).
7. `npm test && npm run build`, then push. Cloudflare redeploys automatically.

## Sources

- IRS Rev. Proc. 2025-32 (2026) and Rev. Proc. 2026-35 (2027)
- SSA wage base: $184,500 (2026), $192,300 (2027)
- Ohio Department of Taxation, 2026 IT 1040 instructions (H.B. 96 flat 2.75%)
- Illinois Department of Revenue, IL-700-T 2026 (4.95%, $2,925 exemption)
- California FTB 2026 rate schedules (Tax News, Oct 2026); EDD SDI 1.3% (2026) / 1.4% (2027)
- Georgia DOR (4.99%, 2026), Michigan Treasury (4.25%, $5,900), Indiana DOR (2.95% 2026 / 2.90% 2027), N.C. 3.99% (2026) / 3.49% (2027, S.B. 257), Virginia Tax, Arizona H.B. 4168 (2026), Washington ESD Paid Leave 1.13% (2026) / 1.2% (2027)
- Batch 3 (`src/data/states-more.js`): Missouri DOR Form 4282 (2026), Nebraska DOR 2026 tax calculation schedule, Kentucky DOR 2026 withholding formula, Iowa DOR (3.8%), Utah S.B. 60 (4.45%), W. Va. Code 11-21-4j (S.B. 392), Oklahoma H.B. 2764, Idaho (5.3%), Alaska DOL (employee UI 0.5% to $54,200), Colorado FAMLI (0.88%, employee half)
- Batch 4 (`src/data/states-final.js`): NY IT-2105-I 2026 schedules; NJ Division of Taxation; MA DOR (4% surtax over $1,107,750); CT DRS CT-1040 TCS tables; Comptroller of Maryland 2025 Tax Alert; MN DOR 2026 amounts; ME Revenue Services 2026 schedules; RI ADV 2025-22; HI Announcement 2024-03 (Act 46); VT 2026 deduction/exemption; WI DOR schedules; SC H.4216; AL DOR; AR DFA formula with H.B. 1001 top rate; OR ORS 316; DE and D.C. statutory rates. State payroll premiums per EY "2026 state disability, paid family and medical leave" summary.

## Visits dashboard (`/panel/`)

Private page (noindex, blocked in robots.txt, not in the sitemap) with calculators per day, visits and impressions from Google per day, indexed pages, the 10 pages to submit for indexing today, and the top pages and searches from Google, plus the same numbers from Bing. It is built from `data/stats.json`, which `.github/workflows/stats.yml` refreshes every day before 06:00 (UTC-3, with backup runs) with `scripts/stats.mjs`. The raw data is at `/panel/stats.json`, for the future "factory".

Repository secrets (Settings → Secrets and variables → Actions):

| Secret | What |
|---|---|
| `GSC_SERVICE_ACCOUNT` | JSON key of a Google Cloud service account with the *Google Search Console API* enabled, added as a user (Restricted is enough) of the Search Console property |
| `GSC_CLIENT_ID`, `GSC_CLIENT_SECRET`, `GSC_REFRESH_TOKEN` | Alternative to the service account: an OAuth client (Web application, redirect URI `https://developers.google.com/oauthplayground`) and a refresh token for the owner's Google account with scope `https://www.googleapis.com/auth/webmasters.readonly`, obtained in the OAuth Playground. Publish the consent screen to *In production* or the token expires after 7 days |
| `GSC_SITE` | Optional. `sc-domain:cashfigure.com` (default) or `https://cashfigure.com/` |
| `BING_API_KEY` | Optional. Bing Webmaster Tools → Settings → API access → API key, from the account where cashfigure.com is verified. Adds the Bing section |
| `CF_API_TOKEN`, `CF_ACCOUNT_ID`, `CF_SITE_TAG` | Optional. Cloudflare Web Analytics, for total visits from every source |
