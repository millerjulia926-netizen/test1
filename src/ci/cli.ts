import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { recordTestRunForCommit } from "./recordRun.js";

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return process.argv[index + 1];
}

async function main(): Promise<void> {
  const commitSha = argValue("--commit") ?? process.env.GITHUB_SHA ?? "unknown";
  const status = (argValue("--status") ?? "passed") as "passed" | "failed" | "untested";
  const durationMs = Number(argValue("--duration-ms") ?? "0");
  const suiteName = argValue("--suite") ?? "unit";
  const logsUrl = argValue("--logs-url") ?? process.env.GITHUB_RUN_URL ?? "";
  const storePath = argValue("--store") ?? path.join(process.cwd(), "test-results", "runs.json");
  const summaryPath =
    argValue("--summary") ?? path.join(process.cwd(), "test-results", "task-detail.md");

  const outcome =
    status === "untested"
      ? undefined
      : {
          status: status as "passed" | "failed",
          durationMs,
          failingTests: [],
        };

  // Force untested path by pointing at a package without tests when requested.
  const packageJsonPath =
    status === "untested"
      ? path.join(process.cwd(), "test-results", "no-suite.package.json")
      : path.join(process.cwd(), "package.json");

  if (status === "untested") {
    await mkdir(path.join(process.cwd(), "test-results"), { recursive: true });
    await writeFile(
      path.join(process.cwd(), "test-results", "no-suite.package.json"),
      `${JSON.stringify({ name: "no-suite", scripts: {} }, null, 2)}\n`,
      "utf8",
    );
  }

  const { record, markdown } = await recordTestRunForCommit({
    commitSha,
    suiteName,
    logsUrl,
    storePath,
    packageJsonPath,
    outcome,
  });

  await writeFile(summaryPath, markdown, "utf8");
  console.log(JSON.stringify({ recorded: record.status, id: record.id, summaryPath }, null, 2));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
