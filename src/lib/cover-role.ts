import { z } from "zod";

import { dateRangeSchema } from "./date-range";

/**
 * Where the work happens. Kept in step with the `work_arrangement` enum in
 * src/db/schema.ts by a unit test, since this file must stay client-safe and
 * so does not import the schema.
 */
export const WORK_ARRANGEMENTS = ["onsite", "hybrid", "remote"] as const;

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable()
  .default(null);

/**
 * A cover role as an employer submits it. Deliberately has no field for why
 * the role needs cover (ADR-005).
 */
export const coverRoleInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(20_000),
    coverageWindow: dateRangeSchema,
    maxDurationWeeks: z.number().int().positive().nullable().default(null),
    workArrangement: z.enum(WORK_ARRANGEMENTS),
    city: optionalText,
    region: optionalText,
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, "Use a two-letter country code"),
  })
  // Every cover role ends (ADR-004). When the end date isn't known yet, a
  // maximum duration bounds it instead.
  .refine(
    (role) =>
      role.coverageWindow.end !== null || role.maxDurationWeeks !== null,
    {
      message: "Give an end date or a maximum duration",
      path: ["maxDurationWeeks"],
    },
  );

export type CoverRoleInput = z.infer<typeof coverRoleInputSchema>;
