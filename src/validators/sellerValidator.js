import { z } from "zod";

export const sellerApplicationSchema = z
  .object({
    businessName: z.string().trim().min(3).max(100),
    description: z.string().trim().min(20).max(500),
    reason: z.string().trim().min(20).max(500),
  })
  .strict();
