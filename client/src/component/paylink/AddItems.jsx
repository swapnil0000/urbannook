import { useEffect, useState } from "react";
import { Row, Tile } from "./tiles";
import { addButton, rupees } from "./tileStyle";

const inStock = (v) => v.variantOutOfStock !== true && (v.variantQuantity == null || v.variantQuantity > 0) && v.isActive !== false;
/** What can be sold of a product; null when nothing can. */
const read = (product) => {
  const all = product.variantDetails || [];
  const variants = all.filter(inStock);
  const priceOf = (v) => Number(v?.variantPrice || all[0]?.variantPrice || 0);
  const prices = (variants.length ? variants : [undefined]).map(priceOf).filter((p) => p > 0);
  // A word search also returns sold-out and discontinued products.
  if ((product.productStatus && product.productStatus !== "in_stock") || !prices.length || (all.length && !variants.length)) return null;
  return { product, variants, priceOf, low: Math.min(...prices) };
};

const addOf = (onAdd, busy, product, v, label) => (
  <button type="button" disabled={busy} aria-label={`Add ${label}`} className={addButton}
    onClick={() => onAdd({ productId: product.productId, sku: v?.sku || "", variant: v?.variantName || "" })}>
    Add
  </button>
);

/** Products side by side; one with several designs opens them in a second row. */
const Products = ({ products, onAdd, busy }) => {
  const [chosen, setChosen] = useState("");
  const shown = products.map(read).filter(Boolean);
  const designs = shown.find((s) => s.product.productId === chosen && s.variants.length > 1);
  if (!shown.length) return <p className="text-[13px] sm:text-sm text-gray-500 mt-2">No products found.</p>;

  return (
    <>
      <Row label="Products">
        {shown.map(({ product, variants, low }) => {
          const many = variants.length > 1;
          const open = chosen === product.productId;
          return (
            <Tile key={product.productId} name={product.productName}
              sources={[!many && variants[0]?.variantImage?.[0], product.productImg, variants[0]?.variantImage?.[0]]}
              price={many ? `from ${rupees(low)}` : rupees(low)}>
              {many ? (
                <button type="button" aria-expanded={open} onClick={() => setChosen(open ? "" : product.productId)} className={addButton}>
                  {open ? "Hide" : `${variants.length} designs`}
                </button>
              ) : addOf(onAdd, busy, product, variants[0], product.productName)}
            </Tile>
          );
        })}
      </Row>
      {designs && (
        <div className="border-t border-gray-100 mt-1 pt-2">
          <p className="text-xs font-semibold text-ink">{designs.product.productName}: swipe to see all designs</p>
          <Row key={chosen} label="Designs">
            {designs.variants.map((v) => (
              <Tile key={v.sku || v.variantName} name={v.variantName} price={rupees(designs.priceOf(v))}
                sources={[v.variantImage?.[0], designs.product.productImg]}>
                {addOf(onAdd, busy, designs.product, v, v.variantName)}
              </Tile>
            ))}
          </Row>
        </div>
      )}
    </>
  );
};

/** Catalogue search inside the pay page: the customer adds products without leaving it. The page holds `open`: an offer can open it too. `offerNote`: where the offers stand, as the offers list is off screen while browsing. */
const AddItems = ({ api, onAdd, busy, open, setOpen, offerNote }) => {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    let stale = false;
    const timer = setTimeout(() => {
      setFailed(false);
      api(`/products?limit=12&status=in_stock&search=${encodeURIComponent(search.trim())}`)
        .then((data) => { if (!stale) setProducts(data.items); })
        // The list already on screen stays; the message shows only when there is nothing to show.
        .catch(() => { if (!stale) setFailed(true); });
    }, 300);
    return () => { stale = true; clearTimeout(timer); };
  }, [api, open, search, retry]);

  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="w-full min-h-11 border border-dashed border-ink/40 rounded-xl text-xs font-bold uppercase tracking-widest text-ink">
        {open ? "Close catalogue" : "+ Add more items"}
      </button>
      {open && (
        <div className="mt-2">
          <input type="search" aria-label="Search products" name="search" autoComplete="off" placeholder="Search a full word, e.g. katana…" value={search}
            onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            className="w-full min-h-11 px-4 border border-gray-200 rounded-xl text-sm sm:text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/50" />
          {offerNote && <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-[13px] sm:text-sm text-green-800 break-words">{offerNote}</p>}
          {!products && !failed && <p className="text-[13px] sm:text-sm text-gray-500 mt-2">Loading…</p>}
          {!products && failed && (
            <p className="text-[13px] sm:text-sm text-gray-600 mt-2">
              Products did not load. <button type="button" onClick={() => setRetry((n) => n + 1)} className="min-h-11 font-semibold underline">Try again</button>
            </p>
          )}
          {products && <Products products={products} busy={busy} onAdd={onAdd} />}
        </div>
      )}
    </div>
  );
};

export default AddItems;
