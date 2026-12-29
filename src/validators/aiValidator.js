import { z } from "zod";

export const recommendationQuerySchema = z
  .object({
    query: z
      .string()
      .trim()
      .min(1, "Please enter what you're looking for.")
      .max(500, "Your request cannot exceed 500 characters."),
  })
  .strict();
