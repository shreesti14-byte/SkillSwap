import mongoose from 'mongoose';
import Mentorship from '../models/Mentorship.js';
import MentorshipMessage from '../models/MentorshipMessage.js';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Session from '../models/Session.js';
import LearningGoal from '../models/LearningGoal.js';
import Resource from '../models/Resource.js';
import Review from '../models/Review.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';
import {
  awardCredits,
  getRuleAmount,
  getSessionCreditCost,
  getSessionRewardAmount,
  spendCredits,
} from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';
import { getQuestionsForSkill } from '../services/quizBankService.js';

const ensureParticipant = (mentorship, userId) => {
  const isMentor = String(mentorship.mentor?._id || mentorship.mentor) === String(userId);
  const isLearner = String(mentorship.learner?._id || mentorship.learner) === String(userId);
  return { isMentor, isLearner, isParticipant: isMentor || isLearner };
};

const getMentorCohortInfo = async (mentorId, currentUserId) => {
  const cohortMentorships = await Mentorship.find({
    mentor: mentorId,
    status: { $in: ['Active', 'Completed'] },
  })
    .select('_id learner skillName status')
    .populate('learner', 'fullName profileImage headline')
    .sort({ startedAt: 1 })
    .lean();

  const cohortMentorshipIds = cohortMentorships.map((m) => m._id);
  const learnerMap = new Map();
  const learnerMentorshipMap = new Map();

  for (const m of cohortMentorships) {
    const learnerDoc = m.learner;
    const learnerId = String(learnerDoc?._id || learnerDoc || '');
    if (!learnerId) continue;
    if (!learnerMentorshipMap.has(learnerId)) {
      learnerMentorshipMap.set(learnerId, String(m._id));
    }
    if (!learnerMap.has(learnerId) && learnerDoc && typeof learnerDoc === 'object') {
      learnerMap.set(learnerId, {
        ...learnerDoc,
        mentorshipId: m._id,
        skillName: m.skillName,
        mentorshipStatus: m.status,
      });
    }
  }

  const cohortLearners = Array.from(learnerMap.values());
  const isCohortLearner = learnerMentorshipMap.has(String(currentUserId));

  return {
    cohortMentorshipIds,
    cohortLearners,
    isCohortLearner,
    learnerMentorshipMap,
  };
};

export const getMentorships = asyncHandler(async (req, res) => {
  const { status, role } = req.query;
  const userId = req.user._id;

  const filter = {};
  if (role === 'mentor') {
    filter.mentor = userId;
  } else if (role === 'learner') {
    filter.learner = userId;
  } else {
    filter.$or = [{ mentor: userId }, { learner: userId }];
  }

  if (status && ['Active', 'Completed', 'Cancelled'].includes(status)) {
    filter.status = status;
  }

  const mentorships = await Mentorship.find(filter)
    .populate('mentor', 'fullName profileImage headline professionOrEducation averageRating availability')
    .populate('learner', 'fullName profileImage headline professionOrEducation experienceLevel')
    .populate('skill', 'name proficiencyLevel')
    .sort({ updatedAt: -1 })
    .lean();

  const mentorshipIds = mentorships.map((m) => m._id);
  const [sessions, goals, reviews] = await Promise.all([
    Session.find({ mentorship: { $in: mentorshipIds } }).lean(),
    LearningGoal.find({ mentorship: { $in: mentorshipIds } }).lean(),
    Review.find({ mentorship: { $in: mentorshipIds } }).lean(),
  ]);

  const sessionsByM = new Map();
  sessions.forEach((s) => {
    const key = String(s.mentorship);
    if (!sessionsByM.has(key)) sessionsByM.set(key, []);
    sessionsByM.get(key).push(s);
  });

  const goalsByM = new Map();
  goals.forEach((g) => {
    const key = String(g.mentorship);
    if (!goalsByM.has(key)) goalsByM.set(key, []);
    goalsByM.get(key).push(g);
  });

  const reviewByM = new Map(reviews.map((r) => [String(r.mentorship), r]));

  const enriched = mentorships.map((m) => ({
    ...m,
    sessions: sessionsByM.get(String(m._id)) || [],
    goals: goalsByM.get(String(m._id)) || [],
    review: reviewByM.get(String(m._id)) || null,
  }));

  res.json({ success: true, mentorships: enriched });
});

