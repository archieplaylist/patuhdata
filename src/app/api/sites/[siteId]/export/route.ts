import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documentSnapshots, sites, type DocType } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getUserPlan } from "@/lib/billing/provider";
import { getEntitlementsForPlan } from "@/lib/entitlements";

export async function GET(
  request: Request,
  context: { params: Promise<{ siteId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { siteId } = await context.params;
  const url = new URL(request.url);
  const docType = (url.searchParams.get("docType") ?? "privacy") as DocType;
  const lang = url.searchParams.get("lang") === "en" ? "en" : "id";
  const format = url.searchParams.get("format") ?? "md";

  const site = await db.query.sites.findFirst({
    where: and(eq(sites.id, siteId), eq(sites.userId, session.user.id)),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const plan = await getUserPlan(session.user.id);
  const entitlements = getEntitlementsForPlan(plan);
  if (!entitlements.staticExportEnabled) {
    return NextResponse.json(
      { error: "Static HTML/Markdown/PDF export membutuhkan paket Pro." },
      { status: 403 }
    );
  }

  const snapshot = await db.query.documentSnapshots.findFirst({
    where: and(
      eq(documentSnapshots.siteId, site.id),
      eq(documentSnapshots.docType, docType),
      eq(documentSnapshots.status, "published")
    ),
    orderBy: [desc(documentSnapshots.createdAt)],
  });

  if (!snapshot) {
    return NextResponse.json({ error: "Document not generated yet" }, { status: 404 });
  }

  const filename = `${site.slug}-${docType}-${lang}-v${snapshot.versionNumber}`;

  if (format === "md") {
    const md = lang === "en" ? snapshot.contentEnMd : snapshot.contentIdMd;
    return new NextResponse(md, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.md"`,
      },
    });
  }

  const htmlBody = lang === "en" ? snapshot.contentEnHtml : snapshot.contentIdHtml;
  const fullHtml = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${site.name} - ${docType.toUpperCase()} (v${snapshot.versionNumber})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 820px; margin: 40px auto; padding: 0 24px; color: #0f172a; line-height: 1.7; }
    h1 { font-size: 2rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
    h2 { font-size: 1.25rem; margin-top: 28px; color: #1e293b; }
    blockquote { border-left: 3px solid #94a3b8; margin: 12px 0; padding: 6px 14px; color: #475569; background: #f8fafc; font-size: 0.9rem; }
    hr { border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0; }
    @media print { body { margin: 0; max-width: none; } }
  </style>
</head>
<body>
  ${htmlBody}
  ${format === "print" ? "<script>window.onload=function(){window.print()}</script>" : ""}
</body>
</html>`;

  if (format === "print") {
    return new NextResponse(fullHtml, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return new NextResponse(fullHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.html"`,
    },
  });
}
