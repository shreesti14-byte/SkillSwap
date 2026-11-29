import mongoose from 'mongoose';

const levelConfigSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    minCredits: {
      type: Number,
      required: true,
      min: 0,
    },
    maxCredits: {
      type: Number,
      default: null,
    },
    badgeColor: {
      type: String,
      default: 'indigo',
    },
    order: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

levelConfigSchema.index({ order: 1 });

const LevelConfig = mongoose.model('LevelConfig', levelConfigSchema);
export default LevelConfig;
