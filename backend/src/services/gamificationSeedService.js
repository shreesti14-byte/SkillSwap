import RewardRule from '../models/RewardRule.js';
import LevelConfig from '../models/LevelConfig.js';
import Achievement from '../models/Achievement.js';

export const DEFAULT_REWARD_RULES = [
  {
    activity: 'WELCOME_BONUS',
    category: 'earning',
    label: 'New learner starter credits',
    description: 'Default 100 starter credits added automatically when a new account is created.',
    creditAmount: 100,
    isActive: true,
    conditions: { oneTimeStarter: true },
  },
  {
    activity: 'COMPLETE_SESSION_QUIZ',
    category: 'earning',
    label: 'Pass post-session quiz',
    description: 'Awarded to the learner after passing the quiz following a completed mentorship session (60%+).',
    creditAmount: 15,
    isActive: true,
    conditions: { oncePerSession: true, minPassPercent: 60 },
  },
  {
    activity: 'COMPLETE_PRACTICE_CHALLENGE',
    category: 'earning',
    label: 'Complete practice challenge',
    description: 'Awarded for passing a skill practice drill on the Learner Practice Platform.',
    creditAmount: 10,
    isActive: true,
    conditions: { minPassPercent: 60 },
  },
  {
    activity: 'COMPLETE_PRACTICE_ASSIGNMENT',
    category: 'earning',
    label: 'Complete practice assignment',
    description: 'Awarded for completing and submitting a hands-on assignment on the Practice Platform.',
    creditAmount: 25,
    isActive: true,
    conditions: {},
  },
  {
    activity: 'PASS_PRACTICE_EXAM',
    category: 'earning',
    label: 'Pass skill certification exam',
    description: 'Awarded for passing a timed assessment exam (70%+) on the Practice Platform.',
    creditAmount: 40,
    isActive: true,
    conditions: { minPassPercent: 70 },
  },
  {
    activity: 'COMPLETE_30_MIN_SESSION',
    category: 'earning',
    label: 'Complete 30-minute mentorship session',
    description: 'Awarded to the mentor after a verified 30-minute (or shorter) mentorship session is completed.',
    creditAmount: 20,
    isActive: true,
    conditions: { maxDurationMinutes: 30 },
  },
  {
    activity: 'COMPLETE_60_MIN_SESSION',
    category: 'earning',
    label: 'Complete 60-minute mentorship session',
    description: 'Awarded to the mentor after a verified 60-minute mentorship session is completed.',
    creditAmount: 40,
    isActive: true,
    conditions: { minDurationMinutes: 31 },
  },
  {
    activity: 'SHARE_APPROVED_RESOURCE',
    category: 'earning',
    label: 'Share an approved useful resource',
    description: 'Awarded once per approved learning resource shared with the community.',
    creditAmount: 5,
    isActive: true,
    conditions: { requiresApproval: true },
  },
  {
    activity: 'SUBMIT_SESSION_FEEDBACK',
    category: 'earning',
    label: 'Submit feedback after a completed session',
    description: 'Awarded once to the learner for submitting feedback on a completed mentorship session.',
    creditAmount: 5,
    isActive: true,
    conditions: { oncePerSession: true },
  },
  {
    activity: 'COMPLETE_PROFILE',
    category: 'earning',
    label: 'Complete your profile',
    description: 'One-time reward when your SkillSwap profile reaches 100% completion.',
    creditAmount: 10,
    isActive: true,
    conditions: { minProfileCompletion: 100 },
  },
  {
    activity: 'REFER_VERIFIED_USER',
    category: 'earning',
    label: 'Refer a new verified user',
    description: 'Awarded when a referred user joins with your referral code and passes verification.',
    creditAmount: 20,
    isActive: true,
    conditions: { requiresVerifiedAccount: true },
  },
  {
    activity: 'BOOK_30_MIN_SESSION',
    category: 'spending',
    label: 'Book 30-minute mentorship session',
    description: 'Credits reserved from the learner wallet when confirming a 30-minute mentorship session.',
    creditAmount: 20,
    isActive: true,
    conditions: { maxDurationMinutes: 30 },
  },
  {
    activity: 'BOOK_60_MIN_SESSION',
    category: 'spending',
    label: 'Book 60-minute mentorship session',
    description: 'Credits reserved from the learner wallet when confirming a 60-minute mentorship session.',
    creditAmount: 40,
    isActive: true,
    conditions: { minDurationMinutes: 31 },
  },
  {
    activity: 'JOIN_WORKSHOP',
    category: 'spending',
    label: 'Join special community workshop',
    description: 'Credits spent to reserve a seat in an expert-led SkillSwap community workshop.',
    creditAmount: 50,
    isActive: true,
    conditions: {},
  },
  {
    activity: 'ACCESS_PREMIUM_RESOURCE',
    category: 'spending',
    label: 'Access selected premium resource',
    description: 'Default credit cost to unlock curated premium playbooks and templates.',
    creditAmount: 15,
    isActive: true,
    conditions: { configurablePerResource: true },
  },
];

