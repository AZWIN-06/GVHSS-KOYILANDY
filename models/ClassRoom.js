const mongoose = require('mongoose');
const { WING_CODES } = require('../utils/constants');

const classRoomSchema = new mongoose.Schema(
  {
    wing: {
      type: String,
      enum: [...WING_CODES, ''],
      default: '',
    },
    standard: {
      type: String,
      required: true,
      trim: true,
    },
    division: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
    },
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

classRoomSchema.index({ standard: 1, division: 1, academicYear: 1 }, { unique: true });
classRoomSchema.index({ wing: 1, academicYear: -1, standard: 1, division: 1 });

classRoomSchema.virtual('displayName').get(function () {
  return `${this.standard} - ${this.division}`;
});

module.exports = mongoose.model('ClassRoom', classRoomSchema);
