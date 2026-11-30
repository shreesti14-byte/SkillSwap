/**
 * Original SkillSwap Brand Emblem & Wordmark
 * Concept: Abstract S-shaped symbol formed by two interconnecting speech-arrow ribbons
 * representing mutual mentorship, knowledge exchange, and shared growth.
 * Supports full-color, monochrome, and inverse modes across small and display sizes.
 */
const SIZE_MAP = {
  xs: { icon: 24, wordmark: 'text-sm', tagline: 'text-[10px]', gap: 'gap-2' },
  sm: { icon: 32, wordmark: 'text-base', tagline: 'text-[11px]', gap: 'gap-2.5' },
  md: { icon: 38, wordmark: 'text-lg', tagline: 'text-xs', gap: 'gap-2.5' },
  lg: { icon: 46, wordmark: 'text-xl', tagline: 'text-xs', gap: 'gap-3' },
};

export const SkillSwapMark = ({ size = 36, variant = 'color', className = '' }) => {
  const isMono = variant === 'mono';
  const isInverse = variant === 'inverse';

  const containerFill = isMono
    ? 'currentColor'
    : isInverse
    ? '#FFFFFF'
    : '#4338CA';

  const upperFill = isMono
    ? '#FFFFFF'
    : isInverse
    ? '#4338CA'
    : '#FFFFFF';

  const lowerFill = isMono
    ? '#E5E7EB'
    : isInverse
    ? '#3730A3'
    : '#EEF2FF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill={containerFill} />
      {/* Upper interconnecting exchange speech-arrow forming top of S */}
      <path
        d="M11.5 16.5C11.5 12.0817 15.0817 8.5 19.5 8.5H26.5L23.9 6.2C23.48 5.82 23.75 5.12 24.31 5.12H26.2L31.4 10.5L26.2 15.88H24.31C23.75 15.88 23.48 15.18 23.9 14.8L25.65 13.25H19.5C17.7 13.25 16.25 14.7 16.25 16.5C16.25 17.65 16.84 18.67 17.74 19.25H12.45C11.84 18.47 11.5 17.52 11.5 16.5Z"
        fill={upperFill}
      />
      {/* Lower interconnecting exchange speech-arrow forming bottom of S */}
      <path
        d="M28.5 23.5C28.5 27.9183 24.9183 31.5 20.5 31.5H13.5L16.1 33.8C16.52 34.18 16.25 34.88 15.69 34.88H13.8L8.6 29.5L13.8 24.12H15.69C16.25 24.12 16.52 24.82 16.1 25.2L14.35 26.75H20.5C22.3 26.75 23.75 25.3 23.75 23.5C23.75 22.35 23.16 21.33 22.26 20.75H27.55C28.16 21.53 28.5 22.48 28.5 23.5Z"
        fill={lowerFill}
      />
      {/* Center shared collaboration link */}
      <circle cx="20" cy="20" r="2.2" fill={upperFill} />
    </svg>
  );
};

export const SkillSwapLogo = ({
  size = 'sm',
  variant = 'color',
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const cfg = SIZE_MAP[size] || SIZE_MAP.sm;

  return (
    <span className={`inline-flex items-center ${cfg.gap} ${className}`}>
      <SkillSwapMark size={cfg.icon} variant={variant} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-tight ${cfg.wordmark} ${
              variant === 'inverse'
                ? 'text-white'
                : 'text-[#172033] dark:text-white'
            }`}
          >
            Skill<span className={variant === 'mono' ? '' : 'text-[#4338CA] dark:text-indigo-400'}>Swap</span>
          </span>
          {showTagline && (
            <span
              className={`mt-0.5 font-medium ${cfg.tagline} ${
                variant === 'inverse'
                  ? 'text-indigo-100'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Learn together. Grow together.
            </span>
          )}
        </span>
      )}
    </span>
  );
};
