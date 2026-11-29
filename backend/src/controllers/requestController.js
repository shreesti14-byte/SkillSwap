import mongoose from 'mongoose';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Mentorship from '../models/Mentorship.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';

export const createRequest = asyncHandler(async (req, res) => {
  const { receiverId, skillId, learningObjective, message, preferredSchedule } = req.body;

  if (!mongoose.Types.ObjectId.isValid(receiverId) || !mongoose.Types.ObjectId.isValid(skillId)) {
    throw new ApiError(400, 'Invalid mentor or skill ID.');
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

  const skill = await Skill.findById(skillId);
  if (!skill || String(skill.user) !== String(receiverId) || skill.type !== 'teach') {
    throw new ApiError(400, 'Selected skill is not taught by this mentor.');
  }

  // Prevent duplicate pending request or active mentorship for same skill
  const existingPending = await MentorshipRequest.findOne({
    sender: req.user._id,
    receiver: receiverId,
    skill: skillId,
    status: 'Pending',
  });
  if (existingPending) {
    throw new ApiError(409, 'You already have a pending request with this mentor for this skill.');
  }

  const existingActive = await Mentorship.findOne({
    learner: req.user._id,
    mentor: receiverId,
    skill: skillId,
    status: 'Active',
  });
  if (existingActive) {
    throw new ApiError(409, 'You already have an active mentorship with this mentor for this skill.');
  }

  const request = await MentorshipRequest.create({
    sender: req.user._id,
    receiver: receiverId,
    skill: skillId,
    skillName: skill.name,
    learningObjective,
    message,
    preferredSchedule,
  });

  await createNotification({
    recipient: receiverId,
    sender: req.user._id,
    type: 'request_received',
    title: 'New Mentorship Request',
    message: `${req.user.fullName} requested mentorship in ${skill.name}.`,
    link: '/requests',
  });

  const populated = await MentorshipRequest.findById(request._id)
    .populate('sender', 'fullName profileImage headline experienceLevel')
    .populate('receiver', 'fullName profileImage headline experienceLevel')
    .populate('skill', 'name proficiencyLevel');

  res.status(201).json({
    success: true,
    message: 'Mentorship request sent successfully.',
    request: populated,
  });
});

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

  res.json({ success: true, requests });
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

  res.json({ success: true, requests });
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

  request.status = 'Accepted';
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
    title: 'Mentorship Request Accepted',
    message: `${req.user.fullName} accepted your mentorship request for ${request.skillName}!`,
    link: `/mentorships/${mentorship._id}`,
  });

  res.json({
    success: true,
    message: 'Request accepted and active mentorship created.',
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

  request.status = 'Rejected';
  request.respondedAt = new Date();
  await request.save();

  await createNotification({
    recipient: request.sender,
    sender: req.user._id,
    type: 'request_rejected',
    title: 'Mentorship Request Declined',
    message: `${req.user.fullName} declined your mentorship request for ${request.skillName}.`,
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
