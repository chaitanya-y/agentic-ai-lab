import assert from "node:assert/strict";
import test from "node:test";
import { isPhaseAvailable, isPhasePublished } from "../lib/siteStatus.ts";

test("Phase 3 lessons are available in production and development", () => {
  const originalMode = process.env.NODE_ENV;
  const originalBranch = process.env.VERCEL_GIT_COMMIT_REF;
  const phase = "retrieval-augmented-generation";
  try {
    assert.equal(isPhasePublished(phase), true);
    delete process.env.VERCEL_GIT_COMMIT_REF;
    process.env.NODE_ENV = "development";
    assert.equal(isPhaseAvailable(phase), true);
    process.env.NODE_ENV = "production";
    assert.equal(isPhaseAvailable(phase), true);
    process.env.VERCEL_GIT_COMMIT_REF = "dev";
    assert.equal(isPhaseAvailable(phase), true);
    process.env.VERCEL_GIT_COMMIT_REF = "main";
    assert.equal(isPhaseAvailable(phase), true);
    for (const unreleased of ["tool-calling-and-mcp", "agentic-workflows", "evaluation-observability-safety", "customer-service-agent-capstone"]) {
      assert.equal(isPhaseAvailable(unreleased), false);
    }
  } finally {
    for (const [key, value] of [["NODE_ENV", originalMode], ["VERCEL_GIT_COMMIT_REF", originalBranch]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
