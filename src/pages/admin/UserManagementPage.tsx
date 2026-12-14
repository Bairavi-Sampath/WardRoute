import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Users } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { adminService } from '@/features/admin/adminService';
import type { UserRole } from '@/types/auth';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';

const roleVariant: Record<
  UserRole,
  'info' | 'teal' | 'neutral' | 'warning'
> = {
  DOCTOR: 'teal',
  STAFF: 'neutral',
  ADMIN: 'info',
};

export function UserManagementPage() {
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');
  const [department, setDepartment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page],
    queryFn: () => adminService.getUsers(page, 10),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createUser({ name, email, role, department }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setName('');
      setEmail('');
      setDepartment('');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (userId: string) =>
      adminService.toggleUserActive(userId, currentAdmin!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People & access"
        title="User management"
        description="Provision doctor, hospital staff, and admin accounts. Admins manage maintenance work; deactivated accounts keep their history but lose access immediately."
        actions={
          data ? (
            <Badge variant="neutral">
              {data.total} account{data.total === 1 ? '' : 's'}
            </Badge>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserPlus className="h-4 w-4 text-brand-teal" />
            Add hospital user
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && email.trim()) createMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <Input
              label="Full name"
              placeholder="Dr. Alex Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              placeholder="alex@wardroute.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
            >
              <option value="DOCTOR">Doctor</option>
              <option value="STAFF">Hospital staff</option>
              <option value="ADMIN">Admin</option>
            </Select>
            <Input
              label="Department"
              placeholder="Cardiology"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              isLoading={createMutation.isPending}
            >
              Create user
            </Button>
          </form>
          {createMutation.isError && (
            <p className="mt-3 text-xs font-medium text-status-danger" role="alert">
              {createMutation.error instanceof Error
                ? createMutation.error.message
                : 'Could not create this user.'}
            </p>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No hospital users yet"
          description="Create the first account using the form above."
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {data.items.map((u) => (
              <li key={u.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-brand-ink">
                      {u.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                  </div>
                  <Badge variant={u.isActive ? 'success' : 'neutral'} dot>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={roleVariant[u.role] ?? 'neutral'}>
                      {u.role}
                    </Badge>
                    {u.department && (
                      <span className="text-[11px] text-slate-500">
                        {u.department}
                      </span>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={u.id === currentAdmin?.id}
                    onClick={() => toggleMutation.mutate(u.id)}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-surface-muted/60 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-brand-teal-light/20"
                  >
                    <td className="px-5 py-3.5 font-semibold text-brand-ink">
                      {u.name}
                      {u.department && (
                        <p className="text-xs font-normal text-slate-500">
                          {u.department}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={roleVariant[u.role] ?? 'neutral'}>
                      {u.role}
                    </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={u.isActive ? 'success' : 'neutral'} dot>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={u.id === currentAdmin?.id}
                        onClick={() => toggleMutation.mutate(u.id)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
              <span>
                Page {data.page} of {data.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
