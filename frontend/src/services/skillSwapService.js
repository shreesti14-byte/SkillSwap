import { api } from './api';

export const userService = {
  getPlatformStats: async () => (await api.get('/users/stats/platform')).data,
  getUsers: async (params) => (await api.get('/users', { params })).data,
  getUserById: async (id) => (await api.get(`/users/${id}`)).data,
  updateProfile: async (payload) => (await api.put('/users/profile', payload)).data,
  getRecommendedMentors: async (limit = 6) =>
    (await api.get('/users/recommended', { params: { limit } })).data,
};

export const skillService = {
  getCategories: async (params) => (await api.get('/categories', { params })).data,
  createCategory: async (payload) => (await api.post('/categories', payload)).data,
  updateCategory: async (id, payload) => (await api.put(`/categories/${id}`, payload)).data,
  deleteCategory: async (id) => (await api.delete(`/categories/${id}`)).data,
  getSkills: async (params) => (await api.get('/skills', { params })).data,
  getSkillDetail: async (idOrSlug) => (await api.get(`/skills/${idOrSlug}`)).data,
  createSkill: async (payload) => (await api.post('/skills', payload)).data,
  updateSkill: async (id, payload) => (await api.put(`/skills/${id}`, payload)).data,
  deleteSkill: async (id) => (await api.delete(`/skills/${id}`)).data,
};

export const requestService = {
  createRequest: async (payload) => (await api.post('/requests', payload)).data,
  getSent: async (status) =>
    (await api.get('/requests/sent', { params: status ? { status } : {} })).data,
  getReceived: async (status) =>
    (await api.get('/requests/received', { params: status ? { status } : {} })).data,
  accept: async (id, responseMessage = '') =>
    (await api.patch(`/requests/${id}/accept`, { responseMessage })).data,
  reject: async (id, responseMessage = '') =>
    (await api.patch(`/requests/${id}/reject`, { responseMessage })).data,
  cancel: async (id) => (await api.patch(`/requests/${id}/cancel`)).data,
};

export const mentorshipService = {
  getAll: async (params) => (await api.get('/mentorships', { params })).data,
  getById: async (id) => (await api.get(`/mentorships/${id}`)).data,
  getMessages: async (id) => (await api.get(`/mentorships/${id}/messages`)).data,
  postMessage: async (id, payload) =>
    (await api.post(`/mentorships/${id}/messages`, payload)).data,
  bookSlot: async (id, payload) =>
    (await api.post(`/mentorships/${id}/book-session`, payload)).data,
  complete: async (id) => (await api.patch(`/mentorships/${id}/complete`)).data,
  cancel: async (id) => (await api.patch(`/mentorships/${id}/cancel`)).data,
};

export const sessionService = {
  getAll: async (params) => (await api.get('/sessions', { params })).data,
  create: async (payload) => (await api.post('/sessions', payload)).data,
  claim: async (id) => (await api.post(`/sessions/${id}/claim`)).data,
  confirmBooking: async (id) => (await api.patch(`/sessions/${id}/confirm-booking`)).data,
  submitFeedback: async (id, payload) => (await api.post(`/sessions/${id}/feedback`, payload)).data,
  getQuiz: async (id) => (await api.get(`/sessions/${id}/quiz`)).data,
  submitQuiz: async (id, answers) => (await api.post(`/sessions/${id}/quiz`, { answers })).data,
  update: async (id, payload) => (await api.put(`/sessions/${id}`, payload)).data,
  cancel: async (id, cancellationReason = '') =>
    (await api.delete(`/sessions/${id}`, { data: { cancellationReason } })).data,
};

export const practiceService = {
  getCatalog: async (params) => (await api.get('/practice', { params })).data,
  getById: async (id) => (await api.get(`/practice/${id}`)).data,
  submit: async (id, payload) => (await api.post(`/practice/${id}/submit`, payload)).data,
};

export const communityService = {
  getAll: async (params) => (await api.get('/communities', { params })).data,
  create: async (payload) => (await api.post('/communities', payload)).data,
  getById: async (id) => (await api.get(`/communities/${id}`)).data,
  join: async (id) => (await api.post(`/communities/${id}/join`)).data,
  leave: async (id) => (await api.post(`/communities/${id}/leave`)).data,
  createSession: async (id, payload) =>
    (await api.post(`/communities/${id}/sessions`, payload)).data,
  joinSession: async (id, sessionId) =>
    (await api.post(`/communities/${id}/sessions/${sessionId}/join`)).data,
  updateSessionStatus: async (id, sessionId, status) =>
    (await api.patch(`/communities/${id}/sessions/${sessionId}/status`, { status })).data,
  createPost: async (id, payload) =>
    (await api.post(`/communities/${id}/posts`, payload)).data,
};

export const walletService = {
  getWallet: async () => (await api.get('/wallet')).data,
  getTransactions: async (params) => (await api.get('/wallet/transactions', { params })).data,
};

