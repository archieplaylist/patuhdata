import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sites } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { approvePendingSnapshot } from "@/lib/compliance/auto-updater";

export async function POST(
  _request: Request,
  context: { params: Promise<{ siteId: string; snapshotId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { siteId, snapshotId } = await context.params;
  const site = await db.query.sites.findFirst({
    where: and(eq(sites.id, siteId), eq(sites.userId, session.user.id)),
  });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  try {
    const published = await approvePendingSnapshot(siteId, snapshotId);
    return NextResponse.json({ snapshot: published });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to publish" },
      { status: 400 }
    );
  }
}
