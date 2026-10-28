import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  accounts,
  candidateAvailability,
  candidateProfiles,
  coverRoles,
  employers,
  users,
  type DateRange,
} from "@/db/schema";
import { createScratchDatabase } from "./scratch-database";

// The rules in these tests are enforced by Postgres, not by a form: ADR-004
// says every cover role ends, and search relies on availability having a
// start. Each test writes through Drizzle, so the daterange conversion in
// src/db/schema.ts is exercised on the way in and out.
let scratch: Awaited<ReturnType<typeof createScratchDatabase>>;
let employerId: string;

beforeAll(async () => {
  scratch = await createScratchDatabase();
  [{ id: employerId }] = await scratch.db
    .insert(employers)
    .values({ name: "Acme" })
    .returning({ id: employers.id });
});

afterAll(async () => {
  await scratch?.drop();
});

function insertCoverRole(
  coverageWindow: DateRange,
  maxDurationWeeks: number | null = null,
) {
  return scratch.db
    .insert(coverRoles)
    .values({
      employerId,
      title: "Payroll lead",
      description: "Run monthly payroll",
      coverageWindow,
      maxDurationWeeks,
      workArrangement: "hybrid",
      countryCode: "GB",
    })
    .returning();
}

async function insertCandidate(availability: DateRange) {
  const [profile] = await scratch.db
    .insert(candidateProfiles)
    .values({
      headline: "Payroll specialist",
      workArrangements: ["remote"],
      countryCode: "GB",
    })
    .returning({ id: candidateProfiles.id });
  await scratch.db
    .insert(candidateAvailability)
    .values({ candidateProfileId: profile.id, availability });
  return profile.id;
}

// Drizzle wraps driver errors; the Postgres error, with the constraint name,
// is the cause.
const violates = (constraint: string) => ({ cause: { constraint } });

describe("daterange conversion", () => {
  it("stores an inclusive end as Postgres's exclusive upper bound, and reads it back", async () => {
    const [role] = await insertCoverRole({
      start: "2026-01-15",
      end: "2026-12-31",
    });

    const { rows } = await scratch.pool.query<{ window: string }>(
      "select coverage_window::text as window from cover_roles where id = $1",
      [role.id],
    );
    expect(rows[0].window).toBe("[2026-01-15,2027-01-01)");
    expect(role.coverageWindow).toEqual({
      start: "2026-01-15",
      end: "2026-12-31",
    });
  });
});

describe("cover_roles", () => {
  it("accepts an open end when a maximum duration is set", async () => {
    const [role] = await insertCoverRole(
      { start: "2026-03-01", end: null },
      26,
    );
    expect(role.coverageWindow.end).toBeNull();
  });

  it("rejects a role with neither an end date nor a maximum duration", async () => {
    await expect(
      insertCoverRole({ start: "2026-03-01", end: null }),
    ).rejects.toMatchObject(violates("cover_roles_has_end_or_max_duration"));
  });

  it("rejects a role with no start date", async () => {
    await expect(
      insertCoverRole({ start: null, end: "2026-06-30" }),
    ).rejects.toMatchObject(violates("cover_roles_window_has_start"));
  });

  it("rejects a maximum duration of zero weeks", async () => {
    await expect(
      insertCoverRole({ start: "2026-03-01", end: null }, 0),
    ).rejects.toMatchObject(violates("cover_roles_max_duration_positive"));
  });
});

describe("candidate_availability", () => {
  it("accepts an open-ended window", async () => {
    const profileId = await insertCandidate({ start: "2026-05-01", end: null });
    const [row] = await scratch.db
      .select()
      .from(candidateAvailability)
      .where(eq(candidateAvailability.candidateProfileId, profileId));
    expect(row.availability).toEqual({ start: "2026-05-01", end: null });
  });

  it("rejects a window with no start date", async () => {
    await expect(
      insertCandidate({ start: null, end: "2026-06-30" }),
    ).rejects.toMatchObject(violates("candidate_availability_has_start"));
  });
});

describe("overlap search", () => {
  it("finds candidates whose availability overlaps a coverage window, counting both last days", async () => {
    const endsOnFirstDay = await insertCandidate({
      start: "2025-11-01",
      end: "2026-09-01",
    });
    const openEnded = await insertCandidate({ start: "2026-12-01", end: null });
    const endsDayBefore = await insertCandidate({
      start: "2026-01-01",
      end: "2026-08-31",
    });
    const startsDayAfter = await insertCandidate({
      start: "2027-01-01",
      end: "2027-03-31",
    });

    const window: DateRange = { start: "2026-09-01", end: "2026-12-31" };
    const rows = await scratch.db
      .select({ id: candidateAvailability.candidateProfileId })
      .from(candidateAvailability)
      .where(
        sql`${candidateAvailability.availability} && ${`[${window.start},${window.end}]`}::daterange`,
      );
    const found = rows.map((row) => row.id);

    expect(found).toEqual(expect.arrayContaining([endsOnFirstDay, openEnded]));
    expect(found).not.toContain(endsDayBefore);
    expect(found).not.toContain(startsDayAfter);
  });
});

// ADR-019: no passwords, no provider photos, one owner per provider identity.
describe("auth tables", () => {
  async function insertUser(email: string) {
    const [user] = await scratch.db
      .insert(users)
      .values({ name: "", email })
      .returning({ id: users.id });
    return user.id;
  }

  it("rejects a user with a profile image", async () => {
    await expect(
      scratch.db.insert(users).values({
        name: "",
        email: "photo@example.com",
        image: "https://example.com/me.jpg",
      }),
    ).rejects.toMatchObject(violates("users_no_provider_image"));
  });

  it("rejects an account with a password", async () => {
    const userId = await insertUser("password@example.com");
    await expect(
      scratch.db.insert(accounts).values({
        userId,
        providerId: "credential",
        accountId: userId,
        password: "hunter2",
      }),
    ).rejects.toMatchObject(violates("accounts_no_password"));
  });

  it("rejects one provider identity linked to two users", async () => {
    const first = await insertUser("first@example.com");
    const second = await insertUser("second@example.com");
    const identity = { providerId: "google", accountId: "google-sub-123" };
    await scratch.db.insert(accounts).values({ userId: first, ...identity });
    await expect(
      scratch.db.insert(accounts).values({ userId: second, ...identity }),
    ).rejects.toMatchObject(violates("accounts_provider_account_unique"));
  });
});
