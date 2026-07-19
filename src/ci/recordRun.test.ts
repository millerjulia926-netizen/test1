import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { recordTestRunForCommit } from "./recordRun.js";
import { loadResultsStore, runsForCommit } from "./resultsStore.js";

describe("recordTestRunForCommit", () => {
  it("flags untested when no test suite is configured", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "test1-ci-"));
    const packageJsonPath = path.join(dir, "package.json");
    const storePath = path.join(dir, "runs.json");
    await writeFile(packageJsonPath, JSON.stringify({ name: "x", scripts: {} }), "utf8");

    const { record } = await recordTestRunForCommit({
      commitSha: "abc123456789",
      packageJsonPath,
      storePath,
      logsUrl: "https://example.com/logs",
    });

    expect(record.status).toBe("untested");
    expect(record.durationMs).toBe(0);

    const stored = await loadResultsStore(storePath);
    expect(runsForCommit(stored, "abc123456789")).toHaveLength(1);
  });

  it("records pass/fail and duration against the commit", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "test1-ci-"));
    const packageJsonPath = path.join(dir, "package.json");
    const storePath = path.join(dir, "runs.json");
    await writeFile(
      packageJsonPath,
      JSON.stringify({ name: "x", scripts: { test: "vitest run" } }),
      "utf8",
    );

    const { record, markdown } = await recordTestRunForCommit({
      commitSha: "fff111",
      packageJsonPath,
      storePath,
      logsUrl: "https://example.com/run",
      outcome: {
        status: "failed",
        durationMs: 1234,
        failingTests: [
          {
            name: "src/example.test.ts > blows up",
            error: Array.from({ length: 55 }, (_, i) => `err-${i + 1}`).join("\n"),
          },
        ],
      },
    });

    expect(record.status).toBe("failed");
    expect(record.commitSha).toBe("fff111");
    expect(record.durationMs).toBe(1234);
    expect(record.failingTestCount).toBe(1);
    expect(record.failingTests[0]?.error).toContain("truncated after 50 lines");
    expect(markdown).toContain("Failing tests:");

    const raw = await readFile(storePath, "utf8");
    expect(raw).toContain("fff111");
  });
});
