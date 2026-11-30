import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  complianceNotifications,
  consentLogs,
  documentSnapshots,
  questionnaires,
  sites,
  type ConsentBannerConfig,
} from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getUserPlan } from "@/lib/billing/provider";
import { getEntitlementsForPlan } from "@/lib/entitlements";

const patchSiteSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  domain: z.string().min(3).max(200).optional(),
  autoPublishUpdates: z.boolean().optional(),
  defaultLocale: z.enum(["id", "en"]).optional(),
  consentConfigJson: z
    .object({
      enabled: z.boolean(),
      position: z.enum(["bottom-bar", "bottom-left", "bottom-right"]),
      theme: z.enum(["light", "dark"]),
      accentColor: z.string().regex(/^#[0-9a-fA-F]{3,8}$/),
      showPoweredBy: z.boolean(),
      defaultLocale: z.enum(["id", "en"]),
      titleId: z.string().min(2).max(120),
      titleEn: z.string().min(2).max(120),
      descriptionId: z.string().min(5).max(500),
      descriptionEn: z.string().min(5).max(500),
    })
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { siteId } = await context.params;
  const site = await db.query.sites.findFirst({
    where: and(eq(sites.id, siteId), eq(sites.userId, session.user.id)),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const questionnaire = await db.query.questionnaires.findFirst({
    where: eq(questionnaires.siteId, site.id),
  });

  const snapshots = await db
    .select()
    .from(documentSnapshots)
    .where(eq(documentSnapshots.siteId, site.id))
    .orderBy(desc(documentSnapshots.createdAt));

  const logs = await db
    .select()
    .from(consentLogs)
    .where(eq(consentLogs.siteId, site.id))
    .orderBy(desc(consentLogs.createdAt))
    .limit(100);

  const notifications = await db
    .select()
    .from(complianceNotifications)
    .where(eq(complianceNotifications.siteId, site.id))
    .orderBy(desc(complianceNotifications.createdAt))
    .limit(20);

  const plan = await getUserPlan(session.user.id);
  const entitlements = getEntitlementsForPlan(plan);

  return NextResponse.json({
    site,
    questionnaire,
    snapshots,
    consentLogs: logs,
    notifications,
    plan,
    entitlements,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { siteId } = await context.params;
  const site = await db.query.sites.findFirst({
    where: and(eq(sites.id, siteId), eq(sites.userId, session.user.id)),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = patchSiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const plan = await getUserPlan(session.user.id);
  const entitlements = getEntitlementsForPlan(plan);

  let nextConsentConfig: ConsentBannerConfig | undefined =
    parsed.data.consentConfigJson;
  if (nextConsentConfig && !entitlements.removeBranding) {
    nextConsentConfig = { ...nextConsentConfig, showPoweredBy: true };
  }

  const [updated] = await db
    .update(sites)
    .set({
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.domain ? { domain: parsed.data.domain } : {}),
      ...(typeof parsed.data.autoPublishUpdates === "boolean"
        ? { autoPublishUpdates: parsed.data.autoPublishUpdates }
        : {}),
      ...(parsed.data.defaultLocale
        ? { defaultLocale: parsed.data.defaultLocale }
        : {}),
      ...(nextConsentConfig ? { consentConfigJson: nextConsentConfig } : {}),
      updatedAt: new Date(),
    })
    .where(eq(sites.id, site.id))
    .returning();

  return NextResponse.json({ site: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { siteId } = await context.params;
  const deleted = await db
    .delete(sites)
    .where(and(eq(sites.id, siteId), eq(sites.userId, session.user.id)))
    .returning({ id: sites.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
