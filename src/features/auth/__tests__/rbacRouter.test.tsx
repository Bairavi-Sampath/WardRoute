import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext, type AuthContextValue } from '../authContextInstance';
import { ProtectedRoute } from '../ProtectedRoute';
import type { AuthUser } from '@/types/auth';

function renderWithAuth(user: AuthUser | null, initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing: false,
    login: async () => user!,
    logout: async () => {},
    refreshSession: async () => {},
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/public" element={<div>Public Portal</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
            <Route path="/unauthorized" element={<div>403 Unauthorized</div>} />

            <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
              <Route path="/doctor/dashboard" element={<div>Doctor Area</div>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['STAFF']} />}>
              <Route path="/staff/dashboard" element={<div>Staff Area</div>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin/dashboard" element={<div>Admin Area</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe('RBAC ProtectedRoute Integration', () => {
  const doctorUser: AuthUser = {
    id: '1',
    name: 'Dr. Test',
    email: 'doc@wardroute.org',
    role: 'DOCTOR',
    isActive: true,
  };
  const adminUser: AuthUser = {
    id: '2',
    name: 'Admin Test',
    email: 'admin@wardroute.org',
    role: 'ADMIN',
    isActive: true,
  };

  it('allows public access without authentication', () => {
    renderWithAuth(null, '/public');
    expect(screen.getByText('Public Portal')).toBeInTheDocument();
  });

  it('redirects unauthenticated users to /login for protected routes', () => {
    renderWithAuth(null, '/doctor/dashboard');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('blocks DOCTOR from accessing ADMIN routes and redirects to /unauthorized', () => {
    renderWithAuth(doctorUser, '/admin/dashboard');
    expect(screen.getByText('403 Unauthorized')).toBeInTheDocument();
  });

  it('blocks DOCTOR from accessing STAFF routes and redirects to /unauthorized', () => {
    renderWithAuth(doctorUser, '/staff/dashboard');
    expect(screen.getByText('403 Unauthorized')).toBeInTheDocument();
  });

  it('allows ADMIN to access ADMIN routes', () => {
    renderWithAuth(adminUser, '/admin/dashboard');
    expect(screen.getByText('Admin Area')).toBeInTheDocument();
  });
});
