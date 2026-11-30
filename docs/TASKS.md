# Tasks

One line per task. Claim before coding: `[agent] In progress — what, branch, files`.
When finished, change it to `Done — outcome, branch, next step`.

## Claimed and done

- [claude] In progress — step 1, project setup only: package.json, .gitignore, .env.example, src/config, central error handler, app.js, server.js, Dockerfile, docker-compose.yml (Mongo and Redis), AGENTS.md, CLAUDE.md and a README that only describes what is built. Branch `claude/first-version`.

## Not claimed yet

- Steps 2 and 3, planned for Codex once step 1 is pushed: Patient model and patient endpoints with validation (archive instead of delete), then appointments (book, list by patient or by day, cancel) with double-booking protection.
- Steps 4–6: per-clinic API keys, audit log, no sensitive fields in logs, Redis cache for the daily appointment list, /health, integration tests, README with curl examples and a built-in demo key.

## Rules for this repo

- Only fake, synthetic data, in code, tests, README examples and seed data. Never real patient data.
- At most 8 endpoints.
- The README only describes features that are built.
