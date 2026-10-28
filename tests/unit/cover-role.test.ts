import { describe, expect, it } from "vitest";
import type { z } from "zod";

import { workArrangement } from "@/db/schema";
import { coverRoleInputSchema, WORK_ARRANGEMENTS } from "@/lib/cover-role";
import { dateRangeSchema } from "@/lib/date-range";

const validRole = {
  title: "Payroll lead",
  description: "Run monthly payroll",
  coverageWindow: { start: "2026-03-01", end: "2026-08-31" },
  workArrangement: "hybrid",
  countryCode: "GB",
};

// The path of the first issue, so each test checks *which* rule fired.
function failedPath(input: unknown, schema: z.ZodType = coverRoleInputSchema) {
  const result = schema.safeParse(input);
  expect(result.success).toBe(false);
  return result.error?.issues[0].path.join(".");
}

describe("dateRangeSchema", () => {
  it("accepts an open end and a one-day range", () => {
    expect(
      dateRangeSchema.safeParse({ start: "2026-05-01", end: null }).success,
    ).toBe(true);
    expect(
      dateRangeSchema.safeParse({ start: "2026-05-01", end: "2026-05-01" })
        .success,
    ).toBe(true);
  });

  it("rejects an end before the start", () => {
    expect(
      failedPath({ start: "2026-05-01", end: "2026-04-30" }, dateRangeSchema),
    ).toBe("end");
  });

  it("rejects a date that doesn't exist", () => {
    expect(
      failedPath({ start: "2026-02-30", end: null }, dateRangeSchema),
    ).toBe("start");
  });
});

describe("coverRoleInputSchema", () => {
  it("accepts a role with an end date and normalizes its text", () => {
    const role = coverRoleInputSchema.parse({
      ...validRole,
      title: "  Payroll lead  ",
      city: "   ",
      countryCode: "gb",
    });
    expect(role).toMatchObject({
      title: "Payroll lead",
      city: null,
      region: null,
      countryCode: "GB",
      maxDurationWeeks: null,
    });
  });

  it("accepts an open end when a maximum duration is given", () => {
    expect(
      coverRoleInputSchema.safeParse({
        ...validRole,
        coverageWindow: { start: "2026-03-01", end: null },
        maxDurationWeeks: 26,
      }).success,
    ).toBe(true);
  });

  it("rejects a role with neither an end date nor a maximum duration (ADR-004)", () => {
    expect(
      failedPath({
        ...validRole,
        coverageWindow: { start: "2026-03-01", end: null },
      }),
    ).toBe("maxDurationWeeks");
  });

  it("rejects a non-positive maximum duration", () => {
    expect(
      failedPath({
        ...validRole,
        coverageWindow: { start: "2026-03-01", end: null },
        maxDurationWeeks: 0,
      }),
    ).toBe("maxDurationWeeks");
  });

  it("rejects a country code that isn't two letters", () => {
    expect(failedPath({ ...validRole, countryCode: "GBR" })).toBe(
      "countryCode",
    );
  });

  it("drops a field the contract doesn't define, such as a leave reason (ADR-005)", () => {
    const role = coverRoleInputSchema.parse({
      ...validRole,
      leaveReason: "parental",
    });
    expect(role).not.toHaveProperty("leaveReason");
  });
});

describe("work arrangements", () => {
  it("match the database enum", () => {
    expect([...WORK_ARRANGEMENTS]).toEqual(workArrangement.enumValues);
  });
});
