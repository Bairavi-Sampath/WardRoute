import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, History, QrCode, Route, Users, Wrench } from 'lucide-react';
import { adminMaintenanceApi } from '@/features/admin/adminService';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';

export function AdminDashboardPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ['admin', 'dashboard-summary'],
    queryFn: () => adminMaintenanceApi.getDashboardSummary(),
  });

  const kpis = [
    { label: 'Total Reported Issues', value: summary?.totalIssues ?? 0 },
    { label: 'Pending Verification', value: summary?.pendingVerification ?? 0 },
    { label: 'Verified Issues', value: summary?.verifiedIssues ?? 0 },
    { label: 'Assigned Tasks', value: summary?.assignedTasks ?? 0 },
    { label: 'Work In Progress', value: summary?.inProgressTasks ?? 0 },
    { label: 'Awaiting Approval', value: summary?.awaitingApprovalTasks ?? 0 },
    { label: 'Resolved Tasks', value: summary?.resolvedTasks ?? 0 },
    {
      label: 'Active QR Checkpoints',
      value: summary?.qrCheckpointsActive ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Operations & Navigation Control Center
        </h1>
        <p className="text-sm text-slate-500">
          Verify facility issues, analyze blocked pathway impact, and manage all
          maintenance work orders.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label}>
              <CardContent className="space-y-1 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {k.label}
                </p>
                <p className="text-2xl font-bold text-brand-navy">{k.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-warning" />
              Issue Management
            </CardTitle>
            <CardDescription>
              Review, verify, or reject incoming doctor and staff reports.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/issues">
              <Button variant="outline" size="sm">
                Open Queue
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-brand-blue" />
              Maintenance Management
            </CardTitle>
            <CardDescription>
              Create tasks, assign teams, record completion reports, and approve
              resolutions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/assignments">
              <Button variant="primary" size="sm">
                Manage Maintenance
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Route className="h-4 w-4 text-status-danger" />
              Navigation Impact
            </CardTitle>
            <CardDescription>
              Inspect blocked edges, impacted critical routes, and overrides.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/navigation-impact">
              <Button variant="outline" size="sm">
                Inspect Routes
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-brand-teal" />
              QR Checkpoints
            </CardTitle>
            <CardDescription>
              View indoor positioning signs, link them to nodes, activate or
              retire them, and print demo sheets.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/qr-checkpoints">
              <Button variant="outline" size="sm">
                Manage Checkpoints
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-teal" />
              User Management
            </CardTitle>
            <CardDescription>
              Manage Doctor, Staff, and Admin accounts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/users">
              <Button variant="outline" size="sm">
                Manage Users
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-600" />
              Audit History
            </CardTitle>
            <CardDescription>
              Track verifications, maintenance approvals, and pathway
              restorations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/admin/audit-logs">
              <Button variant="outline" size="sm">
                View Audit Log
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
