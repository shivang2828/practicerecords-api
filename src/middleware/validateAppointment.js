const { AppError } = require('./errorHandler');
const { readId, readDay, readText, readFields } = require('./validatePatient');

function validateBooking(req, _res, next) {
  const { patientId, doctor, startsAt } = readFields(req.body, ['patientId', 'doctor', 'startsAt']);
  const timestamp = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
  if (typeof startsAt !== 'string' || !timestamp.test(startsAt)) {
    throw new AppError(400, 'startsAt must be an ISO timestamp with a time zone');
  }
  readDay(startsAt.slice(0, 10), 'startsAt');
  req.validated = {
    patientId: readId(patientId, 'patientId'),
    doctor: readText(doctor, 'doctor', 120).replace(/\s+/g, ' '),
    startsAt: new Date(startsAt),
  };
  next();
}

function validateAppointmentQuery(req, _res, next) {
  const { patientId, date } = readFields(req.query, ['patientId', 'date']);
  if ((patientId === undefined) === (date === undefined)) {
    throw new AppError(400, 'Supply exactly one of patientId or date');
  }
  if (patientId !== undefined) {
    req.validated = { patientId: readId(patientId, 'patientId') };
  } else {
    const start = readDay(date, 'date');
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    // The exclusive next midnight keeps adjacent days from sharing a slot.
    req.validated = { startsAt: { $gte: start, $lt: end } };
  }
  next();
}

module.exports = { validateBooking, validateAppointmentQuery };
