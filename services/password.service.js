const crypto = require('crypto');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { sendMail } = require('../config/mail');
const { RESET_TOKEN_EXPIRY_MINUTES, INVITE_TOKEN_EXPIRY_MINUTES } = require('../utils/constants');

const SALT_ROUNDS = 12;

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function comparePassword(plainPassword, passwordHash) {
  if (!passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

async function issueResetToken(user, expiryMinutes = RESET_TOKEN_EXPIRY_MINUTES) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = hashToken(rawToken);
  user.resetExpires = new Date(Date.now() + expiryMinutes * 60 * 1000);
  await user.save();
  return rawToken;
}

async function findUserByValidToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const tokenHash = hashToken(rawToken);
  return User.findOne({
    resetTokenHash: tokenHash,
    resetExpires: { $gt: new Date() },
    isActive: true,
  });
}

async function resetUserPassword(user, newPlainPassword) {
  user.passwordHash = await hashPassword(newPlainPassword);
  user.resetTokenHash = null;
  user.resetExpires = null;
  await user.save();
  return user;
}

async function sendPasswordResetEmail(user, baseUrl) {
  const rawToken = await issueResetToken(user, RESET_TOKEN_EXPIRY_MINUTES);
  const resetUrl = `${baseUrl}/reset-password/${rawToken}`;

  const subject = 'GVHSS Koyilandy — Password Reset Request';
  const text = [
    'Hello,',
    '',
    'We received a request to reset the password for your GVHSS Koyilandy portal account.',
    `Please click the link below to set a new password (expires in ${RESET_TOKEN_EXPIRY_MINUTES} minutes):`,
    resetUrl,
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    'Regards,',
    'GVHSS Koyilandy Administration',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
      <div style="background: #0f2942; color: #fff; padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">GVHSS Koyilandy</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">School Management Portal</p>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
        <p>Hello,</p>
        <p>We received a request to reset the password for your portal account (<strong>${user.email}</strong>).</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #d4a017; color: #0f2942; text-decoration: none; padding: 12px 22px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #64748b;">
          This link expires in ${RESET_TOKEN_EXPIRY_MINUTES} minutes. If the button doesn't work, copy and paste this URL into your browser:<br>
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
        <p style="font-size: 13px; color: #64748b;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  await sendMail({ to: user.email, subject, text, html });
  return resetUrl;
}

async function sendAccountSetupEmail(user, recipientName, baseUrl) {
  const rawToken = await issueResetToken(user, INVITE_TOKEN_EXPIRY_MINUTES);
  const setupUrl = `${baseUrl}/reset-password/${rawToken}`;

  const subject = 'Welcome to GVHSS Koyilandy Portal — Set Your Password';
  const text = [
    `Hello ${recipientName || ''},`,
    '',
    `An account (${user.role}) has been created for you on the GVHSS Koyilandy portal.`,
    `Use the link below to set your password and activate your login (valid for 24 hours):`,
    setupUrl,
    '',
    `Login Email: ${user.email}`,
    '',
    'Regards,',
    'GVHSS Koyilandy Administration',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
      <div style="background: #0f2942; color: #fff; padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; font-size: 20px;">Welcome to GVHSS Koyilandy</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">School Management Portal</p>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
        <p>Hello ${recipientName || 'there'},</p>
        <p>Your <strong>${user.role}</strong> account has been created with email <strong>${user.email}</strong>.</p>
        <p>Please set your password to sign in to the portal:</p>
        <p style="margin: 24px 0;">
          <a href="${setupUrl}" style="background: #d4a017; color: #0f2942; text-decoration: none; padding: 12px 22px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Set Your Password
          </a>
        </p>
        <p style="font-size: 13px; color: #64748b;">
          This link is valid for 24 hours. Direct URL:<br>
          <a href="${setupUrl}">${setupUrl}</a>
        </p>
      </div>
    </div>
  `;

  await sendMail({ to: user.email, subject, text, html });
  return setupUrl;
}

module.exports = {
  hashPassword,
  comparePassword,
  hashToken,
  issueResetToken,
  findUserByValidToken,
  resetUserPassword,
  sendPasswordResetEmail,
  sendAccountSetupEmail,
};
