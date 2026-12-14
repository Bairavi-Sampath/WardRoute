import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { UserRole } from '@/types/auth';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Validates a redirect target to prevent open-redirect vulnerabilities.
 * Only allows internal relative paths starting with a single '/'.
 */
export function isSafeRedirect(path: string | null | undefined): path is string {
  if (!path) return false;
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');
}

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case 'DOCTOR':
      return '/doctor/dashboard';
    case 'STAFF':
      return '/staff/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
  }
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
