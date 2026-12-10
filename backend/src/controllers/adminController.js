import mongoose from 'mongoose';
import User from '../models/User.js';
import Skill from '../models/Skill.js';
import SkillCategory from '../models/SkillCategory.js';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Mentorship from '../models/Mentorship.js';
import Session from '../models/Session.js';
import Review from '../models/Review.js';
import Resource from '../models/Resource.js';
import Report from '../models/Report.js';
import Wallet from '../models/Wallet.js';
import Transaction from '../models/Transaction.js';
import RewardRule from '../models/RewardRule.js';
import LevelConfig from '../models/LevelConfig.js';
import Achievement from '../models/Achievement.js';
import Workshop from '../models/Workshop.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { adminAdjustCredits, getOrCreateWallet } from '../services/creditService.js';
import { ensureDefaultsInitialized } from '../services/gamificationSeedService.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    mentorsOnly,
    learnersOnly,
    bothMode,
    suspendedUsers,
    activeMentorships,
    completedMentorships,
    pendingRequests,
    totalRequests,
    totalSessions,
    openReports,
    totalResources,
    totalReviews,
    categoriesCount,
    recentRequests,
    recentUsers,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ mode: 'mentor' }),
    User.countDocuments({ mode: 'learner' }),
    User.countDocuments({ mode: 'both' }),
    User.countDocuments({ status: 'suspended' }),
    Mentorship.countDocuments({ status: 'Active' }),
    Mentorship.countDocuments({ status: 'Completed' }),
    MentorshipRequest.countDocuments({ status: 'Pending' }),
    MentorshipRequest.countDocuments(),
    Session.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    Resource.countDocuments(),
    Review.countDocuments(),
    SkillCategory.countDocuments(),
    MentorshipRequest.find()
      .populate('sender', 'fullName email')
      .populate('receiver', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    User.find().select('-password').sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const categoryBreakdown = await Skill.aggregate([
    {
      $lookup: {
        from: 'skillcategories',
        localField: 'category',
        foreignField: '_id',
        as: 'cat',
      },
    },
    { $unwind: '$cat' },
    { $group: { _id: '$cat.name', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 },
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalMentors: mentorsOnly + bothMode,
      totalLearners: learnersOnly + bothMode,
      mentorsOnly,
      learnersOnly,
      bothMode,
      suspendedUsers,
      activeMentorships,
      completedMentorships,
      pendingRequests,
      totalRequests,
      totalSessions,
      openReports,
      totalResources,
      totalReviews,
      categoriesCount,
    },
    categoryBreakdown: categoryBreakdown.map((c) => ({ name: c._id, count: c.count })),
    recentRequests,
    recentUsers,
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '', status = '', mode = '' } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (mode) filter.mode = mode;
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { headline: regex }];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();
  res.json({ success: true, users });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  if (String(id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot suspend your own admin account.');
  }

  const user = await User.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.json({
    success: true,
    message: `User account ${status === 'suspended' ? 'suspended' : 'activated'} successfully.`,
    user,
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ['open', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
    filter.status = status;
  }

  const reports = await Report.find(filter)
    .populate('reporter', 'fullName email profileImage')
    .populate('reportedUser', 'fullName email profileImage status mode')
    .populate('reviewedBy', 'fullName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reports });
});

export const updateReportStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, adminNotes } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid report ID.');
  }

  const report = await Report.findByIdAndUpdate(
    id,
    {
      status,
      adminNotes: adminNotes || '',
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    },
    { new: true, runValidators: true }
  )
    .populate('reporter', 'fullName email')
    .populate('reportedUser', 'fullName email status');

  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  res.json({
    success: true,
    message: 'Report updated successfully.',
    report,
  });
});