export const getMentorshipById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id)
    .populate('mentor', 'fullName profileImage headline professionOrEducation availability averageRating')
    .populate('learner', 'fullName profileImage headline professionOrEducation experienceLevel')
    .populate('skill', 'name proficiencyLevel description')
    .lean();

  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  const mentorId = mentorship.mentor?._id || mentorship.mentor;
  const { isParticipant } = ensureParticipant(mentorship, req.user._id);
  const { cohortMentorshipIds, cohortLearners, isCohortLearner } = await getMentorCohortInfo(
    mentorId,
    req.user._id
  );

  if (!isParticipant && !isCohortLearner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have access to this mentorship.');
  }

  const messageScopeIds = Array.from(
    new Set([String(id), ...cohortMentorshipIds.map((mId) => String(mId))])
  );

  const [sessions, goals, resources, review, messages, mentorUpcomingSessions] = await Promise.all([
    Session.find({ mentorship: id }).sort({ scheduledDate: 1 }).lean(),
    LearningGoal.find({ mentorship: id }).sort({ createdAt: -1 }).lean(),
    Resource.find({ mentorship: id })
      .populate('uploadedBy', 'fullName profileImage')
      .populate('session', 'title scheduledDate status')
      .sort({ createdAt: -1 })
      .lean(),
    Review.findOne({ mentorship: id })
      .populate('learner', 'fullName profileImage')
      .lean(),
    MentorshipMessage.find({
      $or: [{ mentorship: { $in: messageScopeIds } }, { mentor: mentorId }],
    })
      .populate('sender', 'fullName profileImage headline')
      .sort({ createdAt: 1 })
      .lean(),
    Session.find({
      mentor: mentorId,
      status: { $in: ['Scheduled', 'Rescheduled'] },
      scheduledDate: { $gte: new Date(Date.now() - 86400000) },
    })
      .select('scheduledDate durationMinutes')
      .lean(),
  ]);

  const mentorBookedSlots = mentorUpcomingSessions.map((s) => {
    const d = new Date(s.scheduledDate);
    return {
      date: d.toISOString().slice(0, 10),
      slot: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`,
      durationMinutes: s.durationMinutes || 60,
    };
  });

  res.json({
    success: true,
    mentorship: {
      ...mentorship,
      sessions,
      goals,
      resources,
      review,
      messages,
      cohortLearners,
      mentorBookedSlots,
    },
  });
});

export const bookMentorshipSlot = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    preferredDate,
    preferredSlot,
    durationMinutes = 60,
    meetingMode = 'Online Video',
    title = '',
    agenda = '',
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id)
    .populate('mentor', 'fullName')
    .populate('learner', 'fullName');
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  if (mentorship.status !== 'Active') {
    throw new ApiError(400, 'You can only book sessions inside an active accepted mentorship.');
  }

  if (String(mentorship.learner?._id || mentorship.learner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the accepted mentee can book a session slot here.');
  }

  const scheduledDate = new Date(`${preferredDate}T${preferredSlot}:00.000Z`);
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new ApiError(400, 'Invalid date or time slot.');
  }
  if (scheduledDate.getTime() < Date.now() - 5 * 60 * 1000) {
    throw new ApiError(400, 'Please pick a future date and time slot.');
  }

  const dayStart = new Date(`${preferredDate}T00:00:00.000Z`);
  const dayEnd = new Date(`${preferredDate}T23:59:59.999Z`);
  const daySessions = await Session.find({
    mentor: mentorship.mentor._id,
    status: { $in: ['Scheduled', 'Rescheduled'] },
    scheduledDate: { $gte: dayStart, $lte: dayEnd },
  }).lean();

  const hasConflict = daySessions.some((s) => {
    const d = new Date(s.scheduledDate);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}` === preferredSlot;
  });

  if (hasConflict) {
    throw new ApiError(409, 'This mentor slot was just booked. Please pick another time slot.');
  }

  // Active mentorship 1:1 sessions are free for learners (0 credits deducted).
  const creditCost = 0;
  const resolvedTitle =
    title.trim() || `${mentorship.skillName || 'Mentorship'} 1:1 Session`;
  const generatedLink =
    meetingMode === 'Online Video'
      ? `https://meet.jit.si/skillswap-${(mentorship.skillName || 'session')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 20)}-${Math.random().toString(36).slice(2, 8)}`
      : '';

  const session = await Session.create({
    mentorship: mentorship._id,
    mentor: mentorship.mentor._id,
    learner: req.user._id,
    isOpenSlot: false,
    skillName: mentorship.skillName || '',
    scheduledBy: req.user._id,
    title: resolvedTitle,
    agenda: agenda.trim(),
    scheduledDate,
    durationMinutes: Number(durationMinutes) || 60,
    meetingMode,
    meetingLink: generatedLink,
    status: 'Scheduled',
    creditCost,
    paymentStatus: 'free',
    paidBy: null,
  });

  await createNotification({
    recipient: mentorship.mentor._id,
    sender: req.user._id,
    type: 'session_scheduled',
    title: 'Mentee Booked a 1:1 Session',
    message: `${req.user.fullName} booked "${resolvedTitle}" on ${preferredDate} at ${preferredSlot} (${durationMinutes} min).`,
    link: '/sessions',
  });

  const populated = await Session.findById(session._id)
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  res.status(201).json({
    success: true,
    message: 'Session booked with your mentor! No credits charged for active mentorship sessions.',
    session: populated,
  });
});

