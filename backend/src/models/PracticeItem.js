import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 500 },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true, min: 0 },
    explanation: { type: String, default: '', trim: true, maxlength: 600 },
  },
  { _id: false }
);

const practiceItemSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    type: {
      type: String,
      enum: ['practice', 'assignment', 'exam'],
      required: true,
    },
    skillTrack: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    estimatedMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 180,
    },
    creditReward: {
      type: Number,
      required: true,
      min: 1,
    },
    passingPercent: {
      type: Number,
      default: 60,
      min: 0,
      max: 100,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    assignmentPrompt: {
      type: String,
      default: '',
      trim: true,
      maxlength: 3000,
    },
    assignmentDeliverables: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

practiceItemSchema.index({ type: 1, isActive: 1, order: 1 });

const PracticeItem = mongoose.model('PracticeItem', practiceItemSchema);
export default PracticeItem;
