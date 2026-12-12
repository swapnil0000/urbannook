// Keeps the server's folder structure (AGENTS.md rule 12). Fails when a file
// lands in an old type-based folder or in a module that is not on the list.
import { readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../../", import.meta.url));
const MODULES = ["analytics", "cart", "catalog", "content", "home", "notify", "order", "payment", "promotion", "shipping", "user"];

describe("server folder structure", () => {
  it("has no type-based folders (controller/, services/, model/ ...)", () => {
    const old = ["controller", "services", "model", "validation", "utils", "middleware", "config", "cron", "template", "module", "db", "pages"];
    // Code only: services/SHIPPING_FLOW.md stays where it is (the commit hook blocks moving .md files).
    const hasCode = (dir) => existsSync(src + dir) && readdirSync(src + dir, { recursive: true }).some((f) => f.endsWith(".js"));
    expect(old.filter(hasCode)).toEqual([]);
  });

  it("gives every module folder an index.js", () => {
    expect(MODULES.filter((m) => !existsSync(src + "modules/" + m + "/index.js"))).toEqual([]);
  });

  it("keeps features in the known modules", () => {
    expect(readdirSync(src + "modules").sort()).toEqual(MODULES);
  });
});
