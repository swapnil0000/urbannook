/**
 * Checkout charge GRID - not a handful of hand-picked cases, every combination of
 *
 *   cart:      one cheap item .. a big mixed cart (incl. ₹99-and-under carts)
 *   coupon:    none · FLAT (small / big / bigger than the cart) · PERCENTAGE (no cap / capped)
 *   how:       prepaid (old flow) · COD · Magic (1CC)
 *   extras:    shipping charged / waived · gift wrap · admin free shipping
 *
 * and for each one the money rules that must hold WHATEVER the numbers are:
 *   - Razorpay is asked for a whole number of rupees, in paise, never negative;
 *   - prepaid: what Razorpay charges == products + gift wrap + shipping - coupon (floored at 0);
 *   - COD: advance + the cash collected on delivery == the order total, and the advance never exceeds it;
 *   - Magic: the line items we send add up to what we ask Razorpay to charge (exactly, or - only when every line has
 *     quantity > 1 and a coupon applies - a few paise under, never over);
 *   - the number the storefront shows ("totalToPay") == what the server charges;
 *   - the coupon discount the storefront works out == the server's.
 *
 * It runs against the real computeOrderCharge / Magic helpers. The coupon discount formula below is the one
 * in coupon.code.service.js (calculateDiscount); the storefront's own util is imported, not copied.
 */

import { computeOrderCharge, COD_FEE } from "../../modules/order/orderAmount.util.js";
import {
  buildMagicLineItems,
  lineItemsTotalPaise,
  discountMagicLineItems,
} from "../../modules/payment/magic.checkout.service.js";
import { calcLocalDiscount } from "../../../../client/src/utils/couponDiscount.js";

// === server: coupon.code.service.js calculateDiscount ===
const serverDiscount = (coupon, total) => {
  let amount;
  if (coupon.discountType === "PERCENTAGE") {
    amount = Math.floor((total * coupon.discountValue) / 100);
    if (coupon.maxDiscountCap) amount = Math.min(amount, coupon.maxDiscountCap);
  } else {
    amount = coupon.discountValue;
  }
  return Math.min(amount, total);
};

const CARTS = [
  [{ price: 60, quantity: 1 }], // under the ₹99 coupon floor
  [{ price: 99, quantity: 1 }],
  [{ price: 449, quantity: 1 }],
  [{ price: 1999, quantity: 1 }],
  [{ price: 1999, quantity: 2 }, { price: 299, quantity: 3 }],
  [{ price: 1999, quantity: 5 }, { price: 1499, quantity: 1 }, { price: 799, quantity: 2 }], // ~12k
];
const COUPONS = [
  null,
  { discountType: "FLAT", discountValue: 100, minCartValue: 1000 },
  { discountType: "FLAT", discountValue: 5000, minCartValue: 0 }, // bigger than most carts
  { discountType: "PERCENTAGE", discountValue: 10, minCartValue: 0 },
  { discountType: "PERCENTAGE", discountValue: 38, maxDiscountCap: 500, minCartValue: 0 },
];
const SHIPPING = [0, 49, 149];
const WRAP = [0, 59];
const REAL_SHIPPING = [49, 149, 300];

const cartOf = (lines) => lines.map((l, i) => ({
  productId: `p${i}`,
  productSnapshot: { productName: `Item ${i}`, priceAtPurchase: l.price, quantity: l.quantity, selectedVariant: "N/A" },
}));

// the storefront's own total (CheckoutPage.jsx: totalToPay), rebuilt from the same parts
const storefrontTotal = ({ subtotal, giftWrapAmount, shippingAmount, discount, codFee }) =>
  subtotal + giftWrapAmount + shippingAmount - discount + codFee;

