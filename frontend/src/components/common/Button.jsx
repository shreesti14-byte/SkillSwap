import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#4338CA] text-white hover:bg-[#3730A3] active:bg-[#312E81] focus-visible:ring-[#4338CA] shadow-xs dark:bg-indigo-600 dark:hover:bg-indigo-500',
  secondary:
    'bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE] hover:bg-[#E0E7FF] active:bg-[#C7D2FE]/60 focus-visible:ring-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800/80 dark:hover:bg-indigo-900/70',
  outline:
    'border border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FC] hover:border-slate-300 active:bg-slate-100 focus-visible:ring-[#4338CA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
  ghost:
    'text-[#64748B] hover:bg-[#EEF2FF]/70 hover:text-[#172033] active:bg-[#EEF2FF] focus-visible:ring-[#4338CA] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 focus-visible:ring-rose-500 shadow-xs',
  hero:
    'bg-white text-[#1C3593] hover:bg-indigo-50 active:bg-indigo-100 focus-visible:ring-white shadow-xs',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-offset-slate-950 cursor-pointer ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
};
