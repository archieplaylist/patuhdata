import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documentSnapshots, sites, type DocType } from "@/db/schema";

const VALID_DOC_TYPES: DocType[] = ["privacy", "terms", "cookies"];

export async function GET(
  request: Request,
  context: { params: Promise<{ publicKey: string; docType: string }> }
) {
  const { publicKey, docType } = await context.params;
  if (!VALID_DOC_TYPES.includes(docType as DocType)) {
    return NextResponse.json({ error: "Invalid document type" }, { status: 400 });
  }

  const url = new URL(request.url);
  const langParam = url.searchParams.get("lang");

  const site = await db.query.sites.findFirst({
    where: eq(sites.publicKey, publicKey),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const snapshot = await db.query.documentSnapshots.findFirst({
    where: and(
      eq(documentSnapshots.siteId, site.id),
      eq(documentSnapshots.docType, docType as DocType),
      eq(documentSnapshots.status, "published")
    ),
    orderBy: [desc(documentSnapshots.createdAt)],
  });

  if (!snapshot) {
    return NextResponse.json({ error: "Document not published yet" }, { status: 404 });
  }

  const lang = langParam === "en" || langParam === "id" ? langParam : site.defaultLocale;

  return NextResponse.json(
    {
      siteName: site.name,
      docType,
      lang,
      version: snapshot.versionNumber,
      regulationVersionHash: snapshot.regulationVersionHash,
      publishedAt: snapshot.publishedAt,
      html: lang === "en" ? snapshot.contentEnHtml : snapshot.contentIdHtml,
      showPoweredBy: site.consentConfigJson?.showPoweredBy !== false,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
