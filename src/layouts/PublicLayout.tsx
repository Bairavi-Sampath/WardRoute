import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Compass,
  HeartPulse,
  LogIn,
  Map,
  MapPin,
  Menu,
  QrCode,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { cn, getRoleDashboardPath } from '@/lib/utils';
import { useAuth } from '@/features/auth/useAuth';
import { Button, ThemeToggle } from '@/components/ui';
import { Logo } from '@/components/brand/Logo';

const navItems = [
  { to: '/search', label: 'Find a place', short: 'Search', icon: Search },
  { to: '/map', label: 'Floor maps', short: 'Maps', icon: Map },
  { to: '/navigate', label: 'Navigate', short: 'Route', icon: Compass },
  { to: '/scan', label: 'Scan QR', short: 'Scan', icon: QrCode },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-panel focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="rounded-xl">
            <Logo showTagline />
          </Link>

          <nav
            className="hidden items-center gap-0.5 rounded-full border border-slate-200/90 bg-surface-card/80 p-1 shadow-sm md:flex"
            aria-label="Public navigation"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-all duration-200',
                      isActive
                        ? 'bg-brand-pine text-brand-on-primary shadow-soft'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-brand-ink',
                    )
                  }
                >
                  <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated && user ? (
              <Link to={getRoleDashboardPath(user.role)}>
                <Button variant="secondary" size="sm">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {user.role} portal
                  </span>
                  <span className="sm:hidden">Portal</span>
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm">
                  <LogIn className="h-4 w-4" />
                  <span className="hidden sm:inline">Staff sign in</span>
                  <span className="sm:hidden">Sign in</span>
                </Button>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-surface-card text-slate-600 transition-colors hover:bg-slate-50 md:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-surface px-4 pb-4 pt-3 md:hidden">
            <nav className="grid gap-1.5" aria-label="Mobile navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors',
                        isActive
                          ? 'bg-brand-teal-light text-brand-pine'
                          : 'text-slate-700 hover:bg-slate-100',
                      )
                    }
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-card shadow-sm">
                      <Icon className="h-4 w-4" />
                    </span>
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-12 lg:px-8"
      >
        <Outlet />
      </main>

      <footer className="hidden border-t border-slate-200/80 bg-surface/60 md:block">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-sm text-sm leading-relaxed text-slate-500">
              Calm, accessible indoor wayfinding for patients and visitors —
              kept accurate by the hospital teams who maintain every corridor.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Visitor services
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-slate-600 transition-colors hover:text-brand-pine"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Hospital information
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                Emergency Department, Floor 1
              </li>
              <li className="flex items-start gap-2">
                <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                In an emergency, call your local emergency number.
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200/70">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>WardRoute Hospital Operations &amp; Indoor Navigation</span>
            <span>Floors 1–3 · Live pathway status</span>
          </div>
        </div>
      </footer>

      {/* Mobile quick navigation */}
      <nav
        className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-200/80 bg-surface/95 shadow-lift backdrop-blur-xl md:hidden"
        aria-label="Mobile quick navigation"
      >
        <div className="grid grid-cols-4 gap-1 p-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold uppercase tracking-wide transition-colors',
                    isActive
                      ? 'bg-brand-teal-light text-brand-pine'
                      : 'text-slate-500 hover:bg-slate-100',
                  )
                }
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                <span>{item.short}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
