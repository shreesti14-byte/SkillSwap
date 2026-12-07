import { useEffect, useState } from 'react';

const SIZES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const Avatar = ({ src, name, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name || 'SkillSwap member'}
        loading="lazy"
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-full border border-[#E5E7EB] bg-[#EEF2FF] object-cover dark:border-slate-700 dark:bg-slate-800 ${
          SIZES[size] || SIZES.md
        } ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'SkillSwap member'}
      className={`flex shrink-0 items-center justify-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] font-semibold text-[#4338CA] dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200 ${
        SIZES[size] || SIZES.md
      } ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
