import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/**
 * Primary Axios client configured for HttpOnly cookie-based sessions + CSRF protection.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    'Content-Type': 'application/json',
  },
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

let isRefreshing = false;
let refreshSubscribers: Array<(success: boolean) => void> = [];

function notifySubscribers(success: boolean) {
  refreshSubscribers.forEach((cb) => cb(success));
  refreshSubscribers = [];
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let onSessionExpiredHandler: (() => void) | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function registerAuthInterceptors(handlers: {
  onSessionExpired: () => void;
  onUnauthorized: () => void;
}) {
  onSessionExpiredHandler = handlers.onSessionExpired;
  onUnauthorizedHandler = handlers.onUnauthorized;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (!error.response || !originalRequest) {
      return Promise.reject(error);
    }

    const status = error.response.status;
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/me');

    // Attempt silent session refresh once on 401 for non-auth endpoints
    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push((success) => {
            if (success) {
              resolve(apiClient(originalRequest));
            } else {
              reject(error);
            }
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await apiClient.post('/auth/refresh');
        isRefreshing = false;
        notifySubscribers(true);
        return apiClient(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        notifySubscribers(false);
        onSessionExpiredHandler?.();
        return Promise.reject(refreshError);
      }
    }

    if (status === 403) {
      onUnauthorizedHandler?.();
    }

    return Promise.reject(error);
  },
);
