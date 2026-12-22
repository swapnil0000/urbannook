/**
 * Link a visitor hands to someone else (product page Share button, home "Refer & Save").
 * It carries utm_source=share so the order's source shows "Shared link" instead of "Direct"
 * (WhatsApp and the Instagram app send no referrer, so an untagged link is always Direct).
 * `medium` = where the button lives (product_share, refer_save); `method` = how it was shared
 * (native, whatsapp, facebook, x, copy). Query params already on the url are kept.
 * Always built from the clean product / home url, never from window.location, so a tag that
 * brought THIS visitor here (a campaign link, an ad) is never passed on to their friends.
 * attribution.js treats any utm_source that is not google / meta as its own channel name.
 */
export function withShareTags(url, method, medium = 'product_share') {
  if (!url) return url;
  const [base, hash = ''] = String(url).split('#');
  const q = `utm_source=share&utm_medium=${encodeURIComponent(medium)}&utm_campaign=${encodeURIComponent(method || 'link')}`;
  return `${base}${base.includes('?') ? '&' : '?'}${q}${hash ? `#${hash}` : ''}`;
}
