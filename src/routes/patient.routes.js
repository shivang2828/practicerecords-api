const { Router } = require('express');
const patients = require('../controllers/patient.controller');
const { validateId, validatePatient } = require('../middleware/validatePatient');

const router = Router();
router.post('/', validatePatient, patients.create);
router.get('/', patients.list);
router.get('/:id', validateId, patients.get);
router.patch('/:id', validateId, validatePatient, patients.update);

module.exports = router;
