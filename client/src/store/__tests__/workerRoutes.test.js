import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

// The website Worker answers a direct link or a refresh. A route React knows but the Worker doesn't
// gets the not-found page (HTTP 404) until the app loads: it happened to /offers and /orders/<id>.
const ROOT = path.resolve(process.cwd(), fs.existsSync("client") ? "." : "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

const routes = read("client/src/store/AppRoutes.jsx")
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, "") // commented-out routes
  .match(/path="\/[^"]*"/g)
  .map((m) => m.slice(6, -1))
  .filter((p) => !p.startsWith("/dev/")); // only exists in `vite dev`

const block = read("infra/cloudflare/urbannook-s3-proxy-prod.js").match(/const APP_ROUTES = (\[[\s\S]*?\n\]);/)[1];
const appRoutes = new Function(`return ${block}`)();
const known = (p) => appRoutes.some((re) => re.test(p));

describe("website Worker APP_ROUTES", () => {
  it.each(routes)("knows %s", (route) => {
    expect(known(route.replace(/:\w+/g, "x1").replace("*", "x1"))).toBe(true);
  });

  it("still treats an unknown URL as not found", () => {
    expect(known("/random")).toBe(false);
    expect(known("/orders/a/b")).toBe(false);
  });
});
