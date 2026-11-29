import { Router } from 'express';
import {
  adjustUserCredits,
  createWorkshop,
  getAdminDashboard,
  getAdminTransactions,
  getAdminUsers,
  getCreditsOverview,
  getReports,
  removeInappropriateContent,
  updateAchievementsConfig,
  updateLevelConfigs,
  updateReportStatus,
  updateRewardRules,
  updateUserStatus,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  adminAchievementsSchema,
  adminCreditAdjustSchema,
  adminLevelConfigsSchema,
  adminReportUpdateSchema,
  adminRewardRulesSchema,
  adminUserStatusSchema,
  createWorkshopSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', validate(adminUserStatusSchema), updateUserStatus);
router.get('/reports', getReports);
router.patch('/reports/:id', validate(adminReportUpdateSchema), updateReportStatus);
router.delete('/content/:type/:id', removeInappropriateContent);

// Credits, Rewards, Levels, Achievements & Workshops
router.get('/credits/overview', getCreditsOverview);
router.get('/credits/transactions', getAdminTransactions);
router.post('/credits/adjust', validate(adminCreditAdjustSchema), adjustUserCredits);
router.put('/reward-rules', validate(adminRewardRulesSchema), updateRewardRules);
router.put('/levels', validate(adminLevelConfigsSchema), updateLevelConfigs);
router.put('/achievements', validate(adminAchievementsSchema), updateAchievementsConfig);
router.post('/workshops', validate(createWorkshopSchema), createWorkshop);

export default router;
