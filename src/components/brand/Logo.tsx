import { cn } from '@/lib/utils';

function RouteMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9 23V14a4 4 0 0 1 4-4h6a4 4 0 0 0 4-4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="9" cy="23" r="2.6" fill="currentColor" />
      <circle cx="23" cy="6" r="2.6" fill="currentColor" className="opacity-70" />
    </svg>
  );
}

export function Logo({
  inverse = false,
  showTagline = false,
  size = 'md',
  className,
}: {
  inverse?: boolean;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const tileSize =
    size === 'lg' ? 'h-12 w-12 rounded-2xl' : size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const wordSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center shadow-soft',
          tileSize,
          inverse
            ? 'bg-white/10 text-brand-mint ring-1 ring-white/15'
            : 'bg-gradient-to-br from-brand-pine to-brand-panel text-brand-mint',
        )}
      >
        <RouteMark className={iconSize} />
      </span>
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'font-display font-extrabold tracking-[-0.035em]',
            wordSize,
            inverse ? 'text-white' : 'text-brand-ink',
          )}
        >
          WardRoute
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 hidden text-[9px] font-bold uppercase tracking-[0.22em] sm:block',
              inverse ? 'text-brand-mint/80' : 'text-brand-teal',
            )}
          >
            Hospital wayfinding
          </span>
        )}
      </span>
    </div>
  );
}
