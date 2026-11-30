import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { consentLogs, sites } from "@/db/schema";
import {
  anonymizeVisitorId,
  consentLogPayloadSchema,
} from "@/lib/compliance/consent-log";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = consentLogPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid consent log payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const site = await db.query.sites.findFirst({
    where: eq(sites.publicKey, parsed.data.siteKey),
  });
  if (!site) {
    return NextResponse.json({ error: "Unknown siteKey" }, { status: 404 });
  }

  const visitorHash = anonymizeVisitorId(
    parsed.data.siteKey,
    parsed.data.visitorId
  );
  const ua = request.headers.get("user-agent")?.slice(0, 120) ?? null;
  const country =
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-vercel-ip-country") ??
    null;

  const id = crypto.randomUUID();
  await db.insert(consentLogs).values({
    id,
    siteId: site.id,
    visitorHash,
    policyVersion: parsed.data.policyVersion,
    locale: parsed.data.locale,
    categoriesJson: parsed.data.categories,
    userAgentShort: ua,
    countryCode: country,
  });

  return NextResponse.json(
    { logged: true, id },
    {
      status: 201,
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
