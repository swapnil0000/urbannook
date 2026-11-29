/**
 * setPromotionPrepaidOnly.js - make ONE promotion "prepaid orders only"
 * (or undo it), by adding / removing the condition
 *   { field: "paymentMethod", value: "prepaid" }
 * in its conditionTree. Optionally also sets exclusive:false.
 *
 * Dry run by default: prints the promotion before and after, writes nothing.
 *
 * Secrets come from Infisical only (no .env files):
 *   cd server
 *   infisical run --projectId=80b13bde-6879-405e-889f-2f9b28f4c0f4 --env=prod --path=/user/server -- \
 *     cross-env NODE_ENV=production node scripts/setPromotionPrepaidOnly.js --id <promotionId>
 *   ...same command + --apply --snapshot-taken      (write)
 *   ...same command + --undo --apply --snapshot-taken (remove the rule again)
 *   add --not-exclusive to also set exclusive:false
 *   --exclusive-only: ONLY set exclusive:false, leave the conditions alone.
 *     Safe on the current production code, no deploy needed (an exclusive
 *     offer drops every other offer in the cart, e.g. the free posters).
 *   --manual-apply / --auto-apply: ONLY set applyMode ("manual" = the shopper
 *     must tap Apply before checkout gives the offer). Old code ignores the
 *     field (offer stays automatic), so this is safe before the deploy too.
 *
 * Safety (DEPLOYMENT rules 7 + 8):
 *  - NODE_ENV must be "production" or "staging" and must match the database:
 *    the production cluster only with NODE_ENV=production, and never the
 *    other way round.
 *  - --apply needs --snapshot-taken: take Time Machine → "Take snapshot now"
 *    in admin first. The full promotion is also printed before writing.
 *  - --apply refuses while the API for that environment still runs code that
 *    does not know the paymentMethod condition. Old code treats an unknown
 *    condition as "not met", which would switch the offer off for EVERY
 *    customer. Deploy the storefront server first.
 *  - The write only lands if the promotion was not edited in between
 *    (matched on updatedAt).
 *
 * Note: if someone later edits this promotion in an admin editor that does
 * not know the paymentMethod condition, the rule may be dropped. Re-run the
 * dry run after any admin edit.
 */
import mongoose from "mongoose";
import { pathToFileURL } from "url";

export const PREPAID_LEAF = Object.freeze({ field: "paymentMethod", value: "prepaid" });
const isPaymentLeaf = (node) => !!node && !node.op && node.field === "paymentMethod";
const isAndGroup = (node) => !!node && !!node.op && node.op !== "OR" && node.op !== "NOT";

/** conditionTree with the prepaid rule added (unchanged when it is already there at the top level). */
export function addPrepaidRule(tree) {
  if (!tree) return { op: "AND", children: [{ ...PREPAID_LEAF }] };
  if (isPaymentLeaf(tree)) return tree;
  if (isAndGroup(tree)) {
    if ((tree.children || []).some(isPaymentLeaf)) return tree;
    return { ...tree, children: [...(tree.children || []), { ...PREPAID_LEAF }] };
  }
  return { op: "AND", children: [tree, { ...PREPAID_LEAF }] };
}

/** conditionTree with the top-level paymentMethod rule removed; an AND of one left becomes that one condition. */
export function removePrepaidRule(tree) {
  if (isPaymentLeaf(tree)) return null;
  if (!isAndGroup(tree)) return tree;
  const children = (tree.children || []).filter((c) => !isPaymentLeaf(c));
  if (children.length === (tree.children || []).length) return tree;
  return children.length === 1 ? children[0] : { ...tree, children };
}

// Database host without credentials, e.g. "urbanookcluster.xxxx.mongodb.net".
export const dbHost = (uri) => {
  try { return new URL(String(uri).replace(/^mongodb\+srv:/, "https:").replace(/^mongodb:/, "http:")).hostname; } catch { return ""; }
};
const PROD_CLUSTER = "urbanookcluster.";
export function envMatchesDb(nodeEnv, host) {
  if (!host) return false;
  const isProdDb = host.startsWith(PROD_CLUSTER);
  if (nodeEnv === "production") return isProdDb;
  if (nodeEnv === "staging") return !isProdDb;
  return false;
}

const API = { production: "https://api.urbannook.in/api/v1", staging: "https://api-staging.urbannook.online/api/v1" };

