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
  ChevronDown,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import { skillService } from '../../services/skillSwapService';
import { DAYS_OF_WEEK, EXPERIENCE_LEVELS, TIME_SLOTS, USER_MODES } from '../../utils/constants';
import { Button } from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormControls';
import { SkillSwapLogo } from '../../components/brand/SkillSwapLogo';
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton';

const basicAccountSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name').max(100),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Use at least 6 characters for your password').max(100),
  mode: z.enum(['learner', 'mentor', 'both']),
  referralCode: z.string().max(40).optional(),
});

const ROLE_OPTIONS = {
  learner: [
    'College / University Student',
    'Recent Graduate',
    'Junior Developer',
    'Designer',
    'Working Professional',
    'Self-Taught Builder',
  ],
  mentor: [
    'Software Engineer',
    'Product / UI Designer',
    'Data / AI Engineer',
    'Cloud / DevOps Engineer',
    'Marketing & Growth Lead',
    'Engineering / Product Manager',
  ],
  both: [
    'Full-Stack / Frontend Developer',
    'CS Student & Peer Tutor',
    'UI/UX Designer',
    'Data Scientist / Analyst',
    'Cloud Architect',
    'Product / Business Builder',
  ],
};

const QUICK_SKILLS = [
  { name: 'React', categoryHint: 'Web Development' },
  { name: 'Node.js & Express', categoryHint: 'Web Development' },
  { name: 'System Design', categoryHint: 'Programming' },
  { name: 'Python', categoryHint: 'Programming' },
  { name: 'Figma', categoryHint: 'UI/UX Design' },
  { name: 'UI/UX Design', categoryHint: 'UI/UX Design' },
  { name: 'AWS Architecture', categoryHint: 'Cloud Computing' },
  { name: 'SQL & Data Modeling', categoryHint: 'Data Science' },
  { name: 'Public Speaking', categoryHint: 'Communication' },
  { name: 'Interview Prep', categoryHint: 'Career Development' },
];

const SHORT_DAYS = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

const STARTER_GOALS = {
  learner: [
    'Preparing for technical interviews',
    'Building real-world portfolio projects',
    'Learning fundamentals from scratch',
    'Switching into a new career track',
  ],
  mentor: [
    'Doing 1:1 code & portfolio reviews',
    'Helping students & junior devs grow',
    'Running mock interviews',
    'Sharing real-world architecture insights',
  ],
  both: [
    'Teaching what I know while learning new skills',
    'Consistent weekly 1:1 feedback sessions',
    'Building and reviewing real projects together',
  ],
};

