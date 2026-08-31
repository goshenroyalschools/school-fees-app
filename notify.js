const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Alerts you (the admin/school) the moment a payment succeeds.
async function notifyAdmin(message) {
  console.log('[ADMIN ALERT]', message); // always logs, useful in dev
  if (!process.env.SMTP_USER) return; // skip email send if not configured

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: process.env.SMTP_USER, // send to yourself/school inbox
      subject: 'New Fee Payment Received',
      text: message,
    });
  } catch (err) {
    console.error('Failed to send admin notification email:', err.message);
  }
}

// Reminds a parent of an outstanding balance.
async function sendReminder(email, details) {
  if (!process.env.SMTP_USER) {
    console.log('[REMINDER - not sent, SMTP not configured]', email, details);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: `Fee Reminder: ${details.studentName}`,
      text: `Dear parent,\n\nThis is a reminder that a balance of ₦${details.balance} for ${details.studentName} is due by ${details.dueDate}.\n\nPlease log in to the app to complete payment.\n\nThank you.`,
    });
  } catch (err) {
    console.error('Failed to send reminder email:', err.message);
  }
}

module.exports = { notifyAdmin, sendReminder };
