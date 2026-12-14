import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Compass,
  FilePlus2,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { Button, Card, PageHeader } from '@/components/ui';

export function StaffDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hospital staff portal"
        title={`Staff portal — ${user?.name ?? 'Team member'}`}
        description="Keep every corridor safe and accurate. Report facility issues with photo evidence and follow them through to resolution."
        actions={
          <Link to="/staff/report">
            <Button>
              <FilePlus2 className="h-4 w-4" />
              Report new issue
            </Button>
          </Link>
        }
      />

      <section className="relative overflow-hidden rounded-3xl border border-brand-teal/20 bg-brand-teal-light/50 p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-pine text-brand-on-primary shadow-soft">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold tracking-[-0.03em] text-brand-ink">
                Spotted something unsafe?
              </h2>
              <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
                A blocked corridor or spill only needs one clear report. Admins
                verify it, maintenance restores it, and public routes update
                automatically.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/staff/report">
              <Button>
                Open issue form
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/navigate">
              <Button variant="outline">
                <Compass className="h-4 w-4" />
                Navigate
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            to: '/staff/report',
            icon: FilePlus2,
            title: 'Submit a facility issue',
            description:
              'Select the affected floor, room or corridor, set a severity, and attach up to three photos.',
            cta: 'Start a report',
          },
          {
            to: '/staff/reports',
            icon: ClipboardList,
            title: 'My reports',
            description:
              'See verification decisions, assigned maintenance teams, and resolution notes in one timeline.',
            cta: 'View all reports',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="group block">
              <Card className="flex h-full flex-col p-6 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-brand-teal/40 group-hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine transition-colors group-hover:bg-brand-pine group-hover:text-brand-on-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand-pine" />
                </div>
                <h3 className="mt-4 text-base font-bold tracking-[-0.01em] text-brand-ink">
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

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-surface-card p-4 sm:flex-row sm:items-center">
        <p className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-500">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
          Not sure which corridor to choose? Open the floor map first — every
          room, lift, and department is labelled.
        </p>
        <Link
          to="/map"
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-pine hover:underline"
        >
          Open floor maps
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
