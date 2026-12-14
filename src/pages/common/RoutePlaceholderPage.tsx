import { Compass, Hammer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, CardContent, CardHeader, Button } from '@/components/ui';

export function RoutePlaceholderPage({
  title,
  description,
  phase,
}: {
  title: string;
  description: string;
  phase: string;
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="overflow-hidden">
        <div className="relative bg-brand-panel px-6 py-8 text-white">
          <div className="relative z-10">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-brand-mint ring-1 ring-white/10">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em]">
              {title}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/60">
              {description}
            </p>
          </div>
        </div>
        <CardHeader>
          <Badge variant="warning" dot>
            Coming in {phase}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-0 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Hammer className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            This screen is planned for {phase}.
          </p>
          <Link to="/">
            <Button variant="outline" size="sm">
              Back to home
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
