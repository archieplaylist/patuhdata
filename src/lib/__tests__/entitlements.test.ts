import { describe, it, expect } from "vitest";
import { canCreateSite, getEntitlementsForPlan } from "../entitlements";
import {
  anonymizeVisitorId,
  consentLogPayloadSchema,
} from "@/lib/compliance/consent-log";

describe("Plan Entitlements & Consent Audit Validation", () => {
  it("enforces Free vs Pro site limits and export features", () => {
    expect(canCreateSite("free", 0)).toBe(true);
    expect(canCreateSite("free", 1)).toBe(false);
    expect(canCreateSite("pro", 10)).toBe(true);

    const free = getEntitlementsForPlan("free");
    const pro = getEntitlementsForPlan("pro");

    expect(free.staticExportEnabled).toBe(false);
    expect(free.removeBranding).toBe(false);
    expect(pro.staticExportEnabled).toBe(true);
    expect(pro.bilingualEnabled).toBe(true);
    expect(pro.consentLogCsvExport).toBe(true);
  });

  it("validates consent log payloads and anonymizes visitor IDs deterministically", () => {
    const valid = consentLogPayloadSchema.safeParse({
      siteKey: "pk_abc12345",
      visitorId: "visitor-uuid-1234",
      policyVersion: "1.0.0",
      locale: "id",
      categories: {
        necessary: true,
        analytics: true,
        marketing: false,
      },
    });
    expect(valid.success).toBe(true);

    const invalid = consentLogPayloadSchema.safeParse({
      siteKey: "pk_abc12345",
      visitorId: "visitor-uuid-1234",
      policyVersion: "1.0.0",
      categories: {
        necessary: false, // necessary must always be true
        analytics: true,
        marketing: false,
      },
    });
    expect(invalid.success).toBe(false);

    const hashA = anonymizeVisitorId("pk_site1", "visitor-1");
    const hashB = anonymizeVisitorId("pk_site1", "visitor-1");
    const hashOtherSite = anonymizeVisitorId("pk_site2", "visitor-1");
    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashOtherSite);
    expect(hashA).toHaveLength(64);
  });
});
