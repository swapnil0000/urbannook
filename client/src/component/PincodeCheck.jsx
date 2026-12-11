import { useState, useEffect } from 'react';
import { useCalculateShippingMutation } from '../store/api/userApi';
import { trackDeliveryCheck } from '../utils/analytics';
import { parseCourierDays, deliveryWindow, formatDeliveryWindow, DEFAULT_ETA_TEXT } from '../utils/deliveryEta';

/**
 * "Check delivery" pincode box (product page + cart drawer).
 *
 * Uses the same shipping-rate call as checkout, so "serviceable" means exactly what checkout
 * will say. Shows the courier's estimate (plus our buffer, see utils/deliveryEta.js); with no
 * real estimate it only confirms availability and shows no date. Every check is stored as a
 * `delivery_check` event (pincode, serviceable, eta_days, source) so non-buyers get a real region.
 *
 * Shipping CHARGE is deliberately not shown here: free-shipping offers and the cart total decide it,
 * and the cart/checkout already display it.
 *
 * @param {{items: {productId: string, quant: number, price: number, selectedVariant?: string}[],
 *          cartValue?: number, source: 'pdp'|'cart', className?: string}} props
 */
const LS_KEY = 'un_delivery_pin';
const PIN_RE = /^[1-9][0-9]{5}$/;

const readSaved = () => {
  try {
    const v = localStorage.getItem(LS_KEY) || '';
    return PIN_RE.test(v) ? v : '';
  } catch {
    return '';
  }
};

// A returning shopper's saved pincode is answered once per page load window, not on every product view.
const AUTO_TTL_MS = 10 * 60 * 1000;
const autoCache = new Map(); // pincode -> { at, courierDays }

export default function PincodeCheck({ items, cartValue, source, className = '' }) {
  const [calculateShipping, { isLoading }] = useCalculateShippingMutation();
  const [pin, setPin] = useState(readSaved);
  const [status, setStatus] = useState(null); // { ok, msg, eta? }
  const itemsKey = (items || []).map((i) => `${i.productId}:${i.selectedVariant || ''}:${i.quant}`).join('|');

  // Show the exact date straight away for someone who already gave a pincode before.
  useEffect(() => {
    const saved = readSaved();
    if (saved && itemsKey) check(saved, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  if (!items || items.length === 0) return null;

  async function check(pinValue = pin, auto = false) {
    const value = String(pinValue).trim();
    if (!PIN_RE.test(value)) {
      setStatus({ ok: false, msg: 'Please enter a valid 6-digit pincode' });
      return;
    }
    const hit = auto ? autoCache.get(value) : null;
    if (hit && Date.now() - hit.at < AUTO_TTL_MS) {
      setStatus({ ok: true, msg: `Delivery available to ${value}`, eta: formatDeliveryWindow(deliveryWindow(hit.courierDays)) });
      return;
    }
    try {
      const res = await calculateShipping({
        deliveryPinCode: parseInt(value, 10),
        cartItems: items,
        paymentType: 'PREPAID',
        ...(cartValue != null && { cartValue }),
      }).unwrap();
      const courierDays = parseCourierDays(res?.data?.estimatedDays);
      const eta = formatDeliveryWindow(deliveryWindow(courierDays));
      setStatus({ ok: true, msg: `Delivery available to ${value}`, eta });
      autoCache.set(value, { at: Date.now(), courierDays });
      try { localStorage.setItem(LS_KEY, value); } catch { /* storage blocked: the check still works */ }
      // A check that ran by itself for a saved pincode is tagged so it is never mistaken for a shopper action.
      trackDeliveryCheck({ pincode: value, serviceable: true, source: auto ? `${source}_saved` : source, etaDays: courierDays ?? undefined });
    } catch (err) {
      const reason = err?.data?.message || err?.message || '';
      const notServiceable = /serviceable/i.test(reason);
      // An automatic check for a saved pincode that fails stays quiet: the shopper did not ask for it.
      if (!auto) {
        setStatus({
          ok: false,
          msg: notServiceable ? `Sorry - ${value} isn't serviceable yet` : 'Could not check this pincode. Please try again.',
        });
      }
      trackDeliveryCheck({ pincode: value, serviceable: false, errorReason: reason, source: auto ? `${source}_saved` : source });
    }
  }

  return (
    <div className={className}>
      <p className="gl-lbl text-ink mb-2">Check delivery</p>
      <div className="flex gap-2">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); if (status) setStatus(null); }}
          onKeyDown={(e) => e.key === 'Enter' && !isLoading && pin.length === 6 && check()}
          placeholder="Enter 6-digit pincode"
          aria-label="Delivery pincode"
          className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-hair bg-white text-sm text-ink outline-none focus:border-brand tabular-nums"
        />
        <button
          type="button"
          onClick={() => check()}
          disabled={isLoading || pin.length !== 6}
          className="gl-press h-11 px-5 rounded-xl border border-ink text-ink font-bold text-sm hover:bg-ink hover:text-paper transition-colors disabled:opacity-40 shrink-0"
        >
          {isLoading ? 'Checking…' : 'Check'}
        </button>
      </div>
      {status && !status.ok && <p className="mt-2 text-sm font-semibold text-brand" role="alert">✕ {status.msg}</p>}
      {status?.ok && (
        <div className="mt-2 text-sm font-semibold text-save" role="status">
          ✓ {status.msg}
          {status.eta && <span className="block text-xs font-medium text-muted mt-0.5">Estimated delivery: {status.eta}</span>}
          {!status.eta && <span className="block text-xs font-medium text-muted mt-0.5">{DEFAULT_ETA_TEXT}</span>}
        </div>
      )}
      {/* before any pincode, an honest range instead of nothing */}
      {!status?.ok && !(status && !status.ok) && (
        <p className="mt-2 text-xs font-medium text-muted">{DEFAULT_ETA_TEXT}. Enter your pincode for your exact date.</p>
      )}
    </div>
  );
}
