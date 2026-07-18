import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  createTestRunRecord,
  createUntestedRecord,
  hasConfiguredTestSuite,
  type PackageScripts,
  type TestRunRecord,
} from "./types.js";
import { appendTestRun } from "./resultsStore.js";
import { formatTaskDetailMarkdown, truncateErrorOutput } from "./taskResultsView.js";

export interface RecordRunInput {
  commitSha: string;
  suiteName?: string;
  logsUrl?: string;
  storePath?: string;
  packageJsonPath?: string;
  /** When suite is configured: outcome of the completed run. */
  outcome?: {
    status: "passed" | "failed";
    durationMs: number;
    failingTests?: Array<{ name: string; error: string }>;
  };
}

async function readPackageScripts(packageJsonPath: string): Promise<PackageScripts | undefined> {
  try {
    const raw = await readFile(packageJsonPath, "utf8");
    const pkg = JSON.parse(raw) as { scripts?: PackageScripts };
    return pkg.scripts;
  } catch {
    return undefined;
  }
}

/**
 * Record a test run against a commit.
 * If no test suite is configured, flags the task as "untested" (AC-T-001.3).
 */
export async function recordTestRunForCommit(input: RecordRunInput): Promise<{
  record: TestRunRecord;
  markdown: string;
}> {
  const suiteName = input.suiteName ?? "unit";
  const logsUrl = input.logsUrl ?? "";
  const storePath = input.storePath ?? path.join(process.cwd(), "test-results", "runs.json");
  const packageJsonPath = input.packageJsonPath ?? path.join(process.cwd(), "package.json");

  const scripts = await readPackageScripts(packageJsonPath);
  let record: TestRunRecord;

  if (!hasConfiguredTestSuite(scripts)) {
    record = createUntestedRecord({
      commitSha: input.commitSha,
      suiteName,
      logsUrl,
    });
  } else if (!input.outcome) {
    throw new Error("outcome is required when a test suite is configured");
  } else {
    const failingTests = (input.outcome.failingTests ?? []).map((t) => ({
      name: t.name,
      error: truncateErrorOutput(t.error),
    }));
    record = createTestRunRecord({
      id: `${input.commitSha.slice(0, 8)}-${Date.now()}`,
      suiteName,
      status: input.outcome.status,
      commitSha: input.commitSha,
      durationMs: input.outcome.durationMs,
      failingTests,
      logsUrl,
    });
  }

  const runs = await appendTestRun(storePath, record);
  return { record, markdown: formatTaskDetailMarkdown(runs) };
}
