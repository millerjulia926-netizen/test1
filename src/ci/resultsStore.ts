import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TestRunRecord } from "./types.js";
import { orderRunsByMostRecent } from "./taskResultsView.js";

export async function loadResultsStore(storePath: string): Promise<TestRunRecord[]> {
  try {
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as { runs?: TestRunRecord[] };
    return Array.isArray(parsed.runs) ? parsed.runs : [];
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

export async function appendTestRun(
  storePath: string,
  record: TestRunRecord,
): Promise<TestRunRecord[]> {
  const existing = await loadResultsStore(storePath);
  const next = orderRunsByMostRecent([record, ...existing]);
  await mkdir(path.dirname(storePath), { recursive: true });
  await writeFile(storePath, `${JSON.stringify({ runs: next }, null, 2)}\n`, "utf8");
  return next;
}

export function runsForCommit(runs: TestRunRecord[], commitSha: string): TestRunRecord[] {
  return orderRunsByMostRecent(runs.filter((run) => run.commitSha === commitSha));
}
