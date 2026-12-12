/**
 * Order / cart lines must resolve to the variant the shopper chose — by sku, exact name or the same
 * name with different spacing — and NEVER silently to another variant (that used to charge the
 * first variant's price for renamed variants).
 */
import { findVariant, normVariantName, resolveOrderVariant } from "../../modules/catalog/variantMatch.js";

const product = {
  productName: "Anime LED Katana Collection",
  variantDetails: [
    { variantName: "Ichigo LED (Red) Katana", sku: "ANILEDICHS", variantPrice: 3099 },
    { variantName: "Muichiro Tokito LED ( Blue ) Katana", sku: "ANILEDMUIS", variantPrice: 3199 },
    { variantName: "Yoriichi LED (Red) Katana", sku: "ANILEDTSUS", variantPrice: 3199 },
  ],
};
const err = (m) => new Error(m);

describe("variant matching", () => {
  test("sku wins, even when the stored name is an old one", () => {
    expect(findVariant(product, { sku: "ANILEDTSUS", name: "Yoriichi LED Katana" }).variantName).toBe("Yoriichi LED (Red) Katana");
  });
  test("exact name, then the same name ignoring spacing and case", () => {
    expect(findVariant(product, { name: "Ichigo LED (Red) Katana" }).sku).toBe("ANILEDICHS");
    expect(findVariant(product, { name: "Muichiro Tokito LED (Blue) Katana" }).sku).toBe("ANILEDMUIS");
    expect(findVariant({ variantDetails: [{ variantName: "Muichiro Tokito LED (Blue) Katana", sku: "M" }] }, { name: "Muichiro Tokito LED ( Blue ) Katana" }).sku).toBe("M");
    expect(normVariantName("  Zoro  Enma ( White )  Katana ")).toBe("zoro enma (white) katana");
  });
  test("an unknown name resolves to nothing — never to the first variant", () => {
    expect(findVariant(product, { name: "Yoriichi LED Katana" })).toBeNull();
    expect(findVariant(product, { sku: "GONE", name: "Tanjiro LED Katana" })).toBeNull();
  });
  test("order lines: unknown option is refused with a readable message; N/A keeps the old single-design path", () => {
    expect(() => resolveOrderVariant(product, { name: "Yoriichi LED Katana" }, err)).toThrow(/Anime LED Katana Collection — Yoriichi LED Katana" is no longer available/);
    expect(resolveOrderVariant(product, { name: "N/A" }, err)).toBeNull();
    expect(resolveOrderVariant(product, { name: "N/A", sku: "GONE" }, err)).toBeNull();
    expect(resolveOrderVariant({ productName: "Lamp", variantDetails: [] }, { name: "Blue" }, err)).toBeNull();
    expect(resolveOrderVariant(product, { name: "Muichiro Tokito LED (Blue) Katana" }, err).sku).toBe("ANILEDMUIS");
  });
  test("a variant literally named like a placeholder still matches exactly", () => {
    expect(findVariant({ variantDetails: [{ variantName: "Standard Variant", sku: "S" }] }, { name: "Standard Variant" }).sku).toBe("S");
  });
});
