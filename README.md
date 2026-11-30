# practicerecords-api

A small backend for a clinic's patient records and appointments, built as a
job application demo. **It uses only synthetic data. Never put real patient
data into it.**

**Stack:** Node.js 22, Express 5, MongoDB 7 (Mongoose), Redis 7, Docker Compose.
Tests use Node's built-in test runner and Supertest.

## Status

This is an early version. What is built so far:

- Project setup: configuration from environment variables, MongoDB and Redis
  connections, graceful shutdown, and Docker Compose with MongoDB and Redis.
- A central error handler: every error is returned as
  `{ "error": { "message": "..." } }`, unknown routes return `404`, malformed
  JSON returns `400`, and request bodies over 100 KB return `413`. Errors are
  logged without request bodies or query strings.

The API has no endpoints yet. Patient and appointment endpoints are in progress.

## Run it

```bash
docker compose up --build
```

This starts the API on `http://localhost:3000`, plus MongoDB and Redis. Data is
kept in the `mongo-data` volume. `docker compose down -v` deletes it.

To run the API on your machine instead:

```bash
cp .env.example .env
docker compose up -d mongo redis
npm install
npm run dev
```

## Tests

```bash
npm install
npm test
```
