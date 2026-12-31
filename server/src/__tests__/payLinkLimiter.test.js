import { describe, it, expect } from "@jest/globals";
import express from "express";
import request from "supertest";
import { payLinkLimiter } from "../shared/middleware/rateLimiter.middleware.js";

// Behind Cloudflare every customer can arrive from the same address: one must not use up another's calls.
describe("payment link rate limit", () => {
  it("counts each customer on their own", async () => {
    const app = express();
    app.get("/", payLinkLimiter, (_req, res) => res.sendStatus(200));
    const server = app.listen(0);
    try {
      const from = (ip) => request(server).get("/").set("CF-Connecting-IP", ip).then((r) => r.status);
      for (let i = 0; i < 200; i += 1) await from("203.0.113.1");
      expect(await from("203.0.113.1")).toBe(429);
      expect(await from("203.0.113.2")).toBe(200);
      expect(await from("2001:db8::1")).toBe(200);
      expect((await request(server).get("/")).status).toBe(200); // no Cloudflare (local)
    } finally {
      server.close();
    }
  });
});
