# test1

Project scaffolding for the **test-new-feature** service: TypeScript toolchain, linting, formatting, CI, and a minimal create/configure API for test-feature instances.

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
cp .env.example .env
npm install
```

## Test feature API

```ts
import { testFeatureService } from "./src/testFeature/service.js";

const created = testFeatureService.createInstance({
  name: "smoke-pipeline",
  configuration: { suite: "unit", timeoutMs: 5000 },
});

if (created.ok) {
  const updated = testFeatureService.updateSettings(created.instance.id, {
    enabled: false,
  });
}
```

- Create rejects missing fields (validation) and duplicate names (conflict)
- Update rejects invalid settings (field-level validation) and unknown IDs (not found)

## Scripts

| Script                 | Description                               |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Start the entrypoint in watch mode        |
| `npm run build`        | Compile TypeScript to `dist/`             |
| `npm start`            | Run the compiled entrypoint               |
| `npm run lint`         | Run ESLint                                |
| `npm run format`       | Format files with Prettier                |
| `npm run format:check` | Check formatting without writing          |
| `npm run typecheck`    | Type-check without emitting files         |
| `npm test`             | Run Vitest                                |
| `npm run ci:record`    | Record a test-run result against a commit |

## CI

GitHub Actions runs on **every push and pull request**. The workflow:

1. Runs lint, format check, typecheck, build, and the test suite
2. Records pass/fail status and duration against the triggering commit
3. Flags the task as **untested** when no `test` script is configured
4. Uploads `test-results/runs.json` and a task-detail markdown summary

## Environment

Copy `.env.example` and adjust values for your target environment.
