import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import * as schema from "@/db/schema";

// ADR-005: some data is never collected, so no column may exist for it. A
// column that seems to need one of these words needs a new ADR first, and
// then an explicit exception here, not a rename that slips past the check.
const FORBIDDEN_WORDS = [
  "ssn",
  "social security",
  "medical",
  "diagnosis",
  "diagnoses",
  "health",
  "leave",
  "reason",
];

// Split camelCase and snake_case into lowercase words, so "leaveType" and
// "leave_type" are both caught but "businessName" is not mistaken for "ssn".
function words(name: string): string {
  return ` ${name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .toLowerCase()} `;
}

const tables = (Object.values(schema) as unknown[])
  .filter((value): value is PgTable => is(value, PgTable))
  .map((table) => getTableConfig(table));

describe("schema (ADR-005)", () => {
  it("is scanned in full", () => {
    // Guards the scan itself: if no tables were found, the next test would
    // pass without checking anything.
    expect(tables.map((t) => t.name).sort()).toEqual([
      "accounts",
      "candidate_availability",
      "candidate_profiles",
      "candidate_skills",
      "cover_role_skills",
      "cover_roles",
      "employer_members",
      "employers",
      "passkeys",
      "sessions",
      "skills",
      "users",
      "verifications",
    ]);
  });

  it("has no column for an SSN, a medical detail, or a leave reason", () => {
    const offending = tables.flatMap((table) =>
      [table.name, ...table.columns.map((column) => column.name)]
        .filter((name) =>
          FORBIDDEN_WORDS.some((word) => words(name).includes(` ${word} `)),
        )
        .map((name) => `${table.name}: ${name}`),
    );
    expect(offending).toEqual([]);
  });
});
