export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const TIME_SLOTS = [
  'Morning (8am-12pm)',
  'Afternoon (12pm-5pm)',
  'Evening (5pm-9pm)',
  'Night (9pm-11pm)',
];

export const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'expert', label: 'Expert' },
];

export const USER_MODES = [
  { value: 'learner', label: 'Learner', description: 'Looking to learn skills from mentors' },
  { value: 'mentor', label: 'Mentor', description: 'Willing to teach and guide learners' },
  { value: 'both', label: 'Mentor + Learner', description: 'Teach some skills and learn others' },
];

export const MODE_LABELS = {
  mentor: 'Mentor',
  learner: 'Learner',
  both: 'Mentor + Learner',
};

export const STATUS_COLORS = {
  Pending:
    'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  Accepted:
    'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  Rejected:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  Cancelled:
    'bg-[#F8F9FC] text-[#64748B] border-[#E5E7EB] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  Active:
    'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  Completed:
    'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  Scheduled:
    'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  Rescheduled:
    'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  open:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  reviewed:
    'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  resolved:
    'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  dismissed:
    'bg-[#F8F9FC] text-[#64748B] border-[#E5E7EB] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const formatDate = (value, opts = {}) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...opts,
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};
