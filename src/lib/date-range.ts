import { z } from "zod";

/**
 * A date range as a person enters it: ISO dates, both ends inclusive, a
 * required start and an optional end. Used directly for a candidate's
 * availability ("available from 1 May", with or without an end), and inside
 * the cover-role contract, which adds its own rule about the end.
 *
 * Mirrors the database's checks (src/db/schema.ts) so a form can say what is
 * wrong before the insert does.
 */
export const dateRangeSchema = z
  .object({
    start: z.iso.date(),
    end: z.iso.date().nullable(),
  })
  // ISO dates compare correctly as strings.
  .refine((range) => range.end === null || range.end >= range.start, {
    message: "The end date can't be before the start date",
    path: ["end"],
  });

export type DateRangeInput = z.infer<typeof dateRangeSchema>;
