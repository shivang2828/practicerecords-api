# Tasks

One line per task. Claim before coding: `[agent] In progress — what, branch, files`.
When finished, change it to `Done — outcome, branch, next step`.

## Claimed and done

- [claude] Done — step 1, project setup: package.json, .gitignore, .env.example, src/config (env, Mongo, Redis), central error handler (`AppError`, 404, 400 for bad JSON, 413, Mongoose errors, no patient data in logs), `src/app.js` (`createApp()`, no routers yet), `src/server.js` (syncIndexes, optional Redis, graceful shutdown), Dockerfile, docker-compose.yml, AGENTS.md, CLAUDE.md, README, `tests/app.test.js`. Branch `claude/first-version`. Next: Codex rebases or merges `codex/patients-appointments` onto this branch and mounts its routers in `src/app.js`.

- [codex] In progress — steps 2 and 3, patients and appointments, on `codex/patients-appointments`. Files: `src/models/{patient,appointment}.model.js`, `src/routes/{patient,appointment}.routes.js`, `src/controllers/{patient,appointment}.controller.js`, `src/services/{patient,appointment}.service.js`, `src/middleware/{validatePatient,validateAppointment}.js`, `tests/{patients,appointments}.test.js`, `docs/INTERVIEW.md`, and `docs/TASKS.md`. After Claude finishes step 1, integrate routes in `src/app.js`, record decisions in `AGENTS.md`, and document verified endpoints in `README.md`. Route modules, validation, and four database-backed HTTP tests implemented. Tests passed with a temporary Express app and error handler. Waiting for step 1 to mount both routers, verify the central error contract, run the tests through the repository entry point, and update AGENTS.md and README.md.

## Not claimed yet

- Steps 4–6: per-clinic API keys, audit log, no sensitive fields in logs, Redis cache for the daily appointment list, /health, integration tests, README with curl examples and a built-in demo key.

## Rules for this repo

- Only fake, synthetic data, in code, tests, README examples and seed data. Never real patient data.
- At most 8 endpoints.
- The README only describes features that are built.
