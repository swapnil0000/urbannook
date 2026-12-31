import { Row, Tile } from "./tiles";
import { addButton, rupees } from "./tileStyle";

/** Offers the cart already has the right to, where the customer only picks the free item (a stand with a katana). */
const FreePicks = ({ offers, onAdd, busy }) => offers.map((o) => (
  <section key={o.id} aria-label={`Free item: ${o.title}`} className="min-w-0 rounded-xl border-2 border-green-700 bg-green-50 p-3">
    <h3 className="text-sm sm:text-base font-bold text-ink">You get one free: pick it here</h3>
    <p className="text-[13px] sm:text-sm font-semibold text-green-700 break-words">{o.title}</p>
    {o.replaces.length > 0 && <p className="mt-1 text-xs text-gray-700">You will get this in place of: {o.replaces.join(", ")}.</p>}
    <Row label={`Items for ${o.title}`}>
      {o.products.map((p) => {
        const free = p.offerPrice === 0;
        const name = p.variant || p.name;
        return (
          <Tile key={`${p.productId}|${p.sku || p.variant}`} name={name} sources={[p.image]}
            price={p.offerPrice == null ? rupees(p.price) : <><span className={free ? "text-green-700" : ""}>{free ? "FREE" : rupees(p.offerPrice)}</span> <s className="text-xs font-normal text-gray-600">{rupees(p.price)}</s></>}>
            <button type="button" disabled={busy} aria-label={`${free ? "Add free" : "Add"} ${name}`} className={addButton}
              onClick={() => onAdd({ productId: p.productId, sku: p.sku, variant: p.variant })}>
              {free ? "Add free" : "Add"}
            </button>
          </Tile>
        );
      })}
    </Row>
  </section>
));

export default FreePicks;
