import { giftName } from "./tileStyle";

// "Design: Asuma Blade · Size: 15 cm" -> "Asuma Blade · 15 cm": short enough to show in full, size included.
const shortName = (variant) => String(variant).replace(/(^| · )[A-Za-z ]+: /g, "$1");

/** A "choose any one" free gift: the designs in stock, one of them already picked. */
const GiftPicker = ({ gift, busy, onPick }) => (
  <fieldset className="min-w-0">
    <legend className="text-sm sm:text-base font-bold text-ink">Choose your free {giftName(gift.name)}</legend>
    <div className="mt-2 flex gap-2 overflow-x-auto overscroll-x-contain p-1">
      {gift.options.map((o) => (
        <label key={o.sku} className={`relative w-28 shrink-0 cursor-pointer rounded-lg border-2 p-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/50 ${o.sku === gift.sku ? "border-green-700 bg-green-50" : "border-gray-200"}`}>
          {/* Not disabled while pricing: that would drop keyboard focus. */}
          <input type="radio" className="sr-only" name={`gift-${gift.promotionId}-${gift.productId}`} value={o.sku} checked={o.sku === gift.sku} onChange={() => { if (!busy) onPick(o.sku); }} />
          {o.image && <img src={o.image} alt="" width="80" height="80" loading="lazy" className="aspect-square w-full rounded object-cover" />}
          <span className="mt-1 block break-words text-[13px] sm:text-sm leading-snug text-ink">{shortName(o.variant)}</span>
          {o.sku === gift.sku && <span className="block text-[13px] sm:text-sm font-semibold text-green-700">Selected</span>}
        </label>
      ))}
    </div>
  </fieldset>
);

export default GiftPicker;
