import { describe, it, expect } from "@jest/globals";
import { variantOfferFor, withVariantOffers } from "../../modules/promotion/variantOffer.util.js";

const LED = "led-product";
const items = (...skus) => skus.map((variantSku) => ({ productId: LED, variantSku }));
const promo = (over = {}) => ({
  _id: "p1",
  conditionTree: { field: "productList", items: items("A", "B"), minQuantity: 1, countMode: "qty" },
  rewards: [{ type: "flat_off_product", value: 200, targetScope: { field: "productList", items: items("A", "B") } }],
  ...over,
});

describe("variantOfferFor", () => {
  it("returns the variants and the rupees off for a productList flat offer", () => {
    expect(variantOfferFor(promo(), LED)).toEqual({ skus: ["A", "B"], flatOff: 200 });
  });

  it("ignores other products' items", () => {
    expect(variantOfferFor(promo(), "other")).toBeNull();
  });

  it("only counts variants that are in both the condition and the reward", () => {
    const p = promo({ rewards: [{ type: "flat_off_product", value: 200, targetScope: { field: "productList", items: items("B", "C") } }] });
    expect(variantOfferFor(p, LED)).toEqual({ skus: ["B"], flatOff: 200 });
  });

  it("is null when more than one unit is needed, or the reward is not a flat amount", () => {
    expect(variantOfferFor(promo({ conditionTree: { field: "productList", items: items("A"), minQuantity: 2 } }), LED)).toBeNull();
    expect(variantOfferFor(promo({ rewards: [{ type: "percent_off_product", value: 10, targetScope: { field: "productList", items: items("A") } }] }), LED)).toBeNull();
  });

  it("is null for a whole-product condition (no variant list)", () => {
    expect(variantOfferFor(promo({ conditionTree: { field: "product", productId: LED, minQuantity: 1 } }), LED)).toBeNull();
  });
});

describe("withVariantOffers", () => {
  it("adds variantOffer only to the matching entry", () => {
    const out = withVariantOffers([{ id: "p1" }, { id: "p2" }], [promo(), { _id: "p2", conditionTree: { field: "product" }, rewards: [] }], LED);
    expect(out[0].variantOffer).toEqual({ skus: ["A", "B"], flatOff: 200 });
    expect(out[1].variantOffer).toBeUndefined();
  });
});
