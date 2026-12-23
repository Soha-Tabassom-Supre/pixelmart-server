import { z } from "zod";

export const createProductSchema = z
  .object({
    name: z.string().trim().min(3).max(100),

    categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/),

    shortDescription: z.string().trim().min(10).max(200),

    description: z.string().trim().min(20).max(3000),

    regularPrice: z.coerce.number().positive(),

    discountPrice: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.coerce.number().positive().optional(),
    ),

    tags: z.preprocess(
      (value) => {
        if (typeof value === "string") {
          return value.split(",").map((tag) => tag.trim());
        }
        return value;
      },
      z.array(z.string().min(1).max(30)).max(10).default([]),
    ),
  })
  .strict()
  .refine(
    (data) =>
      data.discountPrice === undefined ||
      data.discountPrice < data.regularPrice,
    {
      message: "Discount price must be lower than regular price.",
      path: ["discountPrice"],
    },
  );