describe("checkout charge grid", () => {
  let combos = 0;

  for (const lines of CARTS) {
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    for (const coupon of COUPONS) {
      // the guest/logged-in server only ever applies a coupon on a cart > ₹99 that meets its minimum
      const eligible = coupon && subtotal > 99 && subtotal >= (coupon.minCartValue || 0);
      const discount = eligible ? serverDiscount(coupon, subtotal) : 0;

      test(`coupon discount: storefront == server | cart ₹${subtotal} | ${coupon ? `${coupon.discountType} ${coupon.discountValue}${coupon.maxDiscountCap ? ` cap ${coupon.maxDiscountCap}` : ""}` : "none"}`, () => {
        if (!coupon) return;
        expect(calcLocalDiscount(coupon, subtotal)).toBe(eligible ? discount : 0);
        expect(discount).toBeGreaterThanOrEqual(0);
        expect(discount).toBeLessThanOrEqual(subtotal);
      });

      for (const wrap of WRAP) for (const ship of SHIPPING) for (const real of REAL_SHIPPING) for (const free of [false, true]) {
        for (const how of ["PREPAID", "COD", "MAGIC"]) {
          combos += 1;
          const isMagic = how === "MAGIC";
          const chargedShip = isMagic || free ? 0 : ship;
          const realShip = isMagic ? 0 : real;
          const c = computeOrderCharge({
            subtotal, giftWrapAmount: wrap, chargedShippingAmount: chargedShip, realShippingAmount: realShip,
            discountAmount: discount, isMagic, paymentMethod: how === "COD" ? "COD" : "PREPAID", freeShippingUnlocked: free,
          });
          const label = `${how} | cart ₹${subtotal} | coupon -₹${discount} | wrap ${wrap} | ship ${chargedShip}/${realShip} | free ${free}`;

          test(`rules hold: ${label}`, () => {
            // whole rupees, in paise, never negative
            expect(Number.isInteger(c.razorpayChargeAmountPaise)).toBe(true);
            expect(c.razorpayChargeAmountPaise % 100).toBe(0);
            expect(c.razorpayChargeAmountPaise).toBeGreaterThanOrEqual(0);
            expect(c.finalAmount).toBeGreaterThanOrEqual(0);

            const base = Math.max(subtotal + wrap + chargedShip - discount, 0);
            if (c.isCOD) {
              // COD fee only on COD, waived by free shipping; the advance + the delivery balance are the whole order
              expect(c.codFee).toBe(free ? 0 : COD_FEE);
              expect(c.finalAmount).toBe(base + c.codFee);
              expect(c.codPartialAmount + c.codRemainingAmount).toBe(Math.ceil(c.finalAmount));
              expect(c.codPartialAmount).toBeLessThanOrEqual(Math.ceil(c.finalAmount));
              expect(c.razorpayChargeAmount).toBe(c.codPartialAmount);
            } else {
              // prepaid and Magic never carry a COD fee and charge the whole order online
              expect(c.codFee).toBe(0);
              expect(c.finalAmount).toBe(base);
              expect(c.razorpayChargeAmount).toBe(c.finalAmount);
              expect(c.razorpayChargeAmountPaise).toBe(Math.ceil(base) * 100);
            }

            // what the storefront shows == what the server charges (order total, before the COD advance split)
            const shown = storefrontTotal({ subtotal, giftWrapAmount: wrap, shippingAmount: chargedShip, discount, codFee: c.codFee });
            expect(shown).toBe(c.finalAmount);
          });

          if (isMagic) {
            test(`Magic line items settle to exactly the charge: ${label}`, () => {
              // a charge of ₹0 never reaches Razorpay: both controllers refuse it ("This order has nothing to pay")
              if (c.razorpayChargeAmountPaise === 0) return;
              const items = buildMagicLineItems(cartOf(lines));
              if (wrap > 0) items.push({ type: "e-commerce", sku: "gift-wrap", price: wrap * 100, offer_price: wrap * 100, tax_amount: 0, quantity: 1, name: "Gift Wrap" });
              const full = lineItemsTotalPaise(items);
              const settled = discountMagicLineItems(items, c.razorpayChargeAmountPaise);
              expect(full).toBe((subtotal + wrap) * 100);
              // Razorpay bills the line items, so they must add up to what we ask it to charge - never MORE.
              expect(settled.total).toBeLessThanOrEqual(c.razorpayChargeAmountPaise);
              // Exact whenever any line has quantity 1 (a single paisa can then be placed). When EVERY line has
              // quantity > 1 a coupon can leave a sub-rupee gap (documented in discountMagicLineItems): the charge is the
              // line-item total, a few paise under the rupee figure shown, never over and never a rupee off.
              const everyLineMultiple = lines.every((l) => l.quantity > 1) && wrap === 0;
              if (!everyLineMultiple) expect(settled.total).toBe(c.razorpayChargeAmountPaise);
              else expect(c.razorpayChargeAmountPaise - settled.total).toBeLessThan(100);
            });
          }
        }
      }
    }
  }

  test("the grid really ran a lot of combinations", () => {
    expect(combos).toBeGreaterThan(3000);
  });
});
