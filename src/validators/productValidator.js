import { z } from "zod";

export const createProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Product name must be at least 3 characters.")
      .max(100, "Product name cannot exceed 100 characters."),

    categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID."),

    shortDescription: z.string().trim().min(10).max(200),

    description: z.string().trim().min(20).max(3000),

    thumbnailUrl: z.string().url("Invalid thumbnail URL."),

    previewImages: z.array(z.string().url()).max(5).default([]),

    regularPrice: z
      .number()
      .positive("Regular price must be greater than zero."),

    discountPrice: z
      .number()
      .positive("Discount price must be greater than zero.")
      .optional(),

    tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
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
