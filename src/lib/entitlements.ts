import type { PlanTier } from "@/db/schema";

export interface PlanEntitlements {
  plan: PlanTier;
  maxSites: number;
  bilingualEnabled: boolean;
  removeBranding: boolean;
  liveEmbedEnabled: boolean;
  staticExportEnabled: boolean;
  consentLogRetentionDays: number;
  consentLogCsvExport: boolean;
  customBannerStyling: boolean;
}

export const PLAN_ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  free: {
    plan: "free",
    maxSites: 1,
    bilingualEnabled: false,
    removeBranding: false,
    liveEmbedEnabled: false,
    staticExportEnabled: false,
    consentLogRetentionDays: 7,
    consentLogCsvExport: false,
    customBannerStyling: false,
  },
  pro: {
    plan: "pro",
    maxSites: 100,
    bilingualEnabled: true,
    removeBranding: true,
    liveEmbedEnabled: true,
    staticExportEnabled: true,
    consentLogRetentionDays: 365,
    consentLogCsvExport: true,
    customBannerStyling: true,
  },
};

export function getEntitlementsForPlan(plan: PlanTier): PlanEntitlements {
  return PLAN_ENTITLEMENTS[plan] ?? PLAN_ENTITLEMENTS.free;
}

export function canCreateSite(plan: PlanTier, currentSiteCount: number): boolean {
  const entitlements = getEntitlementsForPlan(plan);
  return currentSiteCount < entitlements.maxSites;
}
