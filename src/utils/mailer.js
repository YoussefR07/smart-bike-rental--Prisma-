const nodemailer = require('nodemailer');

// With SMTP_URL set the mail is sent. Without it (local development) the
// message is printed in the server console.
async function sendMail({ to, subject, text }) {
  if (process.env.SMTP_URL) {
    await nodemailer.createTransport(process.env.SMTP_URL)
      .sendMail({ from: process.env.MAIL_FROM || 'no-reply@smartbike.local', to, subject, text });
    return;
  }
  if (process.env.NODE_ENV === 'production') {
    console.error('SMTP_URL is not set, so no mail was sent');
    return;
  }
  console.log(`\n--- mail to ${to} ---\n${subject}\n${text}\n---\n`);
}

module.exports = { sendMail };
