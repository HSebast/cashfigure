// Facts that differ from state to state, used on the per-state sales tax, property tax and capital gains pages.

/** States that share a land or river border. Alaska and Hawaii have none, so they are compared with the Pacific states. */
export const NEIGHBORS = {
  alabama: ['florida', 'georgia', 'mississippi', 'tennessee'], alaska: ['california', 'hawaii', 'oregon', 'washington'],
  arizona: ['california', 'colorado', 'nevada', 'new-mexico', 'utah'], arkansas: ['louisiana', 'mississippi', 'missouri', 'oklahoma', 'tennessee', 'texas'],
  california: ['arizona', 'nevada', 'oregon'], colorado: ['arizona', 'kansas', 'nebraska', 'new-mexico', 'oklahoma', 'utah', 'wyoming'],
  connecticut: ['massachusetts', 'new-york', 'rhode-island'], delaware: ['maryland', 'new-jersey', 'pennsylvania'],
  'washington-dc': ['maryland', 'virginia'], florida: ['alabama', 'georgia'],
  georgia: ['alabama', 'florida', 'north-carolina', 'south-carolina', 'tennessee'], hawaii: ['alaska', 'california', 'oregon', 'washington'],
  idaho: ['montana', 'nevada', 'oregon', 'utah', 'washington', 'wyoming'], illinois: ['indiana', 'iowa', 'kentucky', 'missouri', 'wisconsin'],
  indiana: ['illinois', 'kentucky', 'michigan', 'ohio'], iowa: ['illinois', 'minnesota', 'missouri', 'nebraska', 'south-dakota', 'wisconsin'],
  kansas: ['colorado', 'missouri', 'nebraska', 'oklahoma'], kentucky: ['illinois', 'indiana', 'missouri', 'ohio', 'tennessee', 'virginia', 'west-virginia'],
  louisiana: ['arkansas', 'mississippi', 'texas'], maine: ['new-hampshire'],
  maryland: ['delaware', 'pennsylvania', 'virginia', 'washington-dc', 'west-virginia'], massachusetts: ['connecticut', 'new-hampshire', 'new-york', 'rhode-island', 'vermont'],
  michigan: ['indiana', 'ohio', 'wisconsin'], minnesota: ['iowa', 'north-dakota', 'south-dakota', 'wisconsin'],
  mississippi: ['alabama', 'arkansas', 'louisiana', 'tennessee'], missouri: ['arkansas', 'illinois', 'iowa', 'kansas', 'kentucky', 'nebraska', 'oklahoma', 'tennessee'],
  montana: ['idaho', 'north-dakota', 'south-dakota', 'wyoming'], nebraska: ['colorado', 'iowa', 'kansas', 'missouri', 'south-dakota', 'wyoming'],
  nevada: ['arizona', 'california', 'idaho', 'oregon', 'utah'], 'new-hampshire': ['maine', 'massachusetts', 'vermont'],
  'new-jersey': ['delaware', 'new-york', 'pennsylvania'], 'new-mexico': ['arizona', 'colorado', 'oklahoma', 'texas'],
  'new-york': ['connecticut', 'massachusetts', 'new-jersey', 'pennsylvania', 'vermont'], 'north-carolina': ['georgia', 'south-carolina', 'tennessee', 'virginia'],
  'north-dakota': ['minnesota', 'montana', 'south-dakota'], ohio: ['indiana', 'kentucky', 'michigan', 'pennsylvania', 'west-virginia'],
  oklahoma: ['arkansas', 'colorado', 'kansas', 'missouri', 'new-mexico', 'texas'], oregon: ['california', 'idaho', 'nevada', 'washington'],
  pennsylvania: ['delaware', 'maryland', 'new-jersey', 'new-york', 'ohio', 'west-virginia'], 'rhode-island': ['connecticut', 'massachusetts'],
  'south-carolina': ['georgia', 'north-carolina'], 'south-dakota': ['iowa', 'minnesota', 'montana', 'nebraska', 'north-dakota', 'wyoming'],
  tennessee: ['alabama', 'arkansas', 'georgia', 'kentucky', 'mississippi', 'missouri', 'north-carolina', 'virginia'], texas: ['arkansas', 'louisiana', 'new-mexico', 'oklahoma'],
  utah: ['arizona', 'colorado', 'idaho', 'nevada', 'wyoming'], vermont: ['massachusetts', 'new-hampshire', 'new-york'],
  virginia: ['kentucky', 'maryland', 'north-carolina', 'tennessee', 'washington-dc', 'west-virginia'], washington: ['idaho', 'oregon'],
  'west-virginia': ['kentucky', 'maryland', 'ohio', 'pennsylvania', 'virginia'], wisconsin: ['illinois', 'iowa', 'michigan', 'minnesota'],
  wyoming: ['colorado', 'idaho', 'montana', 'nebraska', 'south-dakota', 'utah'],
};
export const NO_BORDER = ['alaska', 'hawaii'];