export const SignupPage = () => {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [showReferralInput, setShowReferralInput] = useState(false);
  const [basicValues, setBasicValues] = useState(null);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [submittingFinal, setSubmittingFinal] = useState(false);

  // Step 1 (Mandatory role / experience)
  const [selectedRoleOption, setSelectedRoleOption] = useState('');
  const [customRoleOpen, setCustomRoleOpen] = useState(false);
  const [customRoleText, setCustomRoleText] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('intermediate');
  const [yearsOfExperience, setYearsOfExperience] = useState(1);
  const [step1Error, setStep1Error] = useState('');

  // Step 2 (Optional skills & custom preference message)
  const [activeSkillType, setActiveSkillType] = useState('learn');
  const [teachSkills, setTeachSkills] = useState([]);
  const [learnSkills, setLearnSkills] = useState([]);
  const [showCustomSkillBox, setShowCustomSkillBox] = useState(false);
  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillCategoryId, setCustomSkillCategoryId] = useState('');
  const [skillPreferenceMsg, setSkillPreferenceMsg] = useState('');

  // Step 3 (Optional availability & preference note)
  const [selectedDays, setSelectedDays] = useState(['Monday', 'Wednesday']);
  const [selectedSlots, setSelectedSlots] = useState(['Evening (5pm-9pm)']);
  const [schedulePreferenceMsg, setSchedulePreferenceMsg] = useState('');

  // Step 4 (Optional bio / goal preference)
  const [selectedStarters, setSelectedStarters] = useState([]);
  const [personalMessage, setPersonalMessage] = useState('');

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillService.getCategories(),
  });
  const categories = categoriesData?.categories || [];

  const searchParams = new URLSearchParams(window.location.search);
  const initialRef = searchParams.get('ref') || '';
  const queryMode = searchParams.get('mode');
  const initialMode = ['learner', 'mentor', 'both'].includes(queryMode) ? queryMode : 'learner';

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(basicAccountSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      mode: initialMode,
      referralCode: initialRef,
    },
  });

  useEffect(() => {
    if (initialRef) setShowReferralInput(true);
  }, [initialRef]);

  useEffect(() => {
    if (!overlayOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submittingFinal) setOverlayOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [overlayOpen, submittingFinal]);

  const currentMode = watch('mode');
  const firstName = (basicValues?.fullName || watch('fullName') || '').trim().split(/\s+/)[0];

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
    setActiveSkillType(values.mode === 'mentor' ? 'teach' : 'learn');
    setStep(1);
    setStep1Error('');
    setOverlayOpen(true);
  };

  const toggleSkill = (item) => {
    const catId = resolveCategoryId(item.categoryHint);
    if (!catId) {
      toast.error('Loading categories—please wait a moment.');
      return;
    }
    const setter = activeSkillType === 'teach' ? setTeachSkills : setLearnSkills;
    const list = activeSkillType === 'teach' ? teachSkills : learnSkills;
    const exists = list.some((s) => s.name.toLowerCase() === item.name.toLowerCase());

    if (exists) {
      setter(list.filter((s) => s.name.toLowerCase() !== item.name.toLowerCase()));
    } else {
      setter([
        ...list,
        {
          name: item.name,
          categoryId: catId,
          proficiencyLevel: activeSkillType === 'teach' ? 'advanced' : 'beginner',
          yearsOfExperience: activeSkillType === 'teach' ? Number(yearsOfExperience) || 2 : 0,
        },
      ]);
    }
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkillName.trim();
    const catId = customSkillCategoryId || categories[0]?._id;
    if (!trimmed || !catId) return;
    const setter = activeSkillType === 'teach' ? setTeachSkills : setLearnSkills;
    setter((prev) => {
      if (prev.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [
        ...prev,
        {
          name: trimmed,
          categoryId: catId,
          proficiencyLevel: activeSkillType === 'teach' ? 'advanced' : 'beginner',
          yearsOfExperience: activeSkillType === 'teach' ? Number(yearsOfExperience) || 1 : 0,
        },
      ];
    });
    setCustomSkillName('');
  };

  const handleStep1Continue = () => {
    const chosen = customRoleOpen ? customRoleText.trim() : selectedRoleOption;
    if (!chosen) {
      setStep1Error('Choose one option above or share what you do in your own words.');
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
        (customRoleOpen ? customRoleText.trim() : selectedRoleOption) ||
        'SkillSwap Community Member';

      const interestNames = [
        ...teachSkills.map((s) => s.name),
        ...learnSkills.map((s) => s.name),
      ].slice(0, 8);

      const bioText = skipRemaining
        ? ''
        : [...selectedStarters, personalMessage.trim(), skillPreferenceMsg.trim()]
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
        bio: bioText.slice(0, 1200),
        interests: [...new Set(interestNames)],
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
          ? `Welcome, ${basicValues.fullName.split(' ')[0]}! Earned +${res.creditsAwarded} profile credits.`
          : `Welcome to SkillSwap, ${basicValues.fullName.split(' ')[0]}!`
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const msg = getErrorMessage(error, 'Could not create your account');
      toast.error(msg);
      if (msg.toLowerCase().includes('email')) {
        setOverlayOpen(false);
      }
    } finally {
      setSubmittingFinal(false);
    }
  };

  const activeMode = basicValues?.mode || currentMode;
  const rolePresets = ROLE_OPTIONS[activeMode] || ROLE_OPTIONS.learner;
  const goalStarters = STARTER_GOALS[activeMode] || STARTER_GOALS.learner;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-white dark:bg-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-12">
        {/* Left Side: Full-Bleed Architectural Photo Panel */}
        <div className="hidden p-6 lg:col-span-5 lg:flex">
          <div className="relative flex w-full flex-col justify-end overflow-hidden rounded-3xl border border-[#E5E7EB] dark:border-slate-800">
            <img
              src="/images/signup-learning.jpg"
              alt="Learner smiling at a sunlit study desk with laptop and notebook"
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#172033]/85 via-[#172033]/25 to-transparent" />
            <div className="relative z-10 p-8 text-white">
              <SkillSwapLogo size="sm" variant="inverse" showTagline />
              <p className="mt-4 text-sm leading-relaxed text-slate-100/95">
                &ldquo;Having someone review my actual code and weekly goals turned scattered
                tutorials into real shipped work.&rdquo;
              </p>
              <p className="mt-2 text-xs font-medium text-indigo-200">
                SkillSwap Community • Mentors &amp; Learners
              </p>
            </div>
          </div>
        </div>

        {/* Right Side: Clean Open Real-World Signup Form */}
        <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:col-span-7 lg:px-16">
          <div className="mx-auto w-full max-w-md animate-fade-soft">
            {/* Mobile compact photo */}
            <div className="mb-6 overflow-hidden rounded-2xl border border-[#E5E7EB] lg:hidden">
              <img
                src="/images/signup-learning.jpg"
                alt="Learner smiling at a sunlit study desk"
                className="h-44 w-full object-cover object-top"
              />
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-[#172033] dark:text-white">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
              Start with your basic details. Right after, we&apos;ll ask a couple of quick questions
              to personalize your feed.
            </p>

            <div className="mt-6 space-y-4">
              <GoogleAuthButton
                mode={watch('mode') || 'learner'}
                referralCode={watch('referralCode') || ''}
                label="Continue with Google"
              />

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
                <span className="mx-3 shrink-0 text-xs font-medium text-[#64748B]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#E5E7EB] dark:border-slate-800" />
              </div>
            </div>

            <form onSubmit={handleSubmit(handleBasicSubmit)} className="mt-4 space-y-4">
              <Input
                label="Full name"
                placeholder="Shreesti Panda"
                required
                error={errors.fullName?.message}
                {...register('fullName')}
              />

              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                required
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Password"
                type="password"
                placeholder="At least 6 characters"
                required
                error={errors.password?.message}
                {...register('password')}
              />

              {/* Dropdown as requested */}
              <Select
                label="How would you like to join?"
                required
                error={errors.mode?.message}
                {...register('mode')}
              >
                {USER_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} — {m.description}
                  </option>
                ))}
              </Select>

              {/* Subtle optional referral toggle */}
              <div>
                {!showReferralInput ? (
                  <button
                    type="button"
                    onClick={() => setShowReferralInput(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline cursor-pointer dark:text-indigo-400"
                  >
                    Have a referral code?
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Input
                    label="Referral code (optional)"
                    placeholder="e.g. AISH-E2X8"
                    error={errors.referralCode?.message}
                    {...register('referralCode')}
                  />
                )}
              </div>

              <div className="pt-2">
                <Button type="submit" size="lg" className="w-full">
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-[#64748B] dark:text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#4338CA] hover:underline dark:text-indigo-400"
              >
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Blurred Background Onboarding Questionnaire Modal */}
      {overlayOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tell us a little about yourself"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 p-4 backdrop-blur-md animate-fade-soft"
        >
          <div className="animate-modal-pop relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            {/* Subtle Header Progress */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#4338CA] tabular-nums dark:text-indigo-400">
                  {step} / 4
                </span>
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#EEF2FF] dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#4338CA] transition-all duration-300 ease-out"
                    style={{ width: `${(step / 4) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-[#64748B]">
                  {step === 1 ? 'Required' : 'Optional'}
                </span>
              </div>

              <button
                type="button"
                disabled={submittingFinal}
                onClick={() => setOverlayOpen(false)}
                aria-label="Go back to account details"
                className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F8F9FC] hover:text-[#172033] dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* STEP 1: Conversational Role & Level */}
            {step === 1 && (
              <div key="step-1" className="animate-step-slide mt-6 space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                    {firstName ? `Nice to meet you, ${firstName}. ` : ''}
                    {activeMode === 'mentor'
                      ? 'What do you work on right now?'
                      : 'What do you currently do?'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    So mentors and learners immediately get context on your background.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {rolePresets.map((opt) => {
                    const active = selectedRoleOption === opt && !customRoleOpen;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSelectedRoleOption(opt);
                          setCustomRoleOpen(false);
                          setStep1Error('');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#4338CA] text-white shadow-xs'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {opt}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setCustomRoleOpen(true);
                      setSelectedRoleOption('');
                      setStep1Error('');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer ${
                      customRoleOpen
                        ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA]'
                        : 'border-dashed border-[#CBD5E1] bg-[#F8F9FC] text-[#64748B] hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Something else
                  </button>
                </div>

                {customRoleOpen && (
                  <div className="animate-fade-soft">
                    <Input
                      label="Tell us in your own words"
                      placeholder="e.g. 3rd-year B.Tech student building Android apps"
                      autoFocus
                      value={customRoleText}
                      onChange={(e) => {
                        setCustomRoleText(e.target.value);
                        setStep1Error('');
                      }}
                    />
                  </div>
                )}

                <div className="space-y-4 pt-1">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-[#172033] dark:text-slate-200">
                      Experience level
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() => setExperienceLevel(lvl.value)}
                          className={`whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            experienceLevel === lvl.value
                              ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-200'
                              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="max-w-[160px]">
                    <Input
                      label="Years of experience"
                      type="number"
                      min="0"
                      max="60"
                      value={yearsOfExperience}
                      onChange={(e) => setYearsOfExperience(e.target.value)}
                    />
                  </div>
                </div>

                {step1Error && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {step1Error}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-5 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setOverlayOpen(false)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button onClick={handleStep1Continue}>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: Skills & Custom Preference Message */}
            {step === 2 && (
              <div key="step-2" className="animate-step-slide mt-6 space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                    {activeMode === 'mentor'
                      ? 'Which topics can you mentor on?'
                      : activeMode === 'learner'
                      ? 'What do you want to learn first?'
                      : 'Which skills are on your radar?'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Tap a few topics below. If yours isn&apos;t listed, add it or leave a quick note.
                  </p>
                </div>

                {activeMode === 'both' && (
                  <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-1 dark:border-slate-800 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setActiveSkillType('learn')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeSkillType === 'learn'
                          ? 'bg-[#4338CA] text-white'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Learning ({learnSkills.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSkillType('teach')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeSkillType === 'teach'
                          ? 'bg-[#4338CA] text-white'
                          : 'text-[#64748B]'
                      }`}
                    >
                      Teaching ({teachSkills.length})
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {QUICK_SKILLS.map((item) => {
                    const list = activeSkillType === 'teach' ? teachSkills : learnSkills;
                    const active = list.some(
                      (s) => s.name.toLowerCase() === item.name.toLowerCase()
                    );
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => toggleSkill(item)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#4338CA] text-white shadow-xs'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {item.name}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setShowCustomSkillBox((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#CBD5E1] bg-[#F8F9FC] px-3.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:border-[#4338CA] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Other topic
                  </button>
                </div>

                {showCustomSkillBox && (
                  <div className="animate-fade-soft grid gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3.5 dark:border-slate-800 dark:bg-slate-800/50 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="e.g. Next.js, Video Editing"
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
                      <Button type="button" variant="outline" onClick={handleAddCustomSkill} className="w-full">
                        Add
                      </Button>
                    </div>
                  </div>
                )}

                {(learnSkills.length > 0 || teachSkills.length > 0) && (
                  <div className="flex flex-wrap gap-1.5">
                    {learnSkills.map((s) => (
                      <span
                        key={`learn-${s.name}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-xs font-medium text-[#4338CA]"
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
                        className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-1 text-xs font-medium text-[#15803D]"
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

                <Textarea
                  label="Not sure or looking for something specific? Write a quick preference message"
                  rows={2}
                  placeholder="e.g. Want hands-on backend guidance for my college capstone..."
                  value={skillPreferenceMsg}
                  onChange={(e) => setSkillPreferenceMsg(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-5 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setStep(3)}>
                      Skip
                    </Button>
                    <Button onClick={() => setStep(3)}>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Weekly Availability */}
            {step === 3 && (
              <div key="step-3" className="animate-step-slide mt-6 space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                    When do you usually have free time?
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    So we can highlight mentors or learners with matching schedules.
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Preferred days
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const active = selectedDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleItem(selectedDays, setSelectedDays, day)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'border-[#4338CA] bg-[#4338CA] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {SHORT_DAYS[day]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Time of day
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {TIME_SLOTS.map((slot) => {
                      const active = selectedSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleItem(selectedSlots, setSelectedSlots, slot)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all cursor-pointer ${
                            active
                              ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                              : 'border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          <span>{slot}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                  label="Different schedule? Leave a note"
                  placeholder="e.g. Flexible after 8 PM IST or weekends only"
                  value={schedulePreferenceMsg}
                  onChange={(e) => setSchedulePreferenceMsg(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-5 dark:border-slate-800">
                  <Button variant="ghost" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setStep(4)}>
                      Skip
                    </Button>
                    <Button onClick={() => setStep(4)}>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: Final Quick Goal / Intro */}
            {step === 4 && (
              <div key="step-4" className="animate-step-slide mt-6 space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                    {activeMode === 'mentor'
                      ? 'One last thing—how do you like mentoring?'
                      : 'One last thing—what are you hoping to achieve?'}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                    Pick what resonates or type a quick note for your profile.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {goalStarters.map((starter) => {
                    const active = selectedStarters.includes(starter);
                    return (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => toggleItem(selectedStarters, setSelectedStarters, starter)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-[#4338CA] bg-[#4338CA] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#172033] hover:border-[#4338CA] hover:bg-[#EEF2FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {starter}
                      </button>
                    );
                  })}
                </div>

                <Textarea
                  label="Your own message or preference (optional)"
                  rows={3}
                  placeholder="Write a brief intro about what you're building or looking to learn..."
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-5 dark:border-slate-800">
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
                      Skip &amp; finish
                    </Button>
                    <Button
                      loading={submittingFinal}
                      onClick={() => handleFinalizeSignup({ skipRemaining: false })}
                    >
                      Finish setup
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
