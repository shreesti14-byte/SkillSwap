import mongoose from 'mongoose';
import DirectConversation from '../models/DirectConversation.js';
import DirectMessage from '../models/DirectMessage.js';
import Mentorship from '../models/Mentorship.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';

const USER_CHAT_FIELDS = 'fullName profileImage headline mode levelName isVerified professionOrEducation';

const buildParticipantKey = (idA, idB) => [String(idA), String(idB)].sort().join('_');

const getPartnerFromConversation = (conversation, currentUserId) => {
  const participants = conversation.participants || [];
  return participants.find((p) => String(p?._id || p) !== String(currentUserId)) || null;
};

const ensureConversationParticipant = (conversation, userId) => {
  return (conversation.participants || []).some((p) => String(p?._id || p) === String(userId));
};

const findActiveMentorshipMap = async (userId) => {
  const mentorships = await Mentorship.find({
    status: 'Active',
    $or: [{ mentor: userId }, { learner: userId }],
  })
    .select('mentor learner skillName status')
    .lean();

  const map = new Map();
  for (const m of mentorships) {
    const isMentor = String(m.mentor) === String(userId);
    const partnerId = String(isMentor ? m.learner : m.mentor);
    if (!map.has(partnerId)) {
      map.set(partnerId, {
        mentorshipId: m._id,
        skillName: m.skillName,
        myRole: isMentor ? 'mentor' : 'learner',
      });
    }
  }
  return map;
};

export const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [conversations, unreadAgg, activeMentorshipMap, activeMentorships] = await Promise.all([
    DirectConversation.find({ participants: userId })
      .populate('participants', USER_CHAT_FIELDS)
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean(),
    DirectMessage.aggregate([
      { $match: { recipient: userId, isRead: false } },
      { $group: { _id: '$conversation', count: { $sum: 1 } } },
    ]),
    findActiveMentorshipMap(userId),
    Mentorship.find({
      status: 'Active',
      $or: [{ mentor: userId }, { learner: userId }],
    })
      .populate('mentor', USER_CHAT_FIELDS)
      .populate('learner', USER_CHAT_FIELDS)
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  const unreadByConv = new Map(unreadAgg.map((row) => [String(row._id), row.count]));
  const existingPartnerIds = new Set();

  const enrichedConversations = conversations
    .map((conv) => {
      const partner = getPartnerFromConversation(conv, userId);
      if (!partner) return null;
      existingPartnerIds.add(String(partner._id));
      const mentorshipCtx = activeMentorshipMap.get(String(partner._id)) || null;
      return {
        ...conv,
        partner,
        unreadCount: unreadByConv.get(String(conv._id)) || 0,
        mentorshipContext: mentorshipCtx,
      };
    })
    .filter(Boolean);

  const suggestedContacts = [];
  const seenSuggested = new Set();
  for (const m of activeMentorships) {
    const isMentor = String(m.mentor?._id || m.mentor) === String(userId);
    const partner = isMentor ? m.learner : m.mentor;
    const pid = String(partner?._id || '');
    if (!pid || existingPartnerIds.has(pid) || seenSuggested.has(pid)) continue;
    seenSuggested.add(pid);
    suggestedContacts.push({
      partner,
      mentorshipId: m._id,
      skillName: m.skillName,
      relationLabel: isMentor ? 'Active Mentee' : 'Active Mentor',
    });
  }

  const totalUnread = enrichedConversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  res.json({
    success: true,
    conversations: enrichedConversations,
    suggestedContacts,
    totalUnread,
  });
});

export const getChatContacts = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const userId = req.user._id;

  const filter = {
    _id: { $ne: userId },
    status: 'active',
    role: { $ne: 'admin' },
  };

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { headline: regex }, { professionOrEducation: regex }];
  }

  const [users, mentorshipMap] = await Promise.all([
    User.find(filter)
      .select(USER_CHAT_FIELDS)
      .sort({ averageRating: -1, completedMentorshipsCount: -1, createdAt: -1 })
      .limit(20)
      .lean(),
    findActiveMentorshipMap(userId),
  ]);

  const contacts = users.map((u) => ({
    ...u,
    mentorshipContext: mentorshipMap.get(String(u._id)) || null,
  }));

  res.json({ success: true, contacts });
});

