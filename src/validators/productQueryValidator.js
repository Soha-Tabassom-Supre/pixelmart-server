import { z } from "zod";

const optionalNumber = (schema) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    schema.optional(),
  );

export const productQuerySchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(100, "Search cannot exceed 100 characters.")
      .transform((value) => value || undefined)
      .optional(),

    categoryId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID.")
      .optional(),

    minPrice: optionalNumber(
      z.coerce.number().finite().min(0, "Minimum price cannot be negative."),
    ),

    maxPrice: optionalNumber(
      z.coerce.number().finite().min(0, "Maximum price cannot be negative."),
    ),

    minRating: optionalNumber(z.coerce.number().finite().min(1).max(5)),

    sortBy: z
      .enum(["newest", "price-low", "price-high", "best-selling"])
      .default("newest"),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),

    fileType: z.enum(["pdf", "zip"]).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "Minimum price cannot exceed maximum price.",
      path: ["minPrice"],
    },
  );
