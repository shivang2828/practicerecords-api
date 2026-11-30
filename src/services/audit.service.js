const Audit = require('../models/audit.model');

function recordAudit(clinicId, action, resourceType, resourceId = null) {
  // Take identifiers explicitly so request fields cannot enter the audit collection.
  return Audit.create({ clinicId, action, resourceType, resourceId });
}

module.exports = recordAudit;
