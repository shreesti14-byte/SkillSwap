import { forwardRef, useId } from 'react';

const baseInputClasses =
  'w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-[#64748B]/70 transition-colors focus:border-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/15 disabled:bg-[#F8F9FC] disabled:text-[#64748B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400';

export const FieldWrapper = ({ id, label, error, hint, required, children, className = '' }) => (
  <div className={`space-y-1.5 ${className}`}>
    {label && (
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#172033] dark:text-slate-200"
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
    )}
    {children}
    {hint && !error && <p className="text-xs text-[#64748B] dark:text-slate-400">{hint}</p>}
    {error && (
      <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
        {error}
      </p>
    )}
  </div>
);

export const Input = forwardRef(
  ({ id, label, error, hint, required, className = '', ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id || generatedId;
    return (
      <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={required}>
        <input
          id={fieldId}
          ref={ref}
          aria-invalid={error ? 'true' : undefined}
          className={`${baseInputClasses} ${
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''
          } ${className}`}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Input.displayName = 'Input';

export const Select = forwardRef(
  ({ id, label, error, hint, required, children, className = '', ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id || generatedId;
    return (
      <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={required}>
        <select
          id={fieldId}
          ref={ref}
          aria-invalid={error ? 'true' : undefined}
          className={`${baseInputClasses} ${
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''
          } ${className}`}
          {...props}
        >
          {children}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = 'Select';

export const Textarea = forwardRef(
  ({ id, label, error, hint, required, rows = 3, className = '', ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id || generatedId;
    return (
      <FieldWrapper id={fieldId} label={label} error={error} hint={hint} required={required}>
        <textarea
          id={fieldId}
          ref={ref}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          className={`${baseInputClasses} resize-y ${
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''
          } ${className}`}
          {...props}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = 'Textarea';