export const rewardsService = {
  getOverview: async () => (await api.get('/rewards')).data,
  getAchievements: async () => (await api.get('/rewards/achievements')).data,
  getMyAchievements: async () => (await api.get('/rewards/my-achievements')).data,
  bookWorkshop: async (id) => (await api.post(`/rewards/workshops/${id}/book`)).data,
  unlockResource: async (id) => (await api.post(`/rewards/resources/${id}/unlock`)).data,
};

export const leaderboardService = {
  getLeaderboard: async (params) => (await api.get('/leaderboard', { params })).data,
};

export const chatService = {
  getUnreadCount: async () => (await api.get('/chat/unread-count')).data,
  getContacts: async (search = '') =>
    (await api.get('/chat/contacts', { params: search ? { search } : {} })).data,
  getConversations: async () => (await api.get('/chat/conversations')).data,
  startConversation: async (partnerId) =>
    (await api.post('/chat/conversations', { partnerId })).data,
  getMessages: async (conversationId) =>
    (await api.get(`/chat/conversations/${conversationId}/messages`)).data,
  sendMessage: async (conversationId, payload) =>
    (await api.post(`/chat/conversations/${conversationId}/messages`, payload)).data,
  markRead: async (conversationId) =>
    (await api.patch(`/chat/conversations/${conversationId}/read`)).data,
};

export const engagementService = {
  getMyReviews: async () => (await api.get('/reviews/my')).data,
  getReviewsForUser: async (userId) => (await api.get(`/reviews/${userId}`)).data,
  createReview: async (payload) => (await api.post('/reviews', payload)).data,

  getNotifications: async () => (await api.get('/notifications')).data,
  markNotificationRead: async (id) => (await api.patch(`/notifications/${id}/read`)).data,
  markAllNotificationsRead: async () => (await api.patch('/notifications/read-all')).data,

  getSavedMentors: async () => (await api.get('/saved-mentors')).data,
  saveMentor: async (mentorId) => (await api.post(`/saved-mentors/${mentorId}`)).data,
  removeSavedMentor: async (mentorId) => (await api.delete(`/saved-mentors/${mentorId}`)).data,

  getGoals: async (params) => (await api.get('/goals', { params })).data,
  createGoal: async (payload) => (await api.post('/goals', payload)).data,
  updateGoal: async (id, payload) => (await api.put(`/goals/${id}`, payload)).data,
  toggleMilestone: async (goalId, milestoneId) =>
    (await api.patch(`/goals/${goalId}/milestones/${milestoneId}`)).data,
  deleteGoal: async (id) => (await api.delete(`/goals/${id}`)).data,

  getResources: async (params) => (await api.get('/resources', { params })).data,
  createResource: async (formDataOrPayload) => {
    const isFormData = formDataOrPayload instanceof FormData;
    return (
      await api.post('/resources', formDataOrPayload, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      })
    ).data;
  },
  deleteResource: async (id) => (await api.delete(`/resources/${id}`)).data,

  createReport: async (payload) => (await api.post('/reports', payload)).data,
};

export const adminService = {
  getDashboard: async () => (await api.get('/admin/dashboard')).data,
  getUsers: async (params) => (await api.get('/admin/users', { params })).data,
  createUser: async (payload) => (await api.post('/admin/users', payload)).data,
  updateUserStatus: async (id, status) =>
    (await api.patch(`/admin/users/${id}/status`, { status })).data,
  updateUserMode: async (id, mode) =>
    (await api.patch(`/admin/users/${id}/mode`, { mode })).data,
  deleteUser: async (id) => (await api.delete(`/users/${id}`)).data,
  getActivity: async () => (await api.get('/admin/activity')).data,
  resolveMentorship: async (id, status) =>
    (await api.patch(`/admin/mentorships/${id}/status`, { status })).data,
  resolveSession: async (id, status) =>
    (await api.patch(`/admin/sessions/${id}/status`, { status })).data,
  getReports: async (params) => (await api.get('/admin/reports', { params })).data,
  updateReport: async (id, payload) => (await api.patch(`/admin/reports/${id}`, payload)).data,
  removeContent: async (type, id) => (await api.delete(`/admin/content/${type}/${id}`)).data,

  getCreditsOverview: async () => (await api.get('/admin/credits/overview')).data,
  getCreditTransactions: async (params) =>
    (await api.get('/admin/credits/transactions', { params })).data,
  adjustCredits: async (payload) => (await api.post('/admin/credits/adjust', payload)).data,
  updateRewardRules: async (rules) => (await api.put('/admin/reward-rules', { rules })).data,
  updateLevels: async (levels) => (await api.put('/admin/levels', { levels })).data,
  updateAchievements: async (achievements) =>
    (await api.put('/admin/achievements', { achievements })).data,
  createWorkshop: async (payload) => (await api.post('/admin/workshops', payload)).data,
};
