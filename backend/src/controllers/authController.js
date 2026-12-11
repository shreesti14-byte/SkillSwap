import crypto from 'crypto';
import User from '../models/User.js';
import Skill from '../models/Skill.js';
import SkillCategory from '../models/SkillCategory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signPendingGoogleToken,
  signToken,
  verifyPendingGoogleToken,
} from '../utils/jwt.js';
import { env } from '../config/env.js';
import {
  checkAndAwardProfileCompletion,
  checkAndAwardReferral,
  computeLevelInfo,
  ensureStarterCredits,
  getOrCreateWallet,
} from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';
import { isEmailConfigured, sendPasswordResetOtp } from '../services/emailService.js';

const buildAuthResponse = async (userDoc) => {
  await ensureStarterCredits(userDoc);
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

  // Initialize wallet with 100 starter credits, check profile completion bonus, referral reward, and achievements
  await getOrCreateWallet(user._id);
  const starterReward = await ensureStarterCredits(user);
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
    message: 'Welcome to SkillSwap! 100 starter credits have been added to your account.',
    creditsAwarded:
      (starterReward?.awarded ? starterReward.transaction.amount : 0) +
      (profileReward?.awarded ? profileReward.transaction.amount : 0),
    ...payload,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.authProvider === 'google' && !user.password) {
    throw new ApiError(
      400,
      'This account uses Google Sign-In. Please click "Continue with Google".'
    );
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

export const getGoogleConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    configured: Boolean(env.googleClientId),
    clientId: env.googleClientId || '',
  });
});

