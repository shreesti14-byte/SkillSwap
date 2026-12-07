/**
 * Development-only demo mentor profile data.
 * Strictly separated from real MongoDB user records and only used when
 * inspecting `/profile/demo` (or `/profile/demo-mentor`) in development.
 */
export const DEMO_MENTORS = {
  demo: {
    _id: 'demo',
    isDemo: true,
    fullName: 'Marcus Chen',
    mode: 'mentor',
    isVerified: true,
    profileImage: '/avatars/marcus-chen.jpg',
    headline: 'Staff Full-Stack Engineer specializing in React, Node.js & Scalable Systems',
    designation: 'Staff Software Engineer',
    company: 'FinScale',
    location: 'San Francisco, CA (Remote)',
    professionOrEducation: 'Staff Software Engineer at FinScale',
    experienceLevel: 'expert',
    yearsOfExperience: 10,
    levelName: 'Master Mentor',
    averageRating: 4.9,
    totalReviews: 2,
    bio: 'Over the past 10 years, I have architected high-traffic SaaS web platforms and led frontend & API engineering teams. I enjoy demystifying React architecture, state management, RESTful Node.js services, and system design for developers preparing to level up.',
    teachingApproach:
      'Hands-on pairing, practical architecture diagrams, and actionable code reviews. Every mentorship starts with a concrete project milestone so you leave each call knowing exactly what to build next.',
    interests: ['React.js', 'Node.js', 'System Design', 'TypeScript', 'MongoDB', 'Web Performance'],
    socialLinks: {
      linkedin: 'https://linkedin.com',
      portfolio: 'https://github.com',
      github: 'https://github.com',
    },
    skillsTaught: [
      {
        _id: 'demo-skill-1',
        name: 'React.js',
        slug: 'react',
        proficiencyLevel: 'advanced',
        yearsOfExperience: 8,
        category: { name: 'Web Development' },
        description: 'Hooks architecture, React Query caching, performance optimization, and clean component composition.',
      },
      {
        _id: 'demo-skill-2',
        name: 'Node.js & MongoDB',
        slug: 'nodejs-express',
        proficiencyLevel: 'advanced',
        yearsOfExperience: 9,
        category: { name: 'Web Development' },
        description: 'Production Express APIs, JWT authentication, schema design, and query indexing.',
      },
      {
        _id: 'demo-skill-3',
        name: 'System Design',
        slug: 'system-design',
        proficiencyLevel: 'advanced',
        yearsOfExperience: 7,
        category: { name: 'Programming' },
        description: 'Caching strategies, rate limiting, queues, and scaling distributed services.',
      },
      {
        _id: 'demo-skill-4',
        name: 'JavaScript & TypeScript',
        slug: 'javascript',
        proficiencyLevel: 'advanced',
        yearsOfExperience: 10,
        category: { name: 'Programming' },
        description: 'Async patterns, type-safe APIs, testing, and maintainable refactoring.',
      },
    ],
    skillsWanted: [
      {
        _id: 'demo-want-1',
        name: 'UI/UX Design',
        slug: 'ui-ux-design',
        proficiencyLevel: 'beginner',
        category: { name: 'UI/UX Design' },
        description: 'Looking to strengthen Figma prototyping and visual hierarchy skills for side projects.',
      },
      {
        _id: 'demo-want-2',
        name: 'Public Speaking',
        slug: 'public-speaking',
        proficiencyLevel: 'intermediate',
        category: { name: 'Communication' },
        description: 'Refining conference talk storytelling and live engineering demos.',
      },
    ],
    experiences: [
      {
        role: 'Staff Software Engineer',
        company: 'FinScale',
        duration: '2022 – Present',
        description: 'Leading web platform architecture, React micro-frontends, and Node.js API gateways serving 2M+ users.',
      },
      {
        role: 'Senior Frontend Engineer',
        company: 'CloudPulse',
        duration: '2018 – 2022',
        description: 'Built real-time observability dashboards and mentored 8 early-career engineers.',
      },
      {
        role: 'Full-Stack Developer',
        company: 'BrightLabs Studio',
        duration: '2015 – 2018',
        description: 'Delivered client SaaS products using React, Express, and MongoDB.',
      },
    ],
    education: [
      {
        degree: 'B.S. in Computer Science',
        institution: 'University of California, Berkeley',
        year: '2015',
      },
    ],
    certifications: [
      {
        name: 'AWS Certified Solutions Architect – Associate',
        issuer: 'Amazon Web Services',
        year: '2023',
      },
    ],
    mentorshipInfo: {
      languages: ['English', 'Mandarin'],
      supportedLevels: ['Beginner', 'Intermediate', 'Advanced'],
      sessionDurations: [30, 45, 60],
      deliveryModes: ['Online Video', 'Async / Chat'],
      responseTime: 'Usually responds within 4 hours',
    },
    availability: {
      days: ['Monday', 'Wednesday', 'Saturday'],
      timeSlots: ['Morning (8am-12pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC-8',
      notes: 'Happy to do live code reviews, architecture teardowns, and mock interviews.',
    },
    bookedSlots: [],
    stats: {
      activeMentorships: 3,
      completedMentorships: 14,
      totalSessionsCompleted: 42,
      totalReviews: 2,
      averageRating: 4.9,
    },
    ratingBreakdown: { 5: 2, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [
      {
        _id: 'demo-rev-1',
        rating: 5,
        createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
        mentorship: { skillName: 'System Design' },
        learner: {
          fullName: 'Ethan Wright',
          profileImage: '/avatars/ethan-wright.jpg',
          headline: 'Software Engineer at CoreBank',
        },
        comment:
          'Marcus broke down caching and rate-limiting trade-offs with crystal clarity. Our mock architecture sessions directly helped me pass my senior loop.',
      },
      {
        _id: 'demo-rev-2',
        rating: 5,
        createdAt: new Date(Date.now() - 18 * 86400000).toISOString(),
        mentorship: { skillName: 'React.js' },
        learner: {
          fullName: 'Aisha Patel',
          profileImage: '/avatars/aisha-patel.jpg',
          headline: 'Junior Frontend Developer',
        },
        comment:
          'Patient, structured, and super practical. He helped me refactor my React Query setup and organize my full-stack project cleanly.',
      },
    ],
    unlockedAchievements: [
      { _id: 'demo-ach-1', name: 'Top Rated Mentor' },
      { _id: 'demo-ach-2', name: '25+ Sessions Completed' },
    ],
  },
};
