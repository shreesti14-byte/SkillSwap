import { Award, Compass, Crown, Shield, TrendingUp } from 'lucide-react';

const LEVEL_STYLES = {
  Beginner: {
    classes:
      'bg-[#F8F9FC] text-[#475569] border-[#E5E7EB] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: Shield,
  },
  'Skill Explorer': {
    classes:
      'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    icon: Compass,
  },
  'Knowledge Sharer': {
    classes:
      'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    icon: TrendingUp,
  },
  'Skill Master': {
    classes:
      'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    icon: Crown,
  },
};

export const LevelBadge = ({ levelName = 'Beginner', className = '' }) => {
  const cfg = LEVEL_STYLES[levelName] || {
    classes:
      'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    icon: Award,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {levelName}
    </span>
  );
};
