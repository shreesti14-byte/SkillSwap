import mongoose from 'mongoose';

const mentorshipMessageSchema = new mongoose.Schema(
  {
    mentorship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentorship',
      required: true,
      index: true,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['mentor', 'learner'],
      required: true,
    },
    messageType: {
      type: String,
      enum: ['message', 'missed_session_update', 'resource_note'],
      default: 'message',
    },
    message: {
      type: String,
      required: [true, 'Message cannot be empty'],
      trim: true,
      maxlength: 2000,
    },
    attachmentUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    attachmentName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 150,
    },
  },
  { timestamps: true }
);

mentorshipMessageSchema.index({ mentorship: 1, createdAt: 1 });
mentorshipMessageSchema.index({ mentor: 1, createdAt: 1 });

const MentorshipMessage = mongoose.model('MentorshipMessage', mentorshipMessageSchema);
export default MentorshipMessage;
