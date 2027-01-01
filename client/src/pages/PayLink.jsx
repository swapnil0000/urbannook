import AddItems from "../component/paylink/AddItems";
import Bill from "../component/paylink/Bill";
import CartItem from "../component/paylink/CartItem";
import GiftPicker from "../component/paylink/GiftPicker";
import FreePicks from "../component/paylink/FreePicks";
import LinkCoupons from "../component/paylink/LinkCoupons";
import { addButton } from "../component/paylink/tileStyle";
import LinkOffers from "../component/paylink/LinkOffers";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { getApiV2Url } from "../config/appUrls";

// urbannook.in/pay/<code>: the link the team sends a customer. Name and mobile come filled in (editable).
// They check or change the items (the server prices every change), add the address and pay with Razorpay.

// Inputs stay 16px on phones: iPhone zooms into smaller ones.
const FIELD = "w-full rounded-xl border border-gray-300 px-3 py-2.5 sm:px-4 sm:py-3 text-base text-ink focus:outline-none focus:border-ink focus-visible:ring-2 focus-visible:ring-ink/30";
const HEADING = "text-base sm:text-xl font-bold text-ink";
const EMPTY = { name: "", mobile: "", email: "", line1: "", line2: "", pincode: "", city: "", state: "" };

// What was typed is kept on this phone until paid: a UPI app switch or a reload must not lose the address.
const draftKey = (code) => `pay_form_${code}`;
const readDraft = (code) => { try { return JSON.parse(localStorage.getItem(draftKey(code))) || {}; } catch { return {}; } };
const saveDraft = (code, form) => { try { localStorage.setItem(draftKey(code), JSON.stringify(form)); } catch { /* private window */ } };
const dropDraft = (code) => { try { localStorage.removeItem(draftKey(code)); } catch { /* private window */ } };

const Field = ({ label, ...props }) => (
  <label className="block">
    <span className="mb-1 block text-[13px] sm:text-sm font-medium text-gray-700">{label}</span>
    <input className={FIELD} {...props} />
  </label>
);

