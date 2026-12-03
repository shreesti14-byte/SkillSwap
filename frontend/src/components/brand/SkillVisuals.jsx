import {
  BarChart3,
  BrainCircuit,
  Briefcase,
  Cloud,
  Code2,
  Megaphone,
  MessageSquare,
  Palette,
  Terminal,
  TrendingUp,
} from 'lucide-react';

/**
 * Maps skill categories and keywords to consistent Lucide icons and crisp domain visuals
 * across Programming, Design, Marketing, Communication, Business, Data, AI/ML, and Cloud.
 */
const DOMAIN_CONFIGS = {
  programming: {
    key: 'programming',
    label: 'Programming',
    icon: Terminal,
    accentBg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    accentText: 'text-[#4338CA] dark:text-indigo-300',
    borderAccent: 'border-[#C7D2FE] dark:border-indigo-900/60',
    stripeColor: '#4338CA',
  },
  web: {
    key: 'web',
    label: 'Web Development',
    icon: Code2,
    accentBg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    accentText: 'text-[#4338CA] dark:text-indigo-300',
    borderAccent: 'border-[#C7D2FE] dark:border-indigo-900/60',
    stripeColor: '#4338CA',
  },
  design: {
    key: 'design',
    label: 'UI/UX Design',
    icon: Palette,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
    accentText: 'text-[#D97706] dark:text-amber-300',
    borderAccent: 'border-amber-200 dark:border-amber-900/50',
    stripeColor: '#D97706',
  },
  marketing: {
    key: 'marketing',
    label: 'Business & Marketing',
    icon: Megaphone,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-[#15803D] dark:text-emerald-300',
    borderAccent: 'border-emerald-200 dark:border-emerald-900/50',
    stripeColor: '#15803D',
  },
  communication: {
    key: 'communication',
    label: 'Communication',
    icon: MessageSquare,
    accentBg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    accentText: 'text-[#4338CA] dark:text-indigo-300',
    borderAccent: 'border-[#C7D2FE] dark:border-indigo-900/60',
    stripeColor: '#4338CA',
  },
  business: {
    key: 'business',
    label: 'Career & Business',
    icon: Briefcase,
    accentBg: 'bg-slate-100 dark:bg-slate-800',
    accentText: 'text-[#172033] dark:text-slate-200',
    borderAccent: 'border-[#E5E7EB] dark:border-slate-700',
    stripeColor: '#172033',
  },
  data: {
    key: 'data',
    label: 'Data Science',
    icon: BarChart3,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-[#15803D] dark:text-emerald-300',
    borderAccent: 'border-emerald-200 dark:border-emerald-900/50',
    stripeColor: '#15803D',
  },
  ai: {
    key: 'ai',
    label: 'AI / ML',
    icon: BrainCircuit,
    accentBg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    accentText: 'text-[#4338CA] dark:text-indigo-300',
    borderAccent: 'border-[#C7D2FE] dark:border-indigo-900/60',
    stripeColor: '#4338CA',
  },
  cloud: {
    key: 'cloud',
    label: 'Cloud & DevOps',
    icon: Cloud,
    accentBg: 'bg-slate-100 dark:bg-slate-800',
    accentText: 'text-[#172033] dark:text-slate-200',
    borderAccent: 'border-[#E5E7EB] dark:border-slate-700',
    stripeColor: '#4338CA',
  },
};

export function resolveSkillDomain(categoryName = '', skillName = '') {
  const cat = String(categoryName).toLowerCase();
  const hay = `${cat} ${skillName}`.toLowerCase();

  // Check category & engineering terms before generic "design" (so "System Design" maps to Programming)
  if (
    cat.includes('ui/ux') ||
    hay.includes('ui/ux') ||
    hay.includes('figma') ||
    hay.includes('design system') ||
    hay.includes('user research') ||
    hay.includes('product design')
  ) {
    return DOMAIN_CONFIGS.design;
  }
  if (cat.includes('programming') || hay.includes('system design') || hay.includes('algorithm')) {
    return DOMAIN_CONFIGS.programming;
  }
  if (hay.includes('market') || hay.includes('growth') || hay.includes('saas') || hay.includes('copy')) {
    return DOMAIN_CONFIGS.marketing;
  }
  if (hay.includes('communicat') || hay.includes('speaking') || hay.includes('writing')) {
    return DOMAIN_CONFIGS.communication;
  }
  if (hay.includes('career') || hay.includes('business') || hay.includes('interview') || hay.includes('leadership')) {
    return DOMAIN_CONFIGS.business;
  }
  if (hay.includes('ai') || hay.includes('ml') || hay.includes('machine') || hay.includes('llm')) {
    return DOMAIN_CONFIGS.ai;
  }
  if (hay.includes('data') || hay.includes('sql') || hay.includes('analytics')) {
    return DOMAIN_CONFIGS.data;
  }
  if (hay.includes('cloud') || hay.includes('aws') || hay.includes('docker') || hay.includes('kubernetes') || hay.includes('devops') || hay.includes('ci/cd')) {
    return DOMAIN_CONFIGS.cloud;
  }
  if (hay.includes('web') || hay.includes('react') || hay.includes('node') || hay.includes('tailwind')) {
    return DOMAIN_CONFIGS.web;
  }
  return DOMAIN_CONFIGS.programming;
}

export const SkillDomainIcon = ({ categoryName = '', skillName = '', size = 'md', className = '' }) => {
  const domain = resolveSkillDomain(categoryName, skillName);
  const Icon = domain.icon || TrendingUp;
  const sizeClasses =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
      ? 'h-12 w-12 rounded-xl'
      : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center border ${domain.accentBg} ${domain.accentText} ${domain.borderAccent} ${sizeClasses} ${className}`}
    >
      <Icon className={iconSize} />
    </div>
  );
};

export const SkillDomainVisualBanner = ({ categoryName = '', skillName = '' }) => {
  const domain = resolveSkillDomain(categoryName, skillName);

  return (
    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-800/70">
      <svg viewBox="0 0 96 56" fill="none" className="h-full w-full" aria-hidden="true">
        {domain.key === 'design' && (
          <>
            <rect x="10" y="10" width="32" height="36" rx="4" stroke="#D97706" strokeWidth="1.5" />
            <circle cx="62" cy="24" r="11" stroke="#4338CA" strokeWidth="1.5" />
            <path d="M50 42H82" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="8" y="8" width="4" height="4" fill="#D97706" />
            <rect x="40" y="44" width="4" height="4" fill="#D97706" />
          </>
        )}
        {domain.key === 'marketing' && (
          <>
            <path d="M12 40L32 28L50 34L82 14" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="32" cy="28" r="3" fill="#15803D" />
            <circle cx="50" cy="34" r="3" fill="#15803D" />
            <circle cx="82" cy="14" r="3.5" fill="#4338CA" />
            <line x1="12" y1="45" x2="84" y2="45" stroke="#E5E7EB" strokeWidth="1.5" />
          </>
        )}
        {domain.key === 'communication' && (
          <>
            <rect x="10" y="10" width="42" height="20" rx="6" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.5" />
            <line x1="18" y1="18" x2="42" y2="18" stroke="#4338CA" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="18" y1="23" x2="34" y2="23" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="42" y="28" width="44" height="18" rx="6" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
            <line x1="50" y1="37" x2="76" y2="37" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {domain.key === 'business' && (
          <>
            <rect x="12" y="30" width="12" height="16" rx="2" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.2" />
            <rect x="30" y="22" width="12" height="24" rx="2" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.2" />
            <rect x="48" y="14" width="12" height="32" rx="2" fill="#4338CA" />
            <rect x="66" y="18" width="12" height="28" rx="2" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.2" />
          </>
        )}
        {!['design', 'marketing', 'communication', 'business'].includes(domain.key) && (
          <>
            <rect x="10" y="10" width="76" height="36" rx="6" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
            <circle cx="18" cy="17" r="2" fill="#4338CA" />
            <circle cx="24" cy="17" r="2" fill="#D97706" />
            <circle cx="30" cy="17" r="2" fill="#15803D" />
            <line x1="18" y1="26" x2="46" y2="26" stroke="#4338CA" strokeWidth="2" strokeLinecap="round" />
            <line x1="18" y1="33" x2="70" y2="33" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="26" y1="39" x2="58" y2="39" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};
