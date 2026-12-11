import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentorship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentorship',
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      default: null,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillCategory',
    },
    relatedSkill: {
      type: String,
      required: [true, 'Related skill is required'],
      trim: true,
      maxlength: 100,
    },
    title: {
      type: String,
      required: [true, 'Resource title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 800,
    },
    url: {
      type: String,
      default: '',
      trim: true,
    },
    fileUrl: {
      type: String,
      default: '',
      trim: true,
    },
    fileName: {
      type: String,
      default: '',
      trim: true,
    },
    resourceType: {
      type: String,
      enum: ['link', 'document', 'article', 'video', 'course', 'notes', 'recording'],
      default: 'link',
    },
    notesContent: {
      type: String,
      default: '',
      trim: true,
      maxlength: 5000,
    },
    isMissedSessionCatchup: {
      type: Boolean,
      default: false,
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    creditCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    unlockedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

resourceSchema.index({ relatedSkill: 1, createdAt: -1 });
resourceSchema.index({ mentorship: 1 });
resourceSchema.index({ title: 'text', description: 'text', relatedSkill: 'text' });

const Resource = mongoose.model('Resource', resourceSchema);
export default Resource;
