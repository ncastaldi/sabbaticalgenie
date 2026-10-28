import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createFliptFeatureFlags } from "@/server/adapters/feature-flags";

// A real HTTP server standing in for Flipt's OFREP endpoint, so these tests
// exercise the adapter's actual request and response handling, not a mocked
// fetch. Each flag key selects one behaviour.
type Received = {
  url: string;
  headers: IncomingMessage["headers"];
  body: string;
};

let server: Server;
let baseUrl: string;
const received: Received[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      received.push({ url: req.url ?? "", headers: req.headers, body });
      const key = decodeURIComponent((req.url ?? "").split("/").pop() ?? "");
      const json = (status: number, payload: unknown) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(payload));
      };
      switch (key) {
        case "on":
          return json(200, { key, value: true, variant: "true" });
        case "off":
          return json(200, { key, value: false, variant: "false" });
        case "string-true":
          return json(200, { key, value: "true", variant: "true" });
        case "missing":
          return json(404, { key, errorCode: "FLAG_NOT_FOUND" });
        case "not-json":
          res.writeHead(200);
          return res.end("<html>proxy error page</html>");
        case "slow":
          setTimeout(() => json(200, { key, value: true }), 500);
          return;
        default:
          return json(500, {});
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

const user = { targetingKey: "user-1" };

describe("Flipt feature flags over OFREP", () => {
  it("reports an enabled boolean flag as on", async () => {
    const flags = createFliptFeatureFlags({ baseUrl });
    expect(await flags.isEnabled("on", user)).toBe(true);
  });

  it("reports a disabled flag as off", async () => {
    const flags = createFliptFeatureFlags({ baseUrl });
    expect(await flags.isEnabled("off", user)).toBe(false);
  });

  it("sends the flag key, context, environment and namespace Flipt expects", async () => {
    const flags = createFliptFeatureFlags({
      baseUrl,
      environment: "production",
      namespace: "marketplace",
    });
    received.length = 0;
    await flags.isEnabled("on", { targetingKey: "user-7", role: "employer" });

    expect(received).toHaveLength(1);
    const [request] = received;
    expect(request.url).toBe("/ofrep/v1/evaluate/flags/on");
    expect(request.headers["x-flipt-environment"]).toBe("production");
    expect(request.headers["x-flipt-namespace"]).toBe("marketplace");
    expect(JSON.parse(request.body)).toEqual({
      context: { targetingKey: "user-7", role: "employer" },
    });
  });

  describe("fails closed", () => {
    it.each([
      ["an unknown flag", "missing"],
      ["a non-boolean value", "string-true"],
      ["a response that is not JSON", "not-json"],
      ["a server error", "anything-else"],
    ])("treats %s as off", async (_label, key) => {
      const flags = createFliptFeatureFlags({ baseUrl });
      expect(await flags.isEnabled(key, user)).toBe(false);
    });

    it("treats a slow Flipt as off once the timeout passes", async () => {
      const flags = createFliptFeatureFlags({ baseUrl, timeoutMs: 50 });
      expect(await flags.isEnabled("slow", user)).toBe(false);
    });

    it("treats an unreachable Flipt as off", async () => {
      // Port 9 (discard) on loopback: nothing listens, so the connection is refused.
      const flags = createFliptFeatureFlags({ baseUrl: "http://127.0.0.1:9" });
      expect(await flags.isEnabled("on", user)).toBe(false);
    });
  });
});
