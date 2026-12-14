import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'teal';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-brand-pine text-brand-on-primary shadow-soft hover:bg-brand-pine-dark hover:shadow-md',
  teal:
    'bg-brand-teal text-brand-on-primary shadow-soft hover:bg-brand-pine hover:shadow-md',
  secondary:
    'bg-brand-panel text-white shadow-soft hover:bg-brand-panel/90 hover:shadow-md',
  outline:
    'border border-slate-300 bg-surface-card text-brand-ink hover:border-brand-pine hover:bg-brand-teal-light/40 hover:text-brand-pine',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-brand-ink',
  danger:
    'bg-status-danger text-brand-on-danger shadow-soft hover:bg-status-danger-hover hover:shadow-md',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-11 gap-1.5 px-3.5 text-xs',
  md: 'min-h-11 gap-2 px-4 text-sm',
  lg: 'min-h-12 gap-2 px-6 text-[15px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex select-none items-center justify-center rounded-xl font-semibold tracking-[-0.01em] transition-all duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-50',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
