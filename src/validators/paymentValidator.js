import { z } from "zod";

export const initiatePaymentSchema = z
  .object({
    orderId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid order ID."),

    customer: z
      .object({
        phone: z
          .string()
          .trim()
          .min(7, "Phone number is required.")
          .max(20, "Phone number is too long."),

        address: z
          .string()
          .trim()
          .min(1, "Address is required.")
          .max(50, "Address cannot exceed 50 characters."),

        city: z
          .string()
          .trim()
          .min(1, "City is required.")
          .max(50, "City cannot exceed 50 characters."),

        postcode: z
          .string()
          .trim()
          .min(1, "Postcode is required.")
          .max(30, "Postcode cannot exceed 30 characters."),

        country: z
          .string()
          .trim()
          .min(1, "Country is required.")
          .max(50, "Country cannot exceed 50 characters."),
      })
      .strict(),
  })
  .strict();

export const adminPaymentQuerySchema = z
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
      .enum([
        "initiated",
        "review_required",
        "paid",
        "failed",
        "cancelled",
        "late_success",
      ])
      .optional(),

    search: z.string().trim().max(100).default(""),
  })
  .strict();