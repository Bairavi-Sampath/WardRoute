/**
 * Development fixtures are strictly disabled in production builds (import.meta.env.DEV === false),
 * even if VITE_USE_DEV_FIXTURES is accidentally set in the environment.
 */
export const USE_DEV_FIXTURES =
  import.meta.env.DEV && import.meta.env.VITE_USE_DEV_FIXTURES === 'true';