export const getMentorshipMessages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id).select('mentor learner').lean();
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  const { isParticipant } = ensureParticipant(mentorship, req.user._id);
  const { cohortMentorshipIds, isCohortLearner } = await getMentorCohortInfo(
    mentorship.mentor,
    req.user._id
  );
  if (!isParticipant && !isCohortLearner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have access to this mentorship thread.');
  }

  const messageScopeIds = Array.from(
    new Set([String(id), ...cohortMentorshipIds.map((mId) => String(mId))])
  );

  const messages = await MentorshipMessage.find({
    $or: [{ mentorship: { $in: messageScopeIds } }, { mentor: mentorship.mentor }],
  })
    .populate('sender', 'fullName profileImage headline')
    .sort({ createdAt: 1 })
    .lean();

  res.json({ success: true, messages });
});

export const postMentorshipMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { message, messageType = 'message', attachmentUrl = '', attachmentName = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id).select('mentor learner skillName status').lean();
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  const { isMentor, isParticipant } = ensureParticipant(mentorship, req.user._id);
  const { cohortLearners, isCohortLearner, learnerMentorshipMap } = await getMentorCohortInfo(
    mentorship.mentor,
    req.user._id
  );

  if (!isParticipant && !isCohortLearner) {
    throw new ApiError(
      403,
      'Only this mentor and learners enrolled under this mentor can interact in this workspace.'
    );
  }

  const entry = await MentorshipMessage.create({
    mentorship: id,
    mentor: mentorship.mentor,
    sender: req.user._id,
    senderRole: isMentor ? 'mentor' : 'learner',
    messageType,
    message: message.trim(),
    attachmentUrl: (attachmentUrl || '').trim(),
    attachmentName: (attachmentName || '').trim(),
  });

  const populated = await MentorshipMessage.findById(entry._id)
    .populate('sender', 'fullName profileImage headline')
    .lean();

  const recipientNotifs = [];
  if (!isMentor && String(mentorship.mentor) !== String(req.user._id)) {
    recipientNotifs.push({
      recipient: mentorship.mentor,
      link: `/mentorships/${id}`,
    });
  }

  for (const cohortLearner of cohortLearners) {
    const lid = String(cohortLearner._id);
    if (lid === String(req.user._id)) continue;
    if (cohortLearner.mentorshipStatus === 'Active' || lid === String(mentorship.learner)) {
      recipientNotifs.push({
        recipient: cohortLearner._id,
        link: `/mentorships/${learnerMentorshipMap.get(lid) || id}`,
      });
    }
  }

  await Promise.all(
    recipientNotifs.map(({ recipient, link }) =>
      createNotification({
        recipient,
        sender: req.user._id,
        type: 'mentorship_message',
        title: `New workspace message (${mentorship.skillName})`,
        message: `${req.user.fullName}: ${message.trim().slice(0, 140)}`,
        link,
      })
    )
  );

  res.status(201).json({
    success: true,
    message: populated,
  });
});

export const completeMentorship = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id);
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  const { isMentor, isParticipant } = ensureParticipant(mentorship, req.user._id);
  if (!isParticipant) {
    throw new ApiError(403, 'Only participants can complete this mentorship.');
  }

  if (mentorship.status !== 'Active') {
    throw new ApiError(400, `Cannot complete a mentorship with status "${mentorship.status}".`);
  }

  mentorship.status = 'Completed';
  mentorship.completedAt = new Date();
  await mentorship.save();

  await User.findByIdAndUpdate(mentorship.mentor, {
    $inc: { completedMentorshipsCount: 1 },
  });

  const partnerId = isMentor ? mentorship.learner : mentorship.mentor;
  await createNotification({
    recipient: partnerId,
    sender: req.user._id,
    type: 'mentorship_completed',
    title: 'Mentorship Marked Completed',
    message: `Your mentorship for ${mentorship.skillName} has been marked completed. ${
      isMentor ? 'You can now leave a review!' : ''
    }`,
    link: `/mentorships/${mentorship._id}`,
  });

  const [mentorAch, learnerAch] = await Promise.all([
    evaluateUserAchievements(mentorship.mentor),
    evaluateUserAchievements(mentorship.learner),
  ]);

  res.json({
    success: true,
    message: 'Mentorship marked as completed.',
    newlyUnlocked: isMentor ? mentorAch.newlyUnlocked : learnerAch.newlyUnlocked,
    mentorship,
  });
});

export const cancelMentorship = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid mentorship ID.');
  }

  const mentorship = await Mentorship.findById(id);
  if (!mentorship) {
    throw new ApiError(404, 'Mentorship not found.');
  }

  const { isMentor, isParticipant } = ensureParticipant(mentorship, req.user._id);
  if (!isParticipant) {
    throw new ApiError(403, 'Only participants can cancel this mentorship.');
  }

  if (mentorship.status !== 'Active') {
    throw new ApiError(400, `Cannot cancel a mentorship with status "${mentorship.status}".`);
  }

  mentorship.status = 'Cancelled';
  await mentorship.save();

  await Session.updateMany(
    { mentorship: id, status: { $in: ['Scheduled', 'Rescheduled'] } },
    { $set: { status: 'Cancelled' } }
  );

  const partnerId = isMentor ? mentorship.learner : mentorship.mentor;
  await createNotification({
    recipient: partnerId,
    sender: req.user._id,
    type: 'session_cancelled',
    title: 'Mentorship Cancelled',
    message: `${req.user.fullName} cancelled the ${mentorship.skillName} mentorship.`,
    link: `/mentorships/${mentorship._id}`,
  });

  res.json({
    success: true,
    message: 'Mentorship cancelled.',
    mentorship,
  });
});

