import mongoose from 'mongoose';
import Wallet from '../models/Wallet.js';
import Transaction from '../models/Transaction.js';
import RewardRule from '../models/RewardRule.js';
import LevelConfig from '../models/LevelConfig.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { createNotification } from './notificationService.js';
import { ensureDefaultsInitialized } from './gamificationSeedService.js';

export const getOrCreateWallet = async (userId) => {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({ userId, balance: 0, totalEarned: 0, totalSpent: 0 });
  }
  return wallet;
};

export const ensureStarterCredits = async (userDoc) => {
  if (!userDoc || userDoc.role === 'admin') return null;
  const userId = userDoc._id || userDoc;
  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance > 0 || wallet.totalEarned > 0 || wallet.totalSpent > 0) {
    return null;
  }

  const { amount, isActive } = await getRuleAmount('WELCOME_BONUS', 100);
  if (!isActive || amount <= 0) return null;

  return awardCredits({
    userId,
    amount,
    type: 'WELCOME_BONUS',
    description: 'Welcome starter credits added to your SkillSwap account',
    relatedEntityId: userId,
    relatedEntityType: 'User',
    idempotencyKey: `WELCOME_BONUS:${userId}`,
    countsTowardLifetime: false,
    notify: false,
  });
};

export const getRuleAmount = async (activity, fallback = 0) => {
  await ensureDefaultsInitialized();
  const rule = await RewardRule.findOne({ activity }).lean();
  if (!rule) return { amount: fallback, isActive: true, rule: null };
  return {
    amount: rule.isActive ? rule.creditAmount : 0,
    isActive: rule.isActive,
    rule,
  };
};

export const getSessionCreditCost = async (durationMinutes = 60) => {
  const isShort = Number(durationMinutes) <= 30;
  const activity = isShort ? 'BOOK_30_MIN_SESSION' : 'BOOK_60_MIN_SESSION';
  const fallback = isShort ? 20 : 40;
  const { amount, isActive } = await getRuleAmount(activity, fallback);
  return isActive ? amount : 0;
};

export const getSessionRewardAmount = async (durationMinutes = 60) => {
  const isShort = Number(durationMinutes) <= 30;
  const activity = isShort ? 'COMPLETE_30_MIN_SESSION' : 'COMPLETE_60_MIN_SESSION';
  const fallback = isShort ? 20 : 40;
  const { amount, isActive } = await getRuleAmount(activity, fallback);
  return isActive ? amount : 0;
};

export const computeLevelInfo = async (lifetimeCredits = 0) => {
  await ensureDefaultsInitialized();
  const levels = await LevelConfig.find().sort({ minCredits: 1, order: 1 }).lean();
  if (!levels.length) {
    return {
      currentLevel: { name: 'Beginner', slug: 'beginner', minCredits: 0, maxCredits: 99, badgeColor: 'slate' },
      nextLevel: null,
      lifetimeCredits,
      progressPercent: 100,
      creditsToNextLevel: 0,
      levels: [],
    };
  }

  let currentIndex = 0;
  for (let i = 0; i < levels.length; i += 1) {
    if (lifetimeCredits >= levels[i].minCredits) {
      currentIndex = i;
    }
  }

  const currentLevel = levels[currentIndex];
  const nextLevel = levels[currentIndex + 1] || null;

  let progressPercent = 100;
  let creditsToNextLevel = 0;

  if (nextLevel) {
    const span = Math.max(1, nextLevel.minCredits - currentLevel.minCredits);
    const earnedInTier = Math.max(0, lifetimeCredits - currentLevel.minCredits);
    progressPercent = Math.min(100, Math.round((earnedInTier / span) * 100));
    creditsToNextLevel = Math.max(0, nextLevel.minCredits - lifetimeCredits);
  }

  return {
    currentLevel,
    nextLevel,
    lifetimeCredits,
    progressPercent,
    creditsToNextLevel,
    levels,
  };
};

