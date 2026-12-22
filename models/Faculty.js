const mongoose = require('mongoose');
const { BLOOD_GROUPS, WING_CODES } = require('../utils/constants');

const facultySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      trim: true,
      default: 'Teacher',
    },
    wing: {
      type: String,
      enum: [...WING_CODES, ''],
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    bloodGroup: {
      type: String,
      enum: [...BLOOD_GROUPS, ''],
      default: '',
    },
    subjects: {
      type: [String],
      default: [],
    },
    classTeacherOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassRoom',
      default: null,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    photo: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

facultySchema.index({ name: 1 });
facultySchema.index({ wing: 1, name: 1 });

module.exports = mongoose.model('Faculty', facultySchema);
