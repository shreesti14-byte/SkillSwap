import mongoose from 'mongoose';
import User from '../models/User.js';
import Skill from '../models/Skill.js';
import Review from '../models/Review.js';
import Mentorship from '../models/Mentorship.js';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Session from '../models/Session.js';
import SkillCategory from '../models/SkillCategory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRecommendedMentorsForUser } from '../services/matchingService.js';
import { checkAndAwardProfileCompletion, computeLevelInfo } from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

export const getUsers = asyncHandler(async (req, res) => {
  const {
    search = '',
    mode = 'mentor',
    category = '',
    proficiency = '',
    experienceLevel = '',
    availabilityDay = '',
    availabilitySlot = '',
    minRating = 0,
    sort = 'relevance',
    page = 1,
    limit = 9,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 9));

  const userFilter = { status: 'active' };

  if (mode === 'mentor') {
    userFilter.mode = { $in: ['mentor', 'both'] };
  } else if (mode === 'learner') {
    userFilter.mode = { $in: ['learner', 'both'] };
  } else if (mode === 'all') {
    // Include all active users
  }

  if (experienceLevel) {
    userFilter.experienceLevel = experienceLevel;
  }

  if (availabilityDay) {
    userFilter['availability.days'] = availabilityDay;
  }

  if (availabilitySlot) {
    userFilter['availability.timeSlots'] = availabilitySlot;
  }

  if (Number(minRating) > 0) {
    userFilter.averageRating = { $gte: Number(minRating) };
  }

  // Filter by skill category or proficiency or search term matching skill names
  let matchingSkillUserIds = null;
  if (category || proficiency || search) {
    const skillQuery = {};
    if (mode === 'mentor') skillQuery.type = 'teach';
    if (mode === 'learner') skillQuery.type = 'learn';

    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        skillQuery.category = category;
      } else {
        const catDoc = await SkillCategory.findOne({ slug: category.toLowerCase() }).lean();
        if (catDoc) {
          skillQuery.category = catDoc._id;
        } else {
          return res.json({
            success: true,
            users: [],
            pagination: { total: 0, page: pageNum, limit: limitNum, totalPages: 0 },
          });
        }
      }
    }

    if (proficiency) {
      skillQuery.proficiencyLevel = proficiency;
    }

    if (search && !category && !proficiency) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchedSkills = await Skill.find({
        ...(mode === 'mentor' ? { type: 'teach' } : {}),
        $or: [{ name: regex }, { description: regex }],
      })
        .select('user')
        .lean();

      const skillUserIds = matchedSkills.map((s) => s.user);
      userFilter.$or = [
        { fullName: regex },
        { headline: regex },
        { bio: regex },
        { professionOrEducation: regex },
        { interests: regex },
        { _id: { $in: skillUserIds } },
      ];
    } else if (category || proficiency) {
      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        skillQuery.$or = [{ name: regex }, { description: regex }];
      }
      const matchedSkills = await Skill.find(skillQuery).select('user').lean();
      matchingSkillUserIds = matchedSkills.map((s) => s.user);

      if (search) {
        const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        // Still require the user to have a skill in the selected category/proficiency
        const catProfQuery = { ...skillQuery };
        delete catProfQuery.$or;
        const catProfSkills = await Skill.find(catProfQuery).select('user').lean();
        const catProfIds = catProfSkills.map((s) => s.user);

        userFilter.$and = [
          { _id: { $in: catProfIds } },
          {
            $or: [
              { fullName: regex },
              { headline: regex },
              { interests: regex },
              { _id: { $in: matchingSkillUserIds } },
            ],
          },
        ];
      } else {
        userFilter._id = { $in: matchingSkillUserIds };
      }
    }
  }

  let sortOption = { averageRating: -1, completedMentorshipsCount: -1, createdAt: -1 };
  if (sort === 'rating') {
    sortOption = { averageRating: -1, totalReviews: -1 };
  } else if (sort === 'experience') {
    sortOption = { yearsOfExperience: -1, averageRating: -1 };
  } else if (sort === 'newest') {
    sortOption = { createdAt: -1 };
  }

  const total = await User.countDocuments(userFilter);
  const users = await User.find(userFilter)
    .select('-password')
    .sort(sortOption)
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  const userIds = users.map((u) => u._id);
  const skills = await Skill.find({ user: { $in: userIds } })
    .populate('category', 'name slug icon')
    .lean();

  const skillsByUser = new Map();
  skills.forEach((skill) => {
    const key = String(skill.user);
    if (!skillsByUser.has(key)) skillsByUser.set(key, { teach: [], learn: [] });
    skillsByUser.get(key)[skill.type].push(skill);
  });

  const enrichedUsers = users.map((u) => {
    const obj = u.toObject({ virtuals: true });
    const userSkills = skillsByUser.get(String(u._id)) || { teach: [], learn: [] };
    return {
      ...obj,
      skillsTaught: userSkills.teach,
      skillsWanted: userSkills.learn,
    };
  });

  res.json({
    success: true,
    users: enrichedUsers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  const isOwnOrAdmin =
    req.user && (String(req.user._id) === String(id) || req.user.role === 'admin');
  const selectFields = isOwnOrAdmin ? '-password' : '-password -email -referralCode -referredBy';

  const user = await User.findById(id).select(selectFields);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayStr = startOfToday.toISOString().slice(0, 10);

  const [
    skills,
    reviews,
    activeMentorships,
    completedMentorships,
    totalSessionsCompleted,
    upcomingSessions,
    activeRequestSlots,
    evalResult,
    completedViewerMentorships,
    activeMentorship,
    pendingRequest,
  ] = await Promise.all([
    Skill.find({ user: id }).populate('category', 'name slug icon').lean(),
    Review.find({ mentor: id })
      .populate('learner', 'fullName profileImage headline')
      .populate('mentorship', 'skillName completedAt')
      .sort({ createdAt: -1 })
      .lean(),
    Mentorship.countDocuments({ mentor: id, status: 'Active' }),
    Mentorship.countDocuments({ mentor: id, status: 'Completed' }),
    Session.countDocuments({ mentor: id, status: 'Completed' }),
    Session.find({
      mentor: id,
      status: { $in: ['Scheduled', 'Rescheduled'] },
      scheduledDate: { $gte: startOfToday },
    })
      .select('title skillName agenda scheduledDate durationMinutes meetingMode creditCost isOpenSlot learner')
      .lean(),
    MentorshipRequest.find({
      receiver: id,
      status: { $in: ['Pending', 'Accepted'] },
      preferredDate: { $gte: todayStr },
      preferredSlot: { $ne: '' },
    })
      .select('preferredDate preferredSlot durationMinutes')
      .lean(),
    evaluateUserAchievements(id, { notify: false }),
    req.user && String(req.user._id) !== String(id)
      ? Mentorship.find({ mentor: id, learner: req.user._id, status: 'Completed' })
          .select('_id skillName completedAt')
          .sort({ completedAt: -1 })
          .lean()
      : Promise.resolve([]),
    req.user && String(req.user._id) !== String(id)
      ? Mentorship.findOne({ mentor: id, learner: req.user._id, status: 'Active' })
          .select('_id skillName startedAt learningObjective')
          .sort({ createdAt: -1 })
          .lean()
      : Promise.resolve(null),
    req.user && String(req.user._id) !== String(id)
      ? MentorshipRequest.findOne({ receiver: id, sender: req.user._id, status: 'Pending' })
          .select('_id skillName createdAt preferredDate preferredSlot')
          .sort({ createdAt: -1 })
          .lean()
      : Promise.resolve(null),
  ]);

  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const star = Math.round(Number(r.rating));
    if (ratingBreakdown[star] !== undefined) {
      ratingBreakdown[star] += 1;
    }
  });

  // Determine if logged-in viewer has an unreviewed completed mentorship with this mentor
  let eligibleReviewMentorship = null;
  if (completedViewerMentorships.length > 0) {
    const existingReviews = await Review.find({
      mentorship: { $in: completedViewerMentorships.map((m) => m._id) },
    })
      .select('mentorship')
      .lean();
    const reviewedSet = new Set(existingReviews.map((r) => String(r.mentorship)));
    eligibleReviewMentorship =
      completedViewerMentorships.find((m) => !reviewedSet.has(String(m._id))) || null;
  }

  // Normalize booked slots (date + HH:mm) to prevent double-booking
  const bookedSlots = [];
  upcomingSessions.forEach((s) => {
    const d = new Date(s.scheduledDate);
    if (!Number.isNaN(d.getTime())) {
      const dateStr = d.toISOString().slice(0, 10);
      const hh = String(d.getUTCHours()).padStart(2, '0');
      const mm = String(d.getUTCMinutes()).padStart(2, '0');
      bookedSlots.push({
        date: dateStr,
        slot: `${hh}:${mm}`,
        durationMinutes: s.durationMinutes || 60,
        source: 'session',
      });
    }
  });
  activeRequestSlots.forEach((reqSlot) => {
    if (reqSlot.preferredDate && reqSlot.preferredSlot) {
      bookedSlots.push({
        date: reqSlot.preferredDate,
        slot: reqSlot.preferredSlot,
        durationMinutes: reqSlot.durationMinutes || 60,
        source: 'request',
      });
    }
  });

  const levelInfo = await computeLevelInfo(user.lifetimeCreditsEarned || 0);

  const openSessions = upcomingSessions.filter((s) => s.isOpenSlot && !s.learner);

  res.json({
    success: true,
    user: {
      ...user.toObject({ virtuals: true }),
      skillsTaught: skills.filter((s) => s.type === 'teach'),
      skillsWanted: skills.filter((s) => s.type === 'learn'),
      reviews,
      ratingBreakdown,
      bookedSlots,
      openSessions,
      eligibleReviewMentorship,
      activeMentorship,
      pendingRequest,
      levelInfo,
      unlockedAchievements: evalResult.achievements.filter((a) => a.isUnlocked),
      stats: {
        activeMentorships,
        completedMentorships,
        totalSessionsCompleted,
        totalReviews: reviews.length,
        averageRating: user.averageRating || 0,
      },
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const isAdminUser = req.user.role === 'admin';
  const allowedFields = [
    'fullName',
    ...(!isAdminUser ? ['mode'] : []),
    'profileImage',
    'headline',
    'designation',
    'company',
    'location',
    'bio',
    'teachingApproach',
    'professionOrEducation',
    'experienceLevel',
    'yearsOfExperience',
    'interests',
    'availability',
    'socialLinks',
    'experiences',
    'education',
    'certifications',
    'mentorshipInfo',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-password');

  const profileReward = isAdminUser ? null : await checkAndAwardProfileCompletion(updatedUser);
  const achResult = isAdminUser ? null : await evaluateUserAchievements(req.user._id);
  const refreshed = await User.findById(req.user._id).select('-password');

  res.json({
    success: true,
    message: isAdminUser
      ? 'Admin profile updated successfully.'
      : profileReward?.awarded
        ? `Profile updated! You earned +${profileReward.transaction.amount} credits for completing your profile.`
        : 'Profile updated successfully.',
    creditsAwarded: profileReward?.awarded ? profileReward.transaction.amount : 0,
    newlyUnlocked: achResult?.newlyUnlocked || [],
    user: refreshed.toObject({ virtuals: true }),
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  const isOwner = String(req.user._id) === String(id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this user.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.role === 'admin' && String(req.user._id) !== String(id)) {
    throw new ApiError(403, 'Cannot delete another administrator account.');
  }

  await Promise.all([
    Skill.deleteMany({ user: id }),
    User.findByIdAndDelete(id),
  ]);

  res.json({
    success: true,
    message: 'User account deleted successfully.',
  });
});

export const getRecommendedMentors = asyncHandler(async (req, res) => {
  const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 6));
  const mentors = await getRecommendedMentorsForUser(req.user, limit);
  res.json({
    success: true,
    mentors,
  });
});

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [totalUsers, totalMentors, totalSkills, completedMentorships, activeMentorships, featuredReviews] =
    await Promise.all([
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'active', mode: { $in: ['mentor', 'both'] } }),
      Skill.countDocuments(),
      Mentorship.countDocuments({ status: 'Completed' }),
      Mentorship.countDocuments({ status: 'Active' }),
      Review.find({ rating: { $gte: 4 } })
        .populate('learner', 'fullName profileImage professionOrEducation')
        .populate('mentor', 'fullName headline')
        .populate('mentorship', 'skillName')
        .sort({ rating: -1, createdAt: -1 })
        .limit(3)
        .lean(),
    ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalMentors,
      totalSkills,
      completedMentorships,
      activeMentorships,
    },
    featuredReviews,
  });
});
