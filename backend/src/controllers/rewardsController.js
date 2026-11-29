import mongoose from 'mongoose';
import RewardRule from '../models/RewardRule.js';
import LevelConfig from '../models/LevelConfig.js';
import Achievement from '../models/Achievement.js';
import Workshop from '../models/Workshop.js';
import Resource from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensureDefaultsInitialized } from '../services/gamificationSeedService.js';
import { computeLevelInfo, getOrCreateWallet, getRuleAmount, spendCredits } from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

export const getRewardsOverview = asyncHandler(async (req, res) => {
  await ensureDefaultsInitialized();

  const [rules, levels, workshops, premiumResources] = await Promise.all([
    RewardRule.find({ isActive: true }).sort({ category: 1, creditAmount: 1 }).lean(),
    LevelConfig.find().sort({ order: 1, minCredits: 1 }).lean(),
    Workshop.find({ isActive: true, scheduledDate: { $gte: new Date(Date.now() - 86400000) } })
      .populate('host', 'fullName profileImage headline levelName')
      .populate('category', 'name slug')
      .sort({ scheduledDate: 1 })
      .lean(),
    Resource.find({ isPremium: true, isApproved: true })
      .populate('uploadedBy', 'fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
  ]);

  let wallet = null;
  let levelInfo = null;
  let achievementSummary = null;

  if (req.user) {
    wallet = await getOrCreateWallet(req.user._id);
    levelInfo = await computeLevelInfo(wallet.totalEarned || 0);
    achievementSummary = await evaluateUserAchievements(req.user._id, { notify: false });
  }

  res.json({
    success: true,
    earningRules: rules.filter((r) => r.category === 'earning'),
    spendingRules: rules.filter((r) => r.category === 'spending'),
    levels,
    workshops,
    premiumResources,
    wallet,
    levelInfo,
    achievements: achievementSummary?.achievements || [],
  });
});

export const getAllAchievements = asyncHandler(async (_req, res) => {
  await ensureDefaultsInitialized();
  const achievements = await Achievement.find({ isActive: true }).sort({ category: 1, 'criteria.target': 1 }).lean();
  res.json({ success: true, achievements });
});

export const getMyAchievements = asyncHandler(async (req, res) => {
  const wallet = await getOrCreateWallet(req.user._id);
  const [levelInfo, evalResult] = await Promise.all([
    computeLevelInfo(wallet.totalEarned || 0),
    evaluateUserAchievements(req.user._id, { notify: false }),
  ]);

  const earned = evalResult.achievements.filter((a) => a.isUnlocked);
  const locked = evalResult.achievements.filter((a) => !a.isUnlocked);

  res.json({
    success: true,
    levelInfo,
    achievements: evalResult.achievements,
    earned,
    locked,
    newlyUnlocked: evalResult.newlyUnlocked,
  });
});

export const bookWorkshop = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid workshop ID.');
  }

  const workshop = await Workshop.findById(id);
  if (!workshop || !workshop.isActive) {
    throw new ApiError(404, 'Workshop not found or inactive.');
  }

  const alreadyJoined = workshop.attendees.some((u) => String(u) === String(req.user._id));
  if (alreadyJoined) {
    throw new ApiError(409, 'You are already registered for this workshop.');
  }

  if (workshop.attendees.length >= workshop.capacity) {
    throw new ApiError(400, 'This workshop has reached full capacity.');
  }

  const { amount: defaultWorkshopCost } = await getRuleAmount('JOIN_WORKSHOP', 50);
  const cost = workshop.creditCost > 0 ? workshop.creditCost : defaultWorkshopCost;

  // Atomically reserve seat if capacity permits
  const reserved = await Workshop.findOneAndUpdate(
    {
      _id: id,
      attendees: { $ne: req.user._id },
      $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] },
    },
    { $addToSet: { attendees: req.user._id } },
    { new: true }
  );

  if (!reserved) {
    throw new ApiError(400, 'Unable to reserve workshop seat (already registered or full).');
  }

  try {
    const spendResult = await spendCredits({
      userId: req.user._id,
      amount: cost,
      type: 'WORKSHOP_BOOKING',
      description: `Joined community workshop: ${workshop.title}`,
      relatedEntityId: workshop._id,
      relatedEntityType: 'Workshop',
      idempotencyKey: `WORKSHOP_BOOKING:${workshop._id}:${req.user._id}`,
      isLearningSpend: true,
    });

    res.status(201).json({
      success: true,
      message: `Seat confirmed for "${workshop.title}" (-${cost} credits)!`,
      workshop: reserved,
      wallet: spendResult.wallet,
    });
  } catch (err) {
    // Rollback seat reservation if debit fails (e.g., insufficient credits)
    await Workshop.findByIdAndUpdate(id, { $pull: { attendees: req.user._id } });
    throw err;
  }
});

export const unlockPremiumResource = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid resource ID.');
  }

  const resource = await Resource.findById(id);
  if (!resource || !resource.isApproved) {
    throw new ApiError(404, 'Resource not found.');
  }

  if (!resource.isPremium) {
    return res.json({ success: true, message: 'This resource is free to access.', resource });
  }

  if (String(resource.uploadedBy) === String(req.user._id)) {
    return res.json({ success: true, message: 'You authored this resource.', resource });
  }

  const alreadyUnlocked = resource.unlockedBy.some((u) => String(u) === String(req.user._id));
  if (alreadyUnlocked) {
    return res.json({ success: true, message: 'Resource already unlocked.', resource });
  }

  const { amount: defaultCost } = await getRuleAmount('ACCESS_PREMIUM_RESOURCE', 15);
  const cost = resource.creditCost > 0 ? resource.creditCost : defaultCost;

  const spendResult = await spendCredits({
    userId: req.user._id,
    amount: cost,
    type: 'PREMIUM_RESOURCE',
    description: `Unlocked premium resource: ${resource.title}`,
    relatedEntityId: resource._id,
    relatedEntityType: 'Resource',
    idempotencyKey: `PREMIUM_RESOURCE:${resource._id}:${req.user._id}`,
    isLearningSpend: true,
  });

  const updated = await Resource.findByIdAndUpdate(
    id,
    { $addToSet: { unlockedBy: req.user._id } },
    { new: true }
  ).populate('uploadedBy', 'fullName profileImage');

  res.json({
    success: true,
    message: `Unlocked "${resource.title}" (-${cost} credits).`,
    resource: updated,
    wallet: spendResult.wallet,
  });
});
