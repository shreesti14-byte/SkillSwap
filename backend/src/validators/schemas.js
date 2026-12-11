import { z } from 'zod';

const availabilitySchema = z
  .object({
    days: z
      .array(
        z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
      )
      .optional()
      .default([]),
    timeSlots: z
      .array(
        z.enum([
          'Morning (8am-12pm)',
          'Afternoon (12pm-5pm)',
          'Evening (5pm-9pm)',
          'Night (9pm-11pm)',
        ])
      )
      .optional()
      .default([]),
    timezone: z.string().max(60).optional().default('UTC'),
    notes: z.string().max(250).optional().default(''),
  })
  .optional();

const onboardingSkillSchema = z.object({
  name: z.string().min(2).max(100),
  categoryId: z.string().min(1),
  proficiencyLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  yearsOfExperience: z.coerce.number().min(0).max(50).optional().default(0),
  description: z.string().max(500).optional().default(''),
});

export const signupSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Please provide a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  mode: z.enum(['mentor', 'learner', 'both']).default('learner'),
  profileImage: z.string().max(500).optional().default(''),
  headline: z.string().max(140).optional().default(''),
  bio: z.string().max(1200).optional().default(''),
  professionOrEducation: z.string().max(150).optional().default(''),
  experienceLevel: z
    .enum(['beginner', 'intermediate', 'advanced', 'expert'])
    .optional()
    .default('beginner'),
  yearsOfExperience: z.coerce.number().min(0).max(60).optional().default(0),
  interests: z.array(z.string().max(60)).optional().default([]),
  availability: availabilitySchema,
  teachSkills: z.array(onboardingSkillSchema).optional().default([]),
  learnSkills: z.array(onboardingSkillSchema).optional().default([]),
  referralCode: z.string().max(40).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const googleAuthSchema = z
  .object({
    credential: z.string().min(10).optional(),
    accessToken: z.string().min(10).optional(),
    pendingGoogleToken: z.string().min(10).optional(),
    confirmRole: z.boolean().optional().default(false),
    mode: z.enum(['mentor', 'learner', 'both']).optional().default('learner'),
    referralCode: z.string().max(40).optional().default(''),
  })
  .refine((data) => Boolean(data.credential || data.accessToken || data.pendingGoogleToken), {
    message: 'Google credential, access token, or pending token is required',
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const googleResetPasswordSchema = z.object({
  accessToken: z.string().min(10, 'Google verification token is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const directResetPasswordSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  mode: z.enum(['mentor', 'learner', 'both']).optional(),
  profileImage: z
    .string()
    .max(350000, 'Profile image is too large. Please choose a smaller photo.')
    .refine(
      (val) =>
        !val ||
        val.startsWith('http://') ||
        val.startsWith('https://') ||
        val.startsWith('/') ||
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val),
      'Invalid profile image format'
    )
    .optional(),
  headline: z.string().max(140).optional(),
  designation: z.string().max(120).optional(),
  company: z.string().max(120).optional(),
  location: z.string().max(120).optional(),
  bio: z.string().max(1200).optional(),
  teachingApproach: z.string().max(1000).optional(),
  professionOrEducation: z.string().max(150).optional(),
  experienceLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
  yearsOfExperience: z.coerce.number().min(0).max(60).optional(),
  interests: z.array(z.string().max(60)).optional(),
  availability: availabilitySchema,
  socialLinks: z
    .object({
      linkedin: z.string().max(300).optional().default(''),
      portfolio: z.string().max(300).optional().default(''),
      github: z.string().max(300).optional().default(''),
    })
    .optional(),
  experiences: z
    .array(
      z.object({
        role: z.string().max(120),
        company: z.string().max(120),
        duration: z.string().max(80),
        description: z.string().max(500).optional().default(''),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        degree: z.string().max(150),
        institution: z.string().max(150),
        year: z.string().max(40).optional().default(''),
      })
    )
    .optional(),
  certifications: z
    .array(
      z.object({
        name: z.string().max(150),
        issuer: z.string().max(120).optional().default(''),
        year: z.string().max(40).optional().default(''),
      })
    )
    .optional(),
  mentorshipInfo: z
    .object({
      languages: z.array(z.string().max(50)).optional(),
      supportedLevels: z.array(z.string().max(40)).optional(),
      sessionDurations: z.array(z.coerce.number().min(15).max(240)).optional(),
      deliveryModes: z.array(z.string().max(40)).optional(),
      responseTime: z.string().max(100).optional(),
    })
    .optional(),
});

export const skillSchema = z.object({
  name: z.string().min(2, 'Skill name must be at least 2 characters').max(100),
  type: z.enum(['teach', 'learn']),
  category: z.string().min(1, 'Category is required'),
  description: z.string().max(500).optional().default(''),
  proficiencyLevel: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  yearsOfExperience: z.coerce.number().min(0).max(50).optional().default(0),
});

export const updateSkillSchema = skillSchema.partial();

export const categorySchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300).optional().default(''),
  icon: z.string().max(40).optional().default('Sparkles'),
  isActive: z.boolean().optional().default(true),
});