// The deployed API understands the rule when its product display returns `prepaidOnly`.
async function liveApiKnowsPrepaidRule(nodeEnv, promotion) {
  const firstProduct = JSON.stringify(promotion.conditionTree || {}).match(/"productId":"([^"]+)"/)?.[1];
  if (!firstProduct) return { ok: false, why: "no product in the condition to check the API with" };
  const res = await fetch(`${API[nodeEnv]}/promotions/display/product/${encodeURIComponent(firstProduct)}`);
  if (!res.ok) return { ok: false, why: `API answered ${res.status}` };
  const promos = (await res.json())?.data?.promotions || [];
  return promos.some((p) => "prepaidOnly" in p) ? { ok: true } : { ok: false, why: `${API[nodeEnv]} still runs the old code (no prepaidOnly field)` };
}

const arg = (name) => process.argv.includes(name);
const argValue = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  const id = argValue("--id");
  const apply = arg("--apply");
  const undo = arg("--undo");
  const applyMode = arg("--manual-apply") ? "manual" : arg("--auto-apply") ? "auto" : null;
  if (arg("--manual-apply") && arg("--auto-apply")) throw new Error("Pick one of --manual-apply / --auto-apply");
  // settings only: leave the conditions alone
  const exclusiveOnly = arg("--exclusive-only") || Boolean(applyMode);
  const notExclusive = arg("--exclusive-only") || arg("--not-exclusive");
  if (exclusiveOnly && undo) throw new Error("--exclusive-only / --manual-apply / --auto-apply cannot be combined with --undo");
  const nodeEnv = process.env.NODE_ENV;
  const host = dbHost(process.env.DB_URI);

  if (!id || !/^[a-f0-9]{24}$/i.test(id)) throw new Error("Pass --id <24-char promotion _id>");
  if (!process.env.DB_URI || !process.env.DB_NAME) throw new Error("DB_URI / DB_NAME missing - run through `infisical run` (see header)");
  if (!envMatchesDb(nodeEnv, host)) throw new Error(`NODE_ENV=${nodeEnv || "(unset)"} does not match database host ${host || "(unknown)"} - refusing`);
  if (apply && !arg("--snapshot-taken")) throw new Error("--apply needs --snapshot-taken (Time Machine → Take snapshot now, first)");

  console.log(`Environment: ${nodeEnv}  Database: ${process.env.DB_NAME} @ ${host}`);
  await mongoose.connect(`${process.env.DB_URI}/${process.env.DB_NAME}`);
  try {
    const Promotions = mongoose.connection.collection("promotions");
    const before = await Promotions.findOne({ _id: new mongoose.Types.ObjectId(id) });
    if (!before) throw new Error(`No promotion ${id}`);

    const conditionTree = exclusiveOnly ? before.conditionTree : undo ? removePrepaidRule(before.conditionTree) : addPrepaidRule(before.conditionTree);
    const set = { conditionTree, ...(notExclusive ? { exclusive: false } : {}), ...(applyMode ? { applyMode } : {}) };
    const changed = JSON.stringify(conditionTree) !== JSON.stringify(before.conditionTree) || (notExclusive && before.exclusive !== false)
      || (applyMode && (before.applyMode || "auto") !== applyMode);

    console.log(`\nPromotion "${before.name}" (${id}) isActive=${before.isActive} exclusive=${before.exclusive} applyMode=${before.applyMode || "auto"}`);
    console.log("\nFULL DOCUMENT BEFORE (keep this as a backup):\n" + JSON.stringify(before, null, 2));
    console.log("\nconditionTree AFTER:\n" + JSON.stringify(conditionTree, null, 2));
    if (notExclusive) console.log(`exclusive AFTER: false`);
    if (applyMode) console.log(`applyMode AFTER: ${applyMode}`);
    if (!changed) { console.log("\nNothing to change."); return; }
    if (!apply) { console.log("\nDRY RUN - nothing written. Add --apply --snapshot-taken to write."); return; }

    if (!undo && !exclusiveOnly) {
      const live = await liveApiKnowsPrepaidRule(nodeEnv, before);
      if (!live.ok) throw new Error(`Refusing to add the rule: ${live.why}. Deploy the storefront server first.`);
    }
    const result = await Promotions.updateOne(
      { _id: before._id, updatedAt: before.updatedAt },
      { $set: { ...set, updatedAt: new Date(), updatedBy: "script:setPromotionPrepaidOnly" } },
    );
    if (result.modifiedCount !== 1) throw new Error("Not written: the promotion changed meanwhile. Run the dry run again.");
    const what = applyMode ? `applyMode is now ${applyMode}${notExclusive ? ", exclusive false" : ""}.` : exclusiveOnly ? "exclusive is now false." : undo ? "Prepaid rule removed." : "Offer is now prepaid orders only.";
    console.log(`\nWritten. ${what} The server reads promotions live (no cache), so it applies on the next request.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(`\n✖ ${e.message}`); process.exit(1); });
}
