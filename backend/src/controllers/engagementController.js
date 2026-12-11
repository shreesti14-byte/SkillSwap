import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Mentorship from '../models/Mentorship.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import SavedMentor from '../models/SavedMentor.js';
import LearningGoal from '../models/LearningGoal.js';
import Resource from '../models/Resource.js';
import Report from '../models/Report.js';
import Session from '../models/Session.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';
import { awardCredits, getRuleAmount } from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

// --- REVIEWS ---
export const createReview = asyncHandler(async (req, res) => {
  const { mentorshipId, rating, comment } = req.body;
  if (!mongoose.Types.ObjectId.isValid(mentorshipId)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(mentorshipId);
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  if (String(mentorship.learner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the learner of a mentorship can submit a review.');
  }

  if (mentorship.status !== 'Completed') {
    throw new ApiError(400, 'You can only review a completed mentorship.');
  }

  const existingReview = await Review.findOne({ mentorship: mentorshipId });
  if (existingReview) {
    throw new ApiError(409, 'You have already submitted a review for this mentorship.');
  }

  const review = await Review.create({
    mentorship: mentorshipId,
    mentor: mentorship.mentor,
    learner: req.user._id,
    rating,
    comment,
  });

  // Recalculate mentor's average rating & total reviews
  const stats = await Review.aggregate([
    { $match: { mentor: mentorship.mentor } },
    { $group: { _id: '$mentor', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats.length > 0) {
    await User.findByIdAndUpdate(mentorship.mentor, {
      averageRating: Math.round(stats[0].avg * 10) / 10,
      totalReviews: stats[0].count,
    });
  }

  await createNotification({
    recipient: mentorship.mentor,
    sender: req.user._id,
    type: 'review_received',
    title: 'New Mentor Review',
    message: `${req.user.fullName} left a ${rating}-star review for your ${mentorship.skillName} mentorship.`,
    link: '/reviews',
  });

  await evaluateUserAchievements(mentorship.mentor);

  const populated = await Review.findById(review._id)
    .populate('mentor', 'fullName profileImage headline')
    .populate('learner', 'fullName profileImage headline')
    .populate('mentorship', 'skillName');

  res.status(201).json({
    success: true,
    message: 'Thank you for your feedback! Review submitted.',
    review: populated,
  });
});

export const getReviewsForUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const reviews = await Review.find({ mentor: userId })
    .populate('learner', 'fullName profileImage headline')
    .populate('mentorship', 'skillName completedAt')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const [received, given, eligibleMentorships] = await Promise.all([
    Review.find({ mentor: req.user._id })
      .populate('learner', 'fullName profileImage headline')
      .populate('mentorship', 'skillName completedAt')
      .sort({ createdAt: -1 })
      .lean(),
    Review.find({ learner: req.user._id })
      .populate('mentor', 'fullName profileImage headline')
      .populate('mentorship', 'skillName completedAt')
      .sort({ createdAt: -1 })
      .lean(),
    Mentorship.find({ learner: req.user._id, status: 'Completed' })
      .populate('mentor', 'fullName profileImage headline')
      .lean(),
  ]);

  const reviewedIds = new Set(given.map((r) => String(r.mentorship?._id || r.mentorship)));
  const pendingReviewMentorships = eligibleMentorships.filter(
    (m) => !reviewedIds.has(String(m._id))
  );

  res.json({
    success: true,
    received,
    given,
    pendingReviewMentorships,
  });
});

// --- NOTIFICATIONS ---
export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate('sender', 'fullName profileImage')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  res.json({
    success: true,
    notifications,
    unreadCount,
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid notification ID.');
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  res.json({ success: true, notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  res.json({ success: true, message: 'All notifications marked as read.' });
});

// --- SAVED MENTORS ---
export const getSavedMentors = asyncHandler(async (req, res) => {
  const saved = await SavedMentor.find({ user: req.user._id })
    .populate('mentor', '-password')
    .sort({ createdAt: -1 })
    .lean();

  const validSaved = saved.filter((s) => s.mentor && s.mentor.status === 'active');
  const mentorIds = validSaved.map((s) => s.mentor._id);

  const Skill = mongoose.model('Skill');
  const skills = await Skill.find({ user: { $in: mentorIds }, type: 'teach' })
    .populate('category', 'name slug')
    .lean();

  const skillsByMentor = new Map();
  skills.forEach((s) => {
    const key = String(s.user);
    if (!skillsByMentor.has(key)) skillsByMentor.set(key, []);
    skillsByMentor.get(key).push(s);
  });

  const mentors = validSaved.map((s) => ({
    savedId: s._id,
    savedAt: s.createdAt,
    ...s.mentor,
    skillsTaught: skillsByMentor.get(String(s.mentor._id)) || [],
  }));

  res.json({ success: true, mentors });
});

export const saveMentor = asyncHandler(async (req, res) => {
  const { mentorId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(mentorId)) {
    throw new ApiError(400, 'Invalid mentor ID.');
  }

  if (String(mentorId) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot bookmark yourself.');
  }

  const mentor = await User.findById(mentorId);
  if (!mentor) {
    throw new ApiError(404, 'Mentor not found.');
  }

  const existing = await SavedMentor.findOne({ user: req.user._id, mentor: mentorId });
  if (existing) {
    return res.json({ success: true, message: 'Mentor already saved.', saved: existing });
  }

  const saved = await SavedMentor.create({ user: req.user._id, mentor: mentorId });
  res.status(201).json({ success: true, message: 'Mentor saved to your bookmarks.', saved });
});

export const removeSavedMentor = asyncHandler(async (req, res) => {
  const { mentorId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(mentorId)) {
    throw new ApiError(400, 'Invalid mentor ID.');
  }

  await SavedMentor.findOneAndDelete({ user: req.user._id, mentor: mentorId });
  res.json({ success: true, message: 'Mentor removed from saved list.' });
});

// --- LEARNING GOALS ---
export const getGoals = asyncHandler(async (req, res) => {
  const { mentorshipId } = req.query;
  const filter = { user: req.user._id };
  if (mentorshipId && mongoose.Types.ObjectId.isValid(mentorshipId)) {
    filter.mentorship = mentorshipId;
  }

  const goals = await LearningGoal.find(filter)
    .populate('mentorship', 'skillName status')
    .sort({ createdAt: -1 });

  res.json({ success: true, goals });
});

export const createGoal = asyncHandler(async (req, res) => {
  const { title, description, targetSkill, mentorshipId, targetDate, milestones } = req.body;

  if (mentorshipId) {
    if (!mongoose.Types.ObjectId.isValid(mentorshipId)) {
      throw new ApiError(400, 'Invalid mentorship ID.');
    }
    const mentorship = await Mentorship.findById(mentorshipId);
    if (!mentorship) throw new ApiError(404, 'Mentorship not found.');
    const isParticipant =
      String(mentorship.mentor) === String(req.user._id) ||
      String(mentorship.learner) === String(req.user._id);
    if (!isParticipant) {
      throw new ApiError(403, 'You can only attach goals to your own mentorships.');
    }
  }

  const goal = await LearningGoal.create({
    user: req.user._id,
    mentorship: mentorshipId || undefined,
    title,
    description,
    targetSkill,
    targetDate: targetDate ? new Date(targetDate) : undefined,
    milestones,
  });

  res.status(201).json({
    success: true,
    message: 'Learning goal created.',
    goal,
  });
});

export const updateGoal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid goal ID.');
  }

  const goal = await LearningGoal.findById(id);
  if (!goal) throw new ApiError(404, 'Learning goal not found.');

  if (String(goal.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only update your own learning goals.');
  }

  const fields = ['title', 'description', 'targetSkill', 'targetDate', 'milestones'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      goal[f] = f === 'targetDate' && req.body[f] ? new Date(req.body[f]) : req.body[f];
    }
  });

  await goal.save();
  res.json({ success: true, message: 'Learning goal updated.', goal });
});

export const toggleMilestone = asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid goal ID.');
  }

  const goal = await LearningGoal.findById(id);
  if (!goal) throw new ApiError(404, 'Learning goal not found.');

  if (String(goal.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only update your own learning goals.');
  }

  const milestone = goal.milestones.id(milestoneId);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found.');
  }

  milestone.isCompleted = !milestone.isCompleted;
  milestone.completedAt = milestone.isCompleted ? new Date() : undefined;
  await goal.save();

  res.json({
    success: true,
    message: milestone.isCompleted ? 'Milestone completed!' : 'Milestone reopened.',
    goal,
  });
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid goal ID.');
  }

  const goal = await LearningGoal.findById(id);
  if (!goal) throw new ApiError(404, 'Learning goal not found.');

  if (String(goal.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only delete your own learning goals.');
  }

  await LearningGoal.findByIdAndDelete(id);
  res.json({ success: true, message: 'Learning goal deleted.' });
});

