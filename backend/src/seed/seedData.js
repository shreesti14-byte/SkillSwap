import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import SkillCategory from '../models/SkillCategory.js';
import Skill from '../models/Skill.js';
import MentorshipRequest from '../models/MentorshipRequest.js';
import Mentorship from '../models/Mentorship.js';
import Session from '../models/Session.js';
import Review from '../models/Review.js';
import Notification from '../models/Notification.js';
import SavedMentor from '../models/SavedMentor.js';
import LearningGoal from '../models/LearningGoal.js';
import Resource from '../models/Resource.js';
import Report from '../models/Report.js';
import Wallet from '../models/Wallet.js';
import Transaction from '../models/Transaction.js';
import RewardRule from '../models/RewardRule.js';
import LevelConfig from '../models/LevelConfig.js';
import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import Workshop from '../models/Workshop.js';
import { slugify } from '../utils/slugify.js';
import { ensureDefaultsInitialized } from '../services/gamificationSeedService.js';
import { awardCredits, checkAndAwardProfileCompletion, getOrCreateWallet, spendCredits } from '../services/creditService.js';
import { evaluateUserAchievements } from '../services/achievementService.js';

const DEMO_PASSWORD = process.env.DEMO_ACCOUNT_PASSWORD || 'SkillSwapDemo123!';

const CATEGORIES = [
  {
    name: 'Programming',
    description: 'Core computer science, algorithms, data structures, Python, Go, Java, and Rust.',
    icon: 'Terminal',
  },
  {
    name: 'Web Development',
    description: 'Modern frontend, backend, REST/GraphQL APIs, React, Node.js, and full-stack architecture.',
    icon: 'Code2',
  },
  {
    name: 'Data Science',
    description: 'Data analysis, SQL, Pandas, visualization, statistics, and experimentation.',
    icon: 'BarChart3',
  },
  {
    name: 'AI/ML',
    description: 'Machine learning, deep learning, NLP, LLM engineering, and model evaluation.',
    icon: 'BrainCircuit',
  },
  {
    name: 'Cloud Computing',
    description: 'AWS, GCP, Azure, Docker, Kubernetes, CI/CD, and DevOps practices.',
    icon: 'Cloud',
  },
  {
    name: 'UI/UX Design',
    description: 'Product design, Figma, design systems, user research, and accessibility.',
    icon: 'Palette',
  },
  {
    name: 'Communication',
    description: 'Public speaking, technical writing, stakeholder alignment, and leadership.',
    icon: 'MessageSquare',
  },
  {
    name: 'Career Development',
    description: 'Interview prep, portfolio reviews, resume strategy, and career transitions.',
    icon: 'Briefcase',
  },
  {
    name: 'Business and Marketing',
    description: 'Product strategy, growth marketing, SaaS analytics, and founder mentorship.',
    icon: 'TrendingUp',
  },
];

