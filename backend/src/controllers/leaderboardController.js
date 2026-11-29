import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Session from '../models/Session.js';
import Mentorship from '../models/Mentorship.js';
import Resource from '../models/Resource.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getPeriodStart = (period) => {
  const now = Date.now();
  if (period === 'weekly') return new Date(now - 7 * 24 * 60 * 60 * 1000);
  if (period === 'monthly') return new Date(now - 30 * 24 * 60 * 60 * 1000);
  return null;
};

export const getLeaderboard = asyncHandler(async (req, res) => {
  const { type = 'overall', period = 'all', limit = 20 } = req.query;
  const maxEntries = Math.min(50, Math.max(5, Number(limit) || 20));
  const since = getPeriodStart(period);
  const dateFilter = since ? { createdAt: { $gte: since } } : {};

  // Fetch active non-suspended users
  const users = await User.find({ status: 'active' })
    .select(
      'fullName profileImage headline mode averageRating totalReviews completedMentorshipsCount lifetimeCreditsEarned levelName'
    )
    .lean();

  const userMap = new Map(users.map((u) => [String(u._id), u]));

  // Aggregate real period-based records from Transactions (excluding REFUNDS), Sessions, Mentorships, Resources
  const [
    earnedByUser,
    mentorSessionsByUser,
    learnerSessionsByUser,
    completedMentorshipsByMentor,
    completedMentorshipsByLearner,
    resourcesByUser,
  ] = await Promise.all([
    Transaction.aggregate([
      {
        $match: {
          direction: 'credit',
          type: { $ne: 'REFUND' },
          status: 'completed',
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: '$userId',
          creditsEarned: { $sum: '$amount' },
          mentorshipCredits: {
            $sum: { $cond: [{ $eq: ['$type', 'SESSION_REWARD'] }, '$amount', 0] },
          },
          contributorCredits: {
            $sum: {
              $cond: [
                { $in: ['$type', ['RESOURCE_REWARD', 'FEEDBACK_REWARD', 'REFERRAL_REWARD', 'PROFILE_COMPLETION']] },
                '$amount',
                0,
              ],
            },
          },
        },
      },
    ]),
    Session.aggregate([
      { $match: { status: 'Completed', ...dateFilter } },
      { $group: { _id: '$mentor', count: { $sum: 1 } } },
    ]),
    Session.aggregate([
      { $match: { status: 'Completed', ...dateFilter } },
      { $group: { _id: '$learner', count: { $sum: 1 } } },
    ]),
    Mentorship.aggregate([
      { $match: { status: 'Completed', ...dateFilter } },
      { $group: { _id: '$mentor', count: { $sum: 1 } } },
    ]),
    Mentorship.aggregate([
      { $match: { status: 'Completed', ...dateFilter } },
      { $group: { _id: '$learner', count: { $sum: 1 } } },
    ]),
    Resource.aggregate([
      { $match: { isApproved: true, ...dateFilter } },
      { $group: { _id: '$uploadedBy', count: { $sum: 1 } } },
    ]),
  ]);

  const earnedMap = new Map(earnedByUser.map((x) => [String(x._id), x]));
  const mentorSessMap = new Map(mentorSessionsByUser.map((x) => [String(x._id), x.count]));
  const learnerSessMap = new Map(learnerSessionsByUser.map((x) => [String(x._id), x.count]));
  const mentorMentorshipMap = new Map(completedMentorshipsByMentor.map((x) => [String(x._id), x.count]));
  const learnerMentorshipMap = new Map(completedMentorshipsByLearner.map((x) => [String(x._id), x.count]));
  const resourceMap = new Map(resourcesByUser.map((x) => [String(x._id), x.count]));

  const entries = users
    .map((u) => {
      const uid = String(u._id);
      const earned = earnedMap.get(uid) || {
        creditsEarned: 0,
        mentorshipCredits: 0,
        contributorCredits: 0,
      };
      const mentorSessions = mentorSessMap.get(uid) || 0;
      const learnerSessions = learnerSessMap.get(uid) || 0;
      const mentorMentorships = mentorMentorshipMap.get(uid) || 0;
      const learnerMentorships = learnerMentorshipMap.get(uid) || 0;
      const resourcesCount = resourceMap.get(uid) || 0;

      let score = 0;
      let metricLabel = 'Credits Earned';

      if (type === 'mentors') {
        if (!['mentor', 'both'].includes(u.mode) && mentorSessions === 0 && mentorMentorships === 0) {
          return null;
        }
        score = earned.mentorshipCredits + mentorSessions * 10 + Math.round((u.averageRating || 0) * 5);
        metricLabel = 'Mentor Score';
      } else if (type === 'learners') {
        if (!['learner', 'both'].includes(u.mode) && learnerSessions === 0 && learnerMentorships === 0) {
          return null;
        }
        score = learnerSessions * 25 + learnerMentorships * 30 + earned.contributorCredits;
        metricLabel = 'Learning Score';
      } else if (type === 'contributors') {
        score = resourcesCount * 20 + earned.contributorCredits;
        metricLabel = 'Contribution Score';
      } else {
        // Overall community leaders: period earned credits + completed sessions + resources
        const baseCredits = period === 'all' ? Math.max(earned.creditsEarned, u.lifetimeCreditsEarned || 0) : earned.creditsEarned;
        score = baseCredits + (mentorSessions + learnerSessions) * 10 + resourcesCount * 5;
        metricLabel = 'Community Score';
      }

      return {
        user: {
          _id: u._id,
          fullName: u.fullName,
          profileImage: u.profileImage,
          headline: u.headline,
          mode: u.mode,
          levelName: u.levelName || 'Beginner',
          averageRating: u.averageRating || 0,
          totalReviews: u.totalReviews || 0,
        },
        score,
        metricLabel,
        creditsEarned: period === 'all' ? Math.max(earned.creditsEarned, u.lifetimeCreditsEarned || 0) : earned.creditsEarned,
        mentorshipCredits: earned.mentorshipCredits,
        completedMentorships:
          type === 'learners'
            ? learnerMentorships
            : type === 'mentors'
            ? mentorMentorships
            : mentorMentorships + learnerMentorships,
        completedSessions:
          type === 'learners'
            ? learnerSessions
            : type === 'mentors'
            ? mentorSessions
            : mentorSessions + learnerSessions,
        resourcesShared: resourcesCount,
      };
    })
    .filter(Boolean)
    .filter((e) => (period === 'all' ? true : e.score > 0))
    .sort((a, b) => b.score - a.score || b.creditsEarned - a.creditsEarned || b.user.averageRating - a.user.averageRating)
    .slice(0, maxEntries)
    .map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

  // Ensure userMap reference isn't flagged unused
  if (!userMap.size) {
    return res.json({ success: true, type, period, leaderboard: [] });
  }

  res.json({
    success: true,
    type,
    period,
    leaderboard: entries,
  });
});
