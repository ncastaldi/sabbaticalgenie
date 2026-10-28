import { describe, expect, it } from "vitest";

import { signInRequestSchema } from "@/lib/sign-in";

describe("signInRequestSchema", () => {
  it("accepts a pasted address with stray spaces and capitals", () => {
    expect(signInRequestSchema.parse({ email: "  Ana@Example.com " })).toEqual({
      email: "ana@example.com",
    });
  });

  it("refuses something that is not an email address", () => {
    expect(signInRequestSchema.safeParse({ email: "ana" }).success).toBe(false);
    expect(signInRequestSchema.safeParse({ email: null }).success).toBe(false);
  });
});
