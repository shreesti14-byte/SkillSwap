import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    icon: {
      type: String,
      default: 'Award',
    },
    category: {
      type: String,
      enum: ['mentorship', 'learning', 'community'],
      required: true,
    },
    criteria: {
      metric: { type: String, required: true },
      target: { type: Number, required: true, min: 1 },
      minRating: { type: Number },
      minReviews: { type: Number },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Achievement = mongoose.model('Achievement', achievementSchema);
export default Achievement;
