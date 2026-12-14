import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/auth';

const roleTone: Record<UserRole, string> = {
  DOCTOR: 'bg-brand-teal-light text-brand-pine',
  STAFF: 'bg-brand-sand text-slate-700',
  ADMIN: 'bg-brand-panel text-white',
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({
  name,
  role,
  size = 'md',
  className,
}: {
  name: string;
  role?: UserRole;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'lg'
      ? 'h-12 w-12 text-sm'
      : size === 'sm'
        ? 'h-8 w-8 text-[10px]'
        : 'h-10 w-10 text-xs';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide ring-1 ring-inset ring-black/5',
        role ? roleTone[role] : 'bg-brand-teal-light text-brand-pine',
        sizeClass,
        className,
      )}
      aria-hidden="true"
      title={name}
    >
      {initials(name) || 'WR'}
    </span>
  );
}
