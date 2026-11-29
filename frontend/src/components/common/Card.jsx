export const Card = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
        hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800/70' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
