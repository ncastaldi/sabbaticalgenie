/**
 * Drizzle schema: every table, as TypeScript. `pnpm db:generate` diffs this
 * file against src/db/migrations/ and writes the next migration.
 *
 * The extensions search needs (pg_trgm, btree_gist) are enabled by the first,
 * hand-written migration, since Drizzle's schema has no way to declare an
 * extension.
 *
 * Never add a column for an SSN, a medical detail, or the reason someone is on
 * leave (ADR-005). src/db/README.md explains why.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Primary keys are UUIDv7 (Postgres 18): time-ordered, so inserts stay
// index-local, and ids in URLs reveal nothing sequential about volume.
const id = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);

const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();

/**
 * A date range as the app sees it: ISO dates (YYYY-MM-DD), both ends
 * inclusive, `null` for an unbounded end. "Inclusive" because people say
 * "covered until 30 June", meaning the 30th is a working day.
 */
export type DateRange = { start: string | null; end: string | null };

const DAY_MS = 86_400_000;

function shiftDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * Postgres `daterange`. Postgres canonicalizes every daterange to `[lower,
 * upper)`, so the stored upper bound is the day *after* the last covered day.
 * The conversion lives here so no caller has to remember the off-by-one.
 */
export const daterange = customType<{ data: DateRange; driverData: string }>({
  dataType() {
    return "daterange";
  },
  toDriver({ start, end }) {
    return `[${start ?? ""},${end ?? ""}]`;
  },
  fromDriver(value) {
    // An empty range has no dates at all. No column here should hold one, so
    // fail loudly rather than invent bounds.
    if (value === "empty") {
      throw new Error("Unexpected empty daterange");
    }
    const [lower, upper] = value.slice(1, -1).split(",");
    return {
      start: lower === "" ? null : lower,
      end: upper === "" ? null : shiftDays(upper, -1),
    };
  },
});

/** Where the work happens. A hard filter in search (ADR-003). */
export const workArrangement = pgEnum("work_arrangement", [
  "onsite",
  "hybrid",
  "remote",
]);

/**
 * A skill's standing in the taxonomy. Candidates pick from `canonical` skills;
 * a string they suggest is stored as `suggested` until an admin reviews it
 * (concept spec section 9: strict, with a soft fallback).
 */
export const skillStatus = pgEnum("skill_status", ["canonical", "suggested"]);

/**
 * The skills taxonomy. Which external taxonomy seeds it (ESCO, O*NET, ...) is
 * still open (CLAUDE.md, open question 12); `source` and `externalId` hold
 * that link once chosen, and stay null for skills added here.
 */
export const skills = pgTable(
  "skills",
  {
    id: id(),
    slug: text().notNull().unique(),
    label: text().notNull(),
    status: skillStatus().notNull().default("suggested"),
    source: text(),
    externalId: text(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("skills_source_external_id_unique").on(t.source, t.externalId),
    // Typo-tolerant lookup as people type a skill (ADR-003).
    index("skills_label_trgm_idx").using("gin", t.label.op("gin_trgm_ops")),
  ],
);

/**
 * An organization that posts cover roles. The users who may act for it are
 * its members, below.
 */
export const employers = pgTable("employers", {
  id: id(),
  name: text().notNull(),
  createdAt: createdAt(),
});

/**
 * What a member may do for an employer. Owners manage the membership; how
 * members are invited (and at which email domain) is ADR-018's to settle.
 */
export const employerRole = pgEnum("employer_role", ["owner", "member"]);

/**
 * A user who acts for an employer. Our own table rather than Better Auth's
 * organization plugin, whose `organizations` table would duplicate
 * `employers` before ADR-018's invitation rules are designed (ADR-019
 * addendum). Nothing here points at the user's candidate profile, and nothing
 * employer-facing may join the two (ADR-019).
 */
export const employerMembers = pgTable(
  "employer_members",
  {
    employerId: uuid()
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: employerRole().notNull().default("member"),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.employerId, t.userId] }),
    index("employer_members_user_id_idx").on(t.userId),
  ],
);

/** Postgres `tsvector`, only ever read by search queries, never by the app. */
const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

/**
 * A fixed-term role an employer needs covered. It describes the role and its
 * coverage window, and never why the person it covers is away (ADR-005).
 *
 * Every cover role ends (ADR-004): the window has a start, and either an end
 * date or a maximum duration for when the end is not yet known. The database
 * enforces this, not just the form.
 */
export const coverRoles = pgTable(
  "cover_roles",
  {
    id: id(),
    employerId: uuid()
      .notNull()
      .references(() => employers.id, { onDelete: "cascade" }),
    title: text().notNull(),
    description: text().notNull(),
    coverageWindow: daterange().notNull(),
    maxDurationWeeks: integer(),
    workArrangement: workArrangement().notNull(),
    // Distance search is deferred until geocoding has an adapter; these are
    // plain facts shown on the role and matched exactly for now.
    city: text(),
    region: text(),
    countryCode: char({ length: 2 }).notNull(),
    // Title outranks description in keyword relevance (ts_rank_cd, ADR-003).
    searchVector: tsvector().generatedAlwaysAs(
      sql`setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', description), 'B')`,
    ),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "cover_roles_window_has_start",
      sql`not isempty(${t.coverageWindow}) and not lower_inf(${t.coverageWindow})`,
    ),
    check(
      "cover_roles_has_end_or_max_duration",
      sql`not upper_inf(${t.coverageWindow}) or ${t.maxDurationWeeks} is not null`,
    ),
    check("cover_roles_max_duration_positive", sql`${t.maxDurationWeeks} > 0`),
    check(
      "cover_roles_country_code_format",
      sql`${t.countryCode} ~ '^[A-Z]{2}$'`,
    ),
    index("cover_roles_employer_id_idx").on(t.employerId),
    // Overlap search on the coverage window (`&&`, ADR-003).
    index("cover_roles_coverage_window_idx").using("gist", t.coverageWindow),
    index("cover_roles_search_vector_idx").using("gin", t.searchVector),
  ],
);

