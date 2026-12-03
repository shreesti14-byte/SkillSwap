import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  MessageSquareText,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { skillService } from '../../services/skillSwapService';
import { DAYS_OF_WEEK, EXPERIENCE_LEVELS, TIME_SLOTS, USER_MODES } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';

const basicAccountSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  mode: z.enum(['mentor', 'learner', 'both']),
  referralCode: z.string().max(40).optional(),
});

const BACKGROUND_OPTIONS = [
  'CS / Engineering Student',
  'Software / Full-Stack Developer',
  'UI/UX or Product Designer',
  'Data Science / AI Practitioner',
  'Marketing / Business Builder',
  'Professional Switching Careers',
];

const SUGGESTED_SKILLS = [
  { name: 'React', categoryHint: 'Web Development' },
  { name: 'Node.js & Express', categoryHint: 'Web Development' },
  { name: 'System Design', categoryHint: 'Programming' },
  { name: 'Python', categoryHint: 'Programming' },
  { name: 'Figma', categoryHint: 'UI/UX Design' },
  { name: 'UI/UX Design', categoryHint: 'UI/UX Design' },
  { name: 'AWS Architecture', categoryHint: 'Cloud Computing' },
  { name: 'SQL & Data Modeling', categoryHint: 'Data Science' },
  { name: 'Public Speaking', categoryHint: 'Communication' },
  { name: 'Growth Marketing', categoryHint: 'Business and Marketing' },
];

const GOAL_PROMPTS = {
  learner: [
    'Prepare for technical & system design interviews',
    'Build production-ready portfolio projects',
    'Transition smoothly into a new tech or design role',
    'Get regular code, design, and career feedback',
  ],
  mentor: [
    'Conduct 1:1 code, portfolio, and architecture reviews',
    'Coach early-career builders on real-world projects',
    'Run mock interviews and share career growth strategies',
    'Help learners build strong fundamentals step by step',
  ],
  both: [
    'Mentor others in my core domain while learning adjacent skills',
    'Collaborate on portfolio reviews and practical system design',
    'Grow through structured weekly sessions on both sides',
  ],
};

