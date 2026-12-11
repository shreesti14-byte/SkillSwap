import mongoose from 'mongoose';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Mentorship from '../models/Mentorship.js';
import Session from '../models/Session.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';

export const createRequest = asyncHandler(async (req, res) => {
  const {
    receiverId,
    skillId = '',
    skillName = '',
    requestType = 'mentorship',
    offeredSkillId,
    offeredSkillName = '',
    preferredDate = '',
    preferredSlot = '',
    durationMinutes = 60,
    meetingMode = 'Online Video',
    learningObjective,
    message,
    preferredSchedule,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(receiverId)) {
    throw new ApiError(400, 'Invalid mentor ID.');
  }

  if (String(receiverId) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot send a mentorship request to yourself.');
  }

  const mentor = await User.findById(receiverId);
  if (!mentor || mentor.status !== 'active') {
    throw new ApiError(404, 'Mentor account not found or unavailable.');
  }

  if (!['mentor', 'both'].includes(mentor.mode)) {
    throw new ApiError(400, 'This user is currently not accepting mentorship requests as a mentor.');
  }

  let resolvedSkillId = null;
  let resolvedSkillName = skillName?.trim() || '';

  if (skillId && String(skillId).trim()) {
    if (!mongoose.Types.ObjectId.isValid(skillId)) {
      throw new ApiError(400, 'Invalid skill ID.');
    }
    const skill = await Skill.findById(skillId);
    if (!skill || String(skill.user) !== String(receiverId) || skill.type !== 'teach') {
      throw new ApiError(400, 'Selected skill is not taught by this mentor.');
    }
    resolvedSkillId = skill._id;
    resolvedSkillName = skill.name;
  } else {
    if (!resolvedSkillName) {
      resolvedSkillName = mentor.headline || mentor.professionOrEducation || '1:1 Mentorship';
    }
  }

  let resolvedOfferedSkillId = null;
  let resolvedOfferedSkillName = offeredSkillName?.trim() || '';

  if (requestType === 'skill_exchange') {
    if (offeredSkillId && mongoose.Types.ObjectId.isValid(offeredSkillId)) {
      const offeredDoc = await Skill.findById(offeredSkillId);
      if (!offeredDoc || String(offeredDoc.user) !== String(req.user._id)) {
        throw new ApiError(400, 'Selected offered skill does not belong to your profile.');
      }
      resolvedOfferedSkillId = offeredDoc._id;
      resolvedOfferedSkillName = offeredDoc.name;
    }
    if (!resolvedOfferedSkillName) {
      throw new ApiError(400, 'Please select or specify a skill you can teach in exchange.');
    }
  }

  // Prevent duplicate pending request or active mentorship for same skill & requestType
  const skillMatchFilter = resolvedSkillId
    ? { skill: resolvedSkillId }
    : { skillName: new RegExp(`^${resolvedSkillName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };

  const existingPending = await MentorshipRequest.findOne({
    sender: req.user._id,
    receiver: receiverId,
    ...skillMatchFilter,
    requestType,
    status: 'Pending',
  });
  if (existingPending) {
    throw new ApiError(
      409,
      `You already have a pending ${
        requestType === 'skill_exchange' ? 'skill exchange' : 'mentorship'
      } request with this mentor for this skill.`
    );
  }

  const existingActive = await Mentorship.findOne({
    learner: req.user._id,
    mentor: receiverId,
    ...skillMatchFilter,
    status: 'Active',
  });
  if (existingActive && requestType !== 'skill_exchange') {
    throw new ApiError(409, 'You already have an active mentorship with this mentor for this skill.');
  }

  // Prevent double-booking on mentor's selected date & time slot
  if (preferredDate && preferredSlot) {
    const conflictingRequest = await MentorshipRequest.findOne({
      receiver: receiverId,
      preferredDate,
      preferredSlot,
      status: { $in: ['Pending', 'Accepted'] },
    });
    if (conflictingRequest) {
      throw new ApiError(
        409,
        'This time slot is already requested or booked. Please select another available slot.'
      );
    }

    const dayStart = new Date(`${preferredDate}T00:00:00.000Z`);
    const dayEnd = new Date(`${preferredDate}T23:59:59.999Z`);
    if (!Number.isNaN(dayStart.getTime())) {
      const daySessions = await Session.find({
        mentor: receiverId,
        status: { $in: ['Scheduled', 'Rescheduled'] },
        scheduledDate: { $gte: dayStart, $lte: dayEnd },
      }).lean();

      const hasSessionConflict = daySessions.some((s) => {
        const d = new Date(s.scheduledDate);
        const hh = String(d.getUTCHours()).padStart(2, '0');
        const mm = String(d.getUTCMinutes()).padStart(2, '0');
        return `${hh}:${mm}` === preferredSlot;
      });

      if (hasSessionConflict) {
        throw new ApiError(
          409,
          'Mentor already has a scheduled session at this date and time. Please select another slot.'
        );
      }
    }
  }

  const formattedSchedule =
    preferredSchedule?.trim() ||
    (preferredDate && preferredSlot
      ? `${preferredDate} at ${preferredSlot} • ${durationMinutes} min (${meetingMode})`
      : '');

  const request = await MentorshipRequest.create({
    sender: req.user._id,
    receiver: receiverId,
    skill: resolvedSkillId,
    skillName: resolvedSkillName,
    requestType,
    offeredSkill: resolvedOfferedSkillId,
    offeredSkillName: resolvedOfferedSkillName,
    preferredDate,
    preferredSlot,
    durationMinutes,
    meetingMode,
    learningObjective,
    message,
    preferredSchedule: formattedSchedule,
  });

  await createNotification({
    recipient: receiverId,
    sender: req.user._id,
    type: 'request_received',
    title:
      requestType === 'skill_exchange'
        ? 'New Skill Exchange Request'
        : 'New Mentorship Request',
    message:
      requestType === 'skill_exchange'
        ? `${req.user.fullName} wants to learn ${resolvedSkillName} and teach you ${resolvedOfferedSkillName}.`
        : `${req.user.fullName} requested mentorship in ${resolvedSkillName}.`,
    link: '/requests',
  });

  const populated = await MentorshipRequest.findById(request._id)
    .populate('sender', 'fullName profileImage headline experienceLevel')
    .populate('receiver', 'fullName profileImage headline experienceLevel')
    .populate('skill', 'name proficiencyLevel');

  res.status(201).json({
    success: true,
    message:
      requestType === 'skill_exchange'
        ? 'Skill exchange request sent successfully.'
        : 'Mentorship request sent successfully.',
    request: populated,
  });
});

const attachMentorshipIds = async (requests) => {
  const acceptedIds = requests.filter((r) => r.status === 'Accepted').map((r) => r._id);
  if (!acceptedIds.length) return requests;
  const mentorships = await Mentorship.find({ request: { $in: acceptedIds } })
    .select('_id request')
    .lean();
  const map = new Map(mentorships.map((m) => [String(m.request), String(m._id)]));
  return requests.map((r) => ({ ...r, mentorshipId: map.get(String(r._id)) || null }));
};

export const getSentRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { sender: req.user._id };
  if (status && ['Pending', 'Accepted', 'Rejected', 'Cancelled'].includes(status)) {
    filter.status = status;
  }

  const requests = await MentorshipRequest.find(filter)
    .populate('receiver', 'fullName profileImage headline professionOrEducation experienceLevel averageRating')
    .populate('sender', 'fullName profileImage headline')
    .populate('skill', 'name proficiencyLevel')
    .sort({ createdAt: -1 })
    .lean();

  const enriched = await attachMentorshipIds(requests);
  res.json({ success: true, requests: enriched });
});

export const getReceivedRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { receiver: req.user._id };
  if (status && ['Pending', 'Accepted', 'Rejected', 'Cancelled'].includes(status)) {
    filter.status = status;
  }

  const requests = await MentorshipRequest.find(filter)
    .populate('sender', 'fullName profileImage headline professionOrEducation experienceLevel')
    .populate('receiver', 'fullName profileImage headline')
    .populate('skill', 'name proficiencyLevel')
    .sort({ createdAt: -1 })
    .lean();

  const enriched = await attachMentorshipIds(requests);
  res.json({ success: true, requests: enriched });
});

export const acceptRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid request ID.');
  }

  const request = await MentorshipRequest.findById(id);
  if (!request) {
    throw new ApiError(404, 'Mentorship request not found.');
  }

  if (String(request.receiver) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the mentor who received this request can accept it.');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, `Cannot accept a request that is already ${request.status}.`);
  }

  const responseMessage = String(req.body?.responseMessage || '').trim().slice(0, 500);

  request.status = 'Accepted';
  request.responseMessage =
    responseMessage || `Accepted you as a mentee for ${request.skillName}.`;
  request.respondedAt = new Date();
  await request.save();

  const mentorship = await Mentorship.create({
    request: request._id,
    mentor: request.receiver,
    learner: request.sender,
    skill: request.skill,
    skillName: request.skillName,
    learningObjective: request.learningObjective,
    status: 'Active',
  });

  await createNotification({
    recipient: request.sender,
    sender: req.user._id,
    type: 'request_accepted',
    title: 'Accepted as Mentee!',
    message: responseMessage
      ? `${req.user.fullName} accepted you as a mentee for ${request.skillName}: "${responseMessage}"`
      : `${req.user.fullName} accepted your mentorship request as a mentee for ${request.skillName}!`,
    link: `/mentorships/${mentorship._id}`,
  });

  res.json({
    success: true,
    message: 'Mentee request accepted and mentorship workspace created.',
    request,
    mentorship,
  });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid request ID.');
  }

  const request = await MentorshipRequest.findById(id);
  if (!request) {
    throw new ApiError(404, 'Mentorship request not found.');
  }

  if (String(request.receiver) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the mentor who received this request can reject it.');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, `Cannot reject a request that is already ${request.status}.`);
  }

  const responseMessage = String(req.body?.responseMessage || '').trim().slice(0, 500);

  request.status = 'Rejected';
  request.responseMessage = responseMessage;
  request.respondedAt = new Date();
  await request.save();

  await createNotification({
    recipient: request.sender,
    sender: req.user._id,
    type: 'request_rejected',
    title: 'Mentorship Request Declined',
    message: responseMessage
      ? `${req.user.fullName} declined your request for ${request.skillName}: "${responseMessage}"`
      : `${req.user.fullName} declined your mentorship request for ${request.skillName}.`,
    link: '/requests',
  });

  res.json({
    success: true,
    message: 'Mentorship request rejected.',
    request,
  });
});

export const cancelRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid request ID.');
  }

  const request = await MentorshipRequest.findById(id);
  if (!request) {
    throw new ApiError(404, 'Mentorship request not found.');
  }

  if (String(request.sender) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the sender can cancel this mentorship request.');
  }

  if (request.status !== 'Pending') {
    throw new ApiError(400, `Cannot cancel a request that is already ${request.status}.`);
  }

  request.status = 'Cancelled';
  request.respondedAt = new Date();
  await request.save();

  await createNotification({
    recipient: request.receiver,
    sender: req.user._id,
    type: 'request_cancelled',
    title: 'Mentorship Request Cancelled',
    message: `${req.user.fullName} cancelled their mentorship request for ${request.skillName}.`,
    link: '/requests',
  });

  res.json({
    success: true,
    message: 'Mentorship request cancelled.',
    request,
  });
});
