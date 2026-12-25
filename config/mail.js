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
  const configuredName = String(process.env.MAIL_FROM_NAME || '').trim();
  const match = /^"?([^"<]+?)"?\s*<([^>]+)>$/.exec(raw);
  if (match) {
    return {
      name: configuredName || match[1].trim(),
      email: match[2].trim(),
    };
  }
  if (raw && raw.includes('@')) {
    return { name: configuredName || 'GVHSS Koyilandy', email: raw };
  }
  return {
    name: configuredName || 'GVHSS Koyilandy',
    email: process.env.MAIL_USER || 'noreply@gvhsskoyilandy.edu.in',
  };
}

function formatFromHeader(fromHeader) {
  const sender = parseSender(fromHeader);
  const safeName = sender.name.replace(/"/g, '');
  return `"${safeName}" <${sender.email}>`;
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

async function sendViaBrevo({ from, replyTo, to, subject, text, html }) {
  const sender = parseSender(from);
  const payload = {
    sender,
    to: [{ email: to }],
    subject,
    textContent: text,
    htmlContent: html,
  };
  if (replyTo) {
    payload.replyTo = { email: replyTo };
  }
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return response.json();
}

async function sendMail({ to, subject, text, html }) {
  const rawFrom = process.env.MAIL_FROM || '"GVHSS Koyilandy" <noreply@gvhsskoyilandy.edu.in>';
  const from = formatFromHeader(rawFrom);
  const replyTo = String(process.env.MAIL_REPLY_TO || '').trim() || undefined;

  // Preferred on Render Free Tier (uses HTTPS port 443 instead of blocked SMTP ports)
  if (isBrevoConfigured()) {
    return sendViaBrevo({ from, replyTo, to, subject, text, html });
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.log('\n========== [DEV MAIL LOG] ==========');
    console.log(`From:     ${from}`);
    if (replyTo) console.log(`Reply-To: ${replyTo}`);
    console.log(`To:       ${to}`);
    console.log(`Subject:  ${subject}`);
    console.log(`Text:\n${text}`);
    console.log('====================================\n');
    return { mocked: true, accepted: [to] };
  }

  const mailOptions = { from, to, subject, text, html };
  if (replyTo) {
    mailOptions.replyTo = replyTo;
  }
  return transporter.sendMail(mailOptions);
}

module.exports = {
  getTransporter,
  isMailConfigured,
  isBrevoConfigured,
  sendMail,
};
