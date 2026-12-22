require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { hashPassword } = require('../services/password.service');
const { ROLES } = require('../utils/constants');

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@gvhsskoyilandy.edu.in').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe@123';

  const shouldReset = process.argv.includes('--reset');

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      let updated = false;
      if (existing.role !== ROLES.ADMIN) {
        existing.role = ROLES.ADMIN;
        updated = true;
      }
      if (!existing.isActive) {
        existing.isActive = true;
        updated = true;
      }
      if (shouldReset || !existing.passwordHash) {
        existing.passwordHash = await hashPassword(password);
        existing.resetTokenHash = null;
        existing.resetExpires = null;
        updated = true;
      }
      if (updated) {
        await existing.save();
        console.log(`[Seed] Admin account updated: ${email}`);
        if (shouldReset) {
          console.log(`[Seed]   Password reset to: ${password}`);
        }
      } else {
        console.log(`[Seed] Admin account already exists: ${email}`);
        console.log('[Seed] Run "node seeds/seedAdmin.js --reset" to reset its password to ADMIN_PASSWORD from .env.');
      }
    } else {
      const passwordHash = await hashPassword(password);
      await User.create({
        email,
        passwordHash,
        role: ROLES.ADMIN,
        isActive: true,
      });
      console.log(`[Seed] Admin created successfully!`);
      console.log(`[Seed]   Email:    ${email}`);
      console.log(`[Seed]   Password: ${password}`);
      console.log('[Seed] Please change this password in production.');
    }
  } catch (err) {
    console.error('[Seed] Error seeding admin:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
