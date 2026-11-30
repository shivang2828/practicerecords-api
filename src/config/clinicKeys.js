const demoKeyDigest = '9aaf17077d61333740e2f425b7a9a0def6ad7c1dc61ec9bf0a342d19d8914e5d';

function readClinicKeys(setting) {
  const clinics = new Map();
  for (const entry of setting.split(',')) {
    const match = /^([A-Za-z0-9_-]{1,64}):([a-f0-9]{64})$/i.exec(entry.trim());
    if (!match) throw new Error('CLINIC_API_KEYS must contain clinic IDs paired with SHA-256 digests');
    const [, clinicId, hash] = match;
    const digest = hash.toLowerCase();
    if (clinics.has(digest)) throw new Error('CLINIC_API_KEYS contains a duplicate digest');
    clinics.set(digest, clinicId);
  }
  return clinics;
}

module.exports = { demoKeyDigest, readClinicKeys };
