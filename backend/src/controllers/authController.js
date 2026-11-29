import User from '../models/User.js';
import Skill from '../models/Skill.js';
import SkillCategory from '../models/SkillCategory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/jwt.js';
import {
  checkAndAwardProfileCompletion,
  checkAndAwardReferral,
  computeLevelInfo,
  getOrCreateWallet,
} from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

const buildAuthResponse = async (userDoc) => {
  const [skills, wallet] = await Promise.all([
    Skill.find({ user: userDoc._id }).populate('category', 'name slug icon'),
    getOrCreateWallet(userDoc._id),
  ]);
  const levelInfo = await computeLevelInfo(wallet.totalEarned || 0);
  const userObj = userDoc.toObject({ virtuals: true });
  delete userObj.password;
  return {
    user: userObj,
    skills,
    wallet: wallet.toObject(),
    levelInfo,
  };
};

export const signup = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    password,
    mode,
    profileImage,
    headline,
    bio,
    professionOrEducation,
    experienceLevel,
    yearsOfExperience,
    interests,
    availability,
    teachSkills = [],
    learnSkills = [],
    referralCode = '',
  } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  let referrerId = null;
  if (referralCode && referralCode.trim()) {
    const referrer = await User.findOne({
      referralCode: referralCode.trim().toUpperCase(),
      status: 'active',
    }).select('_id');
    if (referrer) {
      referrerId = referrer._id;
    }
  }

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    password,
    mode,
    profileImage,
    headline,
    bio,
    professionOrEducation,
    experienceLevel,
    yearsOfExperience,
    interests,
    availability,
    referredBy: referrerId,
  });

  // Create onboarding skills if provided
  const skillsToInsert = [];
  const validCategories = await SkillCategory.find({ isActive: true }).select('_id').lean();
  const validCategoryIds = new Set(validCategories.map((c) => String(c._id)));

  for (const s of teachSkills) {
    if (validCategoryIds.has(String(s.categoryId))) {
      skillsToInsert.push({
        user: user._id,
        name: s.name,
        slug: slugify(s.name),
        type: 'teach',
        category: s.categoryId,
        description: s.description || '',
        proficiencyLevel: s.proficiencyLevel,
        yearsOfExperience: s.yearsOfExperience || 0,
      });
    }
  }

  for (const s of learnSkills) {
    if (validCategoryIds.has(String(s.categoryId))) {
      skillsToInsert.push({
        user: user._id,
        name: s.name,
        slug: slugify(s.name),
        type: 'learn',
        category: s.categoryId,
        description: s.description || '',
        proficiencyLevel: s.proficiencyLevel,
        yearsOfExperience: s.yearsOfExperience || 0,
      });
    }
  }

  if (skillsToInsert.length > 0) {
    await Skill.insertMany(skillsToInsert, { ordered: false }).catch(() => {});
  }

  // Initialize wallet, check profile completion bonus, referral reward, and achievements
  await getOrCreateWallet(user._id);
  const profileReward = await checkAndAwardProfileCompletion(user);
  if (referrerId) {
    await checkAndAwardReferral(user._id);
    await evaluateUserAchievements(referrerId);
  }
  await evaluateUserAchievements(user._id);

  const refreshedUser = await User.findById(user._id);

  const token = signToken({ userId: user._id, role: user.role });
  setAuthCookie(res, token);

  const payload = await buildAuthResponse(refreshedUser);
  res.status(201).json({
    success: true,
    message: 'Welcome to SkillSwap! Your account has been created.',
    creditsAwarded: profileReward?.awarded ? profileReward.transaction.amount : 0,
    ...payload,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  const token = signToken({ userId: user._id, role: user.role });
  setAuthCookie(res, token);

  const payload = await buildAuthResponse(user);
  res.json({
    success: true,
    message: 'Logged in successfully.',
    ...payload,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const payload = await buildAuthResponse(req.user);
  res.json({
    success: true,
    ...payload,
  });
});
