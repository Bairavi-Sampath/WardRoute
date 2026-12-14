import { apiClient } from '@/lib/api-client';
import type { AuthResponse, AuthUser, LoginCredentials } from '@/types/auth';
import {
  DEV_FIXTURE_USERS,
  getDevFixtureUser,
  setDevFixtureUser,
} from './devFixtures';

import { USE_DEV_FIXTURES } from '@/lib/env';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthUser> {
    if (USE_DEV_FIXTURES) {
      const fixtureUser =
        DEV_FIXTURE_USERS[credentials.email.trim().toLowerCase()];
      if (!fixtureUser || credentials.password.length < 6) {
        throw new Error('Invalid email or password.');
      }
      setDevFixtureUser(fixtureUser);
      return fixtureUser;
    }

    const { data } = await apiClient.post<AuthResponse>(
      '/auth/login',
      credentials,
    );
    return data.user;
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    if (USE_DEV_FIXTURES) {
      return getDevFixtureUser();
    }

    try {
      const { data } = await apiClient.get<AuthResponse>('/auth/me');
      return data.user;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    if (USE_DEV_FIXTURES) {
      setDevFixtureUser(null);
      return;
    }

    await apiClient.post('/auth/logout');
  },
};
