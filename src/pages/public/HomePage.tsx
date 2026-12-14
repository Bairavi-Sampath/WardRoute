import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Compass,
  Map,
  MapPin,
  QrCode,
  Search,
} from 'lucide-react';
import {
  AlertBanner,
  Button,
  Card,
  Input,
} from '@/components/ui';

const visitorSteps = [
  {
    icon: QrCode,
    title: 'Set your starting point',
    description: 'Scan a WardRoute sign or choose a location from the directory.',
  },
  {
    icon: Search,
    title: 'Choose where to go',
    description: 'Search for a department, room, service, or facility.',
  },
  {
    icon: Compass,
    title: 'Follow the route',
    description: 'Use the map and turn-by-turn steps. Progress is manual; no indoor tracking is used.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <AlertBanner variant="warning" title="Sample hospital data">
        This site currently uses a synthetic teaching layout and sample locations,
        not a verified hospital map. Confirm directions with hospital staff.
      </AlertBanner>

      <section
        aria-labelledby="welcome-heading"
        className="rounded-3xl border border-slate-200/80 bg-surface-card p-6 shadow-soft sm:p-9 lg:p-12"
      >
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-pine">
            WardRoute · Visitor navigation
          </p>
          <h1
            id="welcome-heading"
            className="mt-3 text-3xl font-bold leading-tight tracking-[-0.035em] text-brand-ink sm:text-4xl"
          >
            Welcome. Where do you need to go?
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
            Find a destination, scan a nearby sign to set your starting point,
            and follow clear directions. No account is needed.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link to="/scan" className="sm:order-1">
              <Button size="lg" className="w-full sm:w-auto">
                <QrCode className="h-5 w-5" aria-hidden="true" />
                Scan a location QR code
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/search" className="sm:order-2">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                <MapPin className="h-5 w-5" aria-hidden="true" />
                Choose a starting location
              </Button>
            </Link>
          </div>

          <form
            onSubmit={submitSearch}
            className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-end"
            role="search"
            aria-label="Search destinations"
          >
            <Input
              label="Or search for a destination"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a department, room, or service"
            />
            <Button type="submit" variant="secondary" className="shrink-0">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search directory
            </Button>
          </form>
        </div>
      </section>

      <section aria-labelledby="steps-heading" className="space-y-4">
        <div>
          <h2
            id="steps-heading"
            className="text-xl font-semibold tracking-[-0.02em] text-brand-ink"
          >
            Getting around
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Start with a sign or choose a known location, then select your
            destination.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {visitorSteps.map(({ icon: Icon, title, description }, index) => (
            <Card key={title} className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-brand-ink">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-label="Accessibility and floor maps"
        className="grid gap-4 sm:grid-cols-2"
      >
        <Link to="/navigate?accessible=true">
          <Card className="flex h-full items-start gap-4 p-5 transition-colors hover:border-brand-pine/50">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine">
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold text-brand-ink">
                Step-free route
              </span>
              <span className="mt-1 block text-sm text-slate-600">
                Step-free routing is selected by default and avoids stairs where
                the graph marks them.
              </span>
            </span>
          </Card>
        </Link>
        <Link to="/map">
          <Card className="flex h-full items-start gap-4 p-5 transition-colors hover:border-brand-pine/50">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine">
              <Map className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold text-brand-ink">
                Browse sample floor maps
              </span>
              <span className="mt-1 block text-sm text-slate-600">
                Explore the demo layout. It is not a real hospital floor plan.
              </span>
            </span>
          </Card>
        </Link>
      </section>
    </div>
  );
}