const ensureDirectMentorship = async ({ mentorId, learnerId, preferredSkillName = '' }) => {
  const existing = await Mentorship.findOne({
    mentor: mentorId,
    learner: learnerId,
    status: 'Active',
  })
    .populate('mentor', 'fullName')
    .populate('learner', 'fullName');

  if (existing) return existing;

  const skillDoc = await Skill.findOne({ user: mentorId, type: 'teach' }).lean();
  const resolvedSkillName = preferredSkillName.trim() || skillDoc?.name || '1:1 Mentorship';

  const acceptedReq = await MentorshipRequest.create({
    sender: learnerId,
    receiver: mentorId,
    skill: skillDoc?._id || null,
    skillName: resolvedSkillName,
    requestType: 'mentorship',
    learningObjective: `Direct 1:1 ${resolvedSkillName} mentorship`,
    message: 'Direct mentorship workspace started for scheduled 1:1 sessions.',
    status: 'Accepted',
    respondedAt: new Date(),
  });

  const mentorship = await Mentorship.create({
    request: acceptedReq._id,
    mentor: mentorId,
    learner: learnerId,
    skill: skillDoc?._id || undefined,
    skillName: resolvedSkillName,
    learningObjective: acceptedReq.learningObjective,
    status: 'Active',
  });

  return Mentorship.findById(mentorship._id)
    .populate('mentor', 'fullName')
    .populate('learner', 'fullName');
};

export const createSession = asyncHandler(async (req, res) => {
  const {
    mentorshipId,
    learnerId,
    isOpenSlot = false,
    skillName = '',
    title,
    agenda,
    scheduledDate,
    durationMinutes,
    meetingMode = 'Online Video',
    meetingLink,
    meetingDetails,
  } = req.body;

  const isMentorCapable = ['mentor', 'both'].includes(req.user.mode) || req.user.role === 'admin';
  if (!isMentorCapable) {
    throw new ApiError(403, 'Only mentors can schedule mentorship sessions.');
  }

  // Mode 3: Mentor publishes an open session slot (visible on mentor profile & sessions page)
  if (!mentorshipId && !learnerId && isOpenSlot) {
    if (!isMentorCapable) {
      throw new ApiError(403, 'Only mentors can publish open mentorship session slots.');
    }

    const teachSkill = await Skill.findOne({ user: req.user._id, type: 'teach' }).lean();
    const resolvedSkillName = skillName.trim() || teachSkill?.name || '1:1 Mentorship';
    const creditCost = await getSessionCreditCost(durationMinutes);

    const session = await Session.create({
      mentorship: null,
      mentor: req.user._id,
      learner: null,
      isOpenSlot: true,
      skillName: resolvedSkillName,
      scheduledBy: req.user._id,
      title,
      agenda,
      scheduledDate: new Date(scheduledDate),
      durationMinutes,
      meetingMode,
      meetingLink,
      meetingDetails,
      status: 'Scheduled',
      creditCost,
      paymentStatus: 'free',
    });

    const populated = await Session.findById(session._id)
      .populate('mentor', 'fullName profileImage headline levelName')
      .populate('learner', 'fullName profileImage headline levelName')
      .populate('mentorship', 'skillName status');

    return res.status(201).json({
      success: true,
      message: 'Open mentorship session published! Learners can now book it.',
      session: populated,
    });
  }

  let mentorship = null;

  if (mentorshipId) {
    if (!mongoose.Types.ObjectId.isValid(mentorshipId)) {
      throw new ApiError(400, 'Invalid mentorship ID.');
    }
    mentorship = await Mentorship.findById(mentorshipId)
      .populate('mentor', 'fullName')
      .populate('learner', 'fullName');
    if (!mentorship) {
      throw new ApiError(404, 'Mentorship not found.');
    }
  } else if (learnerId) {
    if (!isMentorCapable) {
      throw new ApiError(403, 'Only mentors can invite learners directly to a session.');
    }
    if (!mongoose.Types.ObjectId.isValid(learnerId)) {
      throw new ApiError(400, 'Invalid learner ID.');
    }
    if (String(learnerId) === String(req.user._id)) {
      throw new ApiError(400, 'You cannot schedule a session with yourself.');
    }
    const learnerUser = await User.findById(learnerId).select('_id status').lean();
    if (!learnerUser || learnerUser.status !== 'active') {
      throw new ApiError(404, 'Selected learner account not found.');
    }
    mentorship = await ensureDirectMentorship({
      mentorId: req.user._id,
      learnerId,
      preferredSkillName: skillName,
    });
  } else {
    throw new ApiError(400, 'Select an active mentorship, a learner, or open session slot.');
  }

  const { isMentor, isLearner, isParticipant } = ensureParticipant(mentorship, req.user._id);
  if (!isParticipant) {
    throw new ApiError(403, 'Only mentorship participants can schedule sessions.');
  }
  if (!isMentor) {
    throw new ApiError(403, 'Only the mentor of this mentorship can schedule sessions.');
  }

  if (mentorship.status !== 'Active') {
    throw new ApiError(400, 'Sessions can only be scheduled for active mentorships.');
  }

  // Active mentorship sessions do not charge learner credits.
  const creditCost = 0;

  const session = await Session.create({
    mentorship: mentorship._id,
    mentor: mentorship.mentor._id,
    learner: mentorship.learner._id,
    isOpenSlot: false,
    skillName: skillName.trim() || mentorship.skillName || '',
    scheduledBy: req.user._id,
    title,
    agenda,
    scheduledDate: new Date(scheduledDate),
    durationMinutes,
    meetingMode,
    meetingLink,
    meetingDetails,
    status: 'Scheduled',
    creditCost,
    paymentStatus: 'free',
    paidBy: null,
  });

  const partnerId = isMentor ? mentorship.learner._id : mentorship.mentor._id;
  await createNotification({
    recipient: partnerId,
    sender: req.user._id,
    type: 'session_scheduled',
    title: 'New Session Scheduled',
    message: `${req.user.fullName} scheduled "${title}" (${durationMinutes} min) for ${new Date(
      scheduledDate
    ).toLocaleString()}.`,
    link: '/sessions',
  });

  const populated = await Session.findById(session._id)
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  res.status(201).json({
    success: true,
    message: 'Session scheduled successfully.',
    session: populated,
  });
});

