import { Link, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  GitBranch,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/ui';

const features = [
  {
    icon: GitBranch,
    title: 'Live pathway status',
    description: 'Closures verified by admins reroute visitors instantly.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based workspaces',
    description: 'Doctors, hospital staff, and admins use role-based workspaces.',
  },
  {
    icon: CheckCircle2,
    title: 'Auditable operations',
    description: 'Every verification, override, and repair is recorded.',
  },
];

export function AuthLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-brand-panel lg:flex lg:flex-col lg:justify-between">
        <div className="relative z-10 p-10 xl:p-14">
          <Link to="/" className="inline-flex rounded-xl">
            <Logo inverse showTagline size="lg" />
          </Link>
          <h1 className="mt-16 max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] text-white xl:text-[44px]">
            Every corridor,
            <br />
            <span className="text-brand-mint">clear and calm.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/65">
            The operations workspace behind WardRoute’s visitor wayfinding —
            Doctors and hospital staff report issues; admins manage access and
            maintenance work.
          </p>
        </div>

        <div className="relative z-10 p-10 xl:p-14">
          <div className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-mint/15 text-brand-mint">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
            WardRoute · Hospital operations
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-screen flex-col bg-surface px-4 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-brand-pine"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Visitor portal
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="lg:hidden">
              <Logo size="sm" />
            </span>
          </div>
        </div>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Outlet />
        </main>

        <footer className="text-center text-[11px] text-slate-500">
          WardRoute Hospital Operations &amp; Indoor Navigation System
        </footer>
      </div>
    </div>
  );
}
