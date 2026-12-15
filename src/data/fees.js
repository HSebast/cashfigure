// Seller fee schedules (U.S. accounts). Check these each quarter: platforms change fees often.
//
// PAYPAL: PayPal U.S. merchant fees page (last updated November 23, 2026). Fixed fee 0.49 USD; international +1.50%.
// EBAY: eBay "Selling fees" help page (December 2026). Most categories 13.6% up to $7,500 + 2.35% above;
//   per-order fee $0.30 (orders of $10 or less) or $0.40; below-standard sellers +6%; international fee 1.65%.
// ETSY: Etsy U.S. fees as published June 2026: $0.20 listing, 6.5% transaction fee (item + shipping + gift wrap),
//   payment processing 3% + $0.25 (on the total including tax), Offsite Ads 15% (12% above $10,000 a year), capped at $100.
export const FEES_AS_OF = 'December 2026';

export const PAYPAL = {
  fixed: 0.49,
  internationalPct: 1.5,
  types: {
    checkout: { label: 'PayPal Checkout / invoices (3.49% + $0.49)', pct: 3.49, fixed: true },
    goods: { label: 'Goods and services payment sent to you (2.99%)', pct: 2.99, fixed: false },
    card: { label: 'Credit or debit card payment (2.99% + $0.49)', pct: 2.99, fixed: true },
    venmo: { label: 'Pay with Venmo at checkout (3.49% + $0.49)', pct: 3.49, fixed: true },
    qr: { label: 'QR code payment (2.29% + $0.49)', pct: 2.29, fixed: true },
  },
};

export const EBAY = {
  orderFeeThreshold: 10, orderFeeLow: 0.30, orderFeeHigh: 0.40,
  belowStandardPct: 6, internationalPct: 1.65,
  categories: {
    most: { label: 'Most categories (13.6%)', tiers: [[7500, 13.6], [Infinity, 2.35]] },
    cards: { label: 'Trading cards and collectible card games (13.25%)', tiers: [[7500, 13.25], [Infinity, 2.35]] },
    handbags: { label: "Women's bags and handbags (15%, 9% above $2,000)", tiers: [[2000, 15], [Infinity, 9]] },
    sneakers: { label: 'Athletic shoes (8% from $150, no order fee)', tiers: [[7500, 13.6], [Infinity, 2.35]], flatFrom: 150, flatPct: 8 },
  },
};

export const ETSY = {
  listing: 0.20, transactionPct: 6.5, processingPct: 3, processingFixed: 0.25,
  offsiteSmallPct: 15, offsiteLargePct: 12, offsiteCap: 100,
};
