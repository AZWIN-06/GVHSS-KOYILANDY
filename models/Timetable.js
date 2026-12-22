const mongoose = require('mongoose');
const { DAYS } = require('../utils/constants');

const timetableSchema = new mongoose.Schema(
  {
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: true,
    },
    day: {
      type: String,
      enum: DAYS,
      required: true,
    },
    period: {
      type: Number,
      min: 1,
      max: 8,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassRoom',
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

timetableSchema.index({ faculty: 1, day: 1, period: 1 }, { unique: true });
timetableSchema.index({ class: 1, day: 1, period: 1 });

module.exports = mongoose.model('Timetable', timetableSchema);
