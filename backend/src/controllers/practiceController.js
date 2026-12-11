import mongoose from 'mongoose';
import PracticeItem from '../models/PracticeItem.js';
import PracticeSubmission from '../models/PracticeSubmission.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ensurePracticeCatalogSeeded } from '../services/practiceCatalogService.js';
import { awardCredits, getRuleAmount } from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

const sanitizePracticeItem = (item, submission = null) => {
  const { questions = [], ...rest } = item;
  return {
    ...rest,
    questionCount: questions.length,
    questions: questions.map((q) => ({
      question: q.question,
      options: q.options,
    })),
    submission: submission
      ? {
          _id: submission._id,
          score: submission.score,
          total: submission.total,
          percentage: submission.percentage,
          passed: submission.passed,
          creditsAwarded: submission.creditsAwarded,
          attemptsCount: submission.attemptsCount,
          submissionText: submission.submissionText,
          submissionUrl: submission.submissionUrl,
          completedDeliverables: submission.completedDeliverables,
          completedAt: submission.completedAt,
          updatedAt: submission.updatedAt,
        }
      : null,
  };
};

export const getPracticeCatalog = asyncHandler(async (req, res) => {
  await ensurePracticeCatalogSeeded();
  const { type = '', track = '' } = req.query;

  const filter = { isActive: true };
  if (type && ['practice', 'assignment', 'exam'].includes(type)) {
    filter.type = type;
  }
  if (track) {
    filter.skillTrack = track;
  }

  const [items, submissions] = await Promise.all([
    PracticeItem.find(filter).sort({ order: 1, createdAt: 1 }).lean(),
    PracticeSubmission.find({ user: req.user._id }).lean(),
  ]);

  const submissionMap = new Map(submissions.map((s) => [String(s.practiceItem), s]));
  const enriched = items.map((item) =>
    sanitizePracticeItem(item, submissionMap.get(String(item._id)) || null)
  );

  const completedSubs = submissions.filter((s) => s.passed);
  const summary = {
    totalItems: items.length,
    totalCompleted: completedSubs.length,
    practiceCompleted: completedSubs.filter((s) => s.itemType === 'practice').length,
    assignmentsCompleted: completedSubs.filter((s) => s.itemType === 'assignment').length,
    examsPassed: completedSubs.filter((s) => s.itemType === 'exam').length,
    totalPracticeCredits: completedSubs.reduce((sum, s) => sum + (s.creditsAwarded || 0), 0),
  };

  res.json({
    success: true,
    items: enriched,
    summary,
  });
});

export const getPracticeItemById = asyncHandler(async (req, res) => {
  await ensurePracticeCatalogSeeded();
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid practice module ID.');
  }

  const [item, submission] = await Promise.all([
    PracticeItem.findById(id).lean(),
    PracticeSubmission.findOne({ user: req.user._id, practiceItem: id }).lean(),
  ]);

  if (!item || !item.isActive) {
    throw new ApiError(404, 'Practice module not found.');
  }

  res.json({
    success: true,
    item: sanitizePracticeItem(item, submission),
  });
});

