import mongoose from "mongoose";

// Read-only view of the admin panel's `categories` collection. The admin repo
// (urbannook-admin/server/models/category.model.js) owns the full schema and
// all writes; the storefront only reads name/slug/image/order and the
// subcategories (name/slug/order) for /category/:slug[/:sub] pages. strict:false so admin-side fields we don't list here
// are never stripped if a document is ever loaded through this model.
const categorySchema = new mongoose.Schema(
  {
    name: { type: String },
    slug: { type: String },
    categoryId: { type: String },
    image: { type: String, default: "" },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    // Sub-category pages + Shop All sub rows (category.util.js buildSubcategories).
    showSubcategories: { type: Boolean, default: false },
    subcategories: [{ _id: false, name: String, slug: String, displayOrder: Number, previousUrlSlugs: [String] }],
  },
  { strict: false, timestamps: true },
);

const Category = mongoose.model("Category", categorySchema);
export default Category;
