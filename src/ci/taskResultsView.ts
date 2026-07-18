import type { TestRunRecord } from "./types.js";

const MAX_ERROR_LINES = 50;

/** Truncate error output to the first 50 lines (AC-T-002.2). */
export function truncateErrorOutput(error: string, maxLines = MAX_ERROR_LINES): string {
  const lines = error.split(/\r?\n/);
  if (lines.length <= maxLines) {
    return error;
  }
  return `${lines.slice(0, maxLines).join("\n")}\n… truncated after ${maxLines} lines`;
}

/** Order runs newest-first for task detail (AC-T-002.3). */
export function orderRunsByMostRecent(runs: TestRunRecord[]): TestRunRecord[] {
  return [...runs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export interface TaskDetailResultView {
  suiteName: string;
  status: TestRunRecord["status"];
  failingTestCount: number;
  logsUrl: string;
  failingTests: Array<{ name: string; error: string }>;
}

/** Shape shown on the task detail view when results are available (AC-T-002.1 / .2). */
export function toTaskDetailView(run: TestRunRecord): TaskDetailResultView {
  return {
    suiteName: run.suiteName,
    status: run.status,
    failingTestCount: run.failingTestCount,
    logsUrl: run.logsUrl,
    failingTests: run.failingTests.map((t) => ({
      name: t.name,
      error: truncateErrorOutput(t.error),
    })),
  };
}

export function formatTaskDetailMarkdown(runs: TestRunRecord[]): string {
  const ordered = orderRunsByMostRecent(runs);
  if (ordered.length === 0) {
    return "## Test results\n\nNo test runs recorded yet.\n";
  }

  const lines: string[] = ["## Test results", ""];
  for (const run of ordered) {
    const view = toTaskDetailView(run);
    lines.push(`### ${view.suiteName}`);
    lines.push(`- Status: **${view.status}**`);
    lines.push(`- Failing tests: ${view.failingTestCount}`);
    lines.push(`- Commit: \`${run.commitSha}\``);
    lines.push(`- Duration: ${run.durationMs}ms`);
    if (view.logsUrl) {
      lines.push(`- Logs: ${view.logsUrl}`);
    }
    if (view.failingTests.length > 0) {
      lines.push("", "Failing tests:");
      for (const failing of view.failingTests) {
        lines.push(`- \`${failing.name}\``);
        lines.push("```");
        lines.push(failing.error);
        lines.push("```");
      }
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}
