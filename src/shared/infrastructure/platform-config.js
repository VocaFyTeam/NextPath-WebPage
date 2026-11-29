export const authMode = (import.meta.env.VITE_AUTH_MODE || 'platform').toLowerCase();

export const isPlatformAuth = authMode !== 'mock';

export const platformApiUrl = import.meta.env.VITE_PLATFORM_API_URL || 'http://localhost:5191';
