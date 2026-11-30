import crypto from "node:crypto";
import { z } from "zod";

export const consentLogPayloadSchema = z.object({
  siteKey: z.string().min(5).max(80),
  visitorId: z.string().min(6).max(128),
  policyVersion: z.string().min(1).max(32),
  locale: z.enum(["id", "en"]).default("id"),
  categories: z.object({
    necessary: z.literal(true),
    analytics: z.boolean(),
    marketing: z.boolean(),
  }),
});

export function anonymizeVisitorId(siteKey: string, rawVisitorId: string): string {
  return crypto
    .createHash("sha256")
    .update(`${siteKey}:${rawVisitorId}`)
    .digest("hex");
}
