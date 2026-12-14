import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const reactId = useId();
    const textareaId = id || props.name || reactId;
    const messageId = `${textareaId}-message`;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-[13px] font-semibold text-slate-700"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? messageId : undefined}
          className={cn(
            'block w-full rounded-xl border bg-surface-card px-3.5 py-3 text-sm leading-relaxed text-brand-ink shadow-inset transition-all duration-200 placeholder:text-slate-400',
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

Textarea.displayName = 'Textarea';
