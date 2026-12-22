const mongoose = require('mongoose');
const { REQUEST_STATUS } = require('../utils/constants');

const changeRequestSchema = new mongoose.Schema(
  {
    requesterType: {
      type: String,
      enum: ['Student', 'Faculty'],
      required: true,
    },
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'requesterType',
      required: true,
    },
    requesterUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    field: {
      type: String,
      required: true,
      trim: true,
    },
    currentValue: {
      type: String,
      default: '',
    },
    requestedValue: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.PENDING,
    },
    adminRemark: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

changeRequestSchema.index({ status: 1, createdAt: -1 });
changeRequestSchema.index({ requesterUser: 1, createdAt: -1 });

module.exports = mongoose.model('ChangeRequest', changeRequestSchema);