export const claimOpenSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id).populate('mentor', 'fullName');
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  if (!session.isOpenSlot || session.learner) {
    throw new ApiError(409, 'This session slot has already been booked.');
  }

  if (['Cancelled', 'Completed'].includes(session.status)) {
    throw new ApiError(400, `This session is ${session.status.toLowerCase()}.`);
  }

  if (String(session.mentor._id || session.mentor) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot book your own open mentorship session.');
  }

  const cost =
    session.creditCost > 0
      ? session.creditCost
      : await getSessionCreditCost(session.durationMinutes);

  if (cost > 0) {
    await spendCredits({
      userId: req.user._id,
      amount: cost,
      type: 'SESSION_BOOKING',
      description: `Booked open ${session.durationMinutes}-min session "${session.title}" with ${session.mentor.fullName}`,
      relatedEntityId: session._id,
      relatedEntityType: 'Session',
      idempotencyKey: `SESSION_BOOKING:${session._id}:${req.user._id}`,
      isLearningSpend: true,
    });
  }

  const mentorship = await ensureDirectMentorship({
    mentorId: session.mentor._id || session.mentor,
    learnerId: req.user._id,
    preferredSkillName: session.skillName || '',
  });

  const claimed = await Session.findOneAndUpdate(
    {
      _id: id,
      isOpenSlot: true,
      learner: null,
      status: { $in: ['Scheduled', 'Rescheduled'] },
    },
    {
      $set: {
        learner: req.user._id,
        mentorship: mentorship._id,
        isOpenSlot: false,
        paymentStatus: cost > 0 ? 'paid' : 'free',
        paidBy: cost > 0 ? req.user._id : null,
        creditCost: cost,
      },
    },
    { new: true }
  )
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  if (!claimed) {
    throw new ApiError(409, 'This session slot was just booked by another learner.');
  }

  await createNotification({
    recipient: session.mentor._id || session.mentor,
    sender: req.user._id,
    type: 'booking_confirmed',
    title: 'Open Session Booked!',
    message: `${req.user.fullName} booked your open session "${claimed.title}" (${cost} credits escrowed).`,
    link: '/sessions',
  });

  res.json({
    success: true,
    message: cost > 0 ? `Session booked! ${cost} credits escrowed.` : 'Session booked!',
    session: claimed,
  });
});

export const confirmSessionBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id).populate('mentor', 'fullName');
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  if (String(session.learner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the learner can confirm and pay for this session booking.');
  }

  if (['Cancelled', 'Completed'].includes(session.status)) {
    throw new ApiError(400, `Cannot confirm a ${session.status.toLowerCase()} session.`);
  }

  if (session.paymentStatus === 'paid' || session.paymentStatus === 'released') {
    return res.json({ success: true, message: 'Session booking is already confirmed.', session });
  }

  const cost = session.mentorship
    ? 0
    : session.creditCost > 0
    ? session.creditCost
    : await getSessionCreditCost(session.durationMinutes);

  if (cost > 0) {
    await spendCredits({
      userId: req.user._id,
      amount: cost,
      type: 'SESSION_BOOKING',
      description: `Confirmed ${session.durationMinutes}-min session "${session.title}" with ${session.mentor?.fullName}`,
      relatedEntityId: session._id,
      relatedEntityType: 'Session',
      idempotencyKey: `SESSION_BOOKING:${session._id}`,
      isLearningSpend: true,
    });
  }

  const updated = await Session.findOneAndUpdate(
    { _id: id, paymentStatus: { $in: ['pending_confirmation', 'free'] } },
    { $set: { paymentStatus: cost > 0 ? 'paid' : 'free', paidBy: req.user._id, creditCost: cost } },
    { new: true }
  )
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  await createNotification({
    recipient: session.mentor._id,
    sender: req.user._id,
    type: 'booking_confirmed',
    title: 'Session Booking Confirmed',
    message: `${req.user.fullName} confirmed the booking for "${session.title}" (${cost} credits escrowed).`,
    link: '/sessions',
  });

  res.json({
    success: true,
    message: cost > 0 ? `Booking confirmed! ${cost} credits deducted.` : 'Booking confirmed.',
    session: updated || session,
  });
});

