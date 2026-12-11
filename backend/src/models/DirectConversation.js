import mongoose from 'mongoose';

const directConversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    participantKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    lastMessage: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    lastSender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

directConversationSchema.index({ participants: 1, lastMessageAt: -1 });

const DirectConversation = mongoose.model('DirectConversation', directConversationSchema);
export default DirectConversation;
