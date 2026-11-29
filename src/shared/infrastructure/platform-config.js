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
