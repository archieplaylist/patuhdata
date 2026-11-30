import { describe, it, expect } from "vitest";
import { resolvePropagationAction } from "../auto-updater";

describe("Regulatory Auto-Updater Propagation Policy", () => {
  it("auto-publishes immediately when site has autoPublishUpdates enabled", () => {
    const action = resolvePropagationAction(true);
    expect(action).toEqual({
      status: "published",
      requiresApproval: false,
    });
  });

  it("queues snapshot for manual review when autoPublishUpdates is disabled", () => {
    const action = resolvePropagationAction(false);
    expect(action).toEqual({
      status: "pending_review",
      requiresApproval: true,
    });
  });
});
