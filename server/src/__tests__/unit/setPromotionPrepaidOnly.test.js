// scripts/setPromotionPrepaidOnly.js - the parts that decide what gets written.
import { describe, it, expect } from "@jest/globals";
import { addPrepaidRule, removePrepaidRule, dbHost, envMatchesDb, PREPAID_LEAF } from "../../../scripts/setPromotionPrepaidOnly.js";
import { evaluateConditionTree, buildCartContext, conditionRequiresPrepaid, evaluatePromotions } from "../../modules/promotion/promotionEngine.util.js";

const KATANA = "3e23e89b-16ad-42a1-8251-78bd047a84e9";
// the live Exclusive Flash Sale condition, as saved in admin
const LIVE = { field: "product", operator: "gte", value: 0, productId: KATANA, variantSku: "" };
const cart = (paymentMethod) => buildCartContext([{ productId: KATANA, quantity: 1 }], { paymentMethod });

describe("addPrepaidRule / removePrepaidRule", () => {
  it("live flash sale: wraps the katana condition in AND with the prepaid rule", () => {
    const tree = addPrepaidRule(LIVE);
    expect(tree).toEqual({ op: "AND", children: [LIVE, PREPAID_LEAF] });
    expect(conditionRequiresPrepaid(tree)).toBe(true);
    expect(evaluateConditionTree(tree, cart("PREPAID"))).toBe(true);
    expect(evaluateConditionTree(tree, cart("COD"))).toBe(false);
  });

  it("running it twice changes nothing", () => {
    const once = addPrepaidRule(LIVE);
    expect(addPrepaidRule(once)).toBe(once);
  });

  it("an existing AND group gets one more child; an OR group is wrapped", () => {
    const and = { op: "AND", children: [LIVE] };
    expect(addPrepaidRule(and)).toEqual({ op: "AND", children: [LIVE, PREPAID_LEAF] });
    const or = { op: "OR", children: [LIVE] };
    expect(addPrepaidRule(or)).toEqual({ op: "AND", children: [or, PREPAID_LEAF] });
  });

  it("undo gives back the original condition", () => {
    expect(removePrepaidRule(addPrepaidRule(LIVE))).toEqual(LIVE);
    const and = { op: "AND", children: [LIVE, { field: "cartSubtotal", operator: "gte", value: 999 }] };
    expect(removePrepaidRule(addPrepaidRule(and))).toEqual(and);
    expect(removePrepaidRule(LIVE)).toBe(LIVE);
  });
});

describe("environment / database guard", () => {
  it("reads the host without credentials", () => {
    expect(dbHost("mongodb+srv://user:secret@urbanookcluster.abc.mongodb.net")).toBe("urbanookcluster.abc.mongodb.net");
    expect(dbHost("")).toBe("");
  });
  it("production only on the production cluster, staging never on it", () => {
    expect(envMatchesDb("production", "urbanookcluster.abc.mongodb.net")).toBe(true);
    expect(envMatchesDb("production", "urbannook-dev-cluster.x.mongodb.net")).toBe(false);
    expect(envMatchesDb("staging", "urbanookcluster.abc.mongodb.net")).toBe(false);
    expect(envMatchesDb("staging", "urbannook-staging.x.mongodb.net")).toBe(true);
    expect(envMatchesDb(undefined, "urbanookcluster.abc.mongodb.net")).toBe(false);
    expect(envMatchesDb("development", "urbannook-dev-cluster.x.mongodb.net")).toBe(false);
  });
});

// "FREE Anime Posters" on a wooden katana: blocked only by the flash sale's exclusive:true.
describe("free posters with the flash sale", () => {
  const items = [{ productId: KATANA, quantity: 1, variantSku: "ANIKATSHUS" }];
  const flash = (exclusive) => ({ _id: "flash", name: "Exclusive Flash Sale", exclusive, stackable: true, priority: 0, promotionGroup: "", linkedCouponCode: "", conditionTree: LIVE,
    rewards: [{ type: "flat_off_product", targetProductId: KATANA, targetVariantSku: "", targetScope: { value: "" }, value: 100 }] });
  const posters = { _id: "posters", name: "FREE Anime Posters", exclusive: false, stackable: true, priority: 0, promotionGroup: "", linkedCouponCode: "",
    conditionTree: { field: "product", operator: "gte", minQuantity: 1, productId: KATANA, variantSku: "" },
    rewards: [{ type: "free_product", targetProductId: "poster-set", targetVariantSku: "", quantity: 1 }] };
  const run = (exclusive) => evaluatePromotions(items, cart("PREPAID"), [flash(exclusive), posters]);

  it("exclusive: true (as saved today) - posters dropped", () => {
    expect(run(true).freeGifts.map((g) => g.name)).toEqual([]);
  });
  it("exclusive: false - posters AND ₹100 off", () => {
    const r = run(false);
    expect(r.freeGifts.map((g) => g.name)).toEqual(["FREE Anime Posters"]);
    expect(r.discountCandidatesByProduct.get(KATANA)?.some((c) => c.ruleId === "flash" && c.value === 100)).toBe(true);
  });
});