export const DEFAULT_LEVELS = [
  { name: 'Beginner', slug: 'beginner', minCredits: 0, maxCredits: 99, badgeColor: 'slate', order: 1 },
  { name: 'Skill Explorer', slug: 'skill-explorer', minCredits: 100, maxCredits: 299, badgeColor: 'indigo', order: 2 },
  { name: 'Knowledge Sharer', slug: 'knowledge-sharer', minCredits: 300, maxCredits: 599, badgeColor: 'violet', order: 3 },
  { name: 'Skill Master', slug: 'skill-master', minCredits: 600, maxCredits: null, badgeColor: 'amber', order: 4 },
];

export const DEFAULT_ACHIEVEMENTS = [
  {
    key: 'first_mentor',
    name: 'First Mentor',
    description: 'Complete your first mentorship session as a mentor.',
    icon: 'Award',
    category: 'mentorship',
    criteria: { metric: 'mentor_sessions', target: 1 },
  },
  {
    key: 'experienced_mentor',
    name: 'Experienced Mentor',
    description: 'Complete 10 mentorship sessions guiding learners.',
    icon: 'Medal',
    category: 'mentorship',
    criteria: { metric: 'mentor_sessions', target: 10 },
  },
  {
    key: 'master_mentor',
    name: 'Master Mentor',
    description: 'Complete 25 mentorship sessions as a mentor.',
    icon: 'Crown',
    category: 'mentorship',
    criteria: { metric: 'mentor_sessions', target: 25 },
  },
  {
    key: 'top_rated_mentor',
    name: 'Top Rated Mentor',
    description: 'Maintain an average rating of 4.5+ across at least 3 learner reviews.',
    icon: 'Star',
    category: 'mentorship',
    criteria: { metric: 'top_rated_mentor', target: 3, minRating: 4.5, minReviews: 3 },
  },
  {
    key: 'first_learner',
    name: 'First Learner',
    description: 'Complete your first mentorship as a learner.',
    icon: 'BookOpen',
    category: 'learning',
    criteria: { metric: 'learner_mentorships', target: 1 },
  },
  {
    key: 'consistent_learner',
    name: 'Consistent Learner',
    description: 'Complete 5 mentorship sessions as a learner.',
    icon: 'Flame',
    category: 'learning',
    criteria: { metric: 'learner_sessions', target: 5 },
  },
  {
    key: 'knowledge_explorer',
    name: 'Knowledge Explorer',
    description: 'Add 5 different skills to your learning track.',
    icon: 'Compass',
    category: 'learning',
    criteria: { metric: 'learned_skills', target: 5 },
  },
  {
    key: 'community_contributor',
    name: 'Community Contributor',
    description: 'Share 5 approved useful learning resources.',
    icon: 'Share2',
    category: 'community',
    criteria: { metric: 'approved_resources', target: 5 },
  },
  {
    key: 'helpful_member',
    name: 'Helpful Member',
    description: 'Receive 10 positive reviews (4+ stars) from learners.',
    icon: 'HeartHandshake',
    category: 'community',
    criteria: { metric: 'positive_reviews', target: 10 },
  },
  {
    key: 'profile_star',
    name: 'Profile Star',
    description: 'Reach 100% completion on your SkillSwap profile.',
    icon: 'UserCheck',
    category: 'community',
    criteria: { metric: 'profile_completed', target: 1 },
  },
  {
    key: 'referral_champion',
    name: 'Referral Champion',
    description: 'Refer 5 verified new members to SkillSwap.',
    icon: 'Users',
    category: 'community',
    criteria: { metric: 'verified_referrals', target: 5 },
  },
];

let initializedPromise = null;

export const ensureDefaultsInitialized = async (force = false) => {
  if (initializedPromise && !force) return initializedPromise;

  initializedPromise = (async () => {
    for (const rule of DEFAULT_REWARD_RULES) {
      await RewardRule.updateOne(
        { activity: rule.activity },
        { $setOnInsert: rule },
        { upsert: true }
      );
    }

    for (const lvl of DEFAULT_LEVELS) {
      await LevelConfig.updateOne(
        { slug: lvl.slug },
        { $setOnInsert: lvl },
        { upsert: true }
      );
    }

    for (const ach of DEFAULT_ACHIEVEMENTS) {
      await Achievement.updateOne(
        { key: ach.key },
        { $setOnInsert: ach },
        { upsert: true }
      );
    }
  })().catch((err) => {
    initializedPromise = null;
    throw err;
  });

  return initializedPromise;
};
