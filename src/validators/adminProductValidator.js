import { z } from "zod";

export const productRejectionSchema = z
  .object({
    rejectionReason: z.string().trim().min(10).max(500),
  })
  .strict();
