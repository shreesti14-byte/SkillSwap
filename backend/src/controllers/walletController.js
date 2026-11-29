import Transaction from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeLevelInfo, getOrCreateWallet } from '../services/creditService.js';
import { ensureDefaultsInitialized } from '../services/gamificationSeedService.js';

export const getWallet = asyncHandler(async (req, res) => {
  await ensureDefaultsInitialized();
  const wallet = await getOrCreateWallet(req.user._id);
  const levelInfo = await computeLevelInfo(wallet.totalEarned || 0);

  const recentTransactions = await Transaction.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({
    success: true,
    wallet: {
      ...wallet.toObject(),
      levelInfo,
      referralCode: req.user.referralCode,
    },
    recentTransactions,
  });
});

export const getWalletTransactions = asyncHandler(async (req, res) => {
  const { filter = 'all', type = '', page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));

  const query = { userId: req.user._id };

  if (filter === 'earned') {
    query.direction = 'credit';
    query.type = { $ne: 'REFUND' };
  } else if (filter === 'spent') {
    query.direction = 'debit';
  } else if (filter === 'refunded') {
    query.type = 'REFUND';
  } else if (filter === 'pending') {
    query.status = 'pending';
  }

  if (type) {
    query.type = type;
  }

  const [total, transactions] = await Promise.all([
    Transaction.countDocuments(query),
    Transaction.find(query)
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
