const mongoose = require('mongoose');
const { SLIDE_TYPES } = require('../utils/constants');

const slideSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    caption: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: SLIDE_TYPES,
      default: 'general',
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

slideSchema.index({ isActive: 1, order: 1 });

module.exports = mongoose.model('Slide', slideSchema);
