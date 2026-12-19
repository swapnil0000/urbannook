import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useGetProductsQuery } from "../../store/api/productsApi";
import { track } from "../../utils/analytics";
import { getDeliveryWindow } from "../../utils/deliveryEstimate";

/**
 * Extras for the guest "Order Confirmed" page (a guest cannot open the full order page):
 *  - the delivery window, so the first thing after paying answers "when will it come";
 *  - one tap "how did you hear about us" - recorded as the `post_purchase_survey` event (GA4 + our own events
 *    collection), no new endpoint;
 *  - "More from Urban Nook": best sellers, one per category, so the shopper sees there is more than one product.
 */
const SOURCES = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["youtube", "YouTube"],
  ["google", "Google"],
  ["friend", "Friend / family"],
  ["other", "Other"],
];

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
const flagKey = (orderId) => `un_src_${orderId}`;
const handled = (orderId) => { try { return !!localStorage.getItem(flagKey(orderId)); } catch { return false; } };

export const DeliveryLine = ({ tone = "light" }) => (
  <p className={`flex items-center gap-2 text-[13px] ${tone === "dark" ? "text-white/90" : "text-ink"}`}>
    <i className="fa-solid fa-truck-fast text-brand" aria-hidden="true" />
    <span>Expected delivery by <b>{getDeliveryWindow().label}</b></span>
  </p>
);

export const SourceSurvey = ({ orderId }) => {
  const [done, setDone] = useState(() => handled(orderId));
  const [thanks, setThanks] = useState(false);
  if (done && !thanks) return null;
  const pick = (source) => {
    track("post_purchase_survey", { order_id: orderId, source });
    try { localStorage.setItem(flagKey(orderId), source); } catch { /* storage blocked: may show again, harmless */ }
    setThanks(true);
    setDone(true);
  };
  if (thanks) return <p className="text-xs text-gray-500 text-center py-1" role="status">Thank you, this helps us a lot.</p>;
  return (
    <div className="text-left">
      <p className="text-xs font-semibold text-ink">How did you hear about Urban Nook?</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="How did you hear about us">
        {SOURCES.map(([key, label]) => (
          <button key={key} type="button" onClick={() => pick(key)} className="h-9 px-3.5 rounded-full border border-gray-200 bg-white text-xs font-semibold text-ink hover:border-ink transition-colors">
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export const MoreProducts = ({ orderId }) => {
  const { data } = useGetProductsQuery({ page: 1, limit: 24 });
  const picks = useMemo(() => {
    const list = data?.data?.listofPublishedProducts || [];
    const seen = new Set();
    return [...list]
      .filter((p) => p.productStatus !== "out_of_stock" && p.productImg)
      .sort((a, b) => (b.soldLast7Days || 0) - (a.soldLast7Days || 0))
      .filter((p) => { const c = p.productCategory || p.productId; if (seen.has(c)) return false; seen.add(c); return true; })
      .slice(0, 4);
  }, [data]);
  if (!picks.length) return null;
  return (
    <div className="text-left">
      <p className="text-sm font-bold text-ink">More from Urban Nook</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {picks.map((p) => {
          const price = Number(p.effectivePrice ?? p.variantDetails?.[0]?.variantPrice ?? 0);
          return (
            <Link
              key={p.productId}
              to={`/products/${p.productId}`}
              onClick={() => track("select_item", { item_list_id: "order_confirm_more", item_list_name: "Order confirmed: more products", order_id: orderId, items: [{ item_id: p.productId, item_name: p.productName }] })}
              className="block rounded-xl border border-gray-100 bg-white overflow-hidden hover:border-ink transition-colors"
            >
              <div className="aspect-[4/3] bg-surface"><img src={p.productImg} alt={p.productName} loading="lazy" decoding="async" className="h-full w-full object-cover" /></div>
              <div className="p-2.5">
                <p className="text-[12px] font-semibold leading-snug text-ink line-clamp-2 min-h-[2.4em]">{p.productName}</p>
                {price > 0 && <p className="mt-0.5 text-[12px] font-bold text-ink">From {inr(price)}</p>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
