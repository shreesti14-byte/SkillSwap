import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['teach', 'learn'],
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillCategory',
      required: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    proficiencyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      required: true,
    },
    yearsOfExperience: {
      type: Number,
      default: 0,
      min: 0,
      max: 50,
    },
  },
  { timestamps: true }
);

skillSchema.index({ user: 1, type: 1 });
skillSchema.index({ category: 1, type: 1 });
skillSchema.index({ slug: 1, type: 1 });
skillSchema.index({ user: 1, slug: 1, type: 1 }, { unique: true });
skillSchema.index({ name: 'text', description: 'text' });

const Skill = mongoose.model('Skill', skillSchema);
export default Skill;
