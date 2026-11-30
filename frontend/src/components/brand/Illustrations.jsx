/**
 * Purposeful vector illustrations aligned to SkillSwap brand palette:
 * Primary #4338CA | Secondary #EEF2FF | Surface #FFFFFF | Text #172033 | Muted #64748B | Success #15803D | Warning #D97706
 */

export const MentorshipExchangeIllustration = ({ className = '' }) => (
  <svg
    viewBox="0 0 460 320"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full h-auto ${className}`}
    aria-hidden="true"
  >
    {/* Subtle structured grid card backdrop */}
    <rect x="8" y="8" width="444" height="304" rx="20" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
    <rect x="24" y="24" width="412" height="36" rx="10" fill="#F8F9FC" stroke="#E5E7EB" />
    <circle cx="44" cy="42" r="5" fill="#4338CA" />
    <rect x="58" y="38" width="110" height="8" rx="4" fill="#172033" fillOpacity="0.85" />
    <rect x="336" y="34" width="84" height="16" rx="8" fill="#EEF2FF" />
    <rect x="350" y="39" width="56" height="6" rx="3" fill="#4338CA" />

    {/* Mentor profile card */}
    <rect x="24" y="78" width="186" height="132" rx="14" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
    <circle cx="56" cy="110" r="18" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.5" />
    <path d="M48 110L54 116L65 105" stroke="#4338CA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="84" y="99" width="96" height="9" rx="4.5" fill="#172033" />
    <rect x="84" y="114" width="70" height="6" rx="3" fill="#64748B" fillOpacity="0.6" />
    <rect x="38" y="142" width="72" height="20" rx="10" fill="#EEF2FF" />
    <rect x="49" y="149" width="50" height="6" rx="3" fill="#4338CA" />
    <rect x="116" y="142" width="76" height="20" rx="10" fill="#F8F9FC" stroke="#E5E7EB" />
    <rect x="128" y="149" width="52" height="6" rx="3" fill="#64748B" />
    <rect x="38" y="176" width="154" height="18" rx="6" fill="#F0FDF4" />
    <circle cx="49" cy="185" r="3.5" fill="#15803D" />
    <rect x="59" y="182" width="96" height="6" rx="3" fill="#15803D" />

    {/* Learner goal card */}
    <rect x="250" y="78" width="186" height="132" rx="14" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
    <circle cx="282" cy="110" r="18" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <path d="M275 110H289M282 103V117" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    <rect x="310" y="99" width="94" height="9" rx="4.5" fill="#172033" />
    <rect x="310" y="114" width="66" height="6" rx="3" fill="#64748B" fillOpacity="0.6" />
    <rect x="264" y="142" width="158" height="8" rx="4" fill="#EEF2FF" />
    <rect x="264" y="142" width="112" height="8" rx="4" fill="#4338CA" />
    <rect x="264" y="162" width="118" height="6" rx="3" fill="#64748B" fillOpacity="0.5" />
    <rect x="264" y="176" width="144" height="18" rx="6" fill="#EEF2FF" />
    <rect x="276" y="182" width="100" height="6" rx="3" fill="#4338CA" />

    {/* Connecting exchange arrows */}
    <path d="M214 128H246" stroke="#4338CA" strokeWidth="2" strokeLinecap="round" />
    <path d="M240 123L246 128L240 133" stroke="#4338CA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M246 156H214" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
    <path d="M220 151L214 156L220 161" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

    {/* Bottom scheduled milestone bar */}
    <rect x="24" y="226" width="412" height="68" rx="14" fill="#F8F9FC" stroke="#E5E7EB" strokeWidth="1.5" />
    <rect x="40" y="244" width="32" height="32" rx="9" fill="#4338CA" />
    <path d="M50 260L54 264L62 255" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="84" y="246" width="150" height="8" rx="4" fill="#172033" />
    <rect x="84" y="262" width="210" height="6" rx="3" fill="#64748B" fillOpacity="0.6" />
    <rect x="342" y="246" width="78" height="28" rx="8" fill="#4338CA" />
    <rect x="358" y="257" width="46" height="6" rx="3" fill="#FFFFFF" />
  </svg>
);

export const LearningProgressIllustration = ({ className = '' }) => (
  <svg
    viewBox="0 0 280 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-full max-w-[260px] h-auto ${className}`}
    aria-hidden="true"
  >
    <rect x="10" y="10" width="260" height="130" rx="14" fill="#F8F9FC" stroke="#E5E7EB" strokeWidth="1.5" />
    <rect x="28" y="28" width="110" height="8" rx="4" fill="#172033" fillOpacity="0.85" />
    <rect x="28" y="44" width="180" height="6" rx="3" fill="#64748B" fillOpacity="0.45" />
    {/* Progress trajectory */}
    <path
      d="M32 114L84 94L138 100L196 66L242 48"
      stroke="#4338CA"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="114" r="4.5" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
    <circle cx="84" cy="94" r="4.5" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
    <circle cx="138" cy="100" r="4.5" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
    <circle cx="196" cy="66" r="4.5" fill="#FFFFFF" stroke="#15803D" strokeWidth="2" />
    <circle cx="242" cy="48" r="5.5" fill="#15803D" />
    <rect x="192" y="24" width="56" height="18" rx="9" fill="#DCFCE7" />
    <rect x="202" y="30" width="36" height="6" rx="3" fill="#15803D" />
  </svg>
);

export const EmptyStateIllustration = ({ variant = 'default', className = '' }) => {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-20 w-28 ${className}`}
      aria-hidden="true"
    >
      <rect x="10" y="12" width="100" height="60" rx="12" fill="#F8F9FC" stroke="#E5E7EB" strokeWidth="1.5" />
      {variant === 'calendar' ? (
        <>
          <rect x="30" y="22" width="60" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M30 33H90" stroke="#E5E7EB" strokeWidth="1.5" />
          <circle cx="44" cy="44" r="3" fill="#4338CA" />
          <rect x="52" y="42" width="26" height="4" rx="2" fill="#94A3B8" />
          <circle cx="44" cy="53" r="3" fill="#15803D" />
          <rect x="52" y="51" width="20" height="4" rx="2" fill="#CBD5E1" />
        </>
      ) : variant === 'wallet' ? (
        <>
          <rect x="28" y="24" width="64" height="38" rx="8" fill="#FFFFFF" stroke="#4338CA" strokeWidth="1.5" />
          <rect x="64" y="37" width="28" height="12" rx="4" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.2" />
          <circle cx="71" cy="43" r="2.5" fill="#4338CA" />
          <line x1="36" y1="35" x2="54" y2="35" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="24" y="24" width="72" height="16" rx="5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
          <circle cx="34" cy="32" r="4" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.2" />
          <rect x="44" y="30" width="40" height="4" rx="2" fill="#CBD5E1" />
          <rect x="24" y="45" width="72" height="16" rx="5" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1.5" />
          <circle cx="34" cy="53" r="4" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.2" />
          <rect x="44" y="51" width="32" height="4" rx="2" fill="#CBD5E1" />
        </>
      )}
    </svg>
  );
};
