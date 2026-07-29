const config = require('../config');

let twilioClient = null;

const getTwilioClient = () => {
  if (twilioClient) return twilioClient;
  if (!config.twilio.accountSid || !config.twilio.authToken) {
    console.warn('Twilio not configured - SMS will be logged to console');
    return null;
  }
  twilioClient = require('twilio')(config.twilio.accountSid, config.twilio.authToken);
  return twilioClient;
};

const sendSMS = async (to, message) => {
  const client = getTwilioClient();
  if (!client) {
    console.log('[SMS]', { to, message });
    return { sid: 'dev-mode' };
  }
  return client.messages.create({
    body: message,
    from: config.twilio.phoneNumber,
    to,
  });
};

const smsTemplates = {
  otp: (code) => `Your EventHub verification code is: ${code}. Valid for 10 minutes.`,
  bookingConfirmation: (eventTitle, ticketCount) =>
    `EventHub: Your ${ticketCount} ticket(s) for "${eventTitle}" are confirmed! View at ${config.clientUrl}/wallet`,
  eventReminder: (eventTitle, time) =>
    `EventHub Reminder: "${eventTitle}" starts at ${time} tomorrow. Don't forget your tickets!`,
  checkInConfirmation: (eventTitle) =>
    `EventHub: You've been checked in to "${eventTitle}". Enjoy the event!`,
};

module.exports = { sendSMS, smsTemplates };