export const getSessions = asyncHandler(async (req, res) => {
  const { status, mentorshipId } = req.query;
  const userId = req.user._id;

  const filter = {
    $or: [{ mentor: userId }, { learner: userId }, { attendees: userId }],
  };

  if (status && ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled'].includes(status)) {
    filter.status = status;
  }

  if (mentorshipId && mongoose.Types.ObjectId.isValid(mentorshipId)) {
    filter.mentorship = mentorshipId;
  }

  const sessions = await Session.find(filter)
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status')
    .populate('community', 'name subject')
    .sort({ scheduledDate: 1 })
    .lean();

  res.json({ success: true, sessions });
});

const processSessionRefund = async (session, cancelledByUserId) => {
  if (session.paymentStatus !== 'paid' || !session.paidBy || session.creditCost <= 0) {
    return { refunded: false, amount: 0 };
  }

  const isMentorCancelling = String(session.mentor) === String(cancelledByUserId);
  const hoursUntilStart = (new Date(session.scheduledDate).getTime() - Date.now()) / (1000 * 60 * 60);

  // Refund policy: 100% if mentor cancels or >= 24 hours notice; 50% if learner cancels < 24 hours before start
  const refundRatio = isMentorCancelling || hoursUntilStart >= 24 ? 1 : 0.5;
  const refundAmount = Math.max(1, Math.round(session.creditCost * refundRatio));

  const res = await awardCredits({
    userId: session.paidBy,
    amount: refundAmount,
    type: 'REFUND',
    description: `${refundRatio === 1 ? 'Full' : '50% late-cancellation'} refund for "${session.title}"`,
    relatedEntityId: session._id,
    relatedEntityType: 'Session',
    idempotencyKey: `REFUND:${session._id}`,
    countsTowardLifetime: false,
    isRefund: true,
  });

  if (res.awarded) {
    await Session.findByIdAndUpdate(session._id, { paymentStatus: 'refunded' });
  }

  return { refunded: res.awarded, amount: refundAmount, ratio: refundRatio };
};

