import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetHomeComboOffersQuery } from '../../../store/api/userApi';
import { useGetProductsQuery } from '../../../store/api/productsApi';
import { offerName } from '../../../utils/offerName';

// the standard offer name on two lines: "Buy a Katana," / "get a Stand FREE"
const twoLines = (text) => {
  const t = String(text || '').trim();
  if (!t) return ['Offer', ''];
  const comma = t.indexOf(', ');
  if (comma > 0) return [t.slice(0, comma + 1), t.slice(comma + 2)];
  const words = t.split(/\s+/);
  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
};

/**
 * A short badge for the corner of an offer's photo, read from the offer's own name: "... FREE", "save ₹120", "₹150 off ...",
 * "20% off". One line, a few characters, so it never wraps or changes a card's height. No match = no badge ('').
 */
export const badgeFromName = (name) => {
  const text = String(name || '');
  if (/\bfree\b/i.test(text)) return 'FREE';
  const m = text.match(/(?:save\s*)?(₹\s?[\d,]+)\s*off|save\s*(₹\s?[\d,]+)|(\d{1,2}\s?%)\s*off/i);
  if (!m) return '';
  const squash = (v) => String(v || '').replace(/\s/g, '');
  if (m[3]) return `${squash(m[3])} OFF`;
  if (/save/i.test(m[0]) && !/off/i.test(m[0])) return `SAVE ${squash(m[2])}`;
  return `${squash(m[1])} OFF`;
};

/**
 * The cards of the home page's Christmas box: one per live offer, straight from the same list as the Combo Offers
 * cards (so nothing here is typed by hand). The picture is the offer's own product photo; an offer with no product
 * photo shows the image the admin uploaded for it.
 *
 * A tap opens THAT offer: its chooser sheet right here when it has one (`onOpen(combo)`), the admin's own link, or
 * the product page. Only an offer with nothing of its own falls back to the Offers page.
 */
export function useChristmasCards({ onOpen } = {}) {
  const { data } = useGetHomeComboOffersQuery();
  const navigate = useNavigate();
  const combos = data?.data?.combos;
  // product names, for the standard offer name (same query and arguments as the cart drawer and Offers page, so it is shared)
  const { data: prodRes } = useGetProductsQuery({ page: 1, limit: 24 });
  const products = prodRes?.data?.listofPublishedProducts || prodRes?.data?.products;
  return useMemo(() => {
    const names = new Map((products || []).map((x) => [String(x.productId), x.productName]));
    return (combos || []).map((c) => {
      const first = c.items?.[0];
      const image = first?.image || (c.mysteryGift ? c.rewardImage : null) || c.productImage || c.choices?.[0]?.cards?.[0]?.image
        || c.builder?.combos?.[0]?.reward?.image || c.bannerImage || '';
      const go = () => {
        if (c.ctaAction === 'link' && c.ctaUrl) {
          if (/^https:\/\//i.test(c.ctaUrl)) window.location.assign(c.ctaUrl); else navigate(c.ctaUrl);
        } else if (c.builder?.combos?.length && onOpen) onOpen(c);
        else if (first?.productId) navigate(`/products/${first.productId}`);
        else navigate('/offers');
      };
      const name = names.size ? offerName(c, names) : c.title;
      const tag = badgeFromName(name);
      return { key: String(c.id), title: twoLines(name), image, tag, onClick: go };
    });
  }, [combos, products, navigate, onOpen]);
}
