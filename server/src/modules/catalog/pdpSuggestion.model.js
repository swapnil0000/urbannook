import mongoose from "mongoose";

// "You may also like" chosen in the admin panel, per design (collection written by
// urbannook-admin, read-only here). A design without a row uses the automatic order.
const pdpSuggestionSchema = new mongoose.Schema(
  { sku: String, productId: String, items: [String], showRest: Boolean },
  { collection: "pdpsuggestions", autoIndex: false },
);

export default mongoose.models.PdpSuggestion || mongoose.model("PdpSuggestion", pdpSuggestionSchema);
