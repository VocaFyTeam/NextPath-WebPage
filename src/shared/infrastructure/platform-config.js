export const authMode = (import.meta.env.VITE_AUTH_MODE || 'platform').toLowerCase();

export const isPlatformAuth = authMode !== 'mock';

/**
 * Base URL of the NextPath Platform API, taken from the active environment file
 * (.env.development / .env.production). VITE_PLATFORM_API_URL is an optional override
 * (e.g. to point to a local backend); otherwise VITE_NEXTPATH_API_URL is used.
 * The trailing slash is removed because the endpoint paths already start with "/".
 */
export const platformApiUrl = (import.meta.env.VITE_PLATFORM_API_URL || import.meta.env.VITE_NEXTPATH_API_URL || '')
    .replace(/\/+$/, '');

/**
 * Base URL of the module gateways ({@link BaseApi}): VITE_NEXTPATH_API_URL + VITE_NEXTPATH_API_BASE_PATH.
 * The base path is "/api/v1" for the real API; leave it empty ("") to use json-server.
 */
const moduleApiBasePath = (import.meta.env.VITE_NEXTPATH_API_BASE_PATH ?? '/api/v1').replace(/\/+$/, '');
export const moduleApiUrl = `${(import.meta.env.VITE_NEXTPATH_API_URL || '').replace(/\/+$/, '')}${moduleApiBasePath}`;
