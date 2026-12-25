import { z } from "zod";

export const adminReviewQuerySchema = z
  .object({
    page: z.preprocess(
      (value) => (value === "" || value === undefined ? 1 : Number(value)),
      z.number().int().min(1),
    ),

    limit: z.preprocess(
      (value) => (value === "" || value === undefined ? 10 : Number(value)),
      z.number().int().min(1).max(50),
    ),

    status: z.enum(["all", "visible", "hidden"]).default("all"),
  })
  .strict();

export const updateReviewVisibilitySchema = z
  .object({
    isHidden: z.boolean(),

    moderationReason: z
      .string()
      .trim()
      .min(10, "Moderation reason must be at least 10 characters.")
      .max(500, "Moderation reason cannot exceed 500 characters.")
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.isHidden && !data.moderationReason) {
      ctx.addIssue({
        code: "custom",
        path: ["moderationReason"],
        message: "A moderation reason is required when hiding a review.",
      });
    }
  });
