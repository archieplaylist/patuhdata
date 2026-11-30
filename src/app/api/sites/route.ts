import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { DEFAULT_CONSENT_CONFIG, sites } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getUserPlan } from "@/lib/billing/provider";
import { canCreateSite, getEntitlementsForPlan } from "@/lib/entitlements";
import { slugify } from "@/lib/utils";

const createSiteSchema = z.object({
  name: z.string().min(2).max(100),
  domain: z.string().min(3).max(200),
  autoPublishUpdates: z.boolean().default(true),
  defaultLocale: z.enum(["id", "en"]).default("id"),
});

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userSites = await db
    .select()
    .from(sites)
    .where(eq(sites.userId, session.user.id))
    .orderBy(desc(sites.createdAt));

  const plan = await getUserPlan(session.user.id);
  const entitlements = getEntitlementsForPlan(plan);

  return NextResponse.json({
    sites: userSites,
    plan,
    entitlements,
  });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createSiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid site input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existingSites = await db
    .select({ id: sites.id })
    .from(sites)
    .where(eq(sites.userId, session.user.id));

  const plan = await getUserPlan(session.user.id);
  if (!canCreateSite(plan, existingSites.length)) {
    return NextResponse.json(
      {
        error: "Batas jumlah situs untuk paket Free tercapai. Upgrade ke Pro untuk situs tak terbatas.",
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 403 }
    );
  }

  const baseSlug = slugify(parsed.data.name) || "site";
  const uniqueSuffix = crypto.randomBytes(3).toString("hex");
  const slug = `${baseSlug}-${uniqueSuffix}`;
  const publicKey = `pk_${crypto.randomBytes(10).toString("hex")}`;

  const [created] = await db
    .insert(sites)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name: parsed.data.name,
      slug,
      publicKey,
      domain: parsed.data.domain,
      autoPublishUpdates: parsed.data.autoPublishUpdates,
      defaultLocale: parsed.data.defaultLocale,
      consentConfigJson: {
        ...DEFAULT_CONSENT_CONFIG,
        defaultLocale: parsed.data.defaultLocale,
      },
    })
    .returning();

  return NextResponse.json({ site: created }, { status: 201 });
}