const syncUserLevel = async (userId, totalEarned, notify = true) => {
  const levelInfo = await computeLevelInfo(totalEarned);
  const existingUser = await User.findById(userId).select('levelName lifetimeCreditsEarned').lean();
  const prevLevel = existingUser?.levelName || 'Beginner';
  const newLevel = levelInfo.currentLevel.name;

  await User.findByIdAndUpdate(userId, {
    lifetimeCreditsEarned: totalEarned,
    levelName: newLevel,
  });

  let leveledUp = false;
  if (existingUser && prevLevel !== newLevel && totalEarned > (existingUser.lifetimeCreditsEarned || 0)) {
    leveledUp = true;
    if (notify) {
      await createNotification({
        recipient: userId,
        type: 'level_up',
        title: `Level Up: ${newLevel}!`,
        message: `Congratulations! You reached ${newLevel} with ${totalEarned} lifetime SkillSwap Credits.`,
        link: '/rewards',
      });
    }
  }

  return { levelInfo, leveledUp, previousLevel: prevLevel, newLevel };
};

const detectSuspiciousCredit = async (userId, amount, type) => {
  if (amount >= 200 && type !== 'ADMIN_ADJUSTMENT') {
    return { isSuspicious: true, reason: 'Unusually large single credit award (>= 200 credits)' };
  }
  const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
  const recentBurst = await Transaction.countDocuments({
    userId,
    direction: 'credit',
    createdAt: { $gte: oneMinuteAgo },
  });
  if (recentBurst >= 6) {
    return { isSuspicious: true, reason: 'High-frequency credit awards (>5 within 60 seconds)' };
  }
  return { isSuspicious: false, reason: '' };
};

/**
 * Run callback inside a MongoDB transaction if running on a replica set,
 * otherwise execute directly using our atomic conditional updates + unique idempotency keys.
 */
const runWithOptionalTransaction = async (fn) => {
  let session = null;
  try {
    const adminInfo = await mongoose.connection.db.admin().command({ hello: 1 });
    if (adminInfo?.setName) {
      session = await mongoose.startSession();
      let result;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    }
  } catch (err) {
    if (session) {
      await session.endSession().catch(() => {});
      session = null;
    }
    // If not a replica set error, rethrow genuine operational errors
    if (err instanceof ApiError || err?.code === 11000) {
      throw err;
    }
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }
  return fn(null);
};

