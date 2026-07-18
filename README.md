# test1

Test automation and coverage tracking — project scaffold (lint, format, CI).

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
cp .env.example .env
npm install
```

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

GitHub Actions runs on **every push and pull request** (including task/feature branches). Within ~60 seconds of a push, the workflow:

1. Runs lint, format check, typecheck, build, and the test suite
2. Records pass/fail status and duration against the triggering commit
3. Flags the task as **untested** when no `test` script is configured
4. Uploads `test-results/runs.json` and a task-detail markdown summary (suite name, status, failing count, logs link; failures truncated to 50 lines; runs newest-first)

## Environment

Copy `.env.example` and adjust values for your target environment.
