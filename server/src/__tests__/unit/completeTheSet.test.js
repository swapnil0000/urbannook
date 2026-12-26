import { buildPromotionDisplayModel } from "../../modules/promotion/promotionPresentation.service.js";
import { toProductCard } from "../../modules/catalog/productCard.util.js";

const ctx = { qtyByProductVariant: new Map(), qtyByProduct: new Map(), productMeta: new Map() };
const idsFor = (rewards) =>
  buildPromotionDisplayModel({ _id: "p1", name: "Offer", rewards }, ctx, { placement: "pdp" }).rewardProductIds;

describe("Complete the set: server fields", () => {
  it("names each product an offer rewards, once, from single targets and product lists", () => {
    expect(idsFor([
      { type: "percent_off_product", value: 50, targetProductId: "stand", targetVariantSku: "A" },
      { type: "percent_off_product", value: 50, targetProductId: "stand", targetVariantSku: "B" },
      { type: "percent_off_product", value: 50, targetScope: { field: "productList", items: [{ productId: "pen" }] } },
    ])).toEqual(["stand", "pen"]);
  });

  it("names none for order, shipping and category rewards", () => {
    expect(idsFor([
      { type: "free_shipping" },
      { type: "percent_off_product", value: 10, targetScope: { field: "category", value: "decor" } },
    ])).toEqual([]);
  });

  it("list cards carry the companion ids", () => {
    expect(toProductCard({ productId: "a", comboProductIds: ["b"] }).comboProductIds).toEqual(["b"]);
  });
});
