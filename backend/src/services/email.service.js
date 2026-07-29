const nodemailer = require('nodemailer');
const config = require('../config');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (!config.email.host) {
    console.warn('Email not configured - emails will be logged to console');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.port === 465,
    auth: { user: config.email.user, pass: config.email.pass },
  });
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transport = getTransporter();
  const mailOptions = {
    from: config.email.from,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
  };

  if (!transport) {
    console.log('[EMAIL]', { to, subject });
    return { messageId: 'dev-mode' };
  }

  return transport.sendMail(mailOptions);
};

const emailTemplates = {
  welcome: (name) => ({
    subject: 'Welcome to EventHub!',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #6366f1;">Welcome to EventHub, ${name}!</h1>
        <p>Your account has been created successfully. Start discovering amazing events near you.</p>
        <a href="${config.clientUrl}/events" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Browse Events</a>
      </div>
    `,
  }),

  verifyEmail: (name, token) => ({
    subject: 'Verify your email - EventHub',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Verify your email, ${name}</h1>
        <p>Click the link below to verify your email address:</p>
        <a href="${config.clientUrl}/verify-email?token=${token}" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Verify Email</a>
      </div>
    `,
  }),

  resetPassword: (name, token) => ({
    subject: 'Reset your password - EventHub',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Password Reset</h1>
        <p>Hi ${name}, click below to reset your password. This link expires in 1 hour.</p>
        <a href="${config.clientUrl}/reset-password?token=${token}" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Reset Password</a>
      </div>
    `,
  }),

  ticketConfirmation: (name, event, booking, tickets) => ({
    subject: `Your tickets for ${event.title}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #6366f1;">You're going to ${event.title}!</h1>
        <p>Hi ${name}, your booking ${booking.bookingNumber} is confirmed.</p>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Event:</strong> ${event.title}</p>
          <p><strong>Date:</strong> ${new Date(event.startDate).toLocaleDateString()}</p>
          <p><strong>Time:</strong> ${event.startTime}</p>
          <p><strong>Tickets:</strong> ${tickets.length}</p>
          <p><strong>Total:</strong> $${booking.total.toFixed(2)}</p>
        </div>
        <a href="${config.clientUrl}/wallet" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">View Tickets</a>
      </div>
    `,
  }),

  eventReminder: (name, event) => ({
    subject: `Reminder: ${event.title} is tomorrow!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Don't forget!</h1>
        <p>Hi ${name}, ${event.title} is happening tomorrow at ${event.startTime}.</p>
        <a href="${config.clientUrl}/wallet" style="background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">View Your Tickets</a>
      </div>
    `,
  }),

  waitlistPromotion: (name, event, holdMinutes) => ({
    subject: `Tickets available for ${event.title}!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #10b981;">Good news, ${name}!</h1>
        <p>Tickets are now available for ${event.title}. You have ${holdMinutes} minutes to complete your purchase.</p>
        <a href="${config.clientUrl}/events/${event.slug}" style="background: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Buy Now</a>
      </div>
    `,
  }),

  refundConfirmation: (name, amount, eventTitle) => ({
    subject: 'Refund processed - EventHub',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Refund Processed</h1>
        <p>Hi ${name}, your refund of $${amount.toFixed(2)} for ${eventTitle} has been processed.</p>
      </div>
    `,
  }),
};

module.exports = { sendEmail, emailTemplates };
