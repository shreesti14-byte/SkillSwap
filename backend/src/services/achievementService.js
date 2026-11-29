import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import Session from '../models/Session.js';
import Mentorship from '../models/Mentorship.js';
import Skill from '../models/Skill.js';
import Resource from '../models/Resource.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { createNotification } from './notificationService.js';
import { ensureDefaultsInitialized } from './gamificationSeedService.js';

export const evaluateUserAchievements = async (userId, { notify = true } = {}) => {
  await ensureDefaultsInitialized();

  const [
    user,
    achievements,
    mentorSessions,
    learnerSessions,
    learnerMentorships,
    learnedSkills,
    approvedResources,
    positiveReviews,
    verifiedReferrals,
    existingUserAchievements,
  ] = await Promise.all([
    User.findById(userId),
    Achievement.find({ isActive: true }).lean(),
    Session.countDocuments({ mentor: userId, status: 'Completed' }),
    Session.countDocuments({ learner: userId, status: 'Completed' }),
    Mentorship.countDocuments({ learner: userId, status: 'Completed' }),
    Skill.countDocuments({ user: userId, type: 'learn' }),
    Resource.countDocuments({ uploadedBy: userId, isApproved: true }),
    Review.countDocuments({ mentor: userId, rating: { $gte: 4 } }),
    User.countDocuments({ referredBy: userId, isVerified: true, referralRewarded: true }),
    UserAchievement.find({ userId }),
  ]);

  if (!user) return { achievements: [], newlyUnlocked: [] };

  const metricValues = {
    mentor_sessions: mentorSessions,
    learner_sessions: learnerSessions,
    learner_mentorships: learnerMentorships,
    learned_skills: learnedSkills,
    approved_resources: approvedResources,
    positive_reviews: positiveReviews,
    profile_completed: user.profileCompletion >= 100 ? 1 : 0,
    verified_referrals: verifiedReferrals,
    top_rated_mentor: user.totalReviews || 0,
  };

  const existingByAchId = new Map(
    existingUserAchievements.map((ua) => [String(ua.achievementId), ua])
  );

  const newlyUnlocked = [];
  const enriched = [];

  for (const ach of achievements) {
    const metric = ach.criteria?.metric;
    const target = ach.criteria?.target || 1;
    let progress = metricValues[metric] ?? 0;

    let meetsCriteria = progress >= target;
    if (metric === 'top_rated_mentor') {
      const minRating = ach.criteria?.minRating ?? 4.5;
      const minReviews = ach.criteria?.minReviews ?? target;
      meetsCriteria =
        (user.averageRating || 0) >= minRating && (user.totalReviews || 0) >= minReviews;
      progress = (user.averageRating || 0) >= minRating ? user.totalReviews || 0 : 0;
    }

    const clampedProgress = Math.min(progress, target);
    const existing = existingByAchId.get(String(ach._id));

    let unlockedAt = existing?.unlockedAt || null;

    if (!existing) {
      unlockedAt = meetsCriteria ? new Date() : null;
      await UserAchievement.create({
        userId,
        achievementId: ach._id,
        progress: clampedProgress,
        unlockedAt,
      }).catch(() => {});

      if (meetsCriteria) {
        newlyUnlocked.push({ ...ach, unlockedAt });
        if (notify) {
          await createNotification({
            recipient: userId,
            type: 'achievement_unlocked',
            title: `Achievement Unlocked: ${ach.name}`,
            message: ach.description,
            link: '/rewards',
          });
        }
      }
    } else {
      let dirty = false;
      if (existing.progress !== clampedProgress) {
        existing.progress = clampedProgress;
        dirty = true;
      }
      if (!existing.unlockedAt && meetsCriteria) {
        existing.unlockedAt = new Date();
        unlockedAt = existing.unlockedAt;
        dirty = true;
        newlyUnlocked.push({ ...ach, unlockedAt });
        if (notify) {
          await createNotification({
            recipient: userId,
            type: 'achievement_unlocked',
            title: `Achievement Unlocked: ${ach.name}`,
            message: ach.description,
            link: '/rewards',
          });
        }
      }
      if (dirty) {
        await existing.save();
      }
    }

    enriched.push({
      ...ach,
      progress: clampedProgress,
      target,
      progressPercent: Math.min(100, Math.round((clampedProgress / target) * 100)),
      isUnlocked: Boolean(unlockedAt),
      unlockedAt,
    });
  }

  return { achievements: enriched, newlyUnlocked };
};
