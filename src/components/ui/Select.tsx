import {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
} from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, id, children, ...props }, ref) => {
    const reactId = useId();
    const selectId = id || props.name || reactId;
    const messageId = `${selectId}-message`;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[13px] font-semibold text-slate-700"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? messageId : undefined}
            className={cn(
              'block h-11 w-full appearance-none rounded-xl border bg-surface-card px-3.5 pr-10 text-sm text-brand-ink shadow-inset transition-all duration-200 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
              error
                ? 'border-status-danger focus:border-status-danger focus:ring-4 focus:ring-status-danger/10'
                : 'border-slate-300 hover:border-slate-400 focus:border-brand-pine focus:ring-4 focus:ring-brand-teal-light/70',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
        </div>
        {error && (
          <p
            id={messageId}
            className="text-xs font-medium text-status-danger"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = 'Select';
