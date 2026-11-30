import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { questionnaires, sites } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { questionnaireSchema } from "@/lib/compliance/questionnaire-schema";
import { generateAllDocumentsForSite } from "@/lib/compliance/auto-updater";

export async function POST(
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
  const parsed = questionnaireSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validasi kuesioner gagal", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await db.query.questionnaires.findFirst({
    where: eq(questionnaires.siteId, site.id),
  });

  if (existing) {
    await db
      .update(questionnaires)
      .set({
        version: existing.version + 1,
        answersJson: parsed.data as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(questionnaires.id, existing.id));
  } else {
    await db.insert(questionnaires).values({
      id: crypto.randomUUID(),
      siteId: site.id,
      version: 1,
      answersJson: parsed.data as unknown as Record<string, unknown>,
    });
  }

  const snapshots = await generateAllDocumentsForSite(
    site.id,
    parsed.data,
    existing
      ? "Diperbarui dari kuesioner kepatuhan"
      : "Versi awal dari kuesioner kepatuhan"
  );

  return NextResponse.json({ snapshots });
}