export const createRequestSchema = z
  .object({
    receiverId: z.string().min(1, 'Mentor ID is required'),
    skillId: z.string().optional().default(''),
    skillName: z.string().max(120).optional().default(''),
    requestType: z.enum(['mentorship', 'skill_exchange']).optional().default('mentorship'),
    offeredSkillId: z.string().optional().nullable(),
    offeredSkillName: z.string().max(120).optional().default(''),
    preferredDate: z.string().max(40).optional().default(''),
    preferredSlot: z.string().max(80).optional().default(''),
    durationMinutes: z.coerce.number().min(15).max(240).optional().default(60),
    meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat', '']).optional().default('Online Video'),
    learningObjective: z
      .string()
      .min(10, 'Learning objective must be at least 10 characters')
      .max(500),
    message: z.string().min(10, 'Personal message must be at least 10 characters').max(1000),
    preferredSchedule: z.string().max(200).optional().default(''),
  })
  .refine((data) => Boolean(data.skillId?.trim() || data.skillName?.trim()), {
    message: 'Please select or enter a skill/topic you want to learn',
  });

export const bookMentorshipSlotSchema = z.object({
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date (YYYY-MM-DD)'),
  preferredSlot: z.string().regex(/^\d{2}:\d{2}$/, 'Select a valid time slot (HH:MM)'),
  durationMinutes: z.coerce.number().min(15).max(240).default(60),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).optional().default('Online Video'),
  title: z.string().max(140).optional().default(''),
  agenda: z.string().max(1000).optional().default(''),
});

export const createCommunitySchema = z.object({
  name: z.string().trim().min(3, 'Community name must be at least 3 characters').max(120),
  subject: z.string().trim().min(2, 'Subject name is required').max(100),
  categoryId: z.string().optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
});

export const createCommunitySessionSchema = z.object({
  title: z.string().trim().min(3, 'Session title must be at least 3 characters').max(140),
  agenda: z.string().trim().max(1000).optional().default(''),
  scheduledDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date/time format',
  }),
  durationMinutes: z.coerce.number().min(15).max(240).default(60),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).optional().default('Online Video'),
  meetingLink: z.string().max(500).optional().default(''),
});

export const createCommunityPostSchema = z.object({
  title: z.string().trim().max(140).optional().default(''),
  content: z.string().trim().min(2, 'Message/post content is required').max(2000),
  postType: z.enum(['discussion', 'announcement', 'notes', 'video']).optional().default('discussion'),
  resourceUrl: z.string().trim().max(500).optional().default(''),
});

export const respondRequestSchema = z.object({
  responseMessage: z.string().max(500).optional().default(''),
});

export const mentorshipMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  messageType: z
    .enum(['message', 'missed_session_update', 'resource_note'])
    .optional()
    .default('message'),
  attachmentUrl: z.string().max(500).optional().default(''),
  attachmentName: z.string().max(150).optional().default(''),
});

export const startConversationSchema = z.object({
  partnerId: z.string().min(1, 'Partner user ID is required'),
});

export const directMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  messageType: z.enum(['text', 'doubt', 'session_note']).optional().default('text'),
});

export const createSessionSchema = z
  .object({
    mentorshipId: z.string().optional().default(''),
    learnerId: z.string().optional().default(''),
    isOpenSlot: z.boolean().optional().default(false),
    skillName: z.string().max(120).optional().default(''),
    title: z.string().min(3, 'Title must be at least 3 characters').max(140),
    agenda: z.string().max(1000).optional().default(''),
    scheduledDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Invalid date/time format',
    }),
    durationMinutes: z.coerce.number().min(15).max(240).default(60),
    meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).optional().default('Online Video'),
    meetingLink: z.string().max(500).optional().default(''),
    meetingDetails: z.string().max(500).optional().default(''),
  })
  .refine((data) => Boolean(data.mentorshipId || data.learnerId || data.isOpenSlot), {
    message: 'Select an active mentorship, a learner, or publish as an open session slot',
  });

