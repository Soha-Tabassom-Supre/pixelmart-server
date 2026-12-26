import { z } from "zod";

export const productRejectionSchema = z
  .object({
    rejectionReason: z.string().trim().min(10).max(500),
  })
  .strict();

export const adminProductQuerySchema = z
  .object({
    page: z.preprocess(
      (value) => (value === "" || value === undefined ? 1 : Number(value)),
      z.number().int().min(1).default(1),
    ),

    limit: z.preprocess(
      (value) => (value === "" || value === undefined ? 10 : Number(value)),
      z.number().int().min(1).max(50).default(10),
    ),

    status: z
      .enum(["all", "pending", "approved", "rejected", "archived"])
      .default("all"),

    search: z.string().trim().max(100).default(""),
  })
  .strict();

export const featuredProductSchema = z.object({
  isFeatured: z.boolean({
    error: "isFeatured must be true or false.",
  }),
}).strict();