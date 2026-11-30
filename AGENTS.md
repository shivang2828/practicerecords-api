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
src/config/        index.js (env, clinic keys, demo-key rule), clinicKeys.js
                   (parses CLINIC_API_KEYS), db.js (Mongo), redis.js (Redis client)
src/middleware/    authenticate.js (X-API-Key to clinicId), errorHandler.js
                   (AppError, notFound, errorHandler), validatePatient.js,
                   validateAppointment.js
src/models/        patient, appointment and audit schemas and indexes
src/routes/        patient, appointment and health routers
src/controllers/   patient and appointment HTTP responses; they write audit events
src/services/      patient.service.js, appointment.service.js (booking, listing,
                   cancelling), appointmentCache.service.js (Redis daily list),
                   audit.service.js
src/app.js         builds the Express app; mount feature routers before notFound
src/server.js      connects, syncs indexes, listens, shuts down on SIGTERM
tests/             node:test + Supertest: app, config, patients, appointments,
                   privacy (clinic isolation, audits, cache); setup-env.js sets
                   test keys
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
- **Production refuses the demo key unless `ALLOW_DEMO_KEY=true`.** A deployment
  that forgets `CLINIC_API_KEYS` fails at startup instead of accepting a public key.
  Compose opts in because it is the local demo.
- **Audit successful API operations using metadata.** List events have no single
  resource ID. Audit inserts are awaited before the response. A write and its
  audit insert are separate MongoDB operations with the standalone demo server.
- **Daily lists are cached in Redis for 30 seconds, one key per clinic and day.**
  Booking and cancellation delete that key. A read that started before the delete
  can put an old list back, and a delete that fails leaves one; the 30-second
  expiry caps both. Chosen over versioned keys because it is simpler to explain.
  Redis calls that take over 500 ms count as a miss and MongoDB answers.
- **Health checks Mongo with a bounded ping.** Redis connection readiness
  determines whether an otherwise healthy API is degraded.
- **Unexpected error logs omit driver messages and stacks.** They may contain
  record values even when the request itself appears harmless. They keep the
  method and `req.path` (never the query string) so a 500 can be traced.
