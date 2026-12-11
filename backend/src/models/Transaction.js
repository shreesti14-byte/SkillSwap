import mongoose from 'mongoose';

export const TRANSACTION_TYPES = [
  'WELCOME_BONUS',
  'QUIZ_REWARD',
  'PRACTICE_REWARD',
  'ASSIGNMENT_REWARD',
  'EXAM_REWARD',
  'SESSION_REWARD',
  'SESSION_BOOKING',
  'RESOURCE_REWARD',
  'FEEDBACK_REWARD',
  'PROFILE_COMPLETION',
  'REFERRAL_REWARD',
  'WORKSHOP_BOOKING',
  'PREMIUM_RESOURCE',
  'REFUND',
  'ADMIN_ADJUSTMENT',
];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Transaction amount must be positive'],
    },
    direction: {
      type: String,
      enum: ['credit', 'debit'],
      required: true,
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedEntityType: {
      type: String,
      enum: ['Session', 'Resource', 'User', 'Workshop', 'Mentorship', 'Practice', 'Admin', null],
      default: null,
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'refunded', 'failed'],
      default: 'completed',
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    isSuspicious: {
      type: Boolean,
      default: false,
    },
    suspiciousReason: {
      type: String,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1, createdAt: -1 });
transactionSchema.index({ isSuspicious: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
