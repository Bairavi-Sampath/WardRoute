import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PublicLayout } from '@/layouts/PublicLayout';

const HomePage = lazy(() =>
  import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage })),
);
const LocationSearchPage = lazy(() =>
  import('@/pages/public/LocationSearchPage').then((m) => ({
    default: m.LocationSearchPage,
  })),
);
const FloorMapPage = lazy(() =>
  import('@/pages/public/FloorMapPage').then((m) => ({
    default: m.FloorMapPage,
  })),
);
const IndoorNavigationPage = lazy(() =>
  import('@/pages/public/IndoorNavigationPage').then((m) => ({
    default: m.IndoorNavigationPage,
  })),
);
const QRScannerPage = lazy(() =>
  import('@/pages/public/QRScannerPage').then((m) => ({
    default: m.QRScannerPage,
  })),
);
const LocationDetailsPage = lazy(() =>
  import('@/pages/public/LocationDetailsPage').then((m) => ({
    default: m.LocationDetailsPage,
  })),
);

const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const SessionExpiredPage = lazy(() =>
  import('@/pages/auth/SessionExpiredPage').then((m) => ({
    default: m.SessionExpiredPage,
  })),
);
const UnauthorizedPage = lazy(() =>
  import('@/pages/auth/UnauthorizedPage').then((m) => ({
    default: m.UnauthorizedPage,
  })),
);

const DoctorDashboardPage = lazy(() =>
  import('@/pages/doctor/DoctorDashboardPage').then((m) => ({
    default: m.DoctorDashboardPage,
  })),
);
const StaffDashboardPage = lazy(() =>
  import('@/pages/staff/StaffDashboardPage').then((m) => ({
    default: m.StaffDashboardPage,
  })),
);
const ReportIssuePage = lazy(() =>
  import('@/pages/issues/ReportIssuePage').then((m) => ({
    default: m.ReportIssuePage,
  })),
);
const MyReportsPage = lazy(() =>
  import('@/pages/issues/MyReportsPage').then((m) => ({
    default: m.MyReportsPage,
  })),
);
const ReportDetailsPage = lazy(() =>
  import('@/pages/issues/ReportDetailsPage').then((m) => ({
    default: m.ReportDetailsPage,
  })),
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminIssuesPage = lazy(() =>
  import('@/pages/admin/AdminIssuesPage').then((m) => ({
    default: m.AdminIssuesPage,
  })),
);
const IssueVerificationPage = lazy(() =>
  import('@/pages/admin/IssueVerificationPage').then((m) => ({
    default: m.IssueVerificationPage,
  })),
);
const NavigationImpactPage = lazy(() =>
  import('@/pages/admin/NavigationImpactPage').then((m) => ({
    default: m.NavigationImpactPage,
  })),
);
const QRCheckpointsPage = lazy(() =>
  import('@/pages/admin/QRCheckpointsPage').then((m) => ({
    default: m.QRCheckpointsPage,
  })),
);
const MaintenanceAssignmentPage = lazy(() =>
  import('@/pages/admin/MaintenanceAssignmentPage').then((m) => ({
    default: m.MaintenanceAssignmentPage,
  })),
);
const UserManagementPage = lazy(() =>
  import('@/pages/admin/UserManagementPage').then((m) => ({
    default: m.UserManagementPage,
  })),
);
const AuditLogsPage = lazy(() =>
  import('@/pages/admin/AuditLogsPage').then((m) => ({
    default: m.AuditLogsPage,
  })),
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({
    default: m.AdminAnalyticsPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand-blue border-t-transparent" />
    </div>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* 1. PUBLIC ACCESS (Patients & Visitors — No Login Required) */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<LocationSearchPage />} />
          <Route path="/map" element={<FloorMapPage />} />
          <Route path="/navigate" element={<IndoorNavigationPage />} />
          <Route path="/scan" element={<QRScannerPage />} />
          <Route path="/locations/:id" element={<LocationDetailsPage />} />
        </Route>

        {/* AUTHENTICATION ROUTES */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/session-expired" element={<SessionExpiredPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>

        {/* 2. DOCTOR ACCESS */}
        <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
          <Route element={<DashboardLayout />}>
            <Route
              path="/doctor"
              element={<Navigate to="/doctor/dashboard" replace />}
            />
            <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
            <Route path="/doctor/report" element={<ReportIssuePage />} />
            <Route path="/doctor/reports" element={<MyReportsPage />} />
            <Route path="/doctor/reports/:id" element={<ReportDetailsPage />} />
          </Route>
        </Route>

        {/* 3. HOSPITAL STAFF ACCESS */}
        <Route element={<ProtectedRoute allowedRoles={['STAFF']} />}>
          <Route element={<DashboardLayout />}>
            <Route
              path="/staff"
              element={<Navigate to="/staff/dashboard" replace />}
            />
            <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
            <Route path="/staff/report" element={<ReportIssuePage />} />
            <Route path="/staff/reports" element={<MyReportsPage />} />
            <Route path="/staff/reports/:id" element={<ReportDetailsPage />} />
          </Route>
        </Route>

        {/* 4. ADMIN ACCESS */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route element={<DashboardLayout />}>
            <Route
              path="/admin"
              element={<Navigate to="/admin/dashboard" replace />}
            />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/issues" element={<AdminIssuesPage />} />
            <Route
              path="/admin/issues/:id/verify"
              element={<IssueVerificationPage />}
            />
            <Route
              path="/admin/navigation-impact"
              element={<NavigationImpactPage />}
            />
            <Route
              path="/admin/qr-checkpoints"
              element={<QRCheckpointsPage />}
            />
            <Route
              path="/admin/assignments"
              element={<MaintenanceAssignmentPage />}
            />
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