export const awardCredits = async ({
  userId,
  amount,
  type,
  description,
  relatedEntityId = null,
  relatedEntityType = null,
  idempotencyKey,
  isMentorshipEarning = false,
  countsTowardLifetime = true,
  isRefund = false,
  metadata = {},
  notify = true,
}) => {
  const numericAmount = Math.round(Number(amount));
  if (!numericAmount || numericAmount <= 0) {
    return { awarded: false, reason: 'Zero or inactive credit rule' };
  }

  const suspicious = await detectSuspiciousCredit(userId, numericAmount, type);

  return runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    // Ensure wallet exists first
    await Wallet.updateOne(
      { userId },
      { $setOnInsert: { userId, balance: 0, totalEarned: 0, totalSpent: 0 } },
      { upsert: true, ...opts }
    );

    // Insert idempotent Transaction FIRST — duplicate idempotencyKey fails atomically with E11000
    let tx;
    try {
      const created = await Transaction.create(
        [
          {
            userId,
            amount: numericAmount,
            direction: 'credit',
            type,
            description,
            relatedEntityId,
            relatedEntityType,
            status: 'completed',
            idempotencyKey,
            isSuspicious: suspicious.isSuspicious,
            suspiciousReason: suspicious.reason,
            metadata,
          },
        ],
        opts
      );
      tx = created[0];
    } catch (err) {
      if (err?.code === 11000) {
        return { awarded: false, duplicate: true };
      }
      throw err;
    }

    const incFields = { balance: numericAmount };
    if (countsTowardLifetime) {
      incFields.totalEarned = numericAmount;
    }
    if (isMentorshipEarning) {
      incFields.mentorshipEarned = numericAmount;
    }
    if (isRefund) {
      // Do not inflate lifetime earned on refunds; reduce totalSpent/learningSpent carefully after lookup
    }

    let updatedWallet = await Wallet.findOneAndUpdate(
      { userId },
      { $inc: incFields },
      { new: true, ...opts }
    );

    if (isRefund && updatedWallet) {
      const nextSpent = Math.max(0, (updatedWallet.totalSpent || 0) - numericAmount);
      const nextLearningSpent = Math.max(0, (updatedWallet.learningSpent || 0) - numericAmount);
      updatedWallet = await Wallet.findOneAndUpdate(
        { userId },
        { $set: { totalSpent: nextSpent, learningSpent: nextLearningSpent } },
        { new: true, ...opts }
      );
    }

    let levelResult = null;
    if (countsTowardLifetime) {
      levelResult = await syncUserLevel(userId, updatedWallet.totalEarned, notify);
    }

    if (notify) {
      await createNotification({
        recipient: userId,
        type: isRefund ? 'credits_refunded' : 'credits_earned',
        title: isRefund
          ? `Refunded +${numericAmount} Credits`
          : `Earned +${numericAmount} SkillSwap Credits`,
        message: description,
        link: '/wallet',
      });
    }

    return {
      awarded: true,
      transaction: tx,
      wallet: updatedWallet,
      levelResult,
    };
  });
};

export const spendCredits = async ({
  userId,
  amount,
  type,
  description,
  relatedEntityId = null,
  relatedEntityType = null,
  idempotencyKey,
  isLearningSpend = false,
  metadata = {},
  notify = true,
}) => {
  const numericAmount = Math.round(Number(amount));
  if (!numericAmount || numericAmount <= 0) {
    return { spent: false, reason: 'Zero credit cost' };
  }

  // Prevent duplicate deductions early
  const existingTx = await Transaction.findOne({ idempotencyKey }).lean();
  if (existingTx) {
    return { spent: false, duplicate: true, transaction: existingTx };
  }

  return runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    await Wallet.updateOne(
      { userId },
      { $setOnInsert: { userId, balance: 0, totalEarned: 0, totalSpent: 0 } },
      { upsert: true, ...opts }
    );

    // Atomic conditional balance check & debit (never allows negative balances)
    const incFields = {
      balance: -numericAmount,
      totalSpent: numericAmount,
    };
    if (isLearningSpend) {
      incFields.learningSpent = numericAmount;
    }

    const debitedWallet = await Wallet.findOneAndUpdate(
      { userId, balance: { $gte: numericAmount } },
      { $inc: incFields },
      { new: true, ...opts }
    );

    if (!debitedWallet) {
      const current = await Wallet.findOne({ userId }).lean();
      throw new ApiError(
        400,
        `Insufficient SkillSwap Credits. Required: ${numericAmount} credits, Available: ${
          current?.balance ?? 0
        } credits.`
      );
    }

    let tx;
    try {
      const created = await Transaction.create(
        [
          {
            userId,
            amount: numericAmount,
            direction: 'debit',
            type,
            description,
            relatedEntityId,
            relatedEntityType,
            status: 'completed',
            idempotencyKey,
            metadata,
          },
        ],
        opts
      );
      tx = created[0];
    } catch (err) {
      // Roll back debit on non-replica-set deployments if transaction creation failed
      if (!session) {
        const rollbackInc = { balance: numericAmount, totalSpent: -numericAmount };
        if (isLearningSpend) rollbackInc.learningSpent = -numericAmount;
        await Wallet.findOneAndUpdate({ userId }, { $inc: rollbackInc });
      }
      if (err?.code === 11000) {
        return { spent: false, duplicate: true };
      }
      throw err;
    }

    if (notify) {
      await createNotification({
        recipient: userId,
        type: 'booking_confirmed',
        title: `Spent ${numericAmount} SkillSwap Credits`,
        message: description,
        link: '/wallet',
      });
    }

    return {
      spent: true,
      transaction: tx,
      wallet: debitedWallet,
    };
  });
};

