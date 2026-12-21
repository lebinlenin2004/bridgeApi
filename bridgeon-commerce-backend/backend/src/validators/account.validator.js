import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const idParams = z.object({ id: objectId });
export const userKeyParams = z.object({ id: objectId, keyId: objectId });

export const userStatusSchema = z
  .object({ status: z.enum(["active", "suspended"]).optional(), apiAccessEnabled: z.boolean().optional() })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide status or apiAccessEnabled" });

export const logQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  outcome: z.enum(["success", "failed", "limited"]).optional(),
});
export const adminLogQuerySchema = logQuerySchema.extend({ userId: objectId.optional() });
