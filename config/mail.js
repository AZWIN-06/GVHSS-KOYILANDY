const nodemailer = require('nodemailer');

let cachedTransporter = null;

function isMailConfigured() {
  return Boolean(process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS);
}

function getTransporter() {
  if (!isMailConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT) || 587,
      secure: process.env.MAIL_SECURE === 'true',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

  return cachedTransporter;
}

async function sendMail({ to, subject, text, html }) {
  const from = process.env.MAIL_FROM || '"GVHSS Koyilandy" <noreply@gvhsskoyilandy.edu.in>';
  const transporter = getTransporter();

  if (!transporter) {
    console.log('\n========== [DEV MAIL LOG] ==========');
    console.log(`From:    ${from}`);
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Text:\n${text}`);
    console.log('====================================\n');
    return { mocked: true, accepted: [to] };
  }

  return transporter.sendMail({ from, to, subject, text, html });
}

module.exports = {
  getTransporter,
  isMailConfigured,
  sendMail,
};