/**
 * The skills a cover role asks for. `required` separates must-haves from
 * nice-to-haves, so search can state "4 of 5 required skills" as a fact.
 */
export const coverRoleSkills = pgTable(
  "cover_role_skills",
  {
    coverRoleId: uuid()
      .notNull()
      .references(() => coverRoles.id, { onDelete: "cascade" }),
    // Restrict: retiring a skill must not silently strip it from live roles.
    skillId: uuid()
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    required: boolean().notNull().default(true),
  },
  (t) => [
    primaryKey({ columns: [t.coverRoleId, t.skillId] }),
    index("cover_role_skills_skill_id_idx").on(t.skillId),
  ],
);

/**
 * A candidate's profile as employers search it. It holds no identifying data:
 * the owning user's name and email, and later fields such as current employer,
 * stay hidden until the candidate approves a reveal (ADR-013), so search must
 * never select through `userId` to the user. Location is coarse (region and
 * country) for the same reason.
 */
export const candidateProfiles = pgTable(
  "candidate_profiles",
  {
    id: id(),
    // One profile per user; deleting the account deletes it (ADR-019).
    userId: uuid()
      .notNull()
      .unique("candidate_profiles_user_id_unique")
      .references(() => users.id, { onDelete: "cascade" }),
    headline: text().notNull(),
    summary: text(),
    // The arrangements the candidate will accept; at least one.
    workArrangements: workArrangement().array().notNull(),
    region: text(),
    countryCode: char({ length: 2 }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "candidate_profiles_work_arrangements_not_empty",
      sql`cardinality(${t.workArrangements}) > 0`,
    ),
    check(
      "candidate_profiles_country_code_format",
      sql`${t.countryCode} ~ '^[A-Z]{2}$'`,
    ),
  ],
);

/**
 * When a candidate can work. One row per window, so availability can have
 * gaps. The start is required; an open end means "available from this date
 * on" (concept spec section 9).
 */
export const candidateAvailability = pgTable(
  "candidate_availability",
  {
    id: id(),
    candidateProfileId: uuid()
      .notNull()
      .references(() => candidateProfiles.id, { onDelete: "cascade" }),
    availability: daterange().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "candidate_availability_has_start",
      sql`not isempty(${t.availability}) and not lower_inf(${t.availability})`,
    ),
    index("candidate_availability_profile_id_idx").on(t.candidateProfileId),
    // Overlap search against a cover role's coverage window (`&&`, ADR-003).
    index("candidate_availability_availability_idx").using(
      "gist",
      t.availability,
    ),
  ],
);

/** The skills a candidate has, from the taxonomy. */
export const candidateSkills = pgTable(
  "candidate_skills",
  {
    candidateProfileId: uuid()
      .notNull()
      .references(() => candidateProfiles.id, { onDelete: "cascade" }),
    skillId: uuid()
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
  },
  (t) => [
    primaryKey({ columns: [t.candidateProfileId, t.skillId] }),
    index("candidate_skills_skill_id_idx").on(t.skillId),
  ],
);

// Auth (ADR-019). Better Auth reads and writes these four tables through its
// Drizzle adapter, so their property names follow its core schema; ids and
// casing follow ours.
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/**
 * A person who signs in. One user may hold a candidate profile and an employer
 * membership at once, and nothing employer-facing may reveal the first
 * (ADR-019). Name and email are identity, shown to employers only after a
 * reveal (ADR-013).
 */
export const users = pgTable(
  "users",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    // Better Auth fills this from a provider's profile photo. We never import
    // one (ADR-019): the auth adapter strips it, and this check makes a
    // regression fail sign-in rather than quietly store the photo.
    image: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("users_no_provider_image", sql`${t.image} is null`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    // How this session was signed in: "magic-link", "passkey", or later a
    // provider id. The admin area needs "passkey" (ADR-019), and Better Auth
    // records nothing per session, so the auth adapter sets this on create.
    signedInWith: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

/** One sign-in method linked to a user: a provider identity, or a magic link. */
export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerId: text().notNull(),
    accountId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    // Part of Better Auth's core schema, but no one has a password (ADR-019).
    password: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // One provider identity belongs to one user.
    unique("accounts_provider_account_unique").on(t.providerId, t.accountId),
    index("accounts_user_id_idx").on(t.userId),
    check("accounts_no_password", sql`${t.password} is null`),
  ],
);

/** Short-lived tokens, such as magic links, until they are used or expire. */
export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

/**
 * A passkey (WebAuthn credential) registered to a user. Only the public key is
 * stored; the private key never leaves the person's device.
 */
export const passkeys = pgTable(
  "passkeys",
  {
    id: id(),
    // The person's own label, such as "Work laptop".
    name: text(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    publicKey: text().notNull(),
    credentialID: text().notNull(),
    // The authenticator's signature counter; a counter that goes backwards
    // suggests a cloned credential.
    counter: integer().notNull(),
    deviceType: text().notNull(),
    backedUp: boolean().notNull(),
    transports: text(),
    // Identifies the authenticator model, never the device or the person.
    aaguid: text(),
    createdAt: createdAt(),
  },
  (t) => [
    // Better Auth only indexes this, but sign-in finds the passkey by it, so
    // one credential must never resolve to two users.
    unique("passkeys_credential_id_unique").on(t.credentialID),
    index("passkeys_user_id_idx").on(t.userId),
  ],
);
