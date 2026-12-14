import type { AuthUser, UserRole } from '@/types/auth';

/**
 * Typed development fixtures used ONLY when VITE_USE_DEV_FIXTURES=true
 * and no backend server is running. Never imported in production API paths.
 */
export const DEV_FIXTURE_USERS: Record<string, AuthUser> = {
  'doctor@wardroute.org': {
    id: 'usr-doc-01',
    name: 'Dr. Elena Vance',
    email: 'doctor@wardroute.org',
    role: 'DOCTOR',
    department: 'Cardiology',
    isActive: true,
  },
  'staff@wardroute.org': {
    id: 'usr-stf-01',
    name: 'Marcus Chen',
    email: 'staff@wardroute.org',
    role: 'STAFF',
    department: 'Nursing Station F2',
    isActive: true,
  },
  'admin@wardroute.org': {
    id: 'usr-adm-01',
    name: 'Sarah Jenkins',
    email: 'admin@wardroute.org',
    role: 'ADMIN',
    department: 'Facility Operations',
    isActive: true,
  },
};

const DEV_SESSION_KEY = 'wardroute_dev_fixture_role';

export function getDevFixtureUser(): AuthUser | null {
  const role = sessionStorage.getItem(DEV_SESSION_KEY) as UserRole | null;
  if (!role) return null;
  return (
    Object.values(DEV_FIXTURE_USERS).find((u) => u.role === role) ?? null
  );
}

export function setDevFixtureUser(user: AuthUser | null) {
  if (!user) {
    sessionStorage.removeItem(DEV_SESSION_KEY);
  } else {
    sessionStorage.setItem(DEV_SESSION_KEY, user.role);
  }
}
