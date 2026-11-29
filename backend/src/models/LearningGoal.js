import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Milestone title is required'],
      trim: true,
      maxlength: 200,
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

const learningGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentorship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentorship',
    },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    targetSkill: {
      type: String,
      default: '',
      trim: true,
      maxlength: 100,
    },
    targetDate: {
      type: Date,
    },
    milestones: {
      type: [milestoneSchema],
      default: [],
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
  },
  { timestamps: true }
);

learningGoalSchema.pre('save', function (next) {
  if (this.milestones && this.milestones.length > 0) {
    const completedCount = this.milestones.filter((m) => m.isCompleted).length;
    this.progress = Math.round((completedCount / this.milestones.length) * 100);
    this.status = this.progress === 100 ? 'completed' : 'in_progress';
  } else {
    this.progress = 0;
  }
  next();
});

learningGoalSchema.index({ user: 1, status: 1 });
learningGoalSchema.index({ mentorship: 1 });

const LearningGoal = mongoose.model('LearningGoal', learningGoalSchema);
export default LearningGoal;