export const removeInappropriateContent = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid content ID.');
  }

  if (type === 'resource') {
    const deleted = await Resource.findByIdAndDelete(id);
    if (!deleted) throw new ApiError(404, 'Resource not found.');
    return res.json({ success: true, message: 'Resource removed by moderator.' });
  }

  if (type === 'review') {
    const review = await Review.findByIdAndDelete(id);
    if (!review) throw new ApiError(404, 'Review not found.');

    const stats = await Review.aggregate([
      { $match: { mentor: review.mentor } },
      { $group: { _id: '$mentor', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await User.findByIdAndUpdate(review.mentor, {
      averageRating: stats.length ? Math.round(stats[0].avg * 10) / 10 : 0,
      totalReviews: stats.length ? stats[0].count : 0,
    });

    return res.json({ success: true, message: 'Review removed by moderator.' });
  }

  if (type === 'skill') {
    const deleted = await Skill.findByIdAndDelete(id);
    if (!deleted) throw new ApiError(404, 'Skill not found.');
    return res.json({ success: true, message: 'Skill removed by moderator.' });
  }

  throw new ApiError(400, 'Unsupported content type for moderation.');
});

// --- CREDITS, REWARDS & GAMIFICATION MANAGEMENT ---
export const getCreditsOverview = asyncHandler(async (_req, res) => {
  await ensureDefaultsInitialized();

  const [walletAgg, suspiciousCount, rules, levels, achievements, referrals] = await Promise.all([
    Wallet.aggregate([
      {
        $group: {
          _id: null,
          totalBalance: { $sum: '$balance' },
          totalEarned: { $sum: '$totalEarned' },
          totalSpent: { $sum: '$totalSpent' },
          totalMentorshipEarned: { $sum: '$mentorshipEarned' },
          totalLearningSpent: { $sum: '$learningSpent' },
          walletsCount: { $sum: 1 },
        },
      },
    ]),
    Transaction.countDocuments({ isSuspicious: true }),
    RewardRule.find().sort({ category: 1, creditAmount: 1 }).lean(),
    LevelConfig.find().sort({ order: 1, minCredits: 1 }).lean(),
    Achievement.find().sort({ category: 1, 'criteria.target': 1 }).lean(),
    User.find({ referredBy: { $ne: null } })
      .populate('referredBy', 'fullName email referralCode')
      .select('fullName email isVerified referralRewarded status createdAt referredBy')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
  ]);

  const totals = walletAgg[0] || {
    totalBalance: 0,
    totalEarned: 0,
    totalSpent: 0,
    totalMentorshipEarned: 0,
    totalLearningSpent: 0,
    walletsCount: 0,
  };

  res.json({
    success: true,
    overview: {
      ...totals,
      suspiciousCount,
    },
    rules,
    levels,
    achievements,
    referrals,
  });
});

export const getAdminTransactions = asyncHandler(async (req, res) => {
  const { type = '', direction = '', suspicious = '', page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

  const filter = {};
  if (type) filter.type = type;
  if (direction && ['credit', 'debit'].includes(direction)) filter.direction = direction;
  if (suspicious === 'true') filter.isSuspicious = true;

  const [total, transactions] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter)
      .populate('userId', 'fullName email status levelName')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
  ]);

  res.json({
    success: true,
    transactions,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const adjustUserCredits = asyncHandler(async (req, res) => {
  const { userId, amount, direction, reason } = req.body;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, 'Invalid target user ID.');
  }

  const targetUser = await User.findById(userId).select('fullName email');
  if (!targetUser) {
    throw new ApiError(404, 'Target user not found.');
  }

  const result = await adminAdjustCredits({
    targetUserId: userId,
    amount,
    direction,
    reason,
    adminUserId: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: `Recorded auditable ${direction} adjustment of ${amount} credits for ${targetUser.fullName}.`,
    transaction: result.transaction,
    wallet: result.wallet,
  });
});

export const updateRewardRules = asyncHandler(async (req, res) => {
  await ensureDefaultsInitialized();
  const { rules } = req.body;

  for (const r of rules) {
    await RewardRule.findOneAndUpdate(
      { activity: r.activity },
      { $set: { creditAmount: r.creditAmount, isActive: r.isActive } },
      { new: true }
    );
  }

  const updated = await RewardRule.find().sort({ category: 1, creditAmount: 1 }).lean();
  res.json({
    success: true,
    message: 'Reward rules updated successfully.',
    rules: updated,
  });
});

export const updateLevelConfigs = asyncHandler(async (req, res) => {
  await ensureDefaultsInitialized();
  const { levels } = req.body;

  for (const lvl of levels) {
    await LevelConfig.findOneAndUpdate(
      { slug: lvl.slug },
      {
        $set: {
          name: lvl.name,
          minCredits: lvl.minCredits,
          maxCredits: lvl.maxCredits,
        },
      },
      { new: true }
    );
  }

  const updated = await LevelConfig.find().sort({ order: 1, minCredits: 1 }).lean();
  res.json({
    success: true,
    message: 'Level thresholds updated successfully.',
    levels: updated,
  });
});

export const updateAchievementsConfig = asyncHandler(async (req, res) => {
  await ensureDefaultsInitialized();
  const { achievements } = req.body;

  for (const a of achievements) {
    const setFields = {
      name: a.name,
      description: a.description,
      isActive: a.isActive,
    };
    if (a.target !== undefined) {
      setFields['criteria.target'] = a.target;
    }
    await Achievement.findOneAndUpdate(
      { key: a.key },
      { $set: setFields },
      { new: true }
    );
  }

  const updated = await Achievement.find().sort({ category: 1, 'criteria.target': 1 }).lean();
  res.json({
    success: true,
    message: 'Achievements configuration updated.',
    achievements: updated,
  });
});

export const createWorkshop = asyncHandler(async (req, res) => {
  const { title, description, scheduledDate, durationMinutes, creditCost, capacity, meetingLink } =
    req.body;

  const workshop = await Workshop.create({
    title,
    description,
    host: req.user._id,
    scheduledDate: new Date(scheduledDate),
    durationMinutes,
    creditCost,
    capacity,
    meetingLink,
  });

  res.status(201).json({
    success: true,
    message: 'Community workshop created.',
    workshop,
  });
});

export const adminCreateUser = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    password,
    mode = 'mentor',
    headline = '',
    professionOrEducation = '',
    experienceLevel = 'intermediate',
    yearsOfExperience = 0,
  } = req.body;

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password,
    mode,
    headline: headline.trim(),
    professionOrEducation: professionOrEducation.trim(),
    experienceLevel,
    yearsOfExperience: Number(yearsOfExperience) || 0,
    status: 'active',
    isVerified: true,
  });

  await getOrCreateWallet(user._id);
  const safeUser = user.toObject({ virtuals: true });
  delete safeUser.password;

  res.status(201).json({
    success: true,
    message: `${mode === 'mentor' ? 'Mentor' : mode === 'both' ? 'Mentor + Learner' : 'Learner'} account created successfully.`,
    user: safeUser,
  });
});

