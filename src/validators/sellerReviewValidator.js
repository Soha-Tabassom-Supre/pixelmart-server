import { z } from "zod";

export const sellerReviewQuerySchema = z
  .object({
    page: z.preprocess(
      (value) => (value === undefined || value === "" ? 1 : Number(value)),
      z.number().int().min(1),
    ),

    limit: z.preprocess(
      (value) => (value === undefined || value === "" ? 10 : Number(value)),
      z.number().int().min(1).max(50),
    ),

    productId: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/, "Invalid product ID.")
      .optional(),

    rating: z.preprocess(
      (value) =>
        value === undefined || value === "" ? undefined : Number(value),
      z.number().int().min(1).max(5).optional(),
    ),
  })
  .strict();
