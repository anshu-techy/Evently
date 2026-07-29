const CryptoJS = require('crypto-js');
const config = require('../config');

const encryptQRData = (data) => {
  const json = JSON.stringify(data);
  return CryptoJS.AES.encrypt(json, config.qrEncryptionKey).toString();
};

const decryptQRData = (encrypted) => {
  const bytes = CryptoJS.AES.decrypt(encrypted, config.qrEncryptionKey);
  const decrypted = bytes.toString(CryptoJS.enc.Utf8);
  return JSON.parse(decrypted);
};

const generateBookingNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BK-${timestamp}-${random}`;
};

const generateTicketNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TKT-${timestamp}-${random}`;
};

const slugify = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    + '-' + Date.now().toString(36);
};

module.exports = {
  encryptQRData,
  decryptQRData,
  generateBookingNumber,
  generateTicketNumber,
  slugify,
};
