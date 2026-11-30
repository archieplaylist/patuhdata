import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { clauseTemplates, clauseVersions, regulationPacks } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { publishClauseUpdateAndPropagate } from "@/lib/compliance/auto-updater";

const updateClauseSchema = z.object({
  clauseTemplateId: z.string().min(1),
  titleId: z.string().min(3),
  titleEn: z.string().min(3),
  bodyId: z.string().min(10),
  bodyEn: z.string().min(10),
  changelog: z.string().min(3).max(500),
  severity: z.enum(["minor_regulatory", "major_regulatory"]).default("minor_regulatory"),
});

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const packs = await db.select().from(regulationPacks);
  const clauses = await db
    .select({
      templateId: clauseTemplates.id,
      packId: clauseTemplates.packId,
      key: clauseTemplates.key,
      docType: clauseTemplates.docType,
      sortOrder: clauseTemplates.sortOrder,
      legalCitation: clauseTemplates.legalCitation,
      condition: clauseTemplates.conditionJson,
      versionId: clauseVersions.id,
      version: clauseVersions.version,
      titleId: clauseVersions.titleId,
      titleEn: clauseVersions.titleEn,
      bodyId: clauseVersions.bodyId,
      bodyEn: clauseVersions.bodyEn,
      changelog: clauseVersions.changelog,
      publishedAt: clauseVersions.publishedAt,
    })
    .from(clauseTemplates)
    .innerJoin(
      clauseVersions,
      and(
        eq(clauseVersions.clauseTemplateId, clauseTemplates.id),
        eq(clauseVersions.isLatest, true)
      )
    )
    .orderBy(asc(clauseTemplates.docType), asc(clauseTemplates.sortOrder));

  return NextResponse.json({
    packs,
    clauses,
    isAdmin: (session.user as { role?: string }).role === "admin",
  });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  // In local dev/MVP, allow admin role (or seed admin) to publish clause updates
  if (role !== "admin" && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateClauseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await publishClauseUpdateAndPropagate({
    ...parsed.data,
    publishedBy: session.user.email,
  });

  return NextResponse.json(result);
}