export const adminUpdateUserMode = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { mode } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const user = await User.findByIdAndUpdate(
    id,
    { mode },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.json({
    success: true,
    message: `Updated ${user.fullName}'s role to ${mode}.`,
    user,
  });
});

export const getAdminActivity = asyncHandler(async (_req, res) => {
  const [mentorships, sessions, requests] = await Promise.all([
    Mentorship.find()
      .populate('mentor', 'fullName email profileImage mode status')
      .populate('learner', 'fullName email profileImage mode status')
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean(),
    Session.find()
      .populate('mentor', 'fullName email profileImage')
      .populate('learner', 'fullName email profileImage')
      .populate('mentorship', 'skillName')
      .sort({ scheduledDate: -1 })
      .limit(50)
      .lean(),
    MentorshipRequest.find()
      .populate('sender', 'fullName email')
      .populate('receiver', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(40)
      .lean(),
  ]);

  res.json({
    success: true,
    mentorships,
    sessions,
    requests,
  });
});

export const adminResolveMentorship = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findByIdAndUpdate(
    id,
    {
      status,
      ...(status === 'Completed' ? { completedAt: new Date() } : {}),
    },
    { new: true }
  )
    .populate('mentor', 'fullName email')
    .populate('learner', 'fullName email');

  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  if (status === 'Cancelled') {
    await Session.updateMany(
      { mentorship: id, status: { $in: ['Scheduled', 'Rescheduled'] } },
      { $set: { status: 'Cancelled', cancellationReason: 'Cancelled by administrator' } }
    );
  }

  res.json({
    success: true,
    message: `Mentorship marked as ${status}.`,
    mentorship,
  });
});

export const adminResolveSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findByIdAndUpdate(
    id,
    {
      status,
      ...(status === 'Cancelled' ? { cancellationReason: 'Resolved/cancelled by administrator' } : {}),
    },
    { new: true }
  )
    .populate('mentor', 'fullName email')
    .populate('learner', 'fullName email');

  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  res.json({
    success: true,
    message: `Session marked as ${status}.`,
    session,
  });
});

