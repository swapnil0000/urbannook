import mongoose from "mongoose";

// What shoppers typed in the header search: one row per IST day and keyword, with
// a count. No user, device or IP is stored. Read by the admin panel.
const searchTermSchema = new mongoose.Schema(
  { day: { type: String, required: true }, term: { type: String, required: true }, count: { type: Number, default: 0 }, results: { type: Number, default: 0 } },
  { timestamps: true, collection: "searchterms" },
);
searchTermSchema.index({ day: 1, term: 1 }, { unique: true });

export default mongoose.models.SearchTerm || mongoose.model("SearchTerm", searchTermSchema);
