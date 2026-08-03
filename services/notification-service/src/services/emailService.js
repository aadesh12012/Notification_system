const nodemailer = require('nodemailer');

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM = 'QuickEats <no-reply@quickeats.local>',
} = process.env;

let transporter;

/**
 * Lazily builds a nodemailer transport. If SMTP_HOST isn't configured
 * (e.g. local/dev environments without real mail credentials), falls back
 * to a JSON transport that never actually sends mail over the network but
 * still gives us structured logs of what would have been sent.
 */
function getTransporter() {
  if (transporter) return transporter;

  if (SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return transporter;
}

/**
 * Sends a notification email. Returns true if the message was handed off
 * successfully (or logged, in dev mode without SMTP configured), false if
 * sending failed outright.
 */
async function sendNotificationEmail(to, subject, message) {
  if (!to) return false;

  try {
    const transport = getTransporter();
    const info = await transport.sendMail({
      from: EMAIL_FROM,
      to,
      subject,
      text: message,
      html: `<p>${message}</p>`,
    });

    if (!SMTP_HOST) {
      console.log(`[notification-service] (dev, no SMTP_HOST configured) Email logged, not actually sent, to ${to}: "${subject}" — ${message}`);
    } else {
      console.log(`[notification-service] Email sent to ${to}: ${info.messageId}`);
    }

    return true;
  } catch (err) {
    console.error(`[notification-service] Failed to send email to ${to}:`, err.message);
    return false;
  }
}

module.exports = { sendNotificationEmail };
