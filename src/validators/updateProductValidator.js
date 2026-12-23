import { z } from "zod";

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),

    categoryId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/)
      .optional(),

    shortDescription: z.string().trim().min(10).max(200).optional(),

    description: z.string().trim().min(20).max(3000).optional(),

    regularPrice: z.coerce.number().positive().optional(),

    discountPrice: z.preprocess(
      (value) => (value === "" ? null : value),
      z.union([z.coerce.number().positive(), z.null()]).optional(),
    ),

    tags: z.preprocess(
      (value) => {
        if (typeof value === "string") {
          return value.split(",").map((tag) => tag.trim());
        }

        return value;
      },
      z.array(z.string().min(1).max(30)).max(10).optional(),
    ),
  })
  .strict()
  .refine(
    (data) =>
      data.discountPrice === undefined ||
      data.discountPrice === null ||
      data.regularPrice === undefined ||
      data.discountPrice < data.regularPrice,
    {
      message: "Discount price must be lower than regular price.",
      path: ["discountPrice"],
    },
  );
