import { Link } from 'react-router-dom';
import { ArrowRight, Map, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { getRoleDashboardPath } from '@/lib/utils';
import { Button, Card, CardContent } from '@/components/ui';

export function UnauthorizedPage() {
  const { user } = useAuth();
  const fallbackPath = user ? getRoleDashboardPath(user.role) : '/';

  return (
    <Card className="mx-auto w-full max-w-md overflow-hidden text-center shadow-lift">
      <div className="relative bg-brand-panel px-6 py-9">
        <div className="relative z-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-status-danger/20 text-[#FFB4A8] ring-1 ring-white/10">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-mint/70">
            403 · Access restricted
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-white">
            This area isn’t yours
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-white/60">
            {user
              ? `Your ${user.role.toLowerCase()} account doesn’t have permission to open this workspace.`
              : 'Sign in with an account that has permission to open this workspace.'}
          </p>
        </div>
      </div>
      <CardContent className="space-y-3 pt-6">
        <Link to={fallbackPath} className="block">
          <Button className="w-full" size="lg">
            Go to my dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link to="/map" className="block">
          <Button variant="outline" className="w-full">
            <Map className="h-4 w-4" />
            Open the public floor map
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
