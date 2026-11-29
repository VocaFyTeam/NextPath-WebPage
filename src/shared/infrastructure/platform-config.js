export const authMode = (import.meta.env.VITE_AUTH_MODE || 'platform').toLowerCase();

export const isPlatformAuth = authMode !== 'mock';

const normalizeApiOrigin = url => (url || '').trim().replace(/\/+$/, '').replace(/\/api\/v1$/i, '');

export const platformApiUrl = normalizeApiOrigin(import.meta.env.VITE_PLATFORM_API_URL || import.meta.env.VITE_NEXTPATH_API_URL);

if (!/^https?:\/\//i.test(platformApiUrl)) {
    console.error('[NextPath] VITE_NEXTPATH_API_URL is missing or is not an absolute URL:', platformApiUrl);
}

const moduleApiBasePath = (import.meta.env.VITE_NEXTPATH_API_BASE_PATH ?? '/api/v1').replace(/\/+$/, '');
export const moduleApiUrl = `${normalizeApiOrigin(import.meta.env.VITE_NEXTPATH_API_URL)}${moduleApiBasePath}`;
