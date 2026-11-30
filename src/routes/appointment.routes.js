const { Router } = require('express');
const appointments = require('../controllers/appointment.controller');
const { validateId } = require('../middleware/validatePatient');
const { validateBooking, validateAppointmentQuery } = require('../middleware/validateAppointment');

const router = Router();
router.post('/', validateBooking, appointments.book);
router.get('/', validateAppointmentQuery, appointments.list);
router.post('/:id/cancel', validateId, appointments.cancel);

module.exports = router;
