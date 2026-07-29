const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: false,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
});

const from = process.env.EMAIL_FROM || 'EventHub <noreply@eventhub.com>';

const sendMail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER) {
    console.log(`[Email skipped] To: ${to} | Subject: ${subject}`);
    return { messageId: 'dev-skipped' };
  }
  return transporter.sendMail({ from, to, subject, html, text });
};

module.exports = { transporter, from, sendMail };