const USERS_DATA = [
  {
    fullName: 'Elena Vance',
    email: 'admin@skillswap.demo',
    role: 'admin',
    mode: 'mentor',
    headline: 'Platform Operations Lead & Engineering Coach',
    bio: 'Supporting the SkillSwap community by fostering high-trust mentorship, curating skill tracks, and coaching engineering managers.',
    professionOrEducation: 'VP of Community, SkillSwap',
    experienceLevel: 'expert',
    yearsOfExperience: 12,
    interests: ['Engineering Leadership', 'Mentorship Programs', 'System Design'],
    availability: {
      days: ['Tuesday', 'Thursday'],
      timeSlots: ['Afternoon (12pm-5pm)'],
      timezone: 'UTC-5',
      notes: 'Available for community governance and leadership coaching.',
    },
    profileImage: '/avatars/elena-vance.jpg',
  },
  {
    fullName: 'Marcus Chen',
    email: 'mentor@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Staff Full-Stack Engineer specializing in React & Node.js',
    designation: 'Staff Software Engineer',
    company: 'FinScale',
    location: 'San Francisco, CA (Remote)',
    bio: '10 years building scalable web applications. I love helping developers master React architecture, state management, and clean REST APIs without unnecessary over-engineering.',
    teachingApproach:
      'I believe in hands-on code reviews, architecture diagrams over slides, and breaking complex production problems into clear weekly milestones.',
    professionOrEducation: 'Staff Software Engineer at FinScale',
    experienceLevel: 'expert',
    yearsOfExperience: 10,
    interests: ['React', 'Node.js', 'System Design', 'TypeScript', 'Web Performance'],
    socialLinks: {
      linkedin: 'https://linkedin.com/in/marcus-chen-dev',
      portfolio: 'https://marcuschen.dev',
      github: 'https://github.com/marcuschen',
    },
    experiences: [
      {
        role: 'Staff Software Engineer',
        company: 'FinScale',
        duration: '2022 – Present',
        description: 'Leading core web platform architecture, React micro-frontends, and high-throughput Node.js API gateways serving 2M+ monthly active users.',
      },
      {
        role: 'Senior Frontend Engineer',
        company: 'CloudPulse',
        duration: '2018 – 2022',
        description: 'Built real-time observability dashboards with React Query, TypeScript, and design system primitives; mentored 8 junior engineers.',
      },
      {
        role: 'Full-Stack Developer',
        company: 'BrightLabs Studio',
        duration: '2015 – 2018',
        description: 'Shipped end-to-end SaaS applications using React, Express, PostgreSQL, and MongoDB.',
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
      timeSlots: ['Evening (5pm-9pm)', 'Morning (8am-12pm)'],
      timezone: 'UTC-8',
      notes: 'Happy to do live code reviews and mock technical interviews.',
    },
    profileImage: '/avatars/marcus-chen.jpg',
  },
  {
    fullName: 'Aisha Patel',
    email: 'learner@skillswap.demo',
    role: 'user',
    mode: 'learner',
    headline: 'Junior Frontend Developer transitioning into Full-Stack Engineering',
    bio: 'Computer Science graduate working on my first SaaS portfolio projects. Excited to sharpen my React, backend API, and cloud deployment skills with experienced mentors.',
    professionOrEducation: 'B.S. Computer Science • Junior Developer',
    experienceLevel: 'beginner',
    yearsOfExperience: 1,
    interests: ['React', 'Node.js', 'UI/UX Design', 'System Design', 'Interview Prep'],
    availability: {
      days: ['Monday', 'Wednesday', 'Friday', 'Saturday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC+5:30',
      notes: 'Flexible on weekday evenings and weekends.',
    },
    profileImage: '/avatars/aisha-patel.jpg',
  },
  {
    fullName: 'Dr. Sofia Alvarez',
    email: 'sofia.alvarez@skillswap.demo',
    role: 'user',
    mode: 'both',
    headline: 'Principal ML Scientist & AI Product Mentor',
    designation: 'Principal ML Scientist',
    company: 'NeuralCore',
    location: 'Madrid, Spain (Remote)',
    bio: 'PhD in Machine Learning. I mentor engineers on applied NLP, PyTorch, and MLOps while looking to learn executive storytelling and product marketing.',
    teachingApproach:
      'Project-driven mentorship combining intuition-first math explanations with reproducible Python notebooks and production evaluation metrics.',
    professionOrEducation: 'Principal ML Scientist at NeuralCore',
    experienceLevel: 'expert',
    yearsOfExperience: 9,
    interests: ['Machine Learning', 'LLM Engineering', 'Python', 'Public Speaking'],
    socialLinks: {
      linkedin: 'https://linkedin.com/in/sofia-alvarez-ml',
      portfolio: 'https://sofiaalvarez.ai',
    },
    experiences: [
      {
        role: 'Principal ML Scientist',
        company: 'NeuralCore',
        duration: '2021 – Present',
        description: 'Architected enterprise RAG evaluation pipelines and domain-adapted transformer models.',
      },
      {
        role: 'Senior Applied Scientist',
        company: 'DataSense Europe',
        duration: '2018 – 2021',
        description: 'Deployed NLP classification and recommendation engines in Python & PyTorch.',
      },
    ],
    education: [
      {
        degree: 'Ph.D. in Machine Learning',
        institution: 'ETH Zurich',
        year: '2018',
      },
    ],
    certifications: [
      {
        name: 'Deep Learning Specialization',
        issuer: 'DeepLearning.AI',
        year: '2021',
      },
    ],
    mentorshipInfo: {
      languages: ['English', 'Spanish'],
      supportedLevels: ['Intermediate', 'Advanced'],
      sessionDurations: [45, 60],
      deliveryModes: ['Online Video'],
      responseTime: 'Usually responds within 12 hours',
    },
    availability: {
      days: ['Tuesday', 'Thursday', 'Sunday'],
      timeSlots: ['Afternoon (12pm-5pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC+1',
      notes: 'Prefer structured 4-week project-based mentorships.',
    },
    profileImage: '/avatars/sofia-alvarez.jpg',
  },
  {
    fullName: 'Liam OConnor',
    email: 'liam.oconnor@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Lead Product Designer • Design Systems & Figma',
    designation: 'Lead Product Designer',
    company: 'CraftFlow',
    location: 'London, UK (Hybrid)',
    bio: 'Previously at two YC startups. I guide aspiring designers and frontend engineers through Figma workflows, component libraries, and user research.',
    teachingApproach:
      'Portfolio critiques, live Figma auto-layout pairing, and practical usability testing frameworks you can apply immediately.',
    professionOrEducation: 'Lead Product Designer at CraftFlow',
    experienceLevel: 'advanced',
    yearsOfExperience: 7,
    interests: ['Figma', 'Design Systems', 'Accessibility', 'User Research'],
    socialLinks: {
      linkedin: 'https://linkedin.com/in/liam-oconnor-ux',
      portfolio: 'https://liamoconnor.design',
    },
    experiences: [
      {
        role: 'Lead Product Designer',
        company: 'CraftFlow',
        duration: '2022 – Present',
        description: 'Scaling multi-product design system tokens and leading UX research across core SaaS workflows.',
      },
      {
        role: 'Senior Product Designer',
        company: 'PulseYC',
        duration: '2019 – 2022',
        description: 'Redesigned onboarding and analytics experiences, improving activation by 34%.',
      },
    ],
    education: [
      {
        degree: 'B.Des. in Interaction Design',
        institution: 'University of the Arts London',
        year: '2017',
      },
    ],
    mentorshipInfo: {
      languages: ['English'],
      supportedLevels: ['Beginner', 'Intermediate', 'Advanced'],
      sessionDurations: [30, 45, 60],
      deliveryModes: ['Online Video', 'In-Person'],
      responseTime: 'Usually responds same day',
    },
    availability: {
      days: ['Tuesday', 'Thursday', 'Saturday'],
      timeSlots: ['Morning (8am-12pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC+0',
      notes: 'Bring a portfolio piece or case study for our first call.',
    },
    profileImage: '/avatars/liam-oconnor.jpg',
  },
  {
    fullName: 'Priya Nair',
    email: 'priya.nair@skillswap.demo',
    role: 'user',
    mode: 'both',
    headline: 'Cloud Solutions Architect (AWS & Kubernetes) learning AI/ML',
    bio: 'Certified AWS Solutions Architect with 8 years in infrastructure automation. Teaching Docker, Kubernetes, and Terraform while learning ML engineering.',
    professionOrEducation: 'Senior Cloud Architect at CloudGrid',
    experienceLevel: 'advanced',
    yearsOfExperience: 8,
    interests: ['AWS', 'Kubernetes', 'Docker', 'Machine Learning', 'Python'],
    availability: {
      days: ['Monday', 'Wednesday', 'Sunday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC+5:30',
      notes: 'Can walk through production cloud architectures.',
    },
    profileImage: '/avatars/priya-nair.jpg',
  },
  {
    fullName: 'Daniel Kim',
    email: 'daniel.kim@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Senior Data Scientist • SQL, Experimentation & Analytics',
    bio: 'Turning messy data into clear product decisions. I mentor analysts and career switchers on SQL mastery, Python Pandas, and A/B testing.',
    professionOrEducation: 'Senior Data Scientist at MetricPulse',
    experienceLevel: 'advanced',
    yearsOfExperience: 6,
    interests: ['SQL', 'Data Visualization', 'Python', 'A/B Testing'],
    availability: {
      days: ['Wednesday', 'Friday', 'Saturday'],
      timeSlots: ['Afternoon (12pm-5pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC-5',
      notes: 'Happy to review analytics take-home assignments.',
    },
    profileImage: '/avatars/daniel-kim.jpg',
  },
  {
    fullName: 'Maya Brooks',
    email: 'maya.brooks@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Executive Communication Coach & Tech Hiring Advisor',
    bio: 'Former technical recruiter and communications director. I help engineers ace behavioral interviews, structure system design explanations, and negotiate offers.',
    professionOrEducation: 'Career & Communication Coach',
    experienceLevel: 'expert',
    yearsOfExperience: 11,
    interests: ['Public Speaking', 'Technical Writing', 'Interview Prep', 'Leadership'],
    availability: {
      days: ['Monday', 'Tuesday', 'Thursday'],
      timeSlots: ['Morning (8am-12pm)', 'Afternoon (12pm-5pm)'],
      timezone: 'UTC-5',
      notes: 'Mock behavioral interviews and resume teardowns welcome.',
    },
    profileImage: '/avatars/maya-brooks.jpg',
  },
  {
    fullName: 'Noah Lindqvist',
    email: 'noah.lindqvist@skillswap.demo',
    role: 'user',
    mode: 'both',
    headline: 'Backend Systems Engineer (Go & PostgreSQL) learning UI/UX',
    bio: 'Love distributed systems, concurrency, and database internals. Looking to pair up with a design mentor while mentoring junior devs on Go and API design.',
    professionOrEducation: 'Senior Backend Engineer at NordicPay',
    experienceLevel: 'advanced',
    yearsOfExperience: 6,
    interests: ['Go', 'System Design', 'Databases', 'Figma', 'UI/UX Design'],
    availability: {
      days: ['Tuesday', 'Friday', 'Saturday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC+1',
      notes: 'Open to async code reviews plus weekly 45-min calls.',
    },
    profileImage: '/avatars/noah-lindqvist.jpg',
  },
  {
    fullName: 'Zara Mensah',
    email: 'zara.mensah@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Growth Marketing Lead & B2B SaaS Strategist',
    bio: 'Scaled two SaaS products from seed to Series B. Mentoring technical founders and builders on positioning, content engines, and product launches.',
    professionOrEducation: 'Head of Growth at LaunchPad HQ',
    experienceLevel: 'advanced',
    yearsOfExperience: 8,
    interests: ['Growth Marketing', 'Product Strategy', 'Copywriting', 'SaaS Metrics'],
    availability: {
      days: ['Wednesday', 'Thursday'],
      timeSlots: ['Afternoon (12pm-5pm)'],
      timezone: 'UTC+0',
      notes: 'Best suited for indie makers and product builders.',
    },
    profileImage: '/avatars/zara-mensah.jpg',
  },
  {
    fullName: 'Lucas Fernandez',
    email: 'lucas.fernandez@skillswap.demo',
    role: 'user',
    mode: 'learner',
    headline: 'Aspiring Data Analyst & Python Enthusiast',
    bio: 'Business graduate pivoting into data analytics. Currently practicing SQL queries, Excel modeling, and Python data cleaning.',
    professionOrEducation: 'Business Analyst at RetailHub',
    experienceLevel: 'beginner',
    yearsOfExperience: 2,
    interests: ['SQL', 'Data Visualization', 'Python', 'Career Development'],
    availability: {
      days: ['Monday', 'Wednesday', 'Saturday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC-3',
      notes: 'Eager to learn through real datasets.',
    },
    profileImage: '/avatars/lucas-fernandez.jpg',
  },
  {
    fullName: 'Hannah Park',
    email: 'hannah.park@skillswap.demo',
    role: 'user',
    mode: 'both',
    headline: 'Frontend Engineer teaching Tailwind & CSS • Learning Cloud',
    bio: 'Passionate about accessible, responsive interfaces and component architecture. Hoping to learn AWS and Docker deployment workflows.',
    professionOrEducation: 'Frontend Engineer at PixelWorks',
    experienceLevel: 'intermediate',
    yearsOfExperience: 4,
    interests: ['React', 'Tailwind CSS', 'AWS', 'Docker', 'Accessibility'],
    availability: {
      days: ['Tuesday', 'Thursday', 'Sunday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC-8',
      notes: 'Happy to exchange frontend feedback anytime.',
    },
    profileImage: '/avatars/hannah-park.jpg',
  },
  {
    fullName: 'Omar Farooq',
    email: 'omar.farooq@skillswap.demo',
    role: 'user',
    mode: 'learner',
    headline: 'CS Undergraduate exploring AI/ML & Cloud Engineering',
    bio: 'Final-year university student building capstone projects in NLP and cloud microservices.',
    professionOrEducation: 'B.Tech Computer Engineering Student',
    experienceLevel: 'beginner',
    yearsOfExperience: 1,
    interests: ['Machine Learning', 'Python', 'Docker', 'Interview Prep'],
    availability: {
      days: ['Friday', 'Saturday', 'Sunday'],
      timeSlots: ['Afternoon (12pm-5pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC+4',
      notes: 'Most available Friday through Sunday.',
    },
    profileImage: '/avatars/omar-farooq.jpg',
  },
  {
    fullName: 'Chloe Martin',
    email: 'chloe.martin@skillswap.demo',
    role: 'user',
    mode: 'mentor',
    headline: 'Senior Security & DevOps Engineer',
    bio: 'Helping teams ship safely with automated CI/CD, GitHub Actions, container hardening, and observability.',
    professionOrEducation: 'Staff DevOps Engineer at ShieldOps',
    experienceLevel: 'expert',
    yearsOfExperience: 9,
    interests: ['CI/CD', 'Kubernetes', 'AWS', 'Security'],
    availability: {
      days: ['Monday', 'Thursday'],
      timeSlots: ['Morning (8am-12pm)', 'Evening (5pm-9pm)'],
      timezone: 'UTC+1',
      notes: 'Great for hands-on pipeline debugging.',
    },
    profileImage: '/avatars/chloe-martin.jpg',
  },
  {
    fullName: 'Ethan Wright',
    email: 'ethan.wright@skillswap.demo',
    role: 'user',
    mode: 'learner',
    headline: 'Mid-level Backend Dev preparing for Senior Interviews',
    bio: 'Working with Java and Spring Boot for 3 years. Looking for guidance on distributed system design and technical leadership.',
    professionOrEducation: 'Software Engineer at CoreBank',
    experienceLevel: 'intermediate',
    yearsOfExperience: 3,
    interests: ['System Design', 'Interview Prep', 'Go', 'Public Speaking'],
    availability: {
      days: ['Tuesday', 'Saturday'],
      timeSlots: ['Evening (5pm-9pm)'],
      timezone: 'UTC-5',
      notes: 'Focused on system design mock sessions.',
    },
    profileImage: '/avatars/ethan-wright.jpg',
  },
  {
    fullName: 'Nadia Kowalski',
    email: 'nadia.kowalski@skillswap.demo',
    role: 'user',
    mode: 'learner',
    headline: 'Graphic Designer transitioning to Product & UX Design',
    bio: '5 years in brand design, now building interactive SaaS prototypes in Figma and learning user research.',
    professionOrEducation: 'Visual Designer at StudioNorth',
    experienceLevel: 'intermediate',
    yearsOfExperience: 5,
    interests: ['Figma', 'Design Systems', 'User Research', 'Growth Marketing'],
    availability: {
      days: ['Monday', 'Wednesday', 'Thursday'],
      timeSlots: ['Afternoon (12pm-5pm)'],
      timezone: 'UTC+2',
      notes: 'Looking for portfolio critiques and UX mentorship.',
    },
    profileImage: '/avatars/nadia-kowalski.jpg',
  },
];

const USER_SKILLS_MAP = {
  'admin@skillswap.demo': [
    { name: 'Engineering Leadership', type: 'teach', category: 'Career Development', proficiencyLevel: 'expert', yearsOfExperience: 10, description: 'Coaching tech leads and first-time engineering managers.' },
  ],
  'mentor@skillswap.demo': [
    { name: 'React', type: 'teach', category: 'Web Development', proficiencyLevel: 'expert', yearsOfExperience: 8, description: 'Component architecture, React Query, hooks, and performance tuning.' },
    { name: 'Node.js & Express', type: 'teach', category: 'Web Development', proficiencyLevel: 'expert', yearsOfExperience: 9, description: 'REST APIs, JWT auth, MongoDB modeling, and production scaling.' },
    { name: 'System Design', type: 'teach', category: 'Programming', proficiencyLevel: 'advanced', yearsOfExperience: 7, description: 'Designing resilient distributed web backends and caching layers.' },
  ],
  'learner@skillswap.demo': [
    { name: 'React', type: 'learn', category: 'Web Development', proficiencyLevel: 'beginner', yearsOfExperience: 1, description: 'Want to master state management, routing, and clean patterns.' },
    { name: 'Node.js & Express', type: 'learn', category: 'Web Development', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Learning REST APIs and MongoDB backend architecture.' },
    { name: 'Interview Prep', type: 'learn', category: 'Career Development', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Preparing for junior full-stack technical interviews.' },
  ],
  'sofia.alvarez@skillswap.demo': [
    { name: 'Machine Learning', type: 'teach', category: 'AI/ML', proficiencyLevel: 'expert', yearsOfExperience: 9, description: 'Supervised learning, feature engineering, and production ML workflows.' },
    { name: 'LLM Engineering', type: 'teach', category: 'AI/ML', proficiencyLevel: 'expert', yearsOfExperience: 4, description: 'RAG pipelines, evaluation harnesses, and prompt reliability.' },
    { name: 'Python', type: 'teach', category: 'Programming', proficiencyLevel: 'expert', yearsOfExperience: 10, description: 'Clean scientific and production Python codebases.' },
    { name: 'Product Strategy', type: 'learn', category: 'Business and Marketing', proficiencyLevel: 'beginner', yearsOfExperience: 1, description: 'Want to learn go-to-market positioning for AI products.' },
  ],
  'liam.oconnor@skillswap.demo': [
    { name: 'Figma & Prototyping', type: 'teach', category: 'UI/UX Design', proficiencyLevel: 'expert', yearsOfExperience: 7, description: 'Auto-layout, interactive prototypes, and design handoff.' },
    { name: 'Design Systems', type: 'teach', category: 'UI/UX Design', proficiencyLevel: 'advanced', yearsOfExperience: 5, description: 'Tokens, accessible component specs, and multi-brand theming.' },
    { name: 'User Research', type: 'teach', category: 'UI/UX Design', proficiencyLevel: 'advanced', yearsOfExperience: 6, description: 'Usability testing and synthesizing customer interviews.' },
  ],
  'priya.nair@skillswap.demo': [
    { name: 'AWS Architecture', type: 'teach', category: 'Cloud Computing', proficiencyLevel: 'expert', yearsOfExperience: 8, description: 'ECS, Lambda, VPC networking, IAM security, and cost optimization.' },
    { name: 'Docker & Kubernetes', type: 'teach', category: 'Cloud Computing', proficiencyLevel: 'advanced', yearsOfExperience: 6, description: 'Containerization, Helm charts, and cluster troubleshooting.' },
    { name: 'Machine Learning', type: 'learn', category: 'AI/ML', proficiencyLevel: 'beginner', yearsOfExperience: 1, description: 'Transitioning cloud skills into MLOps and model serving.' },
  ],
  'daniel.kim@skillswap.demo': [
    { name: 'SQL & Data Modeling', type: 'teach', category: 'Data Science', proficiencyLevel: 'expert', yearsOfExperience: 6, description: 'Window functions, query optimization, and warehouse modeling.' },
    { name: 'Data Visualization', type: 'teach', category: 'Data Science', proficiencyLevel: 'advanced', yearsOfExperience: 5, description: 'Executive dashboards, storytelling with charts, and metrics.' },
    { name: 'Python for Data Analysis', type: 'teach', category: 'Data Science', proficiencyLevel: 'advanced', yearsOfExperience: 6, description: 'Pandas, NumPy, and reproducible notebook workflows.' },
  ],
  'maya.brooks@skillswap.demo': [
    { name: 'Public Speaking', type: 'teach', category: 'Communication', proficiencyLevel: 'expert', yearsOfExperience: 11, description: 'Confident conference talks, demos, and executive updates.' },
    { name: 'Technical Writing', type: 'teach', category: 'Communication', proficiencyLevel: 'expert', yearsOfExperience: 9, description: 'RFCs, architecture docs, and clear async communication.' },
    { name: 'Interview Prep', type: 'teach', category: 'Career Development', proficiencyLevel: 'expert', yearsOfExperience: 10, description: 'Behavioral storytelling, resume positioning, and salary negotiation.' },
  ],
  'noah.lindqvist@skillswap.demo': [
    { name: 'Go (Golang)', type: 'teach', category: 'Programming', proficiencyLevel: 'advanced', yearsOfExperience: 6, description: 'Idiomatic Go services, concurrency patterns, and gRPC.' },
    { name: 'System Design', type: 'teach', category: 'Programming', proficiencyLevel: 'advanced', yearsOfExperience: 5, description: 'High-throughput backends, queues, and database partitioning.' },
    { name: 'Figma & Prototyping', type: 'learn', category: 'UI/UX Design', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Want to design cleaner side-project interfaces.' },
  ],
  'zara.mensah@skillswap.demo': [
    { name: 'Growth Marketing', type: 'teach', category: 'Business and Marketing', proficiencyLevel: 'expert', yearsOfExperience: 8, description: 'Acquisition funnels, lifecycle emails, and SEO content.' },
    { name: 'Product Strategy', type: 'teach', category: 'Business and Marketing', proficiencyLevel: 'advanced', yearsOfExperience: 7, description: 'ICP definition, pricing experiments, and launch playbooks.' },
  ],
  'lucas.fernandez@skillswap.demo': [
    { name: 'SQL & Data Modeling', type: 'learn', category: 'Data Science', proficiencyLevel: 'beginner', yearsOfExperience: 1, description: 'Looking to level up analytical SQL and reporting.' },
    { name: 'Python for Data Analysis', type: 'learn', category: 'Data Science', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Moving from spreadsheets to Pandas automation.' },
  ],
  'hannah.park@skillswap.demo': [
    { name: 'Tailwind CSS', type: 'teach', category: 'Web Development', proficiencyLevel: 'advanced', yearsOfExperience: 4, description: 'Responsive layouts, utility patterns, and dark mode systems.' },
    { name: 'React', type: 'teach', category: 'Web Development', proficiencyLevel: 'intermediate', yearsOfExperience: 4, description: 'Building accessible UI components and forms.' },
    { name: 'AWS Architecture', type: 'learn', category: 'Cloud Computing', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Learning how to deploy full-stack apps reliably on AWS.' },
  ],
  'omar.farooq@skillswap.demo': [
    { name: 'Machine Learning', type: 'learn', category: 'AI/ML', proficiencyLevel: 'beginner', yearsOfExperience: 1, description: 'Building NLP capstone project and learning evaluation.' },
    { name: 'Docker & Kubernetes', type: 'learn', category: 'Cloud Computing', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Containerizing student microservices.' },
  ],
  'chloe.martin@skillswap.demo': [
    { name: 'CI/CD & GitHub Actions', type: 'teach', category: 'Cloud Computing', proficiencyLevel: 'expert', yearsOfExperience: 9, description: 'Automated testing, release pipelines, and DevSecOps.' },
    { name: 'Docker & Kubernetes', type: 'teach', category: 'Cloud Computing', proficiencyLevel: 'expert', yearsOfExperience: 8, description: 'Production Kubernetes security and observability.' },
  ],
  'ethan.wright@skillswap.demo': [
    { name: 'System Design', type: 'learn', category: 'Programming', proficiencyLevel: 'intermediate', yearsOfExperience: 2, description: 'Preparing for senior backend architecture rounds.' },
    { name: 'Public Speaking', type: 'learn', category: 'Communication', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Improving clarity when presenting technical proposals.' },
  ],
  'nadia.kowalski@skillswap.demo': [
    { name: 'Figma & Prototyping', type: 'learn', category: 'UI/UX Design', proficiencyLevel: 'intermediate', yearsOfExperience: 2, description: 'Transitioning from print/brand to SaaS product design.' },
    { name: 'Design Systems', type: 'learn', category: 'UI/UX Design', proficiencyLevel: 'beginner', yearsOfExperience: 0, description: 'Learning component libraries and design tokens.' },
  ],
};

const seed = async () => {
  try {
    await connectDB();
    console.log('Clearing existing SkillSwap collections...');
    await Promise.all([
      User.deleteMany({}),
      SkillCategory.deleteMany({}),
      Skill.deleteMany({}),
      MentorshipRequest.deleteMany({}),
      Mentorship.deleteMany({}),
      Session.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
      SavedMentor.deleteMany({}),
      LearningGoal.deleteMany({}),
      Resource.deleteMany({}),
      Report.deleteMany({}),
      Wallet.deleteMany({}),
      Transaction.deleteMany({}),
      RewardRule.deleteMany({}),
      LevelConfig.deleteMany({}),
      Achievement.deleteMany({}),
      UserAchievement.deleteMany({}),
      Workshop.deleteMany({}),
    ]);

    await ensureDefaultsInitialized(true);
    console.log('Initialized default reward rules, levels, and achievements.');

    // 1. Seed Categories
    const categoryDocs = await SkillCategory.insertMany(
      CATEGORIES.map((c) => ({ ...c, slug: slugify(c.name) }))
    );
    const catByName = new Map(categoryDocs.map((c) => [c.name, c]));
    console.log(`Seeded ${categoryDocs.length} skill categories.`);

    // 2. Seed Users
    const usersByEmail = new Map();
    for (const u of USERS_DATA) {
      const created = await User.create({ ...u, password: DEMO_PASSWORD });
      usersByEmail.set(u.email, created);
    }
    console.log(`Seeded ${usersByEmail.size} demo users.`);

    // 3. Seed Skills
    const skillsByKey = new Map();
    let totalSkillsCount = 0;
    for (const [email, skillList] of Object.entries(USER_SKILLS_MAP)) {
      const user = usersByEmail.get(email);
      for (const s of skillList) {
        const cat = catByName.get(s.category);
        const createdSkill = await Skill.create({
          user: user._id,
          name: s.name,
          slug: slugify(s.name),
          type: s.type,
          category: cat._id,
          description: s.description,
          proficiencyLevel: s.proficiencyLevel,
          yearsOfExperience: s.yearsOfExperience,
        });
        skillsByKey.set(`${email}:${s.name}:${s.type}`, createdSkill);
        totalSkillsCount += 1;
      }
    }
    console.log(`Seeded ${totalSkillsCount} user skills.`);

    const marcus = usersByEmail.get('mentor@skillswap.demo');
    const aisha = usersByEmail.get('learner@skillswap.demo');
    const sofia = usersByEmail.get('sofia.alvarez@skillswap.demo');
    const liam = usersByEmail.get('liam.oconnor@skillswap.demo');
    const priya = usersByEmail.get('priya.nair@skillswap.demo');
    const daniel = usersByEmail.get('daniel.kim@skillswap.demo');
    const maya = usersByEmail.get('maya.brooks@skillswap.demo');
    const noah = usersByEmail.get('noah.lindqvist@skillswap.demo');
    const lucas = usersByEmail.get('lucas.fernandez@skillswap.demo');
    const hannah = usersByEmail.get('hannah.park@skillswap.demo');
    const omar = usersByEmail.get('omar.farooq@skillswap.demo');
    const ethan = usersByEmail.get('ethan.wright@skillswap.demo');
    const nadia = usersByEmail.get('nadia.kowalski@skillswap.demo');
    const zara = usersByEmail.get('zara.mensah@skillswap.demo');

    // 4. Seed Requests & Mentorships
    // Accepted -> Active Mentorship: Aisha learning React from Marcus
    const req1 = await MentorshipRequest.create({
      sender: aisha._id,
      receiver: marcus._id,
      skill: skillsByKey.get('mentor@skillswap.demo:React:teach')._id,
      skillName: 'React',
      learningObjective: 'Build a full-stack React + Express dashboard with clean state management and React Query.',
      message: 'Hi Marcus! I admired your FinScale architecture notes and would love weekly code review guidance on my React project.',
      preferredSchedule: 'Wednesday or Saturday evenings',
      status: 'Accepted',
      respondedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    });

    const m1 = await Mentorship.create({
      request: req1._id,
      mentor: marcus._id,
      learner: aisha._id,
      skill: req1.skill,
      skillName: 'React',
      learningObjective: req1.learningObjective,
      status: 'Active',
      startedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    });

    // Accepted -> Completed Mentorship: Aisha learned Interview Prep from Maya
    const req2 = await MentorshipRequest.create({
      sender: aisha._id,
      receiver: maya._id,
      skill: skillsByKey.get('maya.brooks@skillswap.demo:Interview Prep:teach')._id,
      skillName: 'Interview Prep',
      learningObjective: 'Refine behavioral stories using STAR method and polish junior engineering resume.',
      message: 'Hi Maya, I am applying to junior frontend roles next month and would appreciate two mock behavioral sessions.',
      preferredSchedule: 'Tuesday mornings',
      status: 'Accepted',
      respondedAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000),
    });

    const m2 = await Mentorship.create({
      request: req2._id,
      mentor: maya._id,
      learner: aisha._id,
      skill: req2.skill,
      skillName: 'Interview Prep',
      learningObjective: req2.learningObjective,
      status: 'Completed',
      startedAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    });

    // Accepted -> Completed Mentorship: Ethan learned System Design from Marcus
    const req3 = await MentorshipRequest.create({
      sender: ethan._id,
      receiver: marcus._id,
      skill: skillsByKey.get('mentor@skillswap.demo:System Design:teach')._id,
      skillName: 'System Design',
      learningObjective: 'Master caching, rate limiting, and distributed queues for senior backend interviews.',
      message: 'Hi Marcus, preparing for senior interviews and hoping to practice 3 system design problems together.',
      preferredSchedule: 'Saturday mornings',
      status: 'Accepted',
      respondedAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
    });

    const m3 = await Mentorship.create({
      request: req3._id,
      mentor: marcus._id,
      learner: ethan._id,
      skill: req3.skill,
      skillName: 'System Design',
      learningObjective: req3.learningObjective,
      status: 'Completed',
      startedAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    });

    // Accepted -> Active Mentorship: Nadia learning Figma from Liam
    const req4 = await MentorshipRequest.create({
      sender: nadia._id,
      receiver: liam._id,
      skill: skillsByKey.get('liam.oconnor@skillswap.demo:Figma & Prototyping:teach')._id,
      skillName: 'Figma & Prototyping',
      learningObjective: 'Transition my brand portfolio into interactive SaaS component libraries.',
      message: 'Hi Liam, I have 5 years in brand design and want to master auto-layout and design tokens in Figma.',
      preferredSchedule: 'Thursday afternoons',
      status: 'Accepted',
      respondedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
    });

    const m4 = await Mentorship.create({
      request: req4._id,
      mentor: liam._id,
      learner: nadia._id,
      skill: req4.skill,
      skillName: 'Figma & Prototyping',
      learningObjective: req4.learningObjective,
      status: 'Active',
      startedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
    });

    // Accepted -> Completed Mentorship: Hannah learned React from Marcus (Wait - let's use Sofia teaching ML to Priya!)
    const req5 = await MentorshipRequest.create({
      sender: priya._id,
      receiver: sofia._id,
      skill: skillsByKey.get('sofia.alvarez@skillswap.demo:Machine Learning:teach')._id,
      skillName: 'Machine Learning',
      learningObjective: 'Understand model evaluation and deployment pipelines to bridge cloud and ML.',
      message: 'Hi Sofia, as a Cloud Architect I want to build end-to-end MLOps fluency.',
      preferredSchedule: 'Sunday evenings',
      status: 'Accepted',
      respondedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
    });

    const m5 = await Mentorship.create({
      request: req5._id,
      mentor: sofia._id,
      learner: priya._id,
      skill: req5.skill,
      skillName: 'Machine Learning',
      learningObjective: req5.learningObjective,
      status: 'Completed',
      startedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    });

    // Pending requests (so both Marcus & Aisha see realistic incoming/outgoing items)
    await MentorshipRequest.create([
      {
        sender: hannah._id,
        receiver: marcus._id,
        skill: skillsByKey.get('mentor@skillswap.demo:Node.js & Express:teach')._id,
        skillName: 'Node.js & Express',
        learningObjective: 'Build secure JWT cookie authentication and clean Mongoose schemas.',
        message: 'Hi Marcus! I focus on frontend and would love guidance on building my first production Express API.',
        preferredSchedule: 'Monday evenings',
        status: 'Pending',
      },
      {
        sender: omar._id,
        receiver: sofia._id,
        skill: skillsByKey.get('sofia.alvarez@skillswap.demo:LLM Engineering:teach')._id,
        skillName: 'LLM Engineering',
        learningObjective: 'Design an evaluation suite for my university RAG capstone project.',
        message: 'Hello Dr. Alvarez, could we review my chunking and retrieval metrics over a couple of sessions?',
        preferredSchedule: 'Sunday afternoons',
        status: 'Pending',
      },
      {
        sender: aisha._id,
        receiver: priya._id,
        skill: skillsByKey.get('priya.nair@skillswap.demo:Docker & Kubernetes:teach')._id,
        skillName: 'Docker & Kubernetes',
        learningObjective: 'Containerize my MERN app cleanly with multi-stage Dockerfiles.',
        message: 'Hi Priya! Once my React/Node project is ready, I would love to learn Docker best practices from you.',
        preferredSchedule: 'Wednesday evenings',
        status: 'Pending',
      },
      {
        sender: lucas._id,
        receiver: daniel._id,
        skill: skillsByKey.get('daniel.kim@skillswap.demo:SQL & Data Modeling:teach')._id,
        skillName: 'SQL & Data Modeling',
        learningObjective: 'Master CTEs and window functions for analytics interviews.',
        message: 'Hi Daniel, I am transitioning from business operations into data analytics and would value your mentorship.',
        preferredSchedule: 'Saturday afternoons',
        status: 'Pending',
      },
      {
        sender: sofia._id,
        receiver: zara._id,
        skill: skillsByKey.get('zara.mensah@skillswap.demo:Product Strategy:teach')._id,
        skillName: 'Product Strategy',
        learningObjective: 'Learn B2B positioning for an AI developer tool.',
        message: 'Hi Zara, happy to swap ML insights or simply learn SaaS positioning from your experience.',
        preferredSchedule: 'Thursday afternoons',
        status: 'Rejected',
        respondedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      },
      {
        sender: aisha._id,
        receiver: noah._id,
        skill: skillsByKey.get('noah.lindqvist@skillswap.demo:System Design:teach')._id,
        skillName: 'System Design',
        learningObjective: 'Introductory architecture patterns for web apps.',
        message: 'Hi Noah, exploring backend system design basics.',
        preferredSchedule: 'Friday evenings',
        status: 'Cancelled',
        respondedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      },
    ]);

    // 5. Seed Sessions
    const now = Date.now();
    await Session.create([
      {
        mentorship: m1._id,
        mentor: marcus._id,
        learner: aisha._id,
        scheduledBy: marcus._id,
        title: 'React Component Composition & Custom Hooks',
        agenda: 'Review folder structure, extract reusable form hooks, and audit re-renders.',
        scheduledDate: new Date(now - 4 * 24 * 60 * 60 * 1000),
        durationMinutes: 60,
        meetingLink: 'https://meet.jit.si/skillswap-marcus-aisha-01',
        meetingDetails: 'Bring your current GitHub branch for live walkthrough.',
        status: 'Completed',
      },
      {
        mentorship: m1._id,
        mentor: marcus._id,
        learner: aisha._id,
        scheduledBy: aisha._id,
        title: 'TanStack React Query Caching & Optimistic Updates',
        agenda: 'Implement query invalidation patterns for mentorship requests and profile updates.',
        scheduledDate: new Date(now + 2 * 24 * 60 * 60 * 1000),
        durationMinutes: 60,
        meetingLink: 'https://meet.jit.si/skillswap-marcus-aisha-02',
        meetingDetails: 'Live coding + Q&A on server-state patterns.',
        status: 'Scheduled',
      },
      {
        mentorship: m1._id,
        mentor: marcus._id,
        learner: aisha._id,
        scheduledBy: marcus._id,
        title: 'Frontend Testing & Production Deployment',
        agenda: 'Walk through Vite build optimization and error boundary resilience.',
        scheduledDate: new Date(now + 7 * 24 * 60 * 60 * 1000),
        durationMinutes: 45,
        meetingLink: 'https://meet.jit.si/skillswap-marcus-aisha-03',
        meetingDetails: 'Final milestone review.',
        status: 'Scheduled',
      },
      {
        mentorship: m2._id,
        mentor: maya._id,
        learner: aisha._id,
        scheduledBy: maya._id,
        title: 'Mock Behavioral Interview & Resume Review',
        agenda: 'Practice 5 STAR behavioral prompts and refine project impact bullets.',
        scheduledDate: new Date(now - 9 * 24 * 60 * 60 * 1000),
        durationMinutes: 60,
        meetingLink: 'https://meet.jit.si/skillswap-maya-aisha-01',
        meetingDetails: 'Completed with written feedback.',
        status: 'Completed',
      },
      {
        mentorship: m4._id,
        mentor: liam._id,
        learner: nadia._id,
        scheduledBy: liam._id,
        title: 'Figma Auto-Layout & Token Architecture',
        agenda: 'Audit Nadia’s component library and set up responsive constraints.',
        scheduledDate: new Date(now + 3 * 24 * 60 * 60 * 1000),
        durationMinutes: 60,
        meetingLink: 'https://meet.jit.si/skillswap-liam-nadia-01',
        meetingDetails: 'Share Figma file edit access prior to call.',
        status: 'Rescheduled',
      },
    ]);

    // 6. Seed Reviews & Update Mentor Ratings
    await Review.create([
      {
        mentorship: m3._id,
        mentor: marcus._id,
        learner: ethan._id,
        rating: 5,
        comment:
          'Marcus broke down distributed caching and rate-limiting tradeoffs with remarkable clarity. My confidence in system design interviews jumped dramatically.',
      },
      {
        mentorship: m2._id,
        mentor: maya._id,
        learner: aisha._id,
        rating: 5,
        comment:
          'Maya gave super actionable feedback on my resume and helped me structure my project stories without sounding rehearsed.',
      },
      {
        mentorship: m5._id,
        mentor: sofia._id,
        learner: priya._id,
        rating: 5,
        comment:
          'Sofia has a rare gift for explaining ML evaluation math intuitively while keeping everything grounded in production engineering.',
      },
    ]);

    // Update mentor aggregate stats
    await User.findByIdAndUpdate(marcus._id, {
      averageRating: 5.0,
      totalReviews: 1,
      completedMentorshipsCount: 1,
    });
    await User.findByIdAndUpdate(maya._id, {
      averageRating: 5.0,
      totalReviews: 1,
      completedMentorshipsCount: 1,
    });
    await User.findByIdAndUpdate(sofia._id, {
      averageRating: 5.0,
      totalReviews: 1,
      completedMentorshipsCount: 1,
    });
    // Also give other seeded mentors initial community ratings from past cohorts?
    // Wait: let's keep ratings consistent with Review docs, or seed a few more completed mentorships/reviews for Liam, Daniel, Priya, Zara, Noah, Chloe so filter by rating works richly!
    const extraReviewsData = [
      { mentor: liam, learner: hannah, skillKey: 'liam.oconnor@skillswap.demo:Design Systems:teach', skillName: 'Design Systems', rating: 5, comment: 'Liam helped us unify spacing and typography tokens across 25 components.' },
      { mentor: daniel, learner: lucas, skillKey: 'daniel.kim@skillswap.demo:Data Visualization:teach', skillName: 'Data Visualization', rating: 4, comment: 'Great practical SQL and dashboard critique sessions. Very patient mentor.' },
      { mentor: priya, learner: hannah, skillKey: 'priya.nair@skillswap.demo:AWS Architecture:teach', skillName: 'AWS Architecture', rating: 5, comment: 'Priya walked me through IAM roles, ECS, and SSL setup step by step.' },
      { mentor: zara, learner: noah, skillKey: 'zara.mensah@skillswap.demo:Growth Marketing:teach', skillName: 'Growth Marketing', rating: 5, comment: 'Super sharp insights on SaaS landing page positioning and onboarding.' },
    ];

    for (const item of extraReviewsData) {
      const r = await MentorshipRequest.create({
        sender: item.learner._id,
        receiver: item.mentor._id,
        skill: skillsByKey.get(item.skillKey)._id,
        skillName: item.skillName,
        learningObjective: `Master practical ${item.skillName} workflows.`,
        message: `Hi ${item.mentor.fullName}, would love to learn ${item.skillName}.`,
        status: 'Accepted',
        respondedAt: new Date(now - 40 * 24 * 60 * 60 * 1000),
      });
      const m = await Mentorship.create({
        request: r._id,
        mentor: item.mentor._id,
        learner: item.learner._id,
        skill: r.skill,
        skillName: item.skillName,
        learningObjective: r.learningObjective,
        status: 'Completed',
        startedAt: new Date(now - 40 * 24 * 60 * 60 * 1000),
        completedAt: new Date(now - 14 * 24 * 60 * 60 * 1000),
      });
      await Review.create({
        mentorship: m._id,
        mentor: item.mentor._id,
        learner: item.learner._id,
        rating: item.rating,
        comment: item.comment,
      });
      await User.findByIdAndUpdate(item.mentor._id, {
        averageRating: item.rating,
        totalReviews: 1,
        completedMentorshipsCount: 1,
      });
    }

    // 7. Seed Learning Goals & Milestones
    await LearningGoal.create([
      {
        user: aisha._id,
        mentorship: m1._id,
        title: 'Ship Full-Stack SaaS Dashboard in React',
        description: 'Build a production-grade SkillSwap capstone with React Query, Zod forms, and accessible UI.',
        targetSkill: 'React',
        targetDate: new Date(now + 21 * 24 * 60 * 60 * 1000),
        milestones: [
          { title: 'Design responsive sidebar and layout shell', isCompleted: true, completedAt: new Date(now - 6 * 24 * 60 * 60 * 1000) },
          { title: 'Integrate React Hook Form + Zod validation', isCompleted: true, completedAt: new Date(now - 2 * 24 * 60 * 60 * 1000) },
          { title: 'Implement TanStack React Query mutations & cache invalidation', isCompleted: false },
          { title: 'Add loading skeletons and empty state UX', isCompleted: false },
        ],
      },
      {
        user: aisha._id,
        mentorship: m2._id,
        title: 'Complete Behavioral Interview Prep Track',
        description: 'Prepare 8 STAR stories and finalize engineering resume.',
        targetSkill: 'Interview Prep',
        targetDate: new Date(now - 5 * 24 * 60 * 60 * 1000),
        milestones: [
          { title: 'Audit resume bullet points with metrics', isCompleted: true, completedAt: new Date(now - 15 * 24 * 60 * 60 * 1000) },
          { title: 'Complete 2 mock behavioral interviews', isCompleted: true, completedAt: new Date(now - 8 * 24 * 60 * 60 * 1000) },
        ],
      },
    ]);

    // 8. Seed Saved Mentors
    await SavedMentor.create([
      { user: aisha._id, mentor: marcus._id },
      { user: aisha._id, mentor: liam._id },
      { user: aisha._id, mentor: priya._id },
      { user: ethan._id, mentor: noah._id },
    ]);

    // 9. Seed Learning Resources
    await Resource.create([
      {
        uploadedBy: marcus._id,
        mentorship: m1._id,
        category: catByName.get('Web Development')._id,
        relatedSkill: 'React',
        title: 'Thinking in React & Server-State Architecture Guide',
        description: 'Official patterns for separating UI state from cached API state using TanStack Query.',
        url: 'https://react.dev/learn/thinking-in-react',
        resourceType: 'article',
      },
      {
        uploadedBy: liam._id,
        mentorship: m4._id,
        category: catByName.get('UI/UX Design')._id,
        relatedSkill: 'Figma & Prototyping',
        title: 'Design Tokens & Auto-Layout Starter Checklist',
        description: 'Practical checklist for building consistent spacing, color contrast, and responsive breakpoints.',
        url: 'https://www.figma.com/best-practices/',
        resourceType: 'course',
      },
      {
        uploadedBy: sofia._id,
        category: catByName.get('AI/ML')._id,
        relatedSkill: 'LLM Engineering',
        title: 'Evaluating RAG Pipelines Without Guesswork',
        description: 'Retrieval precision, groundedness metrics, and golden dataset construction.',
        url: 'https://arxiv.org/abs/2312.10997',
        resourceType: 'article',
      },
      {
        uploadedBy: priya._id,
        category: catByName.get('Cloud Computing')._id,
        relatedSkill: 'Docker & Kubernetes',
        title: 'Production Multi-Stage Dockerfile Template',
        description: 'Keep Node.js and Python container images small, non-root, and fast to deploy.',
        url: 'https://docs.docker.com/build/building/multi-stage/',
        resourceType: 'link',
      },
      {
        uploadedBy: daniel._id,
        category: catByName.get('Data Science')._id,
        relatedSkill: 'SQL & Data Modeling',
        title: 'PostgreSQL Window Functions Interactive Playbook',
        description: 'Master ROW_NUMBER, RANK, LAG/LEAD, and cohort retention queries.',
        url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
        resourceType: 'article',
      },
    ]);

    // 10. Seed Notifications
    await Notification.create([
      {
        recipient: aisha._id,
        sender: marcus._id,
        type: 'request_accepted',
        title: 'Mentorship Request Accepted',
        message: 'Marcus Chen accepted your mentorship request for React!',
        link: `/mentorships/${m1._id}`,
        isRead: true,
      },
      {
        recipient: aisha._id,
        sender: marcus._id,
        type: 'session_scheduled',
        title: 'Upcoming Mentorship Session',
        message: 'Session "TanStack React Query Caching & Optimistic Updates" is coming up in 2 days.',
        link: '/sessions',
        isRead: false,
      },
      {
        recipient: marcus._id,
        sender: hannah._id,
        type: 'request_received',
        title: 'New Mentorship Request',
        message: 'Hannah Park requested mentorship in Node.js & Express.',
        link: '/requests',
        isRead: false,
      },
      {
        recipient: marcus._id,
        sender: ethan._id,
        type: 'review_received',
        title: 'New 5-Star Review',
        message: 'Ethan Wright left a 5-star review for your System Design mentorship.',
        link: '/reviews',
        isRead: false,
      },
    ]);

    // 11. Seed Sample Reports for Admin Moderation Queue
    await Report.create([
      {
        reporter: lucas._id,
        reportedUser: noah._id,
        reason: 'no_show',
        description: 'Scheduled an initial intro call but had to reschedule twice due to timezone confusion (resolved amicably).',
        status: 'resolved',
        adminNotes: 'Verified both users adjusted timezone settings in profile.',
        reviewedBy: usersByEmail.get('admin@skillswap.demo')._id,
        reviewedAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      },
      {
        reporter: nadia._id,
        reportedUser: zara._id,
        reason: 'other',
        description: 'Demo moderation ticket: verifying how admin report triage works in the moderation console.',
        status: 'open',
      },
    ]);

    // 12. Seed Community Workshops & Premium Resources
    await Workshop.create([
      {
        title: 'System Design Deep Dive: Scaling Real-Time Apps',
        description:
          'Interactive 90-minute architecture clinic covering caching, queues, and database sharding patterns.',
        host: marcus._id,
        category: catByName.get('Programming')._id,
        scheduledDate: new Date(now + 5 * 24 * 60 * 60 * 1000),
        durationMinutes: 90,
        creditCost: 50,
        capacity: 30,
        meetingLink: 'https://meet.jit.si/skillswap-workshop-system-design',
        attendees: [ethan._id],
      },
      {
        title: 'Applied LLM Evaluation & Production RAG Workshop',
        description:
          'Hands-on session on building deterministic evaluation datasets and measuring groundedness.',
        host: sofia._id,
        category: catByName.get('AI/ML')._id,
        scheduledDate: new Date(now + 9 * 24 * 60 * 60 * 1000),
        durationMinutes: 90,
        creditCost: 50,
        capacity: 25,
        meetingLink: 'https://meet.jit.si/skillswap-workshop-llm-eval',
        attendees: [priya._id],
      },
    ]);

    await Resource.create([
      {
        uploadedBy: marcus._id,
        category: catByName.get('Web Development')._id,
        relatedSkill: 'React',
        title: 'Production React + Node.js Architecture Blueprint (Premium Playbook)',
        description: 'Complete folder structure, caching recipes, and deployment checklist.',
        url: 'https://react.dev/reference/react',
        resourceType: 'course',
        isApproved: true,
        isPremium: true,
        creditCost: 15,
      },
      {
        uploadedBy: liam._id,
        category: catByName.get('UI/UX Design')._id,
        relatedSkill: 'Design Systems',
        title: 'Figma Multi-Brand Design Tokens Template Kit (Premium)',
        description: 'Ready-to-use typography, color, and spacing token system for SaaS teams.',
        url: 'https://www.figma.com/community',
        resourceType: 'document',
        isApproved: true,
        isPremium: true,
        creditCost: 15,
      },
    ]);

    // 13. Seed Wallets, Transactions, Levels & Achievements
    for (const userDoc of usersByEmail.values()) {
      await getOrCreateWallet(userDoc._id);
      await checkAndAwardProfileCompletion(userDoc);
    }

    // Link a sample referral (Omar referred by Aisha)
    await User.findByIdAndUpdate(omar._id, { referredBy: aisha._id, referralRewarded: true });
    await awardCredits({
      userId: aisha._id,
      amount: 20,
      type: 'REFERRAL_REWARD',
      description: `Referral reward for inviting ${omar.fullName}`,
      relatedEntityId: omar._id,
      relatedEntityType: 'User',
      idempotencyKey: `REFERRAL_REWARD:${omar._id}`,
      notify: false,
    });

    // Give Aisha starter/activity credits so learners can immediately test booking sessions & workshops
    await awardCredits({
      userId: aisha._id,
      amount: 100,
      type: 'ADMIN_ADJUSTMENT',
      description: 'Community onboarding & beta contributor grant',
      relatedEntityId: usersByEmail.get('admin@skillswap.demo')._id,
      relatedEntityType: 'Admin',
      idempotencyKey: `SEED_GRANT:${aisha._id}`,
      notify: false,
    });
    await awardCredits({
      userId: aisha._id,
      amount: 5,
      type: 'FEEDBACK_REWARD',
      description: 'Submitted feedback for session "Mock Behavioral Interview & Resume Review"',
      relatedEntityId: m2._id,
      relatedEntityType: 'Mentorship',
      idempotencyKey: `SEED_FEEDBACK:${m2._id}`,
      notify: false,
    });

    // Credit mentors for completed sessions & resources so leaderboard and levels reflect real tiers
    const mentorCreditSeed = [
      { user: marcus, amount: 40, desc: 'Completed 60-min mentorship session "React Component Composition & Custom Hooks"', key: 'SEED_SESS:marcus:1' },
      { user: marcus, amount: 40, desc: 'Completed 60-min mentorship session "System Design Distributed Caching"', key: 'SEED_SESS:marcus:2' },
      { user: marcus, amount: 20, desc: 'Completed 30-min mentorship session "Code Review Clinic"', key: 'SEED_SESS:marcus:3' },
      { user: marcus, amount: 5, desc: 'Shared approved learning resource: Thinking in React & Server-State Architecture Guide', key: 'SEED_RES:marcus:1' },
      { user: marcus, amount: 240, desc: 'Mentor cohort milestone recognition bonus (6 completed 60-min sessions)', key: 'SEED_COHORT:marcus' },
      { user: sofia, amount: 40, desc: 'Completed 60-min mentorship session "ML Model Evaluation"', key: 'SEED_SESS:sofia:1' },
      { user: sofia, amount: 5, desc: 'Shared approved learning resource: Evaluating RAG Pipelines Without Guesswork', key: 'SEED_RES:sofia:1' },
      { user: sofia, amount: 280, desc: 'Applied AI mentor cohort recognition (7 sessions)', key: 'SEED_COHORT:sofia' },
      { user: liam, amount: 40, desc: 'Completed 60-min mentorship session "Design Systems Architecture"', key: 'SEED_SESS:liam:1' },
      { user: liam, amount: 5, desc: 'Shared approved learning resource: Design Tokens & Auto-Layout Starter Checklist', key: 'SEED_RES:liam:1' },
      { user: priya, amount: 40, desc: 'Completed 60-min mentorship session "AWS VPC & ECS Production Setup"', key: 'SEED_SESS:priya:1' },
      { user: priya, amount: 5, desc: 'Shared approved learning resource: Production Multi-Stage Dockerfile Template', key: 'SEED_RES:priya:1' },
      { user: maya, amount: 40, desc: 'Completed 60-min mentorship session "Mock Behavioral Interview & Resume Review"', key: 'SEED_SESS:maya:1' },
      { user: daniel, amount: 40, desc: 'Completed 60-min mentorship session "SQL & Data Visualization"', key: 'SEED_SESS:daniel:1' },
      { user: daniel, amount: 5, desc: 'Shared approved learning resource: PostgreSQL Window Functions Playbook', key: 'SEED_RES:daniel:1' },
      { user: zara, amount: 40, desc: 'Completed 60-min mentorship session "SaaS Growth Strategy"', key: 'SEED_SESS:zara:1' },
      { user: ethan, amount: 80, desc: 'Community learning activity & cohort grant', key: 'SEED_GRANT:ethan' },
      { user: nadia, amount: 60, desc: 'Community learning activity & cohort grant', key: 'SEED_GRANT:nadia' },
    ];

    for (const item of mentorCreditSeed) {
      await awardCredits({
        userId: item.user._id,
        amount: item.amount,
        type: item.key.startsWith('SEED_SESS')
          ? 'SESSION_REWARD'
          : item.key.startsWith('SEED_RES')
          ? 'RESOURCE_REWARD'
          : 'ADMIN_ADJUSTMENT',
        description: item.desc,
        relatedEntityId: item.user._id,
        relatedEntityType: 'User',
        idempotencyKey: item.key,
        isMentorshipEarning: item.key.startsWith('SEED_SESS'),
        notify: false,
      });
    }

    // Sample spending transaction for Aisha (booked and completed interview prep session)
    await spendCredits({
      userId: aisha._id,
      amount: 40,
      type: 'SESSION_BOOKING',
      description: 'Booked 60-min session "Mock Behavioral Interview & Resume Review" with Maya Brooks',
      relatedEntityId: m2._id,
      relatedEntityType: 'Mentorship',
      idempotencyKey: `SEED_BOOKING:${m2._id}`,
      isLearningSpend: true,
      notify: false,
    });

    // Update seeded sessions to reflect paid/released state where appropriate
    await Session.updateMany(
      { mentorship: m2._id, status: 'Completed' },
      { $set: { creditCost: 40, paymentStatus: 'released', paidBy: aisha._id, rewardReleasedAt: new Date(now - 9 * 24 * 60 * 60 * 1000) } }
    );
    await Session.updateMany(
      { mentorship: m1._id, status: 'Scheduled' },
      { $set: { creditCost: 40, paymentStatus: 'paid', paidBy: aisha._id } }
    );

    // Evaluate achievements for all seeded users
    for (const userDoc of usersByEmail.values()) {
      await evaluateUserAchievements(userDoc._id, { notify: false });
    }

    console.log('SkillSwap database seeded successfully (including Credits, Levels, Achievements & Workshops)!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seed();
