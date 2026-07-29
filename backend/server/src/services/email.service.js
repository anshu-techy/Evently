const nodemailer = require('nodemailer');
const config = require('../config');

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

async function sendEmail({ to, subject, text, html }) {
  const mail = {
    from: config.email.from,
    to,
    subject,
    text,
    html,
  };

  return transporter.sendMail(mail);
}

const emailTemplates = {
  welcome: (firstName) => ({
    subject: 'Welcome to EventHub',
    text: `Hi ${firstName}, welcome to EventHub!`,
    html: `<p>Hi <b>${firstName}</b>, welcome to <b>EventHub</b>!</p>`,
  }),

  verifyEmail: (firstName, token) => ({
    subject: 'Verify your email',
    text: `Hi ${firstName}, verify your email using token: ${token}`,
    html: `<p>Hi <b>${firstName}</b>, verify your email using token: <b>${token}</b></p>`,
  }),

  resetPassword: (firstName, resetToken) => ({
    subject: 'Reset your password',
    text: `Hi ${firstName}, reset token: ${resetToken}`,
    html: `<p>Hi <b>${firstName}</b>, reset token: <b>${resetToken}</b></p>`,
  }),

  ticketEmail: (to, bookingNumber, qrData) => ({
    subject: `Your Ticket - ${bookingNumber}`,
    text: `Booking ${bookingNumber}. QR payload generated successfully.`,
    html: `<p>Your ticket for booking <b>${bookingNumber}</b> is ready.</p>`,
  }),
};

module.exports = {
  sendEmail,
  emailTemplates,
  transporter,
};