const verifyGoogleProfile = async ({ credential, accessToken }) => {
  if (credential) {
    const tokenRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!tokenRes.ok) {
      throw new ApiError(401, 'Invalid Google credential token.');
    }
    const info = await tokenRes.json();
    if (info.aud !== env.googleClientId) {
      throw new ApiError(401, 'Google token audience mismatch.');
    }
    if (info.email_verified !== 'true' && info.email_verified !== true) {
      throw new ApiError(401, 'Google account email is not verified.');
    }
    return {
      googleId: info.sub,
      email: info.email,
      fullName: info.name || info.email?.split('@')[0] || 'SkillSwap Member',
      profileImage: info.picture || '',
    };
  }

  const tokenInfoRes = await fetch(
    `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
  );
  if (!tokenInfoRes.ok) {
    throw new ApiError(401, 'Invalid or expired Google access token.');
  }
  const tokenInfo = await tokenInfoRes.json();
  if (tokenInfo.aud !== env.googleClientId && tokenInfo.azp !== env.googleClientId) {
    throw new ApiError(401, 'Google token client ID mismatch.');
  }

  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!userInfoRes.ok) {
    throw new ApiError(401, 'Unable to read Google profile details.');
  }
  const profile = await userInfoRes.json();
  if (!profile.email || !profile.email_verified) {
    throw new ApiError(401, 'Google account email is not verified.');
  }

  return {
    googleId: profile.sub,
    email: profile.email,
    fullName: profile.name || profile.email.split('@')[0] || 'SkillSwap Member',
    profileImage: profile.picture || '',
  };
};

export const googleAuth = asyncHandler(async (req, res) => {
  if (!env.googleClientId) {
    throw new ApiError(
      501,
      'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID to your backend environment.'
    );
  }

  const {
    credential,
    accessToken,
    pendingGoogleToken,
    confirmRole = false,
    mode = 'learner',
    referralCode = '',
  } = req.body;

  let googleProfile;
  if (pendingGoogleToken) {
    try {
      const decoded = verifyPendingGoogleToken(pendingGoogleToken);
      googleProfile = {
        googleId: decoded.googleId,
        email: decoded.email,
        fullName: decoded.fullName,
        profileImage: decoded.profileImage || '',
      };
    } catch {
      throw new ApiError(401, 'Google session expired. Please click "Continue with Google" again.');
    }
  } else {
    googleProfile = await verifyGoogleProfile({ credential, accessToken });
  }

  const normalizedEmail = googleProfile.email.toLowerCase();

  let user = await User.findOne({
    $or: [{ googleId: googleProfile.googleId }, { email: normalizedEmail }],
  });

  let isNewUser = false;

  if (user) {
    if (user.status === 'suspended') {
      throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
    }
    let changed = false;
    if (!user.googleId) {
      user.googleId = googleProfile.googleId;
      changed = true;
    }
    if (!user.profileImage && googleProfile.profileImage) {
      user.profileImage = googleProfile.profileImage;
      changed = true;
    }
    if (changed) await user.save();
  } else {
    if (!confirmRole && !pendingGoogleToken) {
      const onboardingToken = signPendingGoogleToken({
        googleId: googleProfile.googleId,
        email: normalizedEmail,
        fullName: googleProfile.fullName,
        profileImage: googleProfile.profileImage || '',
      });
      return res.json({
        success: true,
        needsRoleSelection: true,
        pendingGoogleToken: onboardingToken,
        profile: {
          fullName: googleProfile.fullName,
          email: normalizedEmail,
          profileImage: googleProfile.profileImage || '',
        },
      });
    }

    isNewUser = true;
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

    user = await User.create({
      fullName: googleProfile.fullName,
      email: normalizedEmail,
      authProvider: 'google',
      googleId: googleProfile.googleId,
      profileImage: googleProfile.profileImage,
      mode,
      isVerified: true,
      referredBy: referrerId,
    });

    await getOrCreateWallet(user._id);
    await ensureStarterCredits(user);
    if (referrerId) {
      await checkAndAwardReferral(user._id);
      await evaluateUserAchievements(referrerId);
    }
    await evaluateUserAchievements(user._id);
  }

  const refreshedUser = await User.findById(user._id);
  const token = signToken({ userId: refreshedUser._id, role: refreshedUser.role });
  setAuthCookie(res, token);

  const payload = await buildAuthResponse(refreshedUser);
  res.status(isNewUser ? 201 : 200).json({
    success: true,
    isNewUser,
    message: isNewUser
      ? 'Welcome to SkillSwap! Your Google account is connected.'
      : 'Signed in with Google.',
    ...payload,
  });
});

const hashResetOtp = (otp) =>
  crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

export const getForgotPasswordConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    emailConfigured: isEmailConfigured(),
    googleConfigured: Boolean(env.googleClientId),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  if (env.isProduction && !isEmailConfigured()) {
    throw new ApiError(
      503,
      'Email reset service is not configured on the server yet. Add SMTP_USER & SMTP_PASS (or RESEND_API_KEY) in Vercel Environment Variables, or use "Verify with Google" below.'
    );
  }

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (user && user.status !== 'suspended') {
    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetPasswordOtpHash = hashResetOtp(otp);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    user.resetPasswordAttempts = 0;
    await user.save();

    try {
      await sendPasswordResetOtp({
        to: user.email,
        fullName: user.fullName,
        otp,
      });
    } catch (err) {
      user.resetPasswordOtpHash = '';
      user.resetPasswordExpires = null;
      user.resetPasswordAttempts = 0;
      await user.save();
      throw new ApiError(502, `Could not send reset email: ${err.message}`);
    }
  }

  res.json({
    success: true,
    message: 'If an account exists for that email, a 6-digit verification code has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password +resetPasswordOtpHash +resetPasswordExpires +resetPasswordAttempts'
  );

  if (!user || !user.resetPasswordOtpHash || !user.resetPasswordExpires) {
    throw new ApiError(400, 'Invalid or expired verification code.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  if (user.resetPasswordExpires.getTime() < Date.now()) {
    user.resetPasswordOtpHash = '';
    user.resetPasswordExpires = null;
    user.resetPasswordAttempts = 0;
    await user.save();
    throw new ApiError(400, 'Verification code has expired. Please request a new code.');
  }

  if ((user.resetPasswordAttempts || 0) >= 5) {
    user.resetPasswordOtpHash = '';
    user.resetPasswordExpires = null;
    user.resetPasswordAttempts = 0;
    await user.save();
    throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.');
  }

  const candidateBuf = Buffer.from(hashResetOtp(otp), 'hex');
  const storedBuf = Buffer.from(user.resetPasswordOtpHash, 'hex');
  const isMatch =
    candidateBuf.length === storedBuf.length && crypto.timingSafeEqual(candidateBuf, storedBuf);

  if (!isMatch) {
    user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
    await user.save();
    throw new ApiError(400, 'Invalid verification code. Please check and try again.');
  }

  user.password = newPassword;
  user.resetPasswordOtpHash = '';
  user.resetPasswordExpires = null;
  user.resetPasswordAttempts = 0;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully! You can now sign in with your new password.',
  });
});

export const resetPasswordWithGoogle = asyncHandler(async (req, res) => {
  if (!env.googleClientId) {
    throw new ApiError(
      501,
      'Google verification is not configured on the server yet. Add GOOGLE_CLIENT_ID to your backend environment.'
    );
  }

  const { accessToken, newPassword } = req.body;
  const googleProfile = await verifyGoogleProfile({ accessToken });
  const normalizedEmail = googleProfile.email.toLowerCase();

  const user = await User.findOne({
    $or: [{ googleId: googleProfile.googleId }, { email: normalizedEmail }],
  }).select('+password');

  if (!user) {
    throw new ApiError(404, 'No SkillSwap account found for this Google email.');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  if (!user.googleId) {
    user.googleId = googleProfile.googleId;
  }
  user.password = newPassword;
  user.resetPasswordOtpHash = '';
  user.resetPasswordExpires = null;
  user.resetPasswordAttempts = 0;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated! You can now sign in with your email and new password.',
  });
});

export const directResetPassword = asyncHandler(async (req, res) => {
  if (isEmailConfigured()) {
    throw new ApiError(400, 'Please verify using the 6-digit code sent to your email.');
  }

  const { email, newPassword } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(404, 'No account found with this email address.');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  user.password = newPassword;
  user.resetPasswordOtpHash = '';
  user.resetPasswordExpires = null;
  user.resetPasswordAttempts = 0;
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successfully! You can now sign in with your new password.',
  });
});
