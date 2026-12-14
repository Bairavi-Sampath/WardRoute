import { describe, expect, it } from 'vitest';
import { getRoleDashboardPath, isSafeRedirect } from '@/lib/utils';

describe('Auth & Redirect Utilities', () => {
  it('validates safe internal relative redirects', () => {
    expect(isSafeRedirect('/doctor/dashboard')).toBe(true);
    expect(isSafeRedirect('/admin/issues?page=2')).toBe(true);
    expect(isSafeRedirect('//evil.com')).toBe(false);
    expect(isSafeRedirect('https://evil.com')).toBe(false);
    expect(isSafeRedirect('/\\evil.com')).toBe(false);
    expect(isSafeRedirect(null)).toBe(false);
  });

  it('maps all three authenticated roles to distinct dashboards', () => {
    expect(getRoleDashboardPath('DOCTOR')).toBe('/doctor/dashboard');
    expect(getRoleDashboardPath('STAFF')).toBe('/staff/dashboard');
    expect(getRoleDashboardPath('ADMIN')).toBe('/admin/dashboard');
  });
});