// Sales tax on groceries (unprepared food for home). Only states where the general exemption does not tell the whole story.
// Sources: Stripe, "What is each US state's grocery tax?" (Dec 11, 2026); Kiplinger, "Which States Still Tax Groceries?" (2026);
// TaxJar, "Sales tax on grocery items" (July 2026); Tax Foundation, Midyear 2026 (Illinois).
export const GROCERY = {
  alabama: 'Alabama taxes groceries at a reduced 2% state rate, and city and county taxes still apply on top.',
  arizona: 'The state does not tax groceries, but many Arizona cities charge their own food tax.',
  arkansas: 'Arkansas ended its state tax on groceries for 2026. Local sales taxes can still apply to food.',
  colorado: 'The state does not tax groceries, but some Colorado cities and counties do.',
  georgia: 'Groceries are free of state sales tax in Georgia, but local sales taxes still apply.',
  hawaii: 'Hawaii taxes groceries like other purchases, at the 4% general excise tax plus any county surcharge. Some residents can claim a tax credit.',
  idaho: 'Idaho taxes groceries at the full 6%. Most residents can claim a grocery credit on their state income tax return.',
  illinois: 'Illinois ended its 1% state grocery tax on January 1, 2026, but cities and counties can charge a local grocery tax of up to 1%.',
  kansas: 'Kansas cut its state tax on groceries to 0% in January 2025.',
  louisiana: 'Groceries are free of state sales tax in Louisiana, but parishes and cities can tax them.',
  mississippi: 'Mississippi taxes groceries at 5%, below its 7% general rate.',
  missouri: 'Missouri taxes groceries at a reduced 1.225% state rate, plus local taxes.',
  'north-carolina': 'North Carolina has no state tax on groceries, but a uniform 2% local tax applies in every county.',
  oklahoma: 'Oklahoma ended its 4.5% state tax on groceries in August 2024. Local sales taxes still apply.',
  'south-carolina': 'Unprepared food is free of state sales tax in South Carolina, but some local taxes can apply.',
  'south-dakota': 'South Dakota taxes groceries at the full 4.2% state rate.',
  tennessee: 'Tennessee taxes groceries at a reduced 4% state rate, plus local tax of up to 2.75%.',
  utah: 'Utah charges a combined 3% on groceries statewide, well below its general rate.',
  virginia: 'Virginia has no state tax on groceries, but a 1% local tax applies statewide.',
};

// Clothing that is exempt all year. Source: TaxJar, "Sales tax on clothing" (May 2026).
export const CLOTHING = {
  massachusetts: 'Clothing is tax-free up to $175 per item; only the part of the price above $175 is taxed.',
  minnesota: 'Most everyday clothing is tax-free all year. Accessories, sports clothing and fur are taxed.',
  'new-jersey': 'Most clothing and shoes are tax-free all year. Fur, accessories and sports equipment are taxed.',
  'new-york': 'Clothing and shoes under $110 per item are free of state sales tax. At $110 or more, the whole price is taxed.',
  pennsylvania: 'Most everyday clothing is tax-free all year. Accessories, fur, formal wear and sportswear are taxed.',
  'rhode-island': 'Clothing is tax-free up to $250 per item; only the part of the price above $250 is taxed.',
  vermont: 'Most clothing is tax-free all year. Accessories, protective gear and sports equipment are taxed.',
};

// Sales tax holidays held in 2026. Source: Tax Foundation, "Sales Tax Holidays by State, 2026".
export const HOLIDAYS_YEAR = 2026;
export const HOLIDAYS = {
  alabama: [['Feb 20–22', 'Severe weather supplies and generators'], ['May 1–Jun 30', 'State tax on SNAP-eligible food'], ['Jul 17–19', 'Clothing up to $156, computers up to $1,173, school supplies up to $78, books up to $47']],
  arkansas: [['Aug 1–2', 'Clothing under $100, accessories under $50, electronic devices, school supplies']],
  connecticut: [['Aug 16–22', 'Clothing and footwear under $300']],
  florida: [['Jul 20–Aug 20', 'Clothing up to $100, computers up to $1,500, school supplies up to $50'], ['Sep 1–Dec 31', 'Hunting, fishing and camping gear']],
  illinois: [['Aug 7–16', 'Clothing under $125 and school supplies: the 6.25% state rate drops to 1.25%']],
  iowa: [['Aug 7–8', 'Clothing and footwear under $100']],
  louisiana: [['Sep 4–6', 'Firearms, ammunition and hunting supplies']],
  maryland: [['Feb 14–16', 'ENERGY STAR products and solar water heaters'], ['Aug 9–15', 'Clothing and footwear up to $100, first $40 of a backpack']],
  massachusetts: [['Aug 8–9', 'Most retail items up to $2,500']],
  mississippi: [['Jul 10–12', 'Clothing, footwear and school supplies under $100'], ['Aug 28–30', 'Firearms, ammunition and hunting supplies']],
  missouri: [['Apr 19–25', 'ENERGY STAR appliances, first $1,500'], ['Aug 7–9', 'Clothing up to $100, computers up to $1,500, school supplies up to $50']],
  nevada: [['Oct 30–Nov 1', 'Purchases by National Guard members and qualifying relatives, by application']],
  'new-mexico': [['Jul 31–Aug 2', 'Clothing under $100, computers up to $1,000, school supplies under $30']],
  ohio: [['Aug 7–9', 'Clothing up to $75, school supplies up to $20']],
  oklahoma: [['Aug 7–9', 'Clothing and footwear under $100']],
  'south-carolina': [['Aug 7–9', 'Clothing, computers, school supplies and some bed and bath items, with no price cap']],
  tennessee: [['Jul 31–Aug 2', 'Clothing up to $100, computers up to $1,500, school and art supplies up to $100']],
  texas: [['Apr 25–27', 'Emergency supplies, generators under $3,000'], ['May 23–25', 'ENERGY STAR and water-saving products'], ['Aug 7–9', 'Clothing, footwear, school supplies and backpacks under $100']],
  virginia: [['Aug 7–9', 'Clothing up to $100, school supplies up to $20, ENERGY STAR products up to $2,500, generators up to $1,000']],
  'west-virginia': [['Jul 31–Aug 3', 'Clothing up to $125, laptops up to $500, school supplies up to $50, sports equipment up to $150']],
};
