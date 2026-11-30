# practicerecords-api: notes for AI agents

The shared rules for all of Shivang's repos are in the hub repo:
https://github.com/shivang2828/shivang-preparation/blob/main/AGENTS.md

Follow those rules here too: start-of-session routine, one branch per task,
claim in `docs/TASKS.md` before coding, never commit to `main`, never
force-push, stop on merge conflicts. Build each task in one go and put file
explanations and interview questions in the hub's `notes/practicerecords-api.md`,
never in this repo. This file only adds what is specific to this repo.

## What this repo is

A demo for the Serelora job application: a small backend for a clinic's
patient records and appointments.

## Hard rules

- **Synthetic data only.** Every name, date of birth, phone number and note in
  code, tests, README examples and seed data must be obviously fake (for
  example "Sample Patient One", phone numbers in the 555-01xx range). Never
  real patient data.
- **Never log patient data.** Logs may contain the method, path, status and
  record ids, never request bodies, query strings or record fields.
- **At most 8 endpoints.**
- **The README only describes what is built.**

## Commands

```bash
docker compose up --build              # full stack: API on :3000, Mongo, Redis
docker compose up -d mongo redis       # just the databases, for dev and tests
cp .env.example .env && npm run dev    # API on your machine with auto-restart
npm test                               # node:test; database tests need Mongo and Redis
```

## Structure

```
src/config/        index.js (env), db.js (Mongo), redis.js (Redis client)
src/middleware/    errorHandler.js (AppError, notFound, errorHandler)
src/models/        patient and appointment schemas and indexes
src/routes/        patient and appointment routers
src/controllers/   patient and appointment HTTP responses
src/services/      patient records, booking, listing and cancellation
src/app.js         builds the Express app; mount feature routers before notFound
src/server.js      connects, syncs indexes, listens, shuts down on SIGTERM
tests/             node:test + Supertest
```

## Decisions

- **Express 5,** so errors thrown in async handlers reach the error handler
  without try/catch or a wrapper.
- **Tests use `node:test`, not Jest.** In callmemory-api, Jest's sandbox broke
  the MongoDB driver.
- **Throw `AppError(status, message)`** for expected errors. The error handler
  also turns Mongoose `ValidationError` and `CastError` into 400s that name the
  fields but never echo their values. `errorHandler.js` does not import
  `src/config`, so `AppError` can be used without database settings loaded.
- **The 404 message uses `req.path`, not `req.originalUrl`,** so query strings
  (which could hold patient details) are never echoed or logged.
- **Redis is optional at runtime.** `server.js` does not await the Redis
  connection, so the API starts even when Redis is down.
- **`server.js` runs `syncIndexes()` at startup,** so indexes such as the one
  that prevents double-booking exist before the first request.

- **Archive keeps patient history.** The patient list omits archived records,
  direct lookup retains them, and booking returns 409 for archived patients.
- **Clinic ownership comes from the authenticated key.** Scope every patient
  and appointment lookup by that clinic and return the same 404 for absent or foreign records.
- **MongoDB enforces booked-slot uniqueness.** Doctor names are normalized for
  whitespace and compared case-insensitively. The clinic-scoped partial index keeps cancelled
  appointments in history while releasing their slots.
- **Date filters use UTC.** The list includes booked and cancelled records.

- **Store only key digests.** Without custom configuration, the app accepts a
  public demo credential and logs a warning. A configured map replaces the default.
- **Audit successful API operations using metadata.** List events have no single
  resource ID. Audit inserts are awaited before the response. A write and its
  audit insert are separate MongoDB operations with the standalone demo server.
- **Daily lists use short-lived Redis snapshots.** Booking and cancellation
  rotate a shared clinic-and-day version to prevent old reads from repopulating
  the current cache. Reconnects discard this process's snapshots. Other instances
  that keep a working Redis connection can retain a snapshot for up to 30 seconds
  if the writing instance cannot reach Redis to rotate the version.
- **Health checks Mongo with a bounded ping.** Redis connection readiness
  determines whether an otherwise healthy API is degraded.
- **Unexpected error logs omit driver messages and stacks.** They may contain
  record values even when the request itself appears harmless.
