export const Card = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)] dark:border-slate-800 dark:bg-slate-900 ${
        hover
          ? 'transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:shadow-[0_6px_18px_rgba(67,56,202,0.08)] dark:hover:border-indigo-700/70'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
