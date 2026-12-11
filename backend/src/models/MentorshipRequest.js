import mongoose from 'mongoose';

const mentorshipRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      default: null,
    },
    skillName: {
      type: String,
      required: true,
      trim: true,
    },
    requestType: {
      type: String,
      enum: ['mentorship', 'skill_exchange'],
      default: 'mentorship',
    },
    offeredSkill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      default: null,
    },
    offeredSkillName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    preferredDate: {
      type: String,
      default: '',
      trim: true,
      maxlength: 40,
    },
    preferredSlot: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 240,
    },
    meetingMode: {
      type: String,
      enum: ['Online Video', 'In-Person', 'Async / Chat', ''],
      default: 'Online Video',
    },
    learningObjective: {
      type: String,
      required: [true, 'Learning objective is required'],
      trim: true,
      maxlength: 500,
    },
    message: {
      type: String,
      required: [true, 'Personal message is required'],
      trim: true,
      maxlength: 1000,
    },
    preferredSchedule: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Cancelled'],
      default: 'Pending',
    },
    responseMessage: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    respondedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

mentorshipRequestSchema.index({ sender: 1, status: 1, createdAt: -1 });
mentorshipRequestSchema.index({ receiver: 1, status: 1, createdAt: -1 });

const MentorshipRequest = mongoose.model('MentorshipRequest', mentorshipRequestSchema);
export default MentorshipRequest;
