import { giftName, rupees } from "./tileStyle";

const STEP = "grid h-11 w-11 place-items-center text-2xl leading-none text-ink hover:bg-gray-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/50";

/** One line of the order. `change(by)`: the customer may edit it. `free`: a gift from an offer. */
const CartItem = ({ item, change, busy, free }) => (
  <li className="flex gap-4 py-4">
    {item.image && <img src={item.image} alt="" width="80" height="80" className="h-20 w-20 shrink-0 rounded-lg object-cover" />}
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 break-words text-sm sm:text-base font-semibold text-ink">{free ? giftName(item.name) : item.name}</p>
        <p className={`shrink-0 text-[15px] sm:text-lg font-bold leading-6 tabular-nums ${free ? "text-green-700" : "text-ink"}`}>{free ? "FREE" : rupees(item.price * item.quantity)}</p>
      </div>
      {item.variant && <p className="mt-0.5 break-words text-[13px] sm:text-sm text-gray-700">{item.variant}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        {change ? (
          <div role="group" aria-label={`Quantity of ${item.name}`} className="flex items-center rounded-lg border border-gray-400">
            <button type="button" disabled={busy} aria-label={`One less ${item.name}`} onClick={() => change(-1)} className={STEP}>−</button>
            <span className="min-w-10 text-center text-[15px] sm:text-lg font-bold tabular-nums text-ink"><span className="sr-only">Quantity </span>{item.quantity}</span>
            {/* An item the team gives free stays at the quantity they gave. */}
            <button type="button" disabled={busy || !item.price} aria-label={`One more ${item.name}`} onClick={() => change(1)} className={STEP}>+</button>
          </div>
        ) : <p className="text-sm sm:text-base font-semibold text-ink">Quantity: {item.quantity}</p>}
        {!free && item.quantity > 1 && <p className="text-[13px] sm:text-sm text-gray-700">{rupees(item.price)} each</p>}
        {change && <button type="button" disabled={busy} aria-label={`Remove ${item.name}`} onClick={() => change(-item.quantity)} className="min-h-11 text-[13px] sm:text-sm font-semibold underline text-gray-700 disabled:opacity-40">Remove</button>}
      </div>
    </div>
  </li>
);

export default CartItem;