export const getOrCreateConversation = asyncHandler(async (req, res) => {
  const { partnerId } = req.body;
  const userId = req.user._id;

  if (!mongoose.Types.ObjectId.isValid(partnerId)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  if (String(partnerId) === String(userId)) {
    throw new ApiError(400, 'You cannot start a chat with yourself.');
  }

  const partner = await User.findById(partnerId).select(`${USER_CHAT_FIELDS} status`).lean();
  if (!partner || partner.status !== 'active') {
    throw new ApiError(404, 'User account not found or unavailable.');
  }

  const participantKey = buildParticipantKey(userId, partnerId);
  let conversation = await DirectConversation.findOne({ participantKey })
    .populate('participants', USER_CHAT_FIELDS)
    .lean();

  if (!conversation) {
    try {
      const created = await DirectConversation.create({
        participants: [userId, partnerId],
        participantKey,
        lastMessageAt: new Date(),
      });
      conversation = await DirectConversation.findById(created._id)
        .populate('participants', USER_CHAT_FIELDS)
        .lean();
    } catch (err) {
      if (err?.code === 11000) {
        conversation = await DirectConversation.findOne({ participantKey })
          .populate('participants', USER_CHAT_FIELDS)
          .lean();
      } else {
        throw err;
      }
    }
  }

  const mentorshipMap = await findActiveMentorshipMap(userId);
  const resolvedPartner = getPartnerFromConversation(conversation, userId) || partner;

  res.json({
    success: true,
    conversation: {
      ...conversation,
      partner: resolvedPartner,
      unreadCount: 0,
      mentorshipContext: mentorshipMap.get(String(partnerId)) || null,
    },
  });
});

export const getConversationMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, 'Invalid conversation ID.');
  }

  const conversation = await DirectConversation.findById(conversationId)
    .populate('participants', USER_CHAT_FIELDS)
    .lean();

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  if (!ensureConversationParticipant(conversation, req.user._id)) {
    throw new ApiError(403, 'You do not have access to this conversation.');
  }

  await DirectMessage.updateMany(
    { conversation: conversationId, recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  const latestMessages = await DirectMessage.find({ conversation: conversationId })
    .populate('sender', USER_CHAT_FIELDS)
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();

  const messages = latestMessages.reverse();
  const partner = getPartnerFromConversation(conversation, req.user._id);
  const mentorshipMap = await findActiveMentorshipMap(req.user._id);

  res.json({
    success: true,
    conversation: {
      ...conversation,
      partner,
      mentorshipContext: partner ? mentorshipMap.get(String(partner._id)) || null : null,
    },
    messages,
  });
});

export const sendConversationMessage = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { text, messageType = 'text' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, 'Invalid conversation ID.');
  }

  const conversation = await DirectConversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  if (!ensureConversationParticipant(conversation, req.user._id)) {
    throw new ApiError(403, 'You do not have access to this conversation.');
  }

  const recipientId = conversation.participants.find(
    (p) => String(p) !== String(req.user._id)
  );
  if (!recipientId) {
    throw new ApiError(400, 'Conversation recipient not found.');
  }

  const trimmedText = text.trim();
  const entry = await DirectMessage.create({
    conversation: conversation._id,
    sender: req.user._id,
    recipient: recipientId,
    messageType,
    text: trimmedText,
  });

  conversation.lastMessage = trimmedText.slice(0, 300);
  conversation.lastSender = req.user._id;
  conversation.lastMessageAt = entry.createdAt;
  await conversation.save();

  const populated = await DirectMessage.findById(entry._id)
    .populate('sender', USER_CHAT_FIELDS)
    .lean();

  await createNotification({
    recipient: recipientId,
    sender: req.user._id,
    type: 'direct_message',
    title: `New message from ${req.user.fullName}`,
    message: trimmedText.slice(0, 140),
    link: `/messages?chat=${conversation._id}`,
  });

  res.status(201).json({
    success: true,
    message: populated,
  });
});

export const markConversationRead = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, 'Invalid conversation ID.');
  }

  const conversation = await DirectConversation.findById(conversationId).select('participants').lean();
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }
  if (!ensureConversationParticipant(conversation, req.user._id)) {
    throw new ApiError(403, 'You do not have access to this conversation.');
  }

  await DirectMessage.updateMany(
    { conversation: conversationId, recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.json({ success: true });
});

export const getUnreadChatCount = asyncHandler(async (req, res) => {
  const unreadCount = await DirectMessage.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.json({ success: true, unreadCount });
});
