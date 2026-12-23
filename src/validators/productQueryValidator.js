import { z } from "zod";

const optionalNumber = (schema) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );


export const productQuerySchema = z
  .object({
    search: z.string().trim().optional(),

    categoryId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID.")
      .optional(),

    minPrice: optionalNumber(z.coerce.number().min(0)),

    maxPrice: optionalNumber(z.coerce.number().min(0)),

    sortBy: z.enum(["newest", "price-low", "price-high"]).default("newest"),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),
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
