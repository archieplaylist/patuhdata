import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { getBillingProvider, getUserPlan } from "@/lib/billing/provider";
import { getEntitlementsForPlan } from "@/lib/entitlements";

const billingActionSchema = z.object({
  plan: z.enum(["free", "pro"]),
});

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const plan = await getUserPlan(session.user.id);
  return NextResponse.json({
    plan,
    entitlements: getEntitlementsForPlan(plan),
  });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = billingActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  const provider = getBillingProvider();
  if (parsed.data.plan === "free") {
    await provider.cancelSubscription(session.user.id);
    return NextResponse.json({
      plan: "free",
      entitlements: getEntitlementsForPlan("free"),
    });
  }

  const checkout = await provider.createCheckout(session.user.id, "pro");
  return NextResponse.json({
    checkout,
    plan: "pro",
    entitlements: getEntitlementsForPlan("pro"),
  });
}
