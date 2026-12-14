import { Link } from 'react-router-dom';
import { ArrowRight, Clock, LogIn } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';

export function SessionExpiredPage() {
  return (
    <Card className="mx-auto w-full max-w-md overflow-hidden text-center shadow-lift">
      <div className="relative bg-brand-panel px-6 py-9">
        <div className="relative z-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-status-warning/15 text-[#F3C77B] ring-1 ring-white/10">
            <Clock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-white">
            Session expired
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-white/60">
            For security, your hospital session timed out. Sign in again to pick
            up exactly where you left off.
          </p>
        </div>
      </div>
      <CardContent className="space-y-3 pt-6">
        <Link to="/login" className="block">
          <Button className="w-full" size="lg">
            <LogIn className="h-4 w-4" />
            Return to sign in
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link to="/" className="block">
          <Button variant="ghost" className="w-full">
            Back to visitor portal
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
