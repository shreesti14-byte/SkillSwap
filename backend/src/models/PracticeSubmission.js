import mongoose from 'mongoose';

const practiceSubmissionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    practiceItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PracticeItem',
      required: true,
    },
    itemType: {
      type: String,
      enum: ['practice', 'assignment', 'exam'],
      required: true,
    },
    score: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      default: 0,
      min: 0,
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    answers: {
      type: [Number],
      default: [],
    },
    submissionText: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4000,
    },
    submissionUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    completedDeliverables: {
      type: [String],
      default: [],
    },
    creditsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    attemptsCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

practiceSubmissionSchema.index({ user: 1, practiceItem: 1 }, { unique: true });
practiceSubmissionSchema.index({ user: 1, passed: 1 });

const PracticeSubmission = mongoose.model('PracticeSubmission', practiceSubmissionSchema);
export default PracticeSubmission;
