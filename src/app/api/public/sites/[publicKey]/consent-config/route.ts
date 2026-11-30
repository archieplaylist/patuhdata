import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { DEFAULT_CONSENT_CONFIG, documentSnapshots, sites } from "@/db/schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ publicKey: string }> }
) {
  const { publicKey } = await context.params;
  const site = await db.query.sites.findFirst({
    where: eq(sites.publicKey, publicKey),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const latestCookieDoc = await db.query.documentSnapshots.findFirst({
    where: and(
      eq(documentSnapshots.siteId, site.id),
      eq(documentSnapshots.docType, "cookies"),
      eq(documentSnapshots.status, "published")
    ),
    orderBy: [desc(documentSnapshots.createdAt)],
  });

  return NextResponse.json(
    {
      siteKey: site.publicKey,
      siteName: site.name,
      slug: site.slug,
      policyVersion: latestCookieDoc?.versionNumber ?? "1.0.0",
      config: { ...DEFAULT_CONSENT_CONFIG, ...site.consentConfigJson },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
