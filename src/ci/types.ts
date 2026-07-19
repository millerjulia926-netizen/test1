/** Normalized test-run record persisted against a triggering commit. */
export type TestRunStatus = "passed" | "failed" | "untested";

export interface FailingTest {
  name: string;
  error: string;
}

export interface TestRunRecord {
  id: string;
  suiteName: string;
  status: TestRunStatus;
  commitSha: string;
  durationMs: number;
  failingTestCount: number;
  failingTests: FailingTest[];
  logsUrl: string;
  createdAt: string;
}

export interface PackageScripts {
  test?: string;
  [key: string]: string | undefined;
}

/** Returns true when package.json defines a usable test script. */
export function hasConfiguredTestSuite(scripts: PackageScripts | undefined): boolean {
  const testScript = scripts?.test?.trim();
  return Boolean(testScript);
}

export function createUntestedRecord(input: {
  commitSha: string;
  suiteName?: string;
  logsUrl?: string;
  createdAt?: string;
}): TestRunRecord {
  return {
    id: `untested-${input.commitSha.slice(0, 8)}`,
    suiteName: input.suiteName ?? "default",
    status: "untested",
    commitSha: input.commitSha,
    durationMs: 0,
    failingTestCount: 0,
    failingTests: [],
    logsUrl: input.logsUrl ?? "",
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function createTestRunRecord(input: {
  id: string;
  suiteName: string;
  status: Exclude<TestRunStatus, "untested">;
  commitSha: string;
  durationMs: number;
  failingTests?: FailingTest[];
  logsUrl: string;
  createdAt?: string;
}): TestRunRecord {
  const failingTests = input.failingTests ?? [];
  return {
    id: input.id,
    suiteName: input.suiteName,
    status: input.status,
    commitSha: input.commitSha,
    durationMs: input.durationMs,
    failingTestCount: failingTests.length,
    failingTests,
    logsUrl: input.logsUrl,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}
