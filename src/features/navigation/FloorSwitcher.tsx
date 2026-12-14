import { cn } from '@/lib/utils';
import type { FloorNumber } from '@/types/graph';

interface FloorSwitcherProps {
  activeFloor: FloorNumber;
  onChange: (floor: FloorNumber) => void;
  routeFloors?: FloorNumber[];
}

const floors: Array<{ num: FloorNumber; label: string; sub: string }> = [
  { num: 1, label: 'Floor 1', sub: 'ER & Pharmacy' },
  { num: 2, label: 'Floor 2', sub: 'Labs & Imaging' },
  { num: 3, label: 'Floor 3', sub: 'ICU & Cardio' },
];

export function FloorSwitcher({
  activeFloor,
  onChange,
  routeFloors = [],
}: FloorSwitcherProps) {
  return (
    <div
      className="grid w-full gap-1.5 rounded-2xl border border-slate-200/80 bg-surface-card p-1.5 shadow-soft sm:inline-flex sm:w-auto"
      role="tablist"
      aria-label="Hospital floor selector"
    >
      {floors.map((f) => {
        const isActive = activeFloor === f.num;
        const hasRoute = routeFloors.includes(f.num);

        return (
          <button
            key={f.num}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(f.num)}
            className={cn(
              'group flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-left transition-all duration-200',
              isActive
                ? 'bg-brand-pine text-brand-on-primary shadow-soft'
                : 'text-slate-600 hover:bg-slate-100 hover:text-brand-ink',
            )}
          >
            <span className="text-[13px] font-bold">{f.label}</span>
            <span
              className={cn(
                'hidden text-[11px] font-medium lg:inline',
                isActive ? 'text-brand-on-primary/65' : 'text-slate-500',
              )}
            >
              {f.sub}
            </span>
            {hasRoute && (
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isActive ? 'bg-brand-mint' : 'bg-brand-teal',
                )}
                title="Route passes through this floor"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
