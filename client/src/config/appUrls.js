// API URL Configuration for different environments

const API_URLS = {
  local: 'http://localhost:8000/api/v1',
  development: 'http://localhost:8000/api/v1',
  staging: 'https://api-staging.urbannook.in/api/v1',
  production: 'https://api.urbannook.in/api/v1',
};

const isServer = typeof window === 'undefined';

// Environment detection
const getEnvironment = () => {
  // Check if we're in development mode
  if (import.meta.env.DEV) {
    return 'local';
  }
  
  if (isServer) return 'production';
  // Always use local API when running on localhost, even in production mode
  // This ensures local testing with `npm run start:prod` hits localhost:8000
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'local';
  }
  
  // Check custom environment variable
  if (import.meta.env.VITE_APP_ENV) {
    return import.meta.env.VITE_APP_ENV;
  }
  
  // For any production deployment (Vercel, Netlify, custom domain)
  return 'production';
};

// Get current API URL
export const getApiUrl = () => {
  // SSR server (client/server.mjs): call the API directly, e.g. http://localhost:8000/api/v1
  // on the same machine. Falls back to the public API.
  if (isServer) return globalThis.process?.env?.SSR_API_URL || API_URLS.production;

  // Priority 0 (local testing only): point a localhost dev server at another
  // API, e.g. VITE_FORCE_API_URL=https://api.urbannook.in/api/v1. Never set
  // in deploy builds.
  if (import.meta.env.VITE_FORCE_API_URL) return import.meta.env.VITE_FORCE_API_URL;

  // Priority 1: Always use local API when running on localhost
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return API_URLS.local;
  }

  // The staging site must never fall through to the live API.
  if (hostname === 'staging.urbannook.in') return API_URLS.staging;

  // Priority 2: Use explicitly configured API base URL from environment variable
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // Priority 3: Use pre-defined environment configuration
  const env = getEnvironment();
  return API_URLS[env] || API_URLS.production;
};

// API v2 base URL. Derived from the v1 base (".../api/v1" -> ".../api/v2"), so no
// new env value is needed; VITE_API_V2_URL (browser) or SSR_API_V2_URL (SSR
// server) override it when the hosts ever differ.
export const getApiV2Url = () => {
  const override = isServer ? globalThis.process?.env?.SSR_API_V2_URL : import.meta.env.VITE_API_V2_URL;
  if (override) return override.replace(/\/+$/, '');
  return getApiUrl().replace(/\/+$/, '').replace(/\/api\/v1$/, '/api/v2');
};

// Export individual URLs for direct access
export const API_CONFIG = {
  LOCAL: API_URLS.local,
  STAGING: API_URLS.staging,
  PRODUCTION: API_URLS.production,
  CURRENT: getApiUrl()
};

// Debug helper
export const getCurrentConfig = () => {
  const env = getEnvironment();
  return {
    environment: env,
    apiUrl: API_URLS[env],
    hostname: isServer ? '(server)' : window.location.hostname,
    isDev: import.meta.env.DEV,
    customEnv: import.meta.env.VITE_APP_ENV
  };
};

export default API_CONFIG;