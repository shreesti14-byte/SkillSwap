import mongoose from 'mongoose';
import Community from '../models/Community.js';
import CommunityPost from '../models/CommunityPost.js';
import Session from '../models/Session.js';
import SkillCategory from '../models/SkillCategory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { createNotification } from '../services/notificationService.js';

const buildJitsiLink = (title = 'community-session') => {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 20) || 'community';
  const rand = Math.random().toString(36).slice(2, 8);
  return `https://meet.jit.si/skillswap-${slug}-${rand}`;
};

export const getCommunities = asyncHandler(async (req, res) => {
  const { search = '', subject = '', mine = '' } = req.query;
  const filter = { isActive: true };

  if (mine === 'true') {
    filter.$or = [{ creator: req.user._id }, { members: req.user._id }];
  }
  if (subject) {
    filter.subject = new RegExp(subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ name: regex }, { subject: regex }, { description: regex }] },
    ];
  }

  const communities = await Community.find(filter)
    .populate('creator', 'fullName profileImage headline mode')
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  const ids = communities.map((c) => c._id);
  const [sessionCounts, postCounts] = await Promise.all([
    Session.aggregate([
      {
        $match: {
          community: { $in: ids },
          status: { $in: ['Scheduled', 'Rescheduled'] },
        },
      },
      { $group: { _id: '$community', count: { $sum: 1 } } },
    ]),
    CommunityPost.aggregate([
      { $match: { community: { $in: ids } } },
      { $group: { _id: '$community', count: { $sum: 1 } } },
    ]),
  ]);

  const sessionMap = new Map(sessionCounts.map((s) => [String(s._id), s.count]));
  const postMap = new Map(postCounts.map((p) => [String(p._id), p.count]));
  const uid = String(req.user._id);

  const enriched = communities.map((c) => {
    const memberIds = (c.members || []).map((m) => String(m));
    const creatorId = String(c.creator?._id || c.creator);
    return {
      ...c,
      memberCount: memberIds.length,
      isMember: memberIds.includes(uid) || creatorId === uid,
      isCreator: creatorId === uid,
      upcomingSessionCount: sessionMap.get(String(c._id)) || 0,
      postCount: postMap.get(String(c._id)) || 0,
    };
  });

  res.json({ success: true, communities: enriched });
});

export const createCommunity = asyncHandler(async (req, res) => {
  const isMentorCapable = ['mentor', 'both'].includes(req.user.mode) || req.user.role === 'admin';
  if (!isMentorCapable) {
    throw new ApiError(403, 'Only mentors can create subject communities.');
  }

  const { name, subject, categoryId = '', description = '' } = req.body;

  let resolvedCategory = null;
  if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
    const cat = await SkillCategory.findById(categoryId).select('_id').lean();
    if (cat) resolvedCategory = cat._id;
  }

  const baseSlug = slugify(`${subject}-${name}`) || `community-${Date.now()}`;
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const community = await Community.create({
    name: name.trim(),
    slug,
    subject: subject.trim(),
    category: resolvedCategory,
    description: description.trim(),
    creator: req.user._id,
    members: [req.user._id],
  });

  const populated = await Community.findById(community._id)
    .populate('creator', 'fullName profileImage headline mode')
    .populate('category', 'name slug')
    .lean();

  res.status(201).json({
    success: true,
    message: `Subject community "${community.name}" created for ${community.subject}!`,
    community: {
      ...populated,
      memberCount: 1,
      isMember: true,
      isCreator: true,
      upcomingSessionCount: 0,
      postCount: 0,
    },
  });
});

export const getCommunityById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid community ID.');
  }

  const community = await Community.findById(id)
    .populate('creator', 'fullName profileImage headline professionOrEducation mode')
    .populate('members', 'fullName profileImage headline mode')
    .populate('category', 'name slug')
    .lean();

  if (!community || !community.isActive) {
    throw new ApiError(404, 'Subject community not found.');
  }

  const [sessions, posts] = await Promise.all([
    Session.find({ community: id })
      .populate('mentor', 'fullName profileImage headline')
      .populate('attendees', 'fullName profileImage')
      .sort({ scheduledDate: 1 })
      .lean(),
    CommunityPost.find({ community: id })
      .populate('author', 'fullName profileImage headline mode role')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const uid = String(req.user._id);
  const creatorId = String(community.creator?._id || community.creator);
  const memberIds = (community.members || []).map((m) => String(m._id || m));

  res.json({
    success: true,
    community: {
      ...community,
      memberCount: memberIds.length,
      isCreator: creatorId === uid,
      isMember: memberIds.includes(uid) || creatorId === uid,
      sessions: sessions.map((s) => ({
        ...s,
        attendeeCount: (s.attendees || []).length,
        isAttending: (s.attendees || []).some((a) => String(a._id || a) === uid),
      })),
      posts,
    },
  });
});

export const joinCommunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid community ID.');
  }

  const community = await Community.findByIdAndUpdate(
    id,
    { $addToSet: { members: req.user._id } },
    { new: true }
  );
  if (!community) {
    throw new ApiError(404, 'Subject community not found.');
  }

  if (String(community.creator) !== String(req.user._id)) {
    await createNotification({
      recipient: community.creator,
      sender: req.user._id,
      type: 'community_post',
      title: `New member in ${community.name}`,
      message: `${req.user.fullName} joined your ${community.subject} community.`,
      link: `/communities/${community._id}`,
    });
  }

  res.json({
    success: true,
    message: `Joined "${community.name}" (${community.subject})!`,
  });
});

export const leaveCommunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid community ID.');
  }

  const community = await Community.findById(id);
  if (!community) {
    throw new ApiError(404, 'Subject community not found.');
  }

  if (String(community.creator) === String(req.user._id)) {
    throw new ApiError(400, 'Community creator cannot leave their own community.');
  }

  await Community.findByIdAndUpdate(id, { $pull: { members: req.user._id } });

  res.json({
    success: true,
    message: `Left "${community.name}".`,
  });
});

export const createCommunitySession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    title,
    agenda = '',
    scheduledDate,
    durationMinutes = 60,
    meetingMode = 'Online Video',
    meetingLink = '',
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid community ID.');
  }

  const community = await Community.findById(id);
  if (!community || !community.isActive) {
    throw new ApiError(404, 'Subject community not found.');
  }

  if (String(community.creator) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the community mentor can schedule subject sessions.');
  }

  const resolvedLink =
    meetingLink.trim() || (meetingMode === 'Online Video' ? buildJitsiLink(title) : '');

  const session = await Session.create({
    community: community._id,
    isCommunitySession: true,
    mentor: community.creator,
    learner: null,
    attendees: [community.creator],
    skillName: community.subject,
    scheduledBy: req.user._id,
    title: title.trim(),
    agenda: agenda.trim(),
    scheduledDate: new Date(scheduledDate),
    durationMinutes: Number(durationMinutes) || 60,
    meetingMode,
    meetingLink: resolvedLink,
    status: 'Scheduled',
    creditCost: 0,
    paymentStatus: 'free',
  });

  const recipients = (community.members || []).filter(
    (m) => String(m) !== String(req.user._id)
  );
  await Promise.all(
    recipients.map((memberId) =>
      createNotification({
        recipient: memberId,
        sender: req.user._id,
        type: 'community_session',
        title: `New ${community.subject} Session`,
        message: `${req.user.fullName} scheduled "${session.title}" in ${community.name}.`,
        link: `/communities/${community._id}`,
      })
    )
  );

  res.status(201).json({
    success: true,
    message: `Subject session "${session.title}" scheduled in ${community.name}!`,
    session,
  });
});

export const joinCommunitySession = asyncHandler(async (req, res) => {
  const { id, sessionId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new ApiError(400, 'Invalid community or session ID.');
  }

  const community = await Community.findById(id).select('members creator').lean();
  if (!community) {
    throw new ApiError(404, 'Subject community not found.');
  }

  const uid = String(req.user._id);
  const isMember =
    String(community.creator) === uid ||
    (community.members || []).some((m) => String(m) === uid);
  if (!isMember) {
    throw new ApiError(403, 'Join this subject community first to RSVP for its sessions.');
  }

  const session = await Session.findOneAndUpdate(
    {
      _id: sessionId,
      community: id,
      status: { $in: ['Scheduled', 'Rescheduled'] },
    },
    { $addToSet: { attendees: req.user._id } },
    { new: true }
  );

  if (!session) {
    throw new ApiError(404, 'Active community session not found.');
  }

  res.json({
    success: true,
    message: 'You are registered for this subject session!',
    session,
  });
});

export const updateCommunitySessionStatus = asyncHandler(async (req, res) => {
  const { id, sessionId } = req.params;
  const { status } = req.body;

  if (!['Completed', 'Cancelled'].includes(status)) {
    throw new ApiError(400, 'Invalid status.');
  }

  const community = await Community.findById(id).select('creator').lean();
  if (!community) {
    throw new ApiError(404, 'Subject community not found.');
  }
  if (String(community.creator) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only the community mentor can manage community sessions.');
  }

  const session = await Session.findOneAndUpdate(
    { _id: sessionId, community: id },
    { $set: { status } },
    { new: true }
  );
  if (!session) {
    throw new ApiError(404, 'Community session not found.');
  }

  res.json({
    success: true,
    message: `Session marked as ${status}.`,
    session,
  });
});

export const createCommunityPost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title = '', content, postType = 'discussion', resourceUrl = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid community ID.');
  }

  const community = await Community.findById(id).lean();
  if (!community || !community.isActive) {
    throw new ApiError(404, 'Subject community not found.');
  }

  const uid = String(req.user._id);
  const isMember =
    String(community.creator) === uid ||
    (community.members || []).some((m) => String(m) === uid);
  if (!isMember) {
    throw new ApiError(403, 'Join this community first to participate.');
  }

  const post = await CommunityPost.create({
    community: id,
    author: req.user._id,
    title: title.trim(),
    content: content.trim(),
    postType,
    resourceUrl: resourceUrl.trim(),
  });

  const populated = await CommunityPost.findById(post._id)
    .populate('author', 'fullName profileImage headline mode role')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Posted to subject community!',
    post: populated,
  });
});