export const checkAndAwardProfileCompletion = async (userDoc) => {
  if (!userDoc) return null;
  const freshUser = userDoc.toObject ? userDoc : await User.findById(userDoc._id || userDoc);
  if (!freshUser || freshUser.profileCompletion < 100) return null;

  const { amount, isActive } = await getRuleAmount('COMPLETE_PROFILE', 10);
  if (!isActive || amount <= 0) return null;

  return awardCredits({
    userId: freshUser._id,
    amount,
    type: 'PROFILE_COMPLETION',
    description: 'Completed 100% of your SkillSwap profile',
    relatedEntityId: freshUser._id,
    relatedEntityType: 'User',
    idempotencyKey: `PROFILE_COMPLETION:${freshUser._id}`,
  });
};

export const checkAndAwardReferral = async (referredUserId) => {
  const referredUser = await User.findById(referredUserId);
  if (
    !referredUser ||
    !referredUser.referredBy ||
    !referredUser.isVerified ||
    referredUser.status !== 'active' ||
    referredUser.referralRewarded
  ) {
    return null;
  }

  if (String(referredUser.referredBy) === String(referredUser._id)) {
    return null;
  }

  const referrer = await User.findById(referredUser.referredBy);
  if (!referrer || referrer.status !== 'active') return null;

  // Atomically claim referralRewarded flag to prevent concurrent double award
  const claimed = await User.findOneAndUpdate(
    { _id: referredUser._id, referralRewarded: false },
    { $set: { referralRewarded: true } },
    { new: true }
  );
  if (!claimed) return null;

  const { amount, isActive } = await getRuleAmount('REFER_VERIFIED_USER', 20);
  if (!isActive || amount <= 0) return null;

  return awardCredits({
    userId: referrer._id,
    amount,
    type: 'REFERRAL_REWARD',
    description: `Referral reward for inviting ${referredUser.fullName}`,
    relatedEntityId: referredUser._id,
    relatedEntityType: 'User',
    idempotencyKey: `REFERRAL_REWARD:${referredUser._id}`,
  });
};

export const adminAdjustCredits = async ({
  targetUserId,
  amount,
  direction,
  reason,
  adminUserId,
}) => {
  const numericAmount = Math.round(Number(amount));
  if (!numericAmount || numericAmount <= 0) {
    throw new ApiError(400, 'Adjustment amount must be a positive integer.');
  }
  if (!reason || reason.trim().length < 5) {
    throw new ApiError(400, 'A mandatory audit reason (min 5 characters) is required.');
  }

  const idempotencyKey = `ADMIN_ADJUSTMENT:${targetUserId}:${Date.now()}:${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  if (direction === 'credit') {
    return awardCredits({
      userId: targetUserId,
      amount: numericAmount,
      type: 'ADMIN_ADJUSTMENT',
      description: `Admin credit adjustment: ${reason.trim()}`,
      relatedEntityId: adminUserId,
      relatedEntityType: 'Admin',
      idempotencyKey,
      countsTowardLifetime: true,
      metadata: { adminId: adminUserId, reason: reason.trim(), direction: 'credit' },
    });
  }

  return spendCredits({
    userId: targetUserId,
    amount: numericAmount,
    type: 'ADMIN_ADJUSTMENT',
    description: `Admin debit adjustment: ${reason.trim()}`,
    relatedEntityId: adminUserId,
    relatedEntityType: 'Admin',
    idempotencyKey,
    metadata: { adminId: adminUserId, reason: reason.trim(), direction: 'debit' },
  });
};
