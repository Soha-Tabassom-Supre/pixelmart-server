import { z } from "zod";

export const addToCartSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, {
      message: "Invalid product ID.",
    }),
    quantity: z.number().int().positive(),
  })
  .strict();

export const updateCartItemQuantitySchema = z
  .object({
    quantity: z.number().int().positive(),
  })
  .strict();


export const cartProductIdSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, {
      message: "Invalid product ID.",
    }),
  })
  .strict();
