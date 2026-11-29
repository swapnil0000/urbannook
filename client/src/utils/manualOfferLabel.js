// "₹100 OFF on prepaid orders": the label for an offer the shopper applies
// themselves (admin applyMode "manual"), from the server's own savings text.
export const offerLabel = (p) => `${String(p?.savingsText || p?.rewardLabel || 'Offer').replace(/\boff\b/i, 'OFF')}${p?.prepaidOnly ? ' on prepaid orders' : ''}`;
