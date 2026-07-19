import { describe, expect, it } from "vitest";
import { createTestRunRecord, createUntestedRecord, hasConfiguredTestSuite } from "./types.js";
import {
  formatTaskDetailMarkdown,
  orderRunsByMostRecent,
  toTaskDetailView,
  truncateErrorOutput,
} from "./taskResultsView.js";

describe("hasConfiguredTestSuite", () => {
  it("returns true when test script is present", () => {
    expect(hasConfiguredTestSuite({ test: "vitest run" })).toBe(true);
  });

  it("returns false when test script is missing", () => {
    expect(hasConfiguredTestSuite({})).toBe(false);
    expect(hasConfiguredTestSuite(undefined)).toBe(false);
  });
});

describe("truncateErrorOutput", () => {
  it("keeps short errors intact", () => {
    expect(truncateErrorOutput("boom")).toBe("boom");
  });

  it("truncates after 50 lines", () => {
    const error = Array.from({ length: 60 }, (_, i) => `line-${i + 1}`).join("\n");
    const truncated = truncateErrorOutput(error);
    const lines = truncated.split("\n");
    expect(lines[0]).toBe("line-1");
    expect(lines[49]).toBe("line-50");
    expect(truncated).toContain("truncated after 50 lines");
    expect(truncated).not.toContain("line-51");
  });
});

describe("task results view", () => {
  it("orders runs by most recent first", () => {
    const older = createTestRunRecord({
      id: "1",
      suiteName: "unit",
      status: "passed",
      commitSha: "aaa",
      durationMs: 10,
      logsUrl: "https://example.com/1",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    const newer = createTestRunRecord({
      id: "2",
      suiteName: "unit",
      status: "failed",
      commitSha: "bbb",
      durationMs: 20,
      failingTests: [{ name: "fails", error: "expected true" }],
      logsUrl: "https://example.com/2",
      createdAt: "2026-01-02T00:00:00.000Z",
    });

    expect(orderRunsByMostRecent([older, newer]).map((r) => r.id)).toEqual(["2", "1"]);
  });

  it("exposes suite name, status, failing count, and logs link", () => {
    const run = createTestRunRecord({
      id: "1",
      suiteName: "unit",
      status: "failed",
      commitSha: "abc123",
      durationMs: 42,
      failingTests: [{ name: "example", error: "nope" }],
      logsUrl: "https://example.com/logs",
    });

    expect(toTaskDetailView(run)).toEqual({
      suiteName: "unit",
      status: "failed",
      failingTestCount: 1,
      logsUrl: "https://example.com/logs",
      failingTests: [{ name: "example", error: "nope" }],
    });
  });

  it("formats markdown for untested and failed runs", () => {
    const untested = createUntestedRecord({ commitSha: "deadbeef" });
    const markdown = formatTaskDetailMarkdown([untested]);
    expect(markdown).toContain("untested");
    expect(markdown).toContain("deadbeef");
  });
});
