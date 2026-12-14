import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  Compass,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  AlertTriangle,
  QrCode,
  Route,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/auth';
import { useAuth } from '@/features/auth/useAuth';
import { Avatar, Badge, ThemeToggle } from '@/components/ui';
import { Logo } from '@/components/brand/Logo';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const roleNavConfig: Record<UserRole, NavItem[]> = {
  DOCTOR: [
    { to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/doctor/report', label: 'Report an issue', icon: FilePlus2 },
    { to: '/doctor/reports', label: 'My reports', icon: ClipboardList },
    { to: '/navigate', label: 'Hospital navigation', icon: Compass },
  ],
  STAFF: [
    { to: '/staff/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/staff/report', label: 'Report an issue', icon: FilePlus2 },
    { to: '/staff/reports', label: 'My reports', icon: ClipboardList },
    { to: '/navigate', label: 'Hospital navigation', icon: Compass },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/issues', label: 'Issue queue', icon: AlertTriangle },
    { to: '/admin/navigation-impact', label: 'Navigation impact', icon: Route },
    { to: '/admin/qr-checkpoints', label: 'QR checkpoints', icon: QrCode },
    { to: '/admin/assignments', label: 'Maintenance dispatch', icon: Wrench },
    { to: '/admin/users', label: 'People & access', icon: Users },
    { to: '/admin/audit-logs', label: 'Audit history', icon: History },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ],
};

const roleLabels: Record<UserRole, string> = {
  DOCTOR: 'Clinical doctor',
  STAFF: 'Hospital staff',
  ADMIN: 'System administrator',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const navItems = roleNavConfig[user.role];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-brand-panel text-white">
      <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
        <Link to="/" aria-label="WardRoute home" className="rounded-xl">
          <Logo inverse size="sm" showTagline />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-full p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-5">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
          <Avatar name={user.name} role={user.role} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{user.name}</p>
            <p className="truncate text-[11px] font-medium text-brand-mint/80">
              {roleLabels[user.role]}
            </p>
          </div>
        </div>
      </div>

      <nav
        className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-3 py-5"
        aria-label="Role navigation"
      >
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors',
                  isActive
                    ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(165,160,255,0.22)]'
                    : 'text-white/60 hover:bg-white/[0.06] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-brand-mint" />
                  )}
                  <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        <Link
          to="/map"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          Public visitor portal
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-white/55 transition-colors hover:bg-status-danger/20 hover:text-[#FFB4A8]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-muted">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-panel/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 shrink-0 animate-fade-up">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-surface/85 backdrop-blur-xl">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-surface-card text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  WardRoute
                  <span className="text-slate-300">/</span>
                  <span className="truncate text-brand-teal">
                    {roleLabels[user.role]}
                  </span>
                </p>
                <p className="mt-0.5 hidden truncate text-sm font-semibold text-brand-ink sm:block">
                  Operations workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <Badge variant="success" dot className="hidden sm:inline-flex">
                Graph live
              </Badge>
              <Link
                to="/map"
                className="hidden rounded-full px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-pine md:inline-flex"
              >
                Public floor map
              </Link>
              <span className="hidden h-6 w-px bg-slate-200 sm:block" />
              <div className="flex items-center gap-2.5">
                <div className="hidden text-right sm:block">
                  <p className="max-w-[180px] truncate text-xs font-bold text-brand-ink">
                    {user.name}
                  </p>
                  <p className="max-w-[180px] truncate text-[11px] text-slate-500">
                    {user.department ?? user.email}
                  </p>
                </div>
                <Avatar name={user.name} role={user.role} />
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
