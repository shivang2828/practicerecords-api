# Tasks

One line per task. Claim before coding: `[agent] In progress — what, branch, files`.
When finished, change it to `Done — outcome, branch, next step`.

## Claimed and done

- [claude] Done — step 1, project setup: package.json, .gitignore, .env.example, src/config (env, Mongo, Redis), central error handler (`AppError`, 404, 400 for bad JSON, 413, Mongoose errors, no patient data in logs), `src/app.js` (`createApp()`, no routers yet), `src/server.js` (syncIndexes, optional Redis, graceful shutdown), Dockerfile, docker-compose.yml, AGENTS.md, CLAUDE.md, README, `tests/app.test.js`. Branch `claude/first-version`. Merged into `main` on 30 Nov 2026.

- [codex] Done — integrated patient and appointment routes on `codex/patients-appointments` after merging `claude/first-version`. All 8 tests passed with MongoDB and Redis, and the running API passed a smoke test. The README documents the seven implemented endpoints, and interview notes moved to `shivang-preparation` on `codex/practice-notes`. Merged into `main` on 30 Nov 2026.

- [codex] Done — steps 4–6 on `codex/auth-audit-cache`. Added clinic-key isolation, metadata-only audits, booking and cancellation cache invalidation, public health, and synthetic examples for all eight endpoints. All 14 tests passed with MongoDB and Redis. Compose smoke passed with the demo key, Redis stopped and MongoDB stopped. Merged into `main` on 30 Nov 2026.

- [claude] Done — review fixes for steps 4–6 on `claude/busy-albattani-nrq6lc` (built on top of `codex/auth-audit-cache`). Production now refuses the public demo key unless `ALLOW_DEMO_KEY=true` (Compose opts in); the daily cache is one Redis key per clinic and day, deleted on booking and cancellation, with a 30-second expiry; 500 logs include `req.path`. New `tests/config.test.js`. The 7 tests that need no database pass and the new cache module passed checks against real Redis; the MongoDB tests were not run in this environment (MongoDB download blocked). Merged into `main` on 30 Nov 2026. Next: run `npm test` with MongoDB and Redis up; the database tests have not been run on `main` yet.

- [claude] Done — doc fixes: the AGENTS.md Structure section lists every current file, and the src/config/redis.js comment no longer says Redis "will" be a cache in "step 5". No code behavior changed; the 7 tests that need no database pass. Branch `claude/busy-albattani-nrq6lc`, merged into `main` on 30 Nov 2026. Next: run `npm test` with MongoDB and Redis up.

## Rules for this repo

- Only fake, synthetic data, in code, tests, README examples and seed data. Never real patient data.
- At most 8 endpoints.
- The README only describes features that are built.
