import { z } from "zod";

export const sellerSalesQuerySchema = z
  .object({
    page: z.preprocess(
      (value) => (value === "" || value === undefined ? 1 : Number(value)),
      z.number().int().min(1, "Page must be at least 1."),
    ),

    limit: z.preprocess(
      (value) => (value === "" || value === undefined ? 10 : Number(value)),
      z
        .number()
        .int()
        .min(1, "Limit must be at least 1.")
        .max(50, "Limit cannot exceed 50."),
    ),
  })
  .strict();
