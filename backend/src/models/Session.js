import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    mentorship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentorship',
      default: null,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isOpenSlot: {
      type: Boolean,
      default: false,
    },
    skillName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    meetingMode: {
      type: String,
      enum: ['Online Video', 'In-Person', 'Async / Chat'],
      default: 'Online Video',
    },
    scheduledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Session title is required'],
      trim: true,
      maxlength: 140,
    },
    agenda: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date and time are required'],
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 240,
    },
    meetingLink: {
      type: String,
      default: '',
      trim: true,
    },
    meetingDetails: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled'],
      default: 'Scheduled',
    },
    rescheduleReason: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    cancellationReason: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    creditCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['free', 'pending_confirmation', 'paid', 'released', 'refunded'],
      default: 'free',
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rewardReleasedAt: {
      type: Date,
      default: null,
    },
    learnerFeedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true, maxlength: 800 },
      submittedAt: { type: Date },
    },
  },
  { timestamps: true }
);

sessionSchema.index({ mentorship: 1, scheduledDate: 1 });
sessionSchema.index({ mentor: 1, scheduledDate: 1 });
sessionSchema.index({ learner: 1, scheduledDate: 1 });

const Session = mongoose.model('Session', sessionSchema);
export default Session;
