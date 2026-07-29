const crypto = require('crypto');
const config = require('../config');

// Encrypted/signed QR payload.
// We use authenticated encryption (AES-256-GCM) so the QR can be validated
// without exposing raw IDs alone.

function deriveKey() {
  // QR_SECRET should be a long random string.
  return crypto.createHash('sha256').update(config.qr.secret).digest();
}

function encryptPayload(payload) {
  const iv = crypto.randomBytes(12);
  const key = deriveKey();

  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  // Format: base64(iv).base64(tag).base64(ciphertext)
  return [iv, tag, ciphertext].map((b) => b.toString('base64')).join('.');
}

function decryptPayload(token) {
  const [ivB64, tagB64, ctB64] = String(token).split('.');
  if (!ivB64 || !tagB64 || !ctB64) throw new Error('Invalid QR token format');

  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(ctB64, 'base64');

  const key = deriveKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plaintext.toString('utf8'));
}

module.exports = {
  encryptPayload,
  decryptPayload,
};