// --- RESOURCES ---
export const getResources = asyncHandler(async (req, res) => {
  const { search = '', skill = '', mentorshipId = '', resourceType = '', missedOnly = '' } = req.query;
  const filter = {};

  if (mentorshipId && mongoose.Types.ObjectId.isValid(mentorshipId)) {
    filter.mentorship = mentorshipId;
  }
  if (resourceType) {
    const types = String(resourceType)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    filter.resourceType = types.length > 1 ? { $in: types } : types[0];
  }
  if (missedOnly === 'true') {
    filter.isMissedSessionCatchup = true;
  }
  if (skill) {
    filter.relatedSkill = new RegExp(skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { relatedSkill: regex },
      { notesContent: regex },
    ];
  }

  const resources = await Resource.find(filter)
    .populate('uploadedBy', 'fullName profileImage headline')
    .populate('mentorship', 'skillName')
    .populate('session', 'title scheduledDate status')
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  const currentUserId = req.user?._id ? String(req.user._id) : null;
  const isAdmin = req.user?.role === 'admin';

  const sanitized = resources.map((resItem) => {
    const isAuthor = currentUserId && String(resItem.uploadedBy?._id || resItem.uploadedBy) === currentUserId;
    const isUnlocked =
      !resItem.isPremium ||
      isAdmin ||
      isAuthor ||
      (currentUserId && (resItem.unlockedBy || []).some((u) => String(u) === currentUserId));

    if (isUnlocked) {
      return { ...resItem, isUnlocked: true };
    }
    return {
      ...resItem,
      url: '',
      fileUrl: '',
      notesContent: '',
      isUnlocked: false,
    };
  });

  res.json({ success: true, resources: sanitized });
});

