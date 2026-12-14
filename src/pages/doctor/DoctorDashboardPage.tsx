import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Compass,
  FilePlus2,
  HeartPulse,
  Pill,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { Button, Card, PageHeader } from '@/components/ui';

const quickRoutes = [
  { label: 'Emergency', to: '/navigate?to=F1-N-ER', icon: HeartPulse },
  { label: 'ICU', to: '/navigate?to=F3-N-ICU', icon: Stethoscope },
  { label: 'Pharmacy', to: '/navigate?to=F1-N-PHARMACY', icon: Pill },
];

export function DoctorDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clinical doctor portal"
        title={`Welcome, ${user?.name ?? 'Doctor'}`}
        description="Jump to a ward, flag a corridor obstruction, or follow the status of a report — all without leaving your workflow."
        actions={
          <Link to="/doctor/report">
            <Button>
              <FilePlus2 className="h-4 w-4" />
              Report facility issue
            </Button>
          </Link>
        }
      />

      <section className="relative overflow-hidden rounded-3xl bg-brand-panel p-6 text-white shadow-lift sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-lg">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-mint/80">
              Clinical quick-route
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">
              Where are you heading?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Step-free directions that already account for verified corridor
              closures.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {quickRoutes.map((route) => {
                const Icon = route.icon;
                return (
                  <Link
                    key={route.label}
                    to={route.to}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-xs font-semibold text-white/85 transition-colors hover:border-brand-mint/40 hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-brand-mint" />
                    {route.label}
                  </Link>
                );
              })}
            </div>
          </div>
          <Link to="/navigate" className="shrink-0">
            <Button variant="teal" size="lg">
              <Compass className="h-4 w-4" />
              Open indoor navigator
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            to: '/navigate',
            icon: Compass,
            title: 'Indoor navigator',
            description: 'Turn-by-turn directions across all three floors.',
            cta: 'Plan a route',
          },
          {
            to: '/doctor/report',
            icon: FilePlus2,
            title: 'Report a hazard',
            description: 'Flag obstructions, spills, or elevator outages.',
            cta: 'New report',
          },
          {
            to: '/doctor/reports',
            icon: ClipboardList,
            title: 'My reports',
            description: 'Track verification and maintenance progress.',
            cta: 'View history',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="group block">
              <Card className="flex h-full flex-col p-5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-brand-teal/40 group-hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine transition-colors group-hover:bg-brand-pine group-hover:text-brand-on-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand-pine" />
                </div>
                <h3 className="mt-4 text-[15px] font-bold tracking-[-0.01em] text-brand-ink">
                  {item.title}
                </h3>
                <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-slate-500">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-pine">
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
