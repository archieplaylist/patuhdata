import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { consentLogs, sites } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getUserPlan } from "@/lib/billing/provider";
import { getEntitlementsForPlan } from "@/lib/entitlements";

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

  const plan = await getUserPlan(session.user.id);
  const entitlements = getEntitlementsForPlan(plan);
  if (!entitlements.consentLogCsvExport) {
    return NextResponse.json(
      { error: "Ekspor CSV Consent Audit Log membutuhkan paket Pro." },
      { status: 403 }
    );
  }

  const logs = await db
    .select()
    .from(consentLogs)
    .where(eq(consentLogs.siteId, site.id))
    .orderBy(desc(consentLogs.createdAt))
    .limit(5000);

  const header = "timestamp,visitor_hash,policy_version,locale,necessary,analytics,marketing,country";
  const rows = logs.map((l) =>
    [
      l.createdAt.toISOString(),
      l.visitorHash,
      l.policyVersion,
      l.locale,
      l.categoriesJson.necessary,
      l.categoriesJson.analytics,
      l.categoriesJson.marketing,
      l.countryCode ?? "",
    ].join(",")
  );

  return new NextResponse([header, ...rows].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${site.slug}-consent-logs.csv"`,
    },
  });
}
