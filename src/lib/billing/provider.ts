import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions, type PlanTier } from "@/db/schema";

export interface CheckoutSessionResult {
  checkoutUrl: string;
  provider: string;
  plan: PlanTier;
  immediate?: boolean;
}

/**
 * Clean BillingProvider adapter interface.
 * Swap MockBillingProvider for Midtrans, Xendit, or Stripe in production.
 */
export interface BillingProvider {
  readonly name: string;
  createCheckout(userId: string, targetPlan: PlanTier): Promise<CheckoutSessionResult>;
  cancelSubscription(userId: string): Promise<void>;
}

export class MockBillingProvider implements BillingProvider {
  readonly name = "mock";

  async createCheckout(userId: string, targetPlan: PlanTier): Promise<CheckoutSessionResult> {
    const existing = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    });

    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    if (existing) {
      await db
        .update(subscriptions)
        .set({
          plan: targetPlan,
          status: "active",
          provider: this.name,
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.userId, userId));
    } else {
      await db.insert(subscriptions).values({
        id: crypto.randomUUID(),
        userId,
        plan: targetPlan,
        status: "active",
        provider: this.name,
        externalId: `mock_${crypto.randomBytes(6).toString("hex")}`,
        currentPeriodEnd: periodEnd,
      });
    }

    return {
      checkoutUrl: "/dashboard/billing?upgraded=1",
      provider: this.name,
      plan: targetPlan,
      immediate: true,
    };
  }

  async cancelSubscription(userId: string): Promise<void> {
    await db
      .update(subscriptions)
      .set({
        plan: "free",
        status: "canceled",
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.userId, userId));
  }
}

export function getBillingProvider(): BillingProvider {
  return new MockBillingProvider();
}

export async function getUserPlan(userId: string): Promise<PlanTier> {
  const sub = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, userId),
  });
  if (!sub || sub.status !== "active") {
    return "free";
  }
  return sub.plan;
}