export const updateSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  const isMentor = String(session.mentor) === String(req.user._id);
  if (!isMentor) {
    throw new ApiError(403, 'Only the mentor can reschedule, update, or manage sessions.');
  }

  if (['Cancelled', 'Completed'].includes(session.status)) {
    throw new ApiError(400, `Cannot modify a session that is already ${session.status}.`);
  }

  const updates = { ...req.body };
  if (updates.scheduledDate) {
    updates.scheduledDate = new Date(updates.scheduledDate);
    if (!updates.status) {
      updates.status = 'Rescheduled';
    }
  }

  if (
    updates.durationMinutes &&
    (session.isOpenSlot || session.paymentStatus === 'pending_confirmation')
  ) {
    updates.creditCost = await getSessionCreditCost(updates.durationMinutes);
  }

  // Handle verified completion + atomic credit transfer to mentor
  if (updates.status === 'Completed') {
    if (
      session.paymentStatus === 'pending_confirmation' &&
      session.creditCost > 0 &&
      session.learner &&
      !session.mentorship
    ) {
      throw new ApiError(
        400,
        'Learner must confirm and pay credits for this session booking before it can be completed.'
      );
    }

    const completedSession = await Session.findOneAndUpdate(
      { _id: id, status: { $in: ['Scheduled', 'Rescheduled'] } },
      { $set: { ...updates, status: 'Completed' } },
      { new: true, runValidators: true }
    )
      .populate('mentor', 'fullName profileImage headline levelName')
      .populate('learner', 'fullName profileImage headline levelName')
      .populate('mentorship', 'skillName status');

    if (!completedSession) {
      throw new ApiError(409, 'Session was already completed or cancelled.');
    }

    const hasLearner = Boolean(completedSession.learner?._id);
    const rewardAmount = hasLearner ? await getSessionRewardAmount(completedSession.durationMinutes) : 0;
    let rewardRes = null;
    if (hasLearner && rewardAmount > 0 && completedSession.paymentStatus !== 'released') {
      rewardRes = await awardCredits({
        userId: completedSession.mentor._id,
        amount: rewardAmount,
        type: 'SESSION_REWARD',
        description: `Completed ${completedSession.durationMinutes}-min mentorship session "${completedSession.title}"`,
        relatedEntityId: completedSession._id,
        relatedEntityType: 'Session',
        idempotencyKey: `SESSION_REWARD:${completedSession._id}`,
        isMentorshipEarning: true,
      });

      if (rewardRes.awarded) {
        await Session.findByIdAndUpdate(completedSession._id, {
          paymentStatus: 'released',
          rewardReleasedAt: new Date(),
        });
        completedSession.paymentStatus = 'released';
      }
    }

    const [mentorAch, learnerAch] = await Promise.all([
      evaluateUserAchievements(completedSession.mentor._id),
      hasLearner ? evaluateUserAchievements(completedSession.learner._id) : Promise.resolve({ newlyUnlocked: [] }),
    ]);

    const partnerId = isMentor ? completedSession.learner?._id : completedSession.mentor?._id;
    if (partnerId) {
      await createNotification({
        recipient: partnerId,
        sender: req.user._id,
        type: 'session_updated',
        title: 'Session Completed',
        message: `Session "${completedSession.title}" is complete. ${
          isMentor ? 'Submit session feedback to earn +5 credits!' : ''
        }`,
        link: '/sessions',
      });
    }

    return res.json({
      success: true,
      message: rewardRes?.awarded
        ? `Session completed! Mentor earned +${rewardRes.transaction.amount} credits.`
        : 'Session marked as completed.',
      creditsAwarded: rewardRes?.awarded ? rewardRes.transaction.amount : 0,
      newlyUnlocked: isMentor ? mentorAch.newlyUnlocked : learnerAch.newlyUnlocked,
      session: completedSession,
    });
  }

  // Handle cancellation + refund policy
  if (updates.status === 'Cancelled') {
    const cancelledSession = await Session.findOneAndUpdate(
      { _id: id, status: { $in: ['Scheduled', 'Rescheduled'] } },
      { $set: { ...updates, status: 'Cancelled' } },
      { new: true }
    )
      .populate('mentor', 'fullName profileImage headline levelName')
      .populate('learner', 'fullName profileImage headline levelName')
      .populate('mentorship', 'skillName status');

    if (!cancelledSession) {
      throw new ApiError(409, 'Session was already cancelled or completed.');
    }

    const refundInfo = await processSessionRefund(cancelledSession, req.user._id);
    if (refundInfo.refunded) cancelledSession.paymentStatus = 'refunded';

    const partnerId = isMentor ? cancelledSession.learner?._id : cancelledSession.mentor?._id;
    if (partnerId) {
      await createNotification({
        recipient: partnerId,
        sender: req.user._id,
        type: 'session_cancelled',
        title: 'Session Cancelled',
        message: `${req.user.fullName} cancelled "${cancelledSession.title}".`,
        link: '/sessions',
      });
    }

    return res.json({
      success: true,
      message: refundInfo.refunded
        ? `Session cancelled and ${refundInfo.amount} credits refunded.`
        : 'Session cancelled.',
      refund: refundInfo,
      session: cancelledSession,
    });
  }

  const updated = await Session.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  const partnerId = isMentor ? session.learner : session.mentor;
  if (partnerId) {
    await createNotification({
      recipient: partnerId,
      sender: req.user._id,
      type: 'session_updated',
      title: 'Session Updated',
      message: `${req.user.fullName} updated session "${updated.title}" (${updated.status})${
        updates.rescheduleReason ? ` — ${updates.rescheduleReason}` : '.'
      }`,
      link: '/sessions',
    });
  }

  res.json({
    success: true,
    message: 'Session updated successfully.',
    session: updated,
  });
});

export const deleteSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  const isMentor = String(session.mentor) === String(req.user._id);
  if (!isMentor) {
    throw new ApiError(403, 'Only the mentor can cancel sessions.');
  }

  if (['Cancelled', 'Completed'].includes(session.status)) {
    throw new ApiError(400, `Cannot cancel a session that is already ${session.status}.`);
  }

  const cancellationReason = String(req.body?.cancellationReason || '').trim().slice(0, 300);

  const cancelled = await Session.findOneAndUpdate(
    { _id: id, status: { $in: ['Scheduled', 'Rescheduled'] } },
    { $set: { status: 'Cancelled', cancellationReason } },
    { new: true }
  );

  if (!cancelled) {
    throw new ApiError(409, 'Session was already cancelled or completed.');
  }

  const refundInfo = await processSessionRefund(cancelled, req.user._id);

  const partnerId = isMentor ? session.learner : session.mentor;
  if (partnerId) {
    await createNotification({
      recipient: partnerId,
      sender: req.user._id,
      type: 'session_cancelled',
      title: 'Session Cancelled',
      message: `${req.user.fullName} cancelled the session "${session.title}"${
        cancellationReason ? ` (${cancellationReason})` : '.'
      }`,
      link: '/sessions',
    });
  }

  res.json({
    success: true,
    message: refundInfo.refunded
      ? `Session cancelled and ${refundInfo.amount} credits refunded.`
      : 'Session cancelled.',
    refund: refundInfo,
    session: cancelled,
  });
});

