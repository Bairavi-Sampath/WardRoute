import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const reactId = useId();
    const inputId = id || props.name || reactId;
    const messageId = `${inputId}-message`;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-semibold text-slate-700"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? messageId : undefined}
          className={cn(
            'block h-11 w-full rounded-xl border bg-surface-card px-3.5 text-sm text-brand-ink shadow-inset transition-all duration-200 placeholder:text-slate-400',
            error
              ? 'border-status-danger focus:border-status-danger focus:ring-4 focus:ring-status-danger/10'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand-pine focus:ring-4 focus:ring-brand-teal-light/70',
            className,
          )}
          {...props}
        />
        {error && (
          <p
            id={messageId}
            className="text-xs font-medium text-status-danger"
            role="alert"
          >
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={messageId} className="text-xs text-slate-500">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
