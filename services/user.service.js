const User = require('../models/User');
const { sendAccountSetupEmail } = require('./password.service');
const { ROLES } = require('../utils/constants');

async function createLinkedUser({ email, role, refId, refModel, recipientName, baseUrl }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    const err = new Error(`A user account with email "${normalizedEmail}" already exists.`);
    err.statusCode = 400;
    throw err;
  }

  const user = await User.create({
    email: normalizedEmail,
    passwordHash: null,
    role,
    refId,
    refModel,
    isActive: true,
  });

  let setupUrl = null;
  try {
    setupUrl = await sendAccountSetupEmail(user, recipientName, baseUrl);
  } catch (mailErr) {
    console.error('[UserService] Failed to send setup email:', mailErr.message);
  }

  return { user, setupUrl };
}

async function syncUserEmail(refId, refModel, newEmail) {
  const normalizedEmail = String(newEmail).trim().toLowerCase();
  const conflict = await User.findOne({
    email: normalizedEmail,
    $or: [{ refId: { $ne: refId } }, { refModel: { $ne: refModel } }],
  });
  if (conflict) {
    const err = new Error(`Email "${normalizedEmail}" is already used by another account.`);
    err.statusCode = 400;
    throw err;
  }

  await User.findOneAndUpdate(
    { refId, refModel },
    { email: normalizedEmail },
    { new: true }
  );
}

async function removeLinkedUser(refId, refModel) {
  await User.findOneAndDelete({ refId, refModel, role: { $ne: ROLES.ADMIN } });
}

module.exports = {
  createLinkedUser,
  syncUserEmail,
  removeLinkedUser,
};
