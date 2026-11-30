# practicerecords-api

A small backend for a clinic's patient records and appointments, built as a
job application demo. **It uses only synthetic data. Never put real patient
data into it.**

**Stack:** Node.js 22, Express 5, MongoDB 7 (Mongoose), Redis 7, Docker Compose.
Tests use Node's built-in test runner and Supertest.

## Endpoints

| Method and path | Behavior |
| --- | --- |
| POST /patients | Create a patient from name, dob and phone. Notes are optional. |
| GET /patients | List active patients, newest first. |
| GET /patients/:id | Fetch a patient by ID, including archived records. |
| PATCH /patients/:id | Update patient fields or archive with `{"archived":true}`. |
| POST /appointments | Book a doctor and start time for an active patient. |
| GET /appointments | List booked and cancelled appointments by `patientId` or UTC `date=YYYY-MM-DD`. |
| POST /appointments/:id/cancel | Cancel an appointment and release the slot. |
| GET /health | Public MongoDB and Redis status. Returns 503 when MongoDB is down. |

Send the clinic's API key in the X-API-Key header on every patient and appointment request.
Missing and unknown keys return 401. Missing records and records owned by another clinic return 404.
Successful patient and appointment operations write audit events containing IDs, action and time.
Daily appointment lists report X-Cache: HIT or MISS and use MongoDB if Redis is unavailable.

Dates of birth use `YYYY-MM-DD`. Booking timestamps include a time zone.
Booking an occupied slot or an archived patient returns HTTP 409.
Errors use the JSON shape `{"error":{"message":"..."}}`.

## Run it

```bash
docker compose up --build
```

This starts the API on `http://localhost:3000`, plus MongoDB and Redis. Data is
kept in the `mongo-data` volume. `docker compose down -v` deletes it.

Compose enables the public synthetic-data key `practicerecords-demo-key` by default and the API logs a warning.
Outside Compose, with `NODE_ENV=production`, the API refuses to start without `CLINIC_API_KEYS` unless `ALLOW_DEMO_KEY=true`.
To replace it, set `CLINIC_API_KEYS` in the shell or `.env` to comma-separated `clinicId:sha256` pairs.
Generate a random client key with `openssl rand -hex 32` and hash the exact key string without a trailing newline.
Keep the client key private and send it only in the request header.
Records created before clinic ownership was enforced need an explicit clinic assignment to appear under a key.

To run the API on your machine instead:

```bash
cp .env.example .env
docker compose up -d mongo redis
npm ci
npm run dev
```

## Try it with synthetic data

With the default Compose configuration, set `API_KEY=practicerecords-demo-key` in the shell you use for curl.

Create a sample patient, then set `PATIENT_ID` to the returned `patient._id`.

```bash
curl -sS -H "X-API-Key: $API_KEY" http://localhost:3000/patients \
  -H 'Content-Type: application/json' \
  -d '{"name":"Sample Patient One","dob":"1990-01-15","phone":"202-555-0101","notes":"Synthetic example"}'
```

```bash
curl -sS -H "X-API-Key: $API_KEY" http://localhost:3000/patients
curl -sS -H "X-API-Key: $API_KEY" "http://localhost:3000/patients/$PATIENT_ID"
```

Book a sample appointment, then set `APPOINTMENT_ID` to the returned `appointment._id`.

```bash
curl -sS -H "X-API-Key: $API_KEY" http://localhost:3000/appointments \
  -H 'Content-Type: application/json' \
  -d "{\"patientId\":\"$PATIENT_ID\",\"doctor\":\"Dr. Sample\",\"startsAt\":\"2030-05-20T10:00:00Z\"}"
```

```bash
curl -sS -H "X-API-Key: $API_KEY" "http://localhost:3000/appointments?patientId=$PATIENT_ID"
curl -sS -H "X-API-Key: $API_KEY" 'http://localhost:3000/appointments?date=2030-05-20'
curl -sS -H "X-API-Key: $API_KEY" -X POST "http://localhost:3000/appointments/$APPOINTMENT_ID/cancel"
curl -sS -H "X-API-Key: $API_KEY" -X PATCH "http://localhost:3000/patients/$PATIENT_ID" \
  -H 'Content-Type: application/json' \
  -d '{"archived":true}'
```

Check service status without a key.

```bash
curl -sS http://localhost:3000/health
```

## Tests

```bash
docker compose up -d mongo redis
npm ci
npm test
```
