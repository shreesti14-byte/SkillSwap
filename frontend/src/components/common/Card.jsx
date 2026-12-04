export const Card = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)] dark:border-slate-800 dark:bg-slate-900 ${
        hover
          ? 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C7D2FE] hover:shadow-[0_12px_28px_rgba(28,53,147,0.09)] dark:hover:border-indigo-700/70'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
