# Tasks

One line per task. Claim before coding: `[agent] In progress — what, branch, files`.
When finished, change it to `Done — outcome, branch, next step`.

## Claimed and done

- [claude] Done — step 1, project setup: package.json, .gitignore, .env.example, src/config (env, Mongo, Redis), central error handler (`AppError`, 404, 400 for bad JSON, 413, Mongoose errors, no patient data in logs), `src/app.js` (`createApp()`, no routers yet), `src/server.js` (syncIndexes, optional Redis, graceful shutdown), Dockerfile, docker-compose.yml, AGENTS.md, CLAUDE.md, README, `tests/app.test.js`. Branch `claude/first-version`. Next: Codex rebases or merges `codex/patients-appointments` onto this branch and mounts its routers in `src/app.js`.

- [codex] Done — integrated patient and appointment routes on `codex/patients-appointments` after merging `claude/first-version`. All 8 tests passed with MongoDB and Redis, and the running API passed a smoke test. The README documents the seven implemented endpoints, and interview notes moved to `shivang-preparation` on `codex/practice-notes`. Next: Shivang reviews and merges before steps 4–6.

- [codex] In progress — steps 4–6 on codex/auth-audit-cache. Files: src/app.js, src/config/{index,redis,clinicKeys}.js, src/middleware/{authenticate,errorHandler,validatePatient}.js, src/models/{patient,appointment,audit}.model.js, src/services/{patient,appointment,audit,appointmentCache}.service.js, src/controllers/{patient,appointment}.controller.js, src/routes/health.routes.js, tests/{app,patients,appointments,privacy}.test.js, tests/setup-env.js, Dockerfile, docker-compose.yml, .env.example, README.md, AGENTS.md and docs/TASKS.md.

## Rules for this repo

- Only fake, synthetic data, in code, tests, README examples and seed data. Never real patient data.
- At most 8 endpoints.
- The README only describes features that are built.