export const updateSessionSchema = z.object({
  title: z.string().min(3).max(140).optional(),
  skillName: z.string().max(120).optional(),
  agenda: z.string().max(1000).optional(),
  scheduledDate: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Invalid date/time format' })
    .optional(),
  durationMinutes: z.coerce.number().min(15).max(240).optional(),
  meetingMode: z.enum(['Online Video', 'In-Person', 'Async / Chat']).optional(),
  meetingLink: z.string().max(500).optional(),
  meetingDetails: z.string().max(500).optional(),
  rescheduleReason: z.string().max(300).optional(),
  cancellationReason: z.string().max(300).optional(),
  status: z.enum(['Scheduled', 'Completed', 'Cancelled', 'Rescheduled']).optional(),
});

export const sessionFeedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(5, 'Feedback must be at least 5 characters').max(800),
});

export const createReviewSchema = z.object({
  mentorshipId: z.string().min(1, 'Mentorship ID is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(10, 'Review feedback must be at least 10 characters').max(1000),
});

export const createGoalSchema = z.object({
  title: z.string().min(3, 'Goal title must be at least 3 characters').max(150),
  description: z.string().max(600).optional().default(''),
  targetSkill: z.string().max(100).optional().default(''),
  mentorshipId: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
  milestones: z
    .array(
      z.object({
        title: z.string().min(2).max(200),
        isCompleted: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
});

export const updateGoalSchema = createGoalSchema.partial();

export const createReportSchema = z.object({
  reportedUserId: z.string().min(1, 'Reported user is required'),
  reason: z.enum([
    'spam',
    'harassment',
    'inappropriate_content',
    'misleading_profile',
    'no_show',
    'other',
  ]),
  description: z.string().min(10, 'Please provide at least 10 characters of details').max(1000),
});

export const adminUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export const adminReportUpdateSchema = z.object({
  status: z.enum(['open', 'reviewed', 'resolved', 'dismissed']),
  adminNotes: z.string().max(500).optional().default(''),
});

export const adminCreateUserSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Please provide a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  mode: z.enum(['mentor', 'learner', 'both']).default('mentor'),
  headline: z.string().max(140).optional().default(''),
  professionOrEducation: z.string().max(150).optional().default(''),
  experienceLevel: z
    .enum(['beginner', 'intermediate', 'advanced', 'expert'])
    .optional()
    .default('intermediate'),
  yearsOfExperience: z.coerce.number().min(0).max(60).optional().default(0),
});

export const adminUpdateUserModeSchema = z.object({
  mode: z.enum(['mentor', 'learner', 'both']),
});

export const adminResolveWorkSchema = z.object({
  status: z.enum(['Completed', 'Cancelled']),
});

export const adminCreditAdjustSchema = z.object({
  userId: z.string().min(1, 'Target user ID is required'),
  amount: z.coerce.number().int().min(1).max(10000),
  direction: z.enum(['credit', 'debit']),
  reason: z.string().min(5, 'Audit reason must be at least 5 characters').max(300),
});

export const adminRewardRulesSchema = z.object({
  rules: z.array(
    z.object({
      _id: z.string().optional(),
      activity: z.string().min(1),
      creditAmount: z.coerce.number().int().min(0).max(5000),
      isActive: z.boolean(),
    })
  ),
});

export const adminLevelConfigsSchema = z.object({
  levels: z.array(
    z.object({
      _id: z.string().optional(),
      slug: z.string().min(1),
      name: z.string().min(2).max(60),
      minCredits: z.coerce.number().int().min(0),
      maxCredits: z.coerce.number().int().min(0).nullable(),
    })
  ),
});

export const adminAchievementsSchema = z.object({
  achievements: z.array(
    z.object({
      _id: z.string().optional(),
      key: z.string().min(1),
      name: z.string().min(2).max(80),
      description: z.string().min(5).max(250),
      isActive: z.boolean(),
      target: z.coerce.number().int().min(1).max(1000).optional(),
    })
  ),
});

export const createWorkshopSchema = z.object({
  title: z.string().min(3).max(140),
  description: z.string().min(10).max(800),
  scheduledDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid scheduled date',
  }),
  durationMinutes: z.coerce.number().min(30).max(240).default(90),
  creditCost: z.coerce.number().int().min(0).max(1000).default(50),
  capacity: z.coerce.number().int().min(1).max(500).default(30),
  meetingLink: z.string().max(500).optional().default(''),
});

