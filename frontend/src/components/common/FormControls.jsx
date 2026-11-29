import { forwardRef } from 'react';

const baseInputClasses =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

export const FieldWrapper = ({ label, error, hint, required, children, className = '' }) => (
  <div className={`space-y-1.5 ${className}`}>
    {label && (
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </label>
    )}
    {children}
    {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
  </div>
);

export const Input = forwardRef(({ label, error, hint, required, className = '', ...props }, ref) => (
  <FieldWrapper label={label} error={error} hint={hint} required={required}>
    <input
      ref={ref}
      className={`${baseInputClasses} ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''} ${className}`}
      {...props}
    />
  </FieldWrapper>
));
Input.displayName = 'Input';

export const Select = forwardRef(
  ({ label, error, hint, required, children, className = '', ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required}>
      <select
        ref={ref}
        className={`${baseInputClasses} ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  )
);
Select.displayName = 'Select';

export const Textarea = forwardRef(
  ({ label, error, hint, required, rows = 3, className = '', ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required}>
      <textarea
        ref={ref}
        rows={rows}
        className={`${baseInputClasses} resize-y ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''} ${className}`}
        {...props}
      />
    </FieldWrapper>
  )
);
Textarea.displayName = 'Textarea';
