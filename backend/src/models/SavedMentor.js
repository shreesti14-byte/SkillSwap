import mongoose from 'mongoose';

const savedMentorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

savedMentorSchema.index({ user: 1, mentor: 1 }, { unique: true });

const SavedMentor = mongoose.model('SavedMentor', savedMentorSchema);
export default SavedMentor;