export const SignupPage = () => {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [basicValues, setBasicValues] = useState(null);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [submittingFinal, setSubmittingFinal] = useState(false);

  // Step 1 (Mandatory background/experience)
  const [selectedRolePreset, setSelectedRolePreset] = useState('');
  const [customRoleMessage, setCustomRoleMessage] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('intermediate');
  const [yearsOfExperience, setYearsOfExperience] = useState(1);
  const [step1Error, setStep1Error] = useState('');

  // Step 2 (Optional skills & custom preference message)
  const [activeSkillGoalType, setActiveSkillGoalType] = useState('learn');
  const [teachSkills, setTeachSkills] = useState([]);
  const [learnSkills, setLearnSkills] = useState([]);
  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillCategoryId, setCustomSkillCategoryId] = useState('');
  const [skillPreferenceMsg, setSkillPreferenceMsg] = useState('');

  // Step 3 (Optional availability & schedule note)
  const [selectedDays, setSelectedDays] = useState(['Monday', 'Wednesday']);
  const [selectedSlots, setSelectedSlots] = useState(['Evening (5pm-9pm)']);
  const [schedulePreferenceMsg, setSchedulePreferenceMsg] = useState('');

  // Step 4 (Optional bio / goal preference message)
  const [selectedGoalPrompts, setSelectedGoalPrompts] = useState([]);
  const [bioPreferenceMsg, setBioPreferenceMsg] = useState('');

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });
  const categories = categoriesData?.categories || [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(basicAccountSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      mode: 'both',
      referralCode: new URLSearchParams(window.location.search).get('ref') || '',
    },
  });

  const currentMode = watch('mode');

  useEffect(() => {
    if (!overlayOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submittingFinal) setOverlayOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [overlayOpen, submittingFinal]);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const resolveCategoryId = (hintName = '') => {
    if (categories.length === 0) return '';
    const match = categories.find(
      (c) =>
        c.name.toLowerCase() === hintName.toLowerCase() ||
        c.name.toLowerCase().includes(hintName.toLowerCase())
    );
    return (match || categories[0])._id;
  };

  const handleBasicSubmit = (values) => {
    setBasicValues(values);
    setActiveSkillGoalType(values.mode === 'mentor' ? 'teach' : 'learn');
    setStep(1);
    setStep1Error('');
    setOverlayOpen(true);
  };

  const toggleSuggestedSkill = (item) => {
    const catId = resolveCategoryId(item.categoryHint);
    if (!catId) {
      toast.error('Skill categories are still loading—please wait a moment.');
      return;
    }
    const targetSetter = activeSkillGoalType === 'teach' ? setTeachSkills : setLearnSkills;
    const currentList = activeSkillGoalType === 'teach' ? teachSkills : learnSkills;
    const exists = currentList.some((s) => s.name.toLowerCase() === item.name.toLowerCase());

    if (exists) {
      targetSetter(currentList.filter((s) => s.name.toLowerCase() !== item.name.toLowerCase()));
    } else {
      targetSetter([
        ...currentList,
        {
          name: item.name,
          categoryId: catId,
          proficiencyLevel: activeSkillGoalType === 'teach' ? 'advanced' : 'beginner',
          yearsOfExperience: activeSkillGoalType === 'teach' ? Number(yearsOfExperience) || 2 : 0,
        },
      ]);
    }
  };

  const addCustomSkill = () => {
    const trimmed = customSkillName.trim();
    const catId = customSkillCategoryId || categories[0]?._id;
    if (!trimmed || !catId) {
      toast.error('Please enter a custom skill name.');
      return;
    }
    const targetSetter = activeSkillGoalType === 'teach' ? setTeachSkills : setLearnSkills;
    targetSetter((prev) => {
      if (prev.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [
        ...prev,
        {
          name: trimmed,
          categoryId: catId,
          proficiencyLevel: activeSkillGoalType === 'teach' ? 'advanced' : 'beginner',
          yearsOfExperience: activeSkillGoalType === 'teach' ? Number(yearsOfExperience) || 1 : 0,
        },
      ];
    });
    setCustomSkillName('');
  };

  const handleStep1Next = () => {
    const finalRole = customRoleMessage.trim() || selectedRolePreset;
    if (!finalRole) {
      setStep1Error('Please pick a background option or type your own preference below.');
      return;
    }
    setStep1Error('');
    setStep(2);
  };

  const handleFinalizeSignup = async ({ skipRemaining = false } = {}) => {
    if (!basicValues) return;
    setSubmittingFinal(true);

    try {
      const roleBackground =
        customRoleMessage.trim() || selectedRolePreset || 'SkillSwap Community Member';

      const collectedInterests = [
        ...teachSkills.map((s) => s.name),
        ...learnSkills.map((s) => s.name),
      ].slice(0, 8);

      const finalGoalNotes = skipRemaining
        ? ''
        : [...selectedGoalPrompts, bioPreferenceMsg.trim(), skillPreferenceMsg.trim()]
            .filter(Boolean)
            .join(' • ');

      const payload = {
        fullName: basicValues.fullName,
        email: basicValues.email,
        password: basicValues.password,
        mode: basicValues.mode,
        referralCode: basicValues.referralCode || '',
        professionOrEducation: roleBackground,
        experienceLevel,
        yearsOfExperience: Number(yearsOfExperience) || 0,
        headline: skillPreferenceMsg.trim().slice(0, 140) || roleBackground.slice(0, 140),
        bio: finalGoalNotes.slice(0, 1200),
        interests: [...new Set(collectedInterests)],
        availability: skipRemaining
          ? {
              days: [],
              timeSlots: [],
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
              notes: '',
            }
          : {
              days: selectedDays,
              timeSlots: selectedSlots,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
              notes: schedulePreferenceMsg.trim().slice(0, 250),
            },
        teachSkills,
        learnSkills,
      };

      const res = await signup(payload);
      toast.success(
        res.creditsAwarded
          ? `Welcome to SkillSwap! Earned +${res.creditsAwarded} profile completion credits.`
          : 'Account created! Welcome to SkillSwap.'
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not complete signup');
      toast.error(msg);
      if (msg.toLowerCase().includes('email')) {
        setOverlayOpen(false);
      }
    } finally {
      setSubmittingFinal(false);
    }
  };

  const activeMode = basicValues?.mode || currentMode;
  const promptChoices = GOAL_PROMPTS[activeMode] || GOAL_PROMPTS.both;

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#F8F9FC] py-10 dark:bg-slate-950 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Side: Realistic Photo + Community Highlights */}
          <Card className="flex flex-col justify-between overflow-hidden bg-white p-6 lg:col-span-5">
            <div>
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] dark:border-slate-800">
                <img
                  src="/images/signup-learning.jpg"
                  alt="Learner smiling at a sunlit study desk with laptop and indigo notebook"
                  className="aspect-[4/3] w-full object-cover object-top"
                />
              </div>

              <div className="mt-6">
                <SkillSwapLogo size="sm" showTagline />
                <h2 className="mt-4 font-display text-xl font-bold text-[#172033] dark:text-white">
                  Mentorship built around real goals
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                  Start with your basic account details. We will ask a few quick optional questions
                  next so your mentor matches fit your schedule and domain.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-[#E5E7EB] pt-5 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400">
              <div className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span>100 starting SkillSwap Credits on signup</span>
              </div>
              <div className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Learn, mentor, or both—no forced trades</span>
              </div>
              <div className="flex items-center gap-2 text-[#172033] dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Skip non-mandatory preferences anytime</span>
              </div>
            </div>
          </Card>

          {/* Right Side: Clean Basic Account Creation Only */}
          <Card className="flex flex-col justify-center bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                Get Started
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#172033] dark:text-white sm:text-3xl">
                Create your SkillSwap account
              </h1>
              <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
                Just the essentials first—personalize your learning or mentoring preferences right
                after.
              </p>
            </div>

            <form onSubmit={handleSubmit(handleBasicSubmit)} className="space-y-5">
              {/* Role Selector */}
              <div>
                <label className="mb-2 block text-sm font-medium text-[#172033] dark:text-slate-200">
                  How would you like to join? <span className="text-rose-600">*</span>
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {USER_MODES.map((m) => {
                    const active = currentMode === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setValue('mode', m.value)}
                        className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#EEF2FF] ring-2 ring-[#4338CA]/15 dark:border-indigo-400 dark:bg-indigo-950/40'
                            : 'border-[#E5E7EB] hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#172033] dark:text-white">
                          {m.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  placeholder="e.g. Jordan Lee"
                  required
                  error={errors.fullName?.message}
                  {...register('fullName')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="jordan@example.com"
                  required
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  required
                  error={errors.password?.message}
                  {...register('password')}
                />
                <Input
                  label="Referral Code (optional)"
                  placeholder="e.g. AISH-E2X8"
                  error={errors.referralCode?.message}
                  {...register('referralCode')}
                />
              </div>

              <div className="pt-2">
                <Button type="submit" size="lg" className="w-full">
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <p className="mt-6 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#64748B] dark:border-slate-800 dark:text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                Sign in
              </Link>
            </p>
          </Card>
        </div>
      </div>

      {/* Blurred Background Onboarding Questionnaire Overlay */}
      {overlayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Personalize your SkillSwap profile"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 p-4 backdrop-blur-md transition-opacity"
        >
          <Card className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl sm:p-8 dark:bg-slate-900">
            {/* Top Step Progress Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA] dark:text-indigo-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Step {step} of 4</span>
                  {step === 1 ? (
                    <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] text-[#4338CA]">
                      Required
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#F8F9FC] px-2 py-0.5 text-[10px] text-[#64748B]">
                      Optional
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#4338CA] transition-all duration-300"
                    style={{ width: `${(step / 4) * 100}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={submittingFinal}
                onClick={() => setOverlayOpen(false)}
                aria-label="Close and edit basic account info"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8F9FC] hover:text-[#172033] dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* STEP 1: Mandatory Background & Experience */}
            {step === 1 && (
              <div className="mt-5 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                    {activeMode === 'learner'
                      ? 'What best describes your current background?'
                      : 'What is your current role or area of expertise?'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Pick the closest option below, or tell us in your own words if yours isn&apos;t
                    listed.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {BACKGROUND_OPTIONS.map((opt) => {
                    const active = selectedRolePreset === opt && !customRoleMessage.trim();
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSelectedRolePreset(opt);
                          setCustomRoleMessage('');
                          setStep1Error('');
                        }}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-200'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <span>{opt}</span>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <Input
                  label="Not in the options above? Write your role or preference"
                  placeholder="e.g. B.Tech 3rd Year CSE Student / Freelance Video Editor"
                  value={customRoleMessage}
                  onChange={(e) => {
                    setCustomRoleMessage(e.target.value);
                    setStep1Error('');
                  }}
                />

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-[#172033] dark:text-slate-200">
                      Experience Level
                    </label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() => setExperienceLevel(lvl.value)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            experienceLevel === lvl.value
                              ? 'border-[#4338CA] bg-[#4338CA] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Input
                    label="Years of Experience"
                    type="number"
                    min="0"
                    max="60"
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(e.target.value)}
                  />
                </div>

                {step1Error && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {step1Error}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setOverlayOpen(false)}>
                    <ArrowLeft className="h-4 w-4" />
                    Edit Account Info
                  </Button>
                  <Button onClick={handleStep1Next}>
                    Next Question
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: Optional Skills & Custom Topic Preference */}
            {step === 2 && (
              <div className="mt-5 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                    {activeMode === 'mentor'
                      ? 'Which skills can you teach or review?'
                      : activeMode === 'learner'
                      ? 'Which skills are you excited to learn?'
                      : 'Select skills you want to learn or teach'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Select any topics below, type a custom one, or send a short preference message.
                  </p>
                </div>

                {activeMode === 'both' && (
                  <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-1 dark:border-slate-800 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setActiveSkillGoalType('learn')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeSkillGoalType === 'learn'
                          ? 'bg-[#4338CA] text-white'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Want to Learn ({learnSkills.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSkillGoalType('teach')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeSkillGoalType === 'teach'
                          ? 'bg-[#4338CA] text-white'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Can Teach ({teachSkills.length})
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_SKILLS.map((item) => {
                    const list = activeSkillGoalType === 'teach' ? teachSkills : learnSkills;
                    const active = list.some(
                      (s) => s.name.toLowerCase() === item.name.toLowerCase()
                    );
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => toggleSuggestedSkill(item)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#4338CA] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {item.name}
                      </button>
                    );
                  })}
                </div>

                {/* Add custom skill if not listed */}
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="mb-2 text-xs font-semibold text-[#172033] dark:text-slate-200">
                    Skill not in the options? Add it manually:
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="e.g. Rust, Next.js, Motion Design"
                        value={customSkillName}
                        onChange={(e) => setCustomSkillName(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <Select
                        value={customSkillCategoryId || categories[0]?._id || ''}
                        onChange={(e) => setCustomSkillCategoryId(e.target.value)}
                      >
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Button type="button" variant="outline" onClick={addCustomSkill} className="w-full">
                        <Plus className="h-4 w-4" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {(learnSkills.length > 0 || teachSkills.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {learnSkills.map((s) => (
                        <span
                          key={`learn-${s.name}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-xs font-medium text-[#4338CA]"
                        >
                          Learn: {s.name}
                          <button
                            type="button"
                            onClick={() =>
                              setLearnSkills((prev) => prev.filter((x) => x.name !== s.name))
                            }
                            aria-label={`Remove ${s.name}`}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      {teachSkills.map((s) => (
                        <span
                          key={`teach-${s.name}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-xs font-medium text-[#15803D]"
                        >
                          Teach: {s.name}
                          <button
                            type="button"
                            onClick={() =>
                              setTeachSkills((prev) => prev.filter((x) => x.name !== s.name))
                            }
                            aria-label={`Remove ${s.name}`}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <Textarea
                  label="Or share your topic preference in a message (optional)"
                  rows={2}
                  placeholder="e.g. I want to build an end-to-end ML project or prepare for frontend interviews..."
                  value={skillPreferenceMsg}
                  onChange={(e) => setSkillPreferenceMsg(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(3)}>
                      Skip for now
                    </Button>
                    <Button onClick={() => setStep(3)}>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Optional Weekly Availability & Preference Message */}
            {step === 3 && (
              <div className="mt-5 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                    When are you usually available for sessions?
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Helps match you with mentors or learners in compatible time windows—or skip if
                    you prefer flexible scheduling.
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Available Days
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const active = selectedDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleItem(selectedDays, setSelectedDays, day)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#4338CA] bg-[#4338CA] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Preferred Time Slots
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const active = selectedSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleItem(selectedSlots, setSelectedSlots, slot)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                  label="Custom timing preference message (optional)"
                  placeholder="e.g. Only Sunday mornings IST, or async code reviews preferred"
                  value={schedulePreferenceMsg}
                  onChange={(e) => setSchedulePreferenceMsg(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(4)}>
                      Skip for now
                    </Button>
                    <Button onClick={() => setStep(4)}>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Optional Goals / Intro Message & Create Account */}
            {step === 4 && (
              <div className="mt-5 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                    {activeMode === 'mentor'
                      ? 'How do you like to mentor learners?'
                      : 'What would you like to achieve on SkillSwap?'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Pick any goal below, write your own message, or skip straight to your dashboard.
                  </p>
                </div>

                <div className="grid gap-2.5">
                  {promptChoices.map((prompt) => {
                    const active = selectedGoalPrompts.includes(prompt);
                    return (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => toggleItem(selectedGoalPrompts, setSelectedGoalPrompts, prompt)}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#EEF2FF] font-medium text-[#4338CA] dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-200'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <span>{prompt}</span>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#172033] dark:text-slate-200">
                    <MessageSquareText className="h-4 w-4 text-[#4338CA]" />
                    Tell us your preference or goal in a message (optional)
                  </label>
                  <Textarea
                    rows={3}
                    placeholder="Share anything specific you want mentors or learners to know about you..."
                    value={bioPreferenceMsg}
                    onChange={(e) => setBioPreferenceMsg(e.target.value)}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <Button
                    variant="ghost"
                    disabled={submittingFinal}
                    onClick={() => setStep(3)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      disabled={submittingFinal}
                      onClick={() => handleFinalizeSignup({ skipRemaining: true })}
                    >
                      Skip &amp; Create Account
                    </Button>
                    <Button
                      loading={submittingFinal}
                      onClick={() => handleFinalizeSignup({ skipRemaining: false })}
                    >
                      <UserPlus className="h-4 w-4" />
                      Create SkillSwap Account
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
