// Keep keys in sync with the admin product editor and both Product schemas.
// Products without settings retain the existing storefront display.
export const PDP_SECTION_KEYS = [
  'deliveryOffer', 'questions', 'offers', 'coupons',
  'customization', 'trust', 'details', 'specifications', 'materialCare', 'shippingExchange', 'lookCloser', 'customerPhotos',
  'comparison', 'reviews', 'otherVariants', 'related', 'story', 'faq',
  'stickyBuyBar',
];

// Default order of the lower sections. Suggestions come first: under the reviews
// they sat too far down the page to be seen.
export const PDP_ORDER_KEYS = ['related', 'comparison', 'reviews', 'otherVariants', 'story', 'faq'];
export const PDP_HEADING_KEYS = ['details', 'lookCloser', 'comparison', 'reviews', 'related', 'story', 'faq'];
export const PDP_SECTION_DEFAULTS = { comparison: false };

// Store-wide reasons to buy here, added under every product's own rows. Each one is a real, running promise
// (free rewards with combo offers, NCR same-day by chat, the damage-replacement policy); "other" is the neutral dash, never a claim about a competitor.
export const STORE_COMPARISON_ROWS = [
  { label: 'Free gifts & rewards with offers', other: 'dash' },
  { label: 'Same-day delivery in Delhi NCR (on request)', other: 'dash' },
  { label: 'Free replacement if damaged', other: 'dash', note: '*' },
];
export const STORE_COMPARISON_FOOTNOTES = [
  { marker: '*', text: 'Applicable only with an unboxing video showing the damaged product and its shipping label.' },
];
const withStoreRows = (rows) => [...rows, ...STORE_COMPARISON_ROWS.filter((r) => !rows.some((x) => x.label === r.label))].slice(0, 12);

export const pdpDisplayFor = (product) => {
  const value = product?.pdpDisplay;
  const requestedOrder = Array.isArray(value?.order) ? value.order.filter((key) => PDP_ORDER_KEYS.includes(key)) : [];
  const comparison = value?.comparison && typeof value.comparison === 'object' ? value.comparison : {};
  const media = value?.media && typeof value.media === 'object' ? value.media : {};
  const customRows = Array.isArray(comparison.rows) ? comparison.rows.slice(0, 12).filter((row) => typeof row?.label === 'string' && row.label.trim()).map((row) => ({ label: row.label.slice(0, 80), other: row.other === 'cross' ? 'cross' : 'dash' })) : [];
  const sourceSpecs = product?.specifications?.length ? product.specifications : product?.variantDetails?.find((variant) => variant.isActive !== false && variant.specifications?.length)?.specifications || [];
  const specRows = customRows.length ? [] : sourceSpecs.filter((spec) => spec?.key && spec?.value).slice(0, 4).map((spec) => ({ label: `${spec.key}: ${spec.value}`.slice(0, 80), other: 'dash' }));
  return {
    titleMode: value?.titleMode === 'product' ? 'product' : 'variant',
    sections: { variantPicker: true, ...Object.fromEntries(PDP_SECTION_KEYS.map((key) => [key, typeof value?.sections?.[key] === 'boolean' ? value.sections[key] : PDP_SECTION_DEFAULTS[key] ?? true])) },
    headings: Object.fromEntries(PDP_HEADING_KEYS.map((key) => [key, typeof value?.headings?.[key] === 'string' ? value.headings[key].trim().slice(0, 80) : ''])),
    order: [...new Set([...requestedOrder, ...PDP_ORDER_KEYS])],
    comparison: {
      eyebrow: typeof comparison.eyebrow === 'string' && comparison.eyebrow.trim() ? comparison.eyebrow.slice(0, 60) : 'At a glance',
      caption: typeof comparison.caption === 'string' && comparison.caption.trim() ? comparison.caption.slice(0, 180) : 'Other products vary by model; compare their stated specifications.',
      rows: withStoreRows(customRows.length ? customRows : specRows.length ? specRows : [{ label: `Product: ${product?.productName || 'This product'}`.slice(0, 80), other: 'dash' }]),
      footnotes: STORE_COMPARISON_FOOTNOTES,
    },
    media: {
      lookCloserByVariant: Array.isArray(media.lookCloserByVariant) ? media.lookCloserByVariant : null,
      customerPhotos: Array.isArray(media.customerPhotos) ? media.customerPhotos : null,
    },
  };
};