export const submitPracticeItem = asyncHandler(async (req, res) => {
  await ensurePracticeCatalogSeeded();
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid practice module ID.');
  }

  const item = await PracticeItem.findById(id).lean();
  if (!item || !item.isActive) {
    throw new ApiError(404, 'Practice module not found.');
  }

  const existing = await PracticeSubmission.findOne({
    user: req.user._id,
    practiceItem: item._id,
  });

  if (item.type === 'assignment') {
    const submissionText = String(req.body?.submissionText || '').trim();
    const submissionUrl = String(req.body?.submissionUrl || '').trim();
    const completedDeliverables = Array.isArray(req.body?.completedDeliverables)
      ? req.body.completedDeliverables.map((d) => String(d))
      : [];

    if (submissionText.length < 30) {
      throw new ApiError(
        400,
        'Please write at least 30 characters explaining your assignment solution.'
      );
    }

    const requiredCount = item.assignmentDeliverables?.length || 0;
    if (requiredCount > 0 && completedDeliverables.length < requiredCount) {
      throw new ApiError(
        400,
        'Please complete and check off all assignment deliverables before submitting.'
      );
    }

    const { amount: ruleAmount, isActive } = await getRuleAmount(
      'COMPLETE_PRACTICE_ASSIGNMENT',
      item.creditReward || 25
    );
    const rewardAmount = isActive ? Math.max(ruleAmount, item.creditReward || 25) : 0;

    let awardRes = null;
    if (!existing?.passed && rewardAmount > 0) {
      awardRes = await awardCredits({
        userId: req.user._id,
        amount: rewardAmount,
        type: 'ASSIGNMENT_REWARD',
        description: `Completed assignment: ${item.title}`,
        relatedEntityId: item._id,
        relatedEntityType: 'Practice',
        idempotencyKey: `PRACTICE_REWARD:${item._id}:${req.user._id}`,
      });
    }

    const creditsGranted = awardRes?.awarded ? awardRes.transaction.amount : 0;

    const submission = await PracticeSubmission.findOneAndUpdate(
      { user: req.user._id, practiceItem: item._id },
      {
        $set: {
          itemType: 'assignment',
          score: requiredCount || 1,
          total: requiredCount || 1,
          percentage: 100,
          passed: true,
          submissionText,
          submissionUrl,
          completedDeliverables,
          completedAt: existing?.completedAt || new Date(),
        },
        $inc: {
          attemptsCount: 1,
          creditsAwarded: creditsGranted,
        },
      },
      { upsert: true, new: true }
    );

    const achResult = await evaluateUserAchievements(req.user._id);

    return res.json({
      success: true,
      passed: true,
      percentage: 100,
      creditsAwarded: creditsGranted,
      newlyUnlocked: achResult?.newlyUnlocked || [],
      message:
        creditsGranted > 0
          ? `Assignment completed! You earned +${creditsGranted} SkillSwap Credits.`
          : 'Assignment submission updated!',
      submission,
    });
  }

  // Practice Quiz or Certification Exam
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const questions = item.questions || [];
  if (questions.length === 0) {
    throw new ApiError(400, 'This module has no questions configured.');
  }
  if (answers.length !== questions.length) {
    throw new ApiError(400, `Please answer all ${questions.length} questions before submitting.`);
  }

  let score = 0;
  const breakdown = questions.map((q, idx) => {
    const selectedIndex = Number(answers[idx]);
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) score += 1;
    return {
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation || '',
    };
  });

  const total = questions.length;
  const percentage = Math.round((score / total) * 100);
  const passingPercent = item.passingPercent || (item.type === 'exam' ? 70 : 60);
  const passed = percentage >= passingPercent;

  let creditsGranted = 0;
  if (passed && !existing?.passed) {
    const activity =
      item.type === 'exam' ? 'PASS_PRACTICE_EXAM' : 'COMPLETE_PRACTICE_CHALLENGE';
    const fallback = item.type === 'exam' ? 40 : 10;
    const { amount: ruleAmount, isActive } = await getRuleAmount(activity, fallback);
    const rewardAmount = isActive ? Math.max(ruleAmount, item.creditReward || fallback) : 0;

    if (rewardAmount > 0) {
      const awardRes = await awardCredits({
        userId: req.user._id,
        amount: rewardAmount,
        type: item.type === 'exam' ? 'EXAM_REWARD' : 'PRACTICE_REWARD',
        description: `${item.type === 'exam' ? 'Passed exam' : 'Completed practice'}: ${item.title} (${percentage}%)`,
        relatedEntityId: item._id,
        relatedEntityType: 'Practice',
        idempotencyKey: `PRACTICE_REWARD:${item._id}:${req.user._id}`,
      });
      creditsGranted = awardRes?.awarded ? awardRes.transaction.amount : 0;
    }
  }

  const nextPassed = Boolean(existing?.passed || passed);
  const submission = await PracticeSubmission.findOneAndUpdate(
    { user: req.user._id, practiceItem: item._id },
    {
      $set: {
        itemType: item.type,
        score: Math.max(existing?.score || 0, score),
        total,
        percentage: Math.max(existing?.percentage || 0, percentage),
        passed: nextPassed,
        answers: answers.map((a) => Number(a)),
        completedAt: existing?.completedAt || (passed ? new Date() : null),
      },
      $inc: {
        attemptsCount: 1,
        creditsAwarded: creditsGranted,
      },
    },
    { upsert: true, new: true }
  );

  const achResult = passed ? await evaluateUserAchievements(req.user._id) : null;

  res.json({
    success: true,
    score,
    total,
    percentage,
    passingPercent,
    passed,
    creditsAwarded: creditsGranted,
    newlyUnlocked: achResult?.newlyUnlocked || [],
    breakdown,
    submission,
    message: passed
      ? creditsGranted > 0
        ? `Great job! Scored ${percentage}% and earned +${creditsGranted} SkillSwap Credits!`
        : `Passed with ${percentage}%!`
      : `Scored ${percentage}%. You need ${passingPercent}% to pass and earn credits—review the explanations and try again!`,
  });
});