const api = async (path, body) => {
  const options = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined;
  // A dropped connection is retried quietly (every call here is safe to repeat).
  let res;
  for (let attempt = 0; !res; attempt += 1) {
    try {
      res = await fetch(`${getApiV2Url()}${path}`, options);
    } catch {
      if (attempt === 3) throw new Error("We could not reach the server. Please try again.");
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || "Something went wrong. Please try again.");
  return json.data;
};

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

const Card = ({ title, wide, children }) => (
  <div className="min-h-screen flex items-start justify-center px-4 pt-6 pb-16 lg:pt-10 bg-surface">
    <div className={`bg-white shadow-xl rounded-2xl w-full max-w-md px-5 sm:px-6 py-7 space-y-5 ${wide ? "lg:max-w-5xl lg:px-8" : ""}`}>
      <h1 className="text-lg sm:text-2xl font-bold text-ink">{title}</h1>
      {children}
    </div>
  </div>
);

const PayLink = () => {
  const { code } = useParams();
  const [link, setLink] = useState(null);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...readDraft(code) }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [quoted, setQuoted] = useState(null); // what the server answered for the changed cart: total, offers, nextOffers, added
  const [extras, setExtras] = useState([]); // products the customer added: {productId, sku, variant, quantity}
  const [quantities, setQuantities] = useState(null); // of the team's lines, once the customer changes one (0: removed)
  const [gifts, setGifts] = useState([]); // designs picked for "choose any one" gifts: {promotionId, productId, sku}
  const [quoting, setQuoting] = useState(false);
  const [itemsError, setItemsError] = useState("");
  const [couponError, setCouponError] = useState("");
  const [browsing, setBrowsing] = useState(false); // the catalogue is open
  const catalogue = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await api(`/pay/${encodeURIComponent(code)}`);
      setLink(data);
      setError("");
      setForm((f) => ({ ...f, name: f.name || data.customerName, mobile: f.mobile || data.contactNumber }));
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [code]);

  useEffect(() => { const timer = setTimeout(load, 0); return () => clearTimeout(timer); }, [load]);

  const closed = paid || (link && link.status !== "PENDING");
  useEffect(() => {
    if (closed) dropDraft(code);
    else if (link) saveDraft(code, form);
  }, [closed, code, form, link]);

  // The server prices every change; the page only shows what it answers.
  const requote = async (items, coupon, onError, amounts = quantities, picked = gifts) => {
    setQuoting(true);
    setError(""); // it was about the cart before this change
    setCouponError("");
    setItemsError("");
    try {
      const next = items.length || coupon || amounts || picked.length
        ? await api(`/pay/${encodeURIComponent(code)}/quote`, { items, quantities: amounts, coupon, gifts: picked, mobile: form.mobile, email: form.email, pincode: form.pincode, state: form.state })
        : null;
      setExtras(items);
      setQuantities(amounts);
      setGifts(picked);
      setQuoted(next);
    } catch (err) {
      onError(err.message);
    } finally {
      setQuoting(false);
    }
  };

  const applyCoupon = () => requote(extras, couponInput.trim(), setCouponError);
  const applyOfferCoupon = (code) => { setCouponInput(code); requote(extras, code, setItemsError); };
  const browse = () => {
    setBrowsing(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    catalogue.current?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  };
  const applyListed = (code) => { setCouponInput(code); requote(extras, code, setCouponError); };
  const removeCoupon = () => { setCouponInput(""); requote(extras, undefined, setCouponError); };

  const sameLine = (a, b) => a.productId === b.productId && a.sku === b.sku && a.variant === b.variant;
  const changeQty = (item, by) => requote(
    extras.map((x) => (sameLine(x, item) ? { ...x, quantity: x.quantity + by } : x)).filter((x) => x.quantity > 0),
    quoted?.coupon, setItemsError,
  );
  const changeTeamQty = (index, by) => requote(extras, quoted?.coupon, setItemsError,
    (quantities || link.items.map((x) => x.quantity)).map((q, i) => (i === index ? Math.max(0, q + by) : q)));
  const addItem = (item) => (extras.some((x) => sameLine(x, item))
    ? changeQty(item, 1)
    : requote([...extras, { ...item, quantity: 1 }], quoted?.coupon, setItemsError));

  const pickGift = ({ promotionId, productId }, sku) => requote(extras, quoted?.coupon, setItemsError, quantities,
    [...gifts.filter((g) => g.promotionId !== promotionId || g.productId !== productId), { promotionId, productId, sku }]);

  // 10 digits only; a pasted +91 / 0 prefix is dropped, never the wrong digits.
  const setMobile = (e) => {
    const mobile = e.target.value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "").slice(0, 10);
    setForm((f) => ({ ...f, mobile }));
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // City and state from the pincode, as on the address form; both stay editable.
  useEffect(() => {
    if (!/^[1-9]\d{5}$/.test(form.pincode)) return undefined;
    let stale = false;
    fetch(`https://api.postalpincode.in/pincode/${form.pincode}`)
      .then((r) => r.json())
      .then((d) => {
        const po = d?.[0]?.PostOffice?.[0];
        if (po && !stale) setForm((f) => ({ ...f, city: po.District || f.city, state: po.State || f.state }));
      })
      .catch(() => {});
    return () => { stale = true; };
  }, [form.pincode]);

  const pay = async (e) => {
    e.preventDefault();
    setError("");
    if (!link.locked && couponInput.trim() && !quoted?.coupon) {
      setError("Press Apply for your coupon, or clear the coupon box.");
      return;
    }
    setBusy(true);
    try {
      if (!(await loadRazorpay())) throw new Error("Could not load payment. Check your connection and try again.");
      const order = await api(`/pay/${encodeURIComponent(code)}/checkout`, { ...form, ...(link.locked ? {} : { coupon: quoted?.coupon, items: extras, gifts: price.giftChoices.map(({ promotionId, productId, sku }) => ({ promotionId, productId, sku })), shownTotal: price.amount, shownGifts: price.gifts.map(({ productId, variant, quantity }) => ({ productId, variant, quantity })), ...(quantities ? { quantities } : {}) }) });
      // An offer can end, or depend on the pincode or on who is buying: never charge a total the customer has not seen.
      if (!link.locked && order.total !== price.amount) {
        await load();
        setError(`Your total is now ₹${order.total.toLocaleString("en-IN")}. Please check it and press Pay again.`);
        setBusy(false);
        return;
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        order_id: order.razorpayOrderId,
        amount: order.amount,
        currency: "INR",
        name: "Urban Nook",
        prefill: { name: order.name, email: order.email, contact: `+91${order.mobile}` },
        notes: order.notes,
        timeout: order.timeoutSeconds,
        handler: async () => {
          // Shown as completed only once our server has the payment (webhook, or
          // this call asking Razorpay directly), never on the browser's word.
          setConfirming(true);
          for (let attempt = 0; attempt < 8; attempt += 1) {
            const result = await api(`/orders/${order.razorpayOrderId}/status`).catch(() => null);
            if (result?.status === "PAID") {
              setLink((l) => ({ ...l, orderId: result.orderId }));
              setPaid(true);
              break;
            }
            await new Promise((r) => setTimeout(r, 2500));
          }
          setBusy(false);
        },
        modal: { ondismiss: () => { setBusy(false); load(); } },
      });
      checkout.open();
    } catch (err) {
      setBusy(false);
      const now = await load(); // clears the error, so it is set after
      // Priced again for this mobile and pincode, so the page shows what Pay will give.
      if (now?.status === "PENDING" && !now.locked) await requote(extras, quoted?.coupon, () => {}, quantities || link.items.map((x) => x.quantity));
      setError(err.message);
    }
  };

  if (paid || link?.status === "PAID") {
    return (
      <Card title="Your transaction is completed">
        <p className="text-[13px] sm:text-sm text-gray-600">
          Thank you. We have your payment{link?.orderId ? ` for order ${link.orderId}` : ""} and will share the tracking details once it ships.
        </p>
      </Card>
    );
  }
  if (confirming) {
    return (
      <Card title="Confirming your payment">
        <p className="text-[13px] sm:text-sm text-gray-600" role="status">
          {busy ? "Please wait a moment." : "Your bank has not confirmed it yet. Open this link again in a few minutes; do not pay twice."}
        </p>
      </Card>
    );
  }
  if (!link) {
    // A dropped connection is not a dead link: say so and let them try again.
    const offline = error.startsWith("We could not reach");
    return (
      <Card title={!error ? "Loading…" : offline ? "Could not load your order" : "Link not available"}>
        {error && <p className="text-[13px] sm:text-sm text-gray-600">{error}</p>}
        {offline && (
          <button type="button" onClick={() => { setError(""); load(); }} className="w-full min-h-11 border border-ink rounded-xl text-xs font-bold uppercase tracking-widest text-ink">
            Try again
          </button>
        )}
      </Card>
    );
  }
  if (link.status !== "PENDING") {
    return (
      <Card title="Link not available">
        <p className="text-[13px] sm:text-sm text-gray-600">
          Your transaction is not completed. This payment link {link.status === "EXPIRED" ? "has expired" : "was cancelled"}; please message us for a new one.
        </p>
      </Card>
    );
  }

  // Nothing may change while Pay is starting: it pays for the cart it was pressed on.
  const working = busy || quoting;
  // Once Pay has been pressed the server's figures are final.
  const price = link.locked || !quoted ? link : quoted;
  const nextOffer = price.nextOffers?.[0];
  const offerNote = [
    price.offers?.length ? `${price.offers.length} ${price.offers.length === 1 ? "offer" : "offers"} applied.` : "",
    nextOffer ? `Next, ${nextOffer.title}: ${nextOffer.text}` : "",
  ].filter(Boolean).join(" ");
  const cart = [
    ...link.items.map((item, i) => ({
      item: { ...item, quantity: quantities && !link.locked ? quantities[i] : item.quantity },
      change: link.locked ? null : (by) => changeTeamQty(i, by),
    })),
    ...(link.locked ? [] : quoted?.added || []).map((item) => {
      const mine = extras.find((x) => x.productId === item.productId && (x.variant || null) === item.variant);
      return { item, change: mine && ((by) => changeQty(mine, by)) };
    }),
  ].filter(({ item }) => item.quantity > 0);
  const freePicks = (price.nextOffers || []).filter((o) => o.freePick);
  const moreOffers = (price.nextOffers || []).filter((o) => !o.freePick);
  const itemsTotal = cart.reduce((n, { item }) => n + item.price * item.quantity, 0);

  return (
    <Card title="Complete your order" wide>
      {/* Phone: items, price details, more offers, address. Wide screens: the price details stay beside the rest. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10">
        <div className="min-w-0">
          <h2 className={HEADING}>Your items</h2>
          <ul className="divide-y divide-gray-100">
            {cart.map(({ item, change }, i) => <CartItem key={i} item={item} change={change} busy={working} />)}
            {(price.gifts || []).map((g) => <CartItem key={`${g.productId}|${g.variant}`} item={g} free />)}
          </ul>
          {link.locked && <p className="text-xs text-gray-500">Payment was started, so the items are fixed. To change them, ask us for a new link.</p>}
          {!link.locked && (
            <div className="space-y-4">
              {price.giftChoices.filter((g) => g.options.length > 1).map((g) => (
                <GiftPicker key={`${g.promotionId}:${g.productId}`} gift={g} busy={working} onPick={(sku) => pickGift(g, sku)} />
              ))}
              <FreePicks offers={freePicks} busy={working} onAdd={addItem} />
              <div ref={catalogue} className="scroll-mt-28">
                <AddItems api={api} onAdd={addItem} busy={working} open={browsing} setOpen={setBrowsing} offerNote={offerNote} />
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-3 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:sticky lg:top-28 lg:self-start">
          <Bill price={price} itemsTotal={itemsTotal} cod={link.paymentMethod === "COD"} busy={working}>
            {!link.locked && (
              <LinkCoupons applied={quoted?.coupon} discount={quoted?.discount} coupons={price.coupons} clash={price.couponClash} busy={working}
                onApply={applyListed} onRemove={removeCoupon}>
                {!quoted?.coupon && (
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Field label="Have another code?" name="coupon" autoCapitalize="characters" autoComplete="off" value={couponInput}
                        onChange={(e) => { setCouponInput(e.target.value); setCouponError(""); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!working) applyCoupon(); } }} />
                    </div>
                    <button type="button" onClick={applyCoupon} disabled={!couponInput.trim() || working} className={addButton}>Apply</button>
                  </div>
                )}
                {couponError && <p role="alert" className="text-[13px] sm:text-sm text-red-600">{couponError}</p>}
              </LinkCoupons>
            )}
          </Bill>
          <p className="text-[13px] sm:text-sm text-gray-700">
        This link works until {new Date(link.expiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.
            {link.lastPaymentFailed ? " The last payment did not go through; you can try again." : ""}
          </p>
        </div>

        {!link.locked && moreOffers.length > 0 && (
          <div className="min-w-0">
            <LinkOffers hasApplied={price.offers?.length > 0} next={moreOffers} busy={working}
              onAdd={addItem} onCoupon={applyOfferCoupon} onBrowse={browse} />
          </div>
        )}

        <form onSubmit={pay} className="min-w-0 space-y-3">
          <h2 className={HEADING}>Delivery details</h2>
          <Field label="Full name" name="name" autoComplete="name" required value={form.name} onChange={set("name")} />
          <Field label="Mobile number" name="mobile" type="tel" inputMode="numeric" autoComplete="tel" required value={form.mobile} onChange={setMobile} />
          <Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
          <Field label="Pincode (fills city and state)" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} pattern="[1-9][0-9]{5}" title="6-digit pincode" required value={form.pincode} onChange={set("pincode")} />
          <Field label="House / flat, street" name="line1" autoComplete="address-line1" required value={form.line1} onChange={set("line1")} />
          <Field label="Area, landmark (optional)" name="line2" autoComplete="address-line2" value={form.line2} onChange={set("line2")} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" name="city" autoComplete="address-level2" required value={form.city} onChange={set("city")} />
            <Field label="State" name="state" autoComplete="address-level1" required value={form.state} onChange={set("state")} />
          </div>
          {error && <p role="alert" className="text-[13px] sm:text-sm text-red-600">{error}</p>}
          {/* On a phone the bill is far above by now. */}
          <p className="flex items-baseline justify-between pt-2 text-ink lg:hidden"><span className="text-base sm:text-2xl font-bold">Total</span><span className="text-2xl sm:text-4xl font-bold tabular-nums">₹{price.amount.toLocaleString("en-IN")}</span></p>
          <button type="submit" disabled={working} className="w-full min-h-12 py-3 bg-ink text-white rounded-xl font-bold uppercase tracking-wider text-sm sm:text-base hover:bg-ink/90 transition-all disabled:opacity-60">
            {busy ? "Please wait…" : `Pay ₹${price.payNow.toLocaleString("en-IN")}`}
          </button>
        </form>
      </div>
      {/* Stays in view: the button pressed can be far above. */}
      {itemsError && <p role="alert" className="sticky bottom-20 md:bottom-4 z-10 rounded-lg border border-red-200 bg-white px-3 py-2 text-[13px] sm:text-sm text-red-600 shadow-lg">{itemsError}</p>}
    </Card>
  );
};

export default PayLink;
