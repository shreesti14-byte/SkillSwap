import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const availabilitySchema = new mongoose.Schema(
  {
    days: {
      type: [String],
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      default: [],
    },
    timeSlots: {
      type: [String],
      enum: ['Morning (8am-12pm)', 'Afternoon (12pm-5pm)', 'Evening (5pm-9pm)', 'Night (9pm-11pm)'],
      default: [],
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 250,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: function () {
        return this.authProvider !== 'google';
      },
      minlength: 6,
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    mode: {
      type: String,
      enum: ['mentor', 'learner', 'both'],
      default: 'learner',
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    profileImage: {
      type: String,
      default: '',
      trim: true,
    },
    headline: {
      type: String,
      default: '',
      trim: true,
      maxlength: 140,
    },
    designation: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    company: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1200,
    },
    teachingApproach: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    socialLinks: {
      linkedin: { type: String, default: '', trim: true, maxlength: 300 },
      portfolio: { type: String, default: '', trim: true, maxlength: 300 },
      github: { type: String, default: '', trim: true, maxlength: 300 },
    },
    experiences: {
      type: [
        new mongoose.Schema(
          {
            role: { type: String, trim: true, maxlength: 120 },
            company: { type: String, trim: true, maxlength: 120 },
            duration: { type: String, trim: true, maxlength: 80 },
            description: { type: String, default: '', trim: true, maxlength: 500 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    education: {
      type: [
        new mongoose.Schema(
          {
            degree: { type: String, trim: true, maxlength: 150 },
            institution: { type: String, trim: true, maxlength: 150 },
            year: { type: String, trim: true, maxlength: 40 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    certifications: {
      type: [
        new mongoose.Schema(
          {
            name: { type: String, trim: true, maxlength: 150 },
            issuer: { type: String, trim: true, maxlength: 120 },
            year: { type: String, trim: true, maxlength: 40 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    mentorshipInfo: {
      languages: { type: [String], default: ['English'] },
      supportedLevels: { type: [String], default: ['Beginner', 'Intermediate', 'Advanced'] },
      sessionDurations: { type: [Number], default: [30, 45, 60] },
      deliveryModes: { type: [String], default: ['Online Video'] },
      responseTime: { type: String, default: 'Usually responds within 24 hours', trim: true, maxlength: 100 },
    },
    professionOrEducation: {
      type: String,
      default: '',
      trim: true,
      maxlength: 150,
    },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'beginner',
    },
    yearsOfExperience: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    interests: {
      type: [String],
      default: [],
    },
    availability: {
      type: availabilitySchema,
      default: () => ({ days: [], timeSlots: [], timezone: 'UTC', notes: '' }),
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedMentorshipsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lifetimeCreditsEarned: {
      type: Number,
      default: 0,
      min: 0,
    },
    levelName: {
      type: String,
      default: 'Beginner',
    },
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    referralRewarded: {
      type: Boolean,
      default: false,
    },
    resetPasswordOtpHash: {
      type: String,
      default: '',
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
      select: false,
    },
    resetPasswordAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.index({ mode: 1, status: 1 });
userSchema.index({ experienceLevel: 1 });
userSchema.index({ averageRating: -1 });
userSchema.index({ lifetimeCreditsEarned: -1 });
userSchema.index({
  fullName: 'text',
  headline: 'text',
  bio: 'text',
  professionOrEducation: 'text',
  interests: 'text',
});

userSchema.pre('save', async function (next) {
  if (!this.referralCode) {
    const prefix = (this.fullName || 'USER')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'SWAP';
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.referralCode = `${prefix}-${rand}`;
  }
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.virtual('profileCompletion').get(function () {
  let score = 0;
  const checks = [
    Boolean(this.fullName),
    Boolean(this.headline),
    Boolean(this.bio && this.bio.length >= 20),
    Boolean(this.professionOrEducation),
    Boolean(this.interests && this.interests.length > 0),
    Boolean(this.availability?.days?.length > 0),
    Boolean(this.availability?.timeSlots?.length > 0),
    Boolean(this.profileImage),
  ];
  checks.forEach((passed) => {
    if (passed) score += 12.5;
  });
  return Math.round(score);
});

const User = mongoose.model('User', userSchema);
export default User;