export const submitSessionFeedback = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id);
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  if (String(session.learner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the learner of this session can submit session feedback.');
  }

  if (session.status !== 'Completed') {
    throw new ApiError(400, 'Feedback can only be submitted after the session is completed.');
  }

  if (session.learnerFeedback?.submittedAt) {
    throw new ApiError(409, 'Feedback has already been submitted for this session.');
  }

  const updated = await Session.findOneAndUpdate(
    { _id: id, 'learnerFeedback.submittedAt': { $exists: false } },
    {
      $set: {
        learnerFeedback: {
          rating,
          comment,
          submittedAt: new Date(),
        },
      },
    },
    { new: true }
  )
    .populate('mentor', 'fullName profileImage headline levelName')
    .populate('learner', 'fullName profileImage headline levelName')
    .populate('mentorship', 'skillName status');

  if (!updated) {
    throw new ApiError(409, 'Feedback has already been submitted for this session.');
  }

  const { amount, isActive } = await getRuleAmount('SUBMIT_SESSION_FEEDBACK', 5);
  let rewardRes = null;
  if (isActive && amount > 0) {
    rewardRes = await awardCredits({
      userId: req.user._id,
      amount,
      type: 'FEEDBACK_REWARD',
      description: `Submitted feedback for session "${session.title}"`,
      relatedEntityId: session._id,
      relatedEntityType: 'Session',
      idempotencyKey: `FEEDBACK_REWARD:${session._id}:${req.user._id}`,
    });
  }

  res.status(201).json({
    success: true,
    message: rewardRes?.awarded
      ? `Feedback submitted! You earned +${rewardRes.transaction.amount} credits.`
      : 'Feedback submitted. Thank you!',
    creditsAwarded: rewardRes?.awarded ? rewardRes.transaction.amount : 0,
    session: updated,
  });
});

export const getSessionQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id)
    .populate('mentorship', 'skillName')
    .lean();
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  const isParticipant =
    String(session.mentor) === String(req.user._id) ||
    String(session.learner) === String(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have access to this session quiz.');
  }

  const questions =
    session.quizQuestions?.length > 0
      ? session.quizQuestions
      : getQuestionsForSkill(
          session.skillName || session.mentorship?.skillName || '',
          session.title || ''
        );

  res.json({
    success: true,
    quiz: {
      sessionId: session._id,
      title: session.title,
      skillName: session.skillName || session.mentorship?.skillName || 'Mentorship',
      passingPercent: 60,
      questions: questions.map((q) => ({
        question: q.question,
        options: q.options,
      })),
      learnerQuizResult: session.learnerQuizResult || null,
    },
  });
});

export const submitSessionQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid session ID.');
  }

  const session = await Session.findById(id).populate('mentorship', 'skillName');
  if (!session) {
    throw new ApiError(404, 'Session not found.');
  }

  if (String(session.learner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the learner of this session can take the post-session quiz.');
  }

  if (session.status !== 'Completed') {
    throw new ApiError(400, 'Post-session quiz is unlocked after the session is completed.');
  }

  if (session.learnerQuizResult?.passed) {
    throw new ApiError(409, 'You have already passed this post-session quiz.');
  }

  const questions =
    session.quizQuestions?.length > 0
      ? session.quizQuestions
      : getQuestionsForSkill(
          session.skillName || session.mentorship?.skillName || '',
          session.title || ''
        );

  if (answers.length !== questions.length) {
    throw new ApiError(400, `Please answer all ${questions.length} questions.`);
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
  const passed = percentage >= 60;

  let rewardRes = null;
  if (passed) {
    const { amount, isActive } = await getRuleAmount('COMPLETE_SESSION_QUIZ', 15);
    if (isActive && amount > 0) {
      rewardRes = await awardCredits({
        userId: req.user._id,
        amount,
        type: 'QUIZ_REWARD',
        description: `Passed post-session quiz for "${session.title}" (${percentage}%)`,
        relatedEntityId: session._id,
        relatedEntityType: 'Session',
        idempotencyKey: `QUIZ_REWARD:SESSION:${session._id}:${req.user._id}`,
      });
    }
  }

  const creditsAwarded = rewardRes?.awarded ? rewardRes.transaction.amount : 0;

  session.learnerQuizResult = {
    score,
    total,
    percentage,
    passed,
    creditsAwarded: passed
      ? creditsAwarded || session.learnerQuizResult?.creditsAwarded || 0
      : 0,
    submittedAt: new Date(),
  };
  await session.save();

  const achResult = passed ? await evaluateUserAchievements(req.user._id) : null;

  res.status(200).json({
    success: true,
    score,
    total,
    percentage,
    passed,
    creditsAwarded,
    newlyUnlocked: achResult?.newlyUnlocked || [],
    breakdown,
    session,
    message: passed
      ? creditsAwarded > 0
        ? `Quiz passed (${percentage}%)! You earned +${creditsAwarded} SkillSwap Credits.`
        : `Quiz passed with ${percentage}%!`
      : `Scored ${percentage}%. Score at least 60% to earn post-session quiz credits—review the answers and try again!`,
  });
});

