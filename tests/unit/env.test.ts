import { describe, expect, it } from "vitest";

import { parseAuthEnv } from "@/lib/env";

const valid = {
  BETTER_AUTH_SECRET: "a".repeat(64),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("parseAuthEnv", () => {
  it("reads ADMIN_EMAILS as a trimmed, lowercased list", () => {
    const env = parseAuthEnv({
      ...valid,
      ADMIN_EMAILS: " Admin@Example.com, ops@example.com ,",
    });
    expect(env.ADMIN_EMAILS).toEqual(["admin@example.com", "ops@example.com"]);
  });

  it("means no admins when ADMIN_EMAILS is unset or blank", () => {
    expect(parseAuthEnv(valid).ADMIN_EMAILS).toEqual([]);
    expect(
      parseAuthEnv({ ...valid, ADMIN_EMAILS: " , " }).ADMIN_EMAILS,
    ).toEqual([]);
  });

  it("refuses an ADMIN_EMAILS entry that is not an email", () => {
    expect(() =>
      parseAuthEnv({ ...valid, ADMIN_EMAILS: "admin@example.com, nobody" }),
    ).toThrow(/ADMIN_EMAILS/);
  });

  it("refuses a short or missing secret", () => {
    expect(() =>
      parseAuthEnv({ ...valid, BETTER_AUTH_SECRET: "too-short" }),
    ).toThrow(/BETTER_AUTH_SECRET/);
    expect(() =>
      parseAuthEnv({ BETTER_AUTH_URL: valid.BETTER_AUTH_URL }),
    ).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("accepts only a known MAGIC_LINK_DELIVERY, and leaves it unset by default", () => {
    expect(parseAuthEnv(valid).MAGIC_LINK_DELIVERY).toBeUndefined();
    expect(
      parseAuthEnv({ ...valid, MAGIC_LINK_DELIVERY: "console" })
        .MAGIC_LINK_DELIVERY,
    ).toBe("console");
    expect(() =>
      parseAuthEnv({ ...valid, MAGIC_LINK_DELIVERY: "logs" }),
    ).toThrow(/MAGIC_LINK_DELIVERY/);
  });

  it("refuses a non-http BETTER_AUTH_URL", () => {
    expect(() =>
      parseAuthEnv({ ...valid, BETTER_AUTH_URL: "ftp://example.com" }),
    ).toThrow(/BETTER_AUTH_URL/);
  });
});
