const { createHash } = require('node:crypto');
const { clinicKeys } = require('../config');
const { AppError } = require('./errorHandler');

function authenticate(req, _res, next) {
  const key = req.get('X-API-Key');
  const clinicId = key && clinicKeys.get(createHash('sha256').update(key).digest('hex'));
  if (!clinicId) throw new AppError(401, 'A valid API key is required');
  req.clinicId = clinicId;
  next();
}

module.exports = authenticate;
