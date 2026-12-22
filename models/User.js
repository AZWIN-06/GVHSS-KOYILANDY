const mongoose = require('mongoose');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'refModel',
      default: null,
    },
    refModel: {
      type: String,
      enum: ['Student', 'Faculty', null],
      default: null,
    },
    resetTokenHash: {
      type: String,
      default: null,
    },
    resetExpires: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ resetTokenHash: 1 }, { sparse: true });
userSchema.index({ role: 1, refId: 1 });

module.exports = mongoose.model('User', userSchema);
