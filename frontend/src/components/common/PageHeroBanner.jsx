export const PageHeroBanner = ({
  image = '/images/mentors-community.jpg',
  imageAlt = 'SkillSwap community collaboration',
  eyebrow,
  title,
  subtitle,
  avatars = [],
  avatarNote,
  rightContent,
  compact = false,
  livePulse = false,
  className = '',
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-[24px] bg-[#13256B] text-white shadow-[0_16px_42px_rgba(19,37,107,0.16)] ${
        compact ? 'px-6 py-6 sm:px-8 sm:py-7' : 'px-6 py-8 sm:px-10 sm:py-10'
      } ${className}`}
    >
      <img
        src={image}
        alt={imageAlt}
        className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-40"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0F1B4C]/92 via-[#172768]/82 to-[#1C3593]/55"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          {eyebrow && (
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-100 backdrop-blur-md">
              {livePulse && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
              )}
              <span>{eyebrow}</span>
            </div>
          )}

          <h1
            className={`mt-2.5 font-display font-extrabold tracking-tight text-white ${
              compact ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-4xl'
            }`}
          >
            {title}
          </h1>

          {subtitle && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              {subtitle}
            </p>
          )}

          {avatars.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {avatars.map((av, idx) => (
                  <img
                    key={av.src || idx}
                    src={av.src}
                    alt={av.alt || 'SkillSwap member'}
                    className="h-8 w-8 rounded-full border-2 border-[#1C3593] object-cover shadow-sm"
                  />
                ))}
              </div>
              {avatarNote && (
                <span className="text-xs font-medium text-indigo-100/95">{avatarNote}</span>
              )}
            </div>
          )}
        </div>

        {rightContent && <div className="shrink-0">{rightContent}</div>}
      </div>
    </div>
  );
};
