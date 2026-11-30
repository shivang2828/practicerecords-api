# Patients and appointments interview notes

## Patient model · src/models/patient.model.js

Mongoose stores names and phones as strings and dates of birth as dates.
Patients start unarchived. Optional clinic ownership leaves room for the API-key step.
Timestamps tell you when the record was created and last updated.

**Question** Why keep the record and its ID after archiving it?

## Patient validation · src/middleware/validatePatient.js

Create requests need a name, birth date, and phone. PATCH accepts a subset of fields.
The middleware checks IDs and calendar dates and rejects unknown fields before any database write.
It passes the cleaned values to the controller on the request.

**Question** How does the date check detect a date that JavaScript would otherwise roll into the next month?

## Patient service · src/services/patient.service.js

The service creates, finds, and updates records in MongoDB.
The patient list omits archived records while a direct read still returns the record by ID.
A PATCH sets only the fields validated for that request.

**Question** How can a partial update preserve fields the client left out?

## Patient controller · src/controllers/patient.controller.js

The controller calls the patient service with the validated input.
It translates the results into HTTP responses, including HTTP 201 for creation.
Service errors reach the shared Express error handler.

**Question** Why keep MongoDB queries in the service?

## Patient router · src/routes/patient.routes.js

The router maps four methods and paths to their handlers.
ID validation runs before handlers that look up a single record.
The update route validates the ID and the body before writing.

**Question** What can validation middleware do before the controller ever runs?

## Appointment model · src/models/appointment.model.js

Each appointment refers to a patient and stores a doctor, start time, status, and optional clinic ID.
MongoDB has a unique index for booked doctor-time pairs. Cancelled records fall outside that index.
The index treats doctor names that differ only by case as the same name.

**Question** Why can two requests pass a find-then-insert check while the unique index accepts only one insert?

## Appointment validation · src/middleware/validateAppointment.js

Booking requires a patient ID, doctor name, and timestamp with a time zone.
The list accepts one filter, either a patient ID or a calendar date.
A date filter includes midnight UTC and ends just before the next midnight UTC.

**Question** Why use an exclusive upper bound for the next day?

## Appointment service · src/services/appointment.service.js

The service checks the patient and copies the clinic ID from that record.
It waits for the appointment index and translates a duplicate doctor-time slot into HTTP 409.
Cancellation updates the status, preserves the history, and releases the slot.

**Question** What should a second cancellation request return, and why?

## Appointment controller · src/controllers/appointment.controller.js

The controller converts validated booking, list, and cancel requests into service calls.
It returns HTTP 201 for a new appointment and JSON for all successful operations.
The list response includes both the records and their count.

**Question** Why does booking return 201 while cancellation returns 200?

## Appointment router · src/routes/appointment.routes.js

The router defines booking, filtering, and cancellation endpoints.
The book and list routes use different validators because their inputs have different shapes.
Cancellation validates the URL parameter before calling the service.

**Question** Why expose cancellation as an action on the existing appointment?

## Patient integration tests · tests/patients.test.js

The tests send synthetic patient requests through Express to real MongoDB.
They cover the record lifecycle, invalid input, and reads after archiving.
Each test process uses a dedicated database and drops it at the end.

**Question** How would a test prove that archiving preserves the record?

## Appointment integration tests · tests/appointments.test.js

The tests use real MongoDB and check that Redis is available in the test stack.
Two simultaneous requests target the same slot using different casing and time zones.
The suite checks that cancellation releases the slot and that archived or unknown patients cannot book.

**Question** Why should a concurrency test verify both response codes and the number of stored appointments?

## Task tracker · docs/TASKS.md

The tracker records which contributor owns the work and which files it covers.
The status records the verification completed so far and the remaining integration work.
Other contributors can read the claim on the feature branch.

**Question** Why do agents check remote branches for claims even when those branches have not been merged?

## Decisions pending transfer to AGENTS.md

- Archived patients are omitted from the list but remain readable by ID. Booking rejects archived patients with HTTP 409.
- Clinic IDs are optional in steps 2 and 3. Appointments inherit the patient's clinic ID.
- Doctor names are trimmed, internal whitespace is collapsed, and MongoDB compares them case-insensitively for slot uniqueness.
- Date filters use UTC. The list returns booked and cancelled rows for appointment history.
- The modules and integration tests expect Express 5, an AppError constructor that accepts status and message, and a createApp function that mounts both routers.
