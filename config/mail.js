const nodemailer = require('nodemailer');

let cachedTransporter = null;

function isBrevoConfigured() {
  return Boolean(process.env.BREVO_API_KEY);
}

function isMailConfigured() {
  return isBrevoConfigured() || Boolean(process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS);
}

function parseSender(fromHeader) {
  const raw = String(fromHeader || '').trim();
  const match = /^"?([^"<]+?)"?\s*<([^>]+)>$/.exec(raw);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  if (raw && raw.includes('@')) {
    return { name: 'GVHSS Koyilandy', email: raw };
  }
  return {
    name: 'GVHSS Koyilandy',
    email: process.env.MAIL_USER || 'noreply@gvhsskoyilandy.edu.in',
  };
}

function getTransporter() {
  if (!process.env.MAIL_HOST || !process.env.MAIL_USER || !process.env.MAIL_PASS) {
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

async function sendViaBrevo({ from, to, subject, text, html }) {
  const sender = parseSender(from);
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return response.json();
}

async function sendMail({ to, subject, text, html }) {
  const from = process.env.MAIL_FROM || '"GVHSS Koyilandy" <noreply@gvhsskoyilandy.edu.in>';

  // Preferred on Render Free Tier (uses HTTPS port 443 instead of blocked SMTP ports)
  if (isBrevoConfigured()) {
    return sendViaBrevo({ from, to, subject, text, html });
  }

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
  isBrevoConfigured,
  sendMail,
};
