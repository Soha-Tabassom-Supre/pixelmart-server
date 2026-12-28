import { z } from "zod";

export const createOrderSchema = z
  .object({
    productId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID.")
      .optional(),
  })
  .strict();

export const orderIdSchema = z
  .object({
    orderId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid order ID."),
  })
  .strict();

export const orderQuerySchema = z
  .object({
    page: z.preprocess(
      (value) => (value === "" || value === undefined ? 1 : Number(value)),
      z.number().int().min(1).default(1),
    ),

    limit: z.preprocess(
      (value) => (value === "" || value === undefined ? 10 : Number(value)),
      z.number().int().min(1).max(50).default(10),
    ),

    orderStatus: z.enum(["pending", "completed"]).optional(),

    paymentStatus: z.enum(["unpaid", "paid"]).optional(),
  })
  .strict();