export const createResource = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    url,
    relatedSkill,
    mentorshipId,
    sessionId,
    categoryId,
    resourceType,
    notesContent,
    isMissedSessionCatchup,
    isPremium,
    creditCost,
  } = req.body;

  if (!title || !relatedSkill) {
    throw new ApiError(400, 'Title and related skill are required.');
  }

  const trimmedNotes = (notesContent || '').trim();
  const missedFlag = isMissedSessionCatchup === true || isMissedSessionCatchup === 'true';

  if (!url && !req.file && !trimmedNotes) {
    throw new ApiError(400, 'Please provide session notes, a resource/video URL, or upload a file.');
  }

  let linkedMentorship = null;
  if (mentorshipId) {
    if (!mongoose.Types.ObjectId.isValid(mentorshipId)) {
      throw new ApiError(400, 'Invalid mentorship ID.');
    }
    linkedMentorship = await Mentorship.findById(mentorshipId);
    if (!linkedMentorship) throw new ApiError(404, 'Mentorship not found.');
    const isMentor = String(linkedMentorship.mentor) === String(req.user._id);
    const isLearner = String(linkedMentorship.learner) === String(req.user._id);
    if (!isMentor && !isLearner) {
      throw new ApiError(403, 'Only participants can share resources inside this mentorship.');
    }
    if ((missedFlag || sessionId) && !isMentor) {
      throw new ApiError(403, 'Only the mentor can upload session catch-up notes or recordings.');
    }
  } else if (missedFlag || sessionId) {
    const isMentorCapable = ['mentor', 'both'].includes(req.user.mode) || req.user.role === 'admin';
    if (!isMentorCapable) {
      throw new ApiError(403, 'Only mentors can upload session catch-up notes or recordings.');
    }
  }

  let resolvedSessionId = undefined;
  if (sessionId) {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      throw new ApiError(400, 'Invalid session ID.');
    }
    const sessionDoc = await Session.findById(sessionId).select('mentor mentorship').lean();
    if (!sessionDoc) throw new ApiError(404, 'Session not found.');
    if (String(sessionDoc.mentor) !== String(req.user._id)) {
      throw new ApiError(403, 'Only the session mentor can attach catch-up materials.');
    }
    if (mentorshipId && sessionDoc.mentorship && String(sessionDoc.mentorship) !== String(mentorshipId)) {
      throw new ApiError(400, 'Selected session does not belong to this mentorship.');
    }
    resolvedSessionId = sessionDoc._id;
  }

  const premiumFlag = isPremium === true || isPremium === 'true';
  const parsedCost = premiumFlag ? Math.max(5, Math.min(200, Number(creditCost) || 15)) : 0;

  let resolvedType = resourceType || (trimmedNotes && !url && !req.file ? 'notes' : 'link');
  if (req.file) {
    resolvedType = req.file.mimetype?.startsWith('video/') ? 'video' : 'document';
  }

  const resource = await Resource.create({
    uploadedBy: req.user._id,
    mentorship: mentorshipId || undefined,
    session: resolvedSessionId,
    category: categoryId && mongoose.Types.ObjectId.isValid(categoryId) ? categoryId : undefined,
    relatedSkill: relatedSkill.trim(),
    title: title.trim(),
    description: (description || '').trim(),
    notesContent: trimmedNotes,
    isMissedSessionCatchup: missedFlag,
    url: (url || '').trim(),
    fileUrl: req.file ? `/uploads/${req.file.filename}` : '',
    fileName: req.file ? req.file.originalname : '',
    resourceType: resolvedType,
    isApproved: true,
    isPremium: premiumFlag,
    creditCost: parsedCost,
  });

  if (linkedMentorship && String(linkedMentorship.mentor) === String(req.user._id)) {
    await createNotification({
      recipient: linkedMentorship.learner,
      sender: req.user._id,
      type: 'resource_shared',
      title: missedFlag ? 'Missed Session Notes / Video Added' : 'New Mentorship Resource Shared',
      message: `${req.user.fullName} shared "${resource.title}" in your ${linkedMentorship.skillName} workspace.`,
      link: `/mentorships/${linkedMentorship._id}`,
    });
  }

  const { amount: rewardAmount, isActive } = await getRuleAmount('SHARE_APPROVED_RESOURCE', 5);
  let rewardResult = null;
  if (resource.isApproved && isActive && rewardAmount > 0) {
    rewardResult = await awardCredits({
      userId: req.user._id,
      amount: rewardAmount,
      type: 'RESOURCE_REWARD',
      description: `Shared approved learning resource: ${resource.title}`,
      relatedEntityId: resource._id,
      relatedEntityType: 'Resource',
      idempotencyKey: `RESOURCE_REWARD:${resource._id}`,
    });
  }
  const achResult = await evaluateUserAchievements(req.user._id);

  const populated = await Resource.findById(resource._id)
    .populate('uploadedBy', 'fullName profileImage headline')
    .populate('mentorship', 'skillName')
    .populate('session', 'title scheduledDate status')
    .populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: rewardResult?.awarded
      ? `Learning resource shared! You earned +${rewardResult.transaction.amount} credits.`
      : 'Learning resource shared successfully.',
    creditsAwarded: rewardResult?.awarded ? rewardResult.transaction.amount : 0,
    newlyUnlocked: achResult?.newlyUnlocked || [],
    resource: { ...populated.toObject(), isUnlocked: true },
  });
});

export const deleteResource = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid resource ID.');
  }

  const resource = await Resource.findById(id);
  if (!resource) throw new ApiError(404, 'Resource not found.');

  if (String(resource.uploadedBy) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete resources you shared.');
  }

  await Resource.findByIdAndDelete(id);
  res.json({ success: true, message: 'Resource deleted.' });
});

// --- REPORTS ---
export const createReport = asyncHandler(async (req, res) => {
  const { reportedUserId, reason, description } = req.body;
  if (!mongoose.Types.ObjectId.isValid(reportedUserId)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  if (String(reportedUserId) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot report your own account.');
  }

  const targetUser = await User.findById(reportedUserId);
  if (!targetUser) {
    throw new ApiError(404, 'User not found.');
  }

  const report = await Report.create({
    reporter: req.user._id,
    reportedUser: reportedUserId,
    reason,
    description,
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted for moderation review. Thank you for keeping SkillSwap safe.',
    report,
  });
});
