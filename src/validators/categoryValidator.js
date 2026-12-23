import { z } from "zod";

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(3).max(50),

    description: z.string().trim().min(10).max(300),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(3).max(50).optional(),

    description: z.string().trim().min(10).max(300).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for an update.",
  });
