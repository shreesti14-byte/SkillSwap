import { Award, Compass, Crown, Shield, Sparkles } from 'lucide-react';

const LEVEL_STYLES = {
  Beginner: {
    classes:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: Shield,
  },
  'Skill Explorer': {
    classes:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    icon: Compass,
  },
  'Knowledge Sharer': {
    classes:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
    icon: Sparkles,
  },
  'Skill Master': {
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    icon: Crown,
  },
};

export const LevelBadge = ({ levelName = 'Beginner', className = '' }) => {
  const cfg = LEVEL_STYLES[levelName] || {
    classes:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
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
