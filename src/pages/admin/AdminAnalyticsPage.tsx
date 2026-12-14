import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Route,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminService } from '@/features/admin/adminService';
import {
  AlertBanner,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Skeleton,
  StatCard,
} from '@/components/ui';

export function AdminAnalyticsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => adminService.getAnalytics(),
  });

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Facility analytics"
          title="Reports & trends"
          description="Operational metrics across all three hospital floors and maintenance categories."
        />
        <AlertBanner variant="danger" title="Analytics unavailable">
          We couldn’t load facility metrics right now. Please refresh the page or
          try again shortly.
        </AlertBanner>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Facility analytics"
          title="Reports & trends"
          description="Operational metrics across all three hospital floors and maintenance categories."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Facility analytics"
        title="Reports & trends"
        description="Operational metrics across all three hospital floors and maintenance categories."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total reported"
          value={data.totalIssues}
          icon={ClipboardList}
          tone="mint"
          hint="All time"
        />
        <StatCard
          label="Open / active"
          value={data.openIssues}
          icon={Activity}
          tone="amber"
          hint="Awaiting resolution"
        />
        <StatCard
          label="Blocked pathways"
          value={data.blockedEdgesCount}
          icon={Route}
          tone="clay"
          hint="Currently closed"
        />
        <StatCard
          label="Resolved"
          value={data.resolvedIssues}
          icon={CheckCircle2}
          tone="pine"
          hint="Work completed"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Issues by hospital floor</CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byFloor} barCategoryGap="32%">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E4E1D6"
                  vertical={false}
                />
                <XAxis
                  dataKey="floor"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E1D6' }}
                  tick={{ fill: '#6F6B5E' }}
                />
                <YAxis
                  allowDecimals={false}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#6F6B5E' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(21, 131, 111, 0.08)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E4E1D6',
                    boxShadow: '0 12px 32px -20px rgba(18, 49, 43, 0.35)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#0F5C4C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Issues by category</CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byCategory} barCategoryGap="32%">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E4E1D6"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: '#E4E1D6' }}
                  tick={{ fill: '#6F6B5E' }}
                />
                <YAxis
                  allowDecimals={false}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#6F6B5E' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(21, 131, 111, 0.08)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E4E1D6',
                    boxShadow: '0 12px 32px -20px rgba(18, 49, 43, 0.35)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#15836F" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
