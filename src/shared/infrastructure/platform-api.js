import axios from 'axios';
import i18n from '../../i18n.js';
import { getAuthToken } from './auth-session.js';
import { platformApiUrl } from './platform-config.js';

/** Handlers notified when the API answers 401 (expired or revoked token). */
const unauthorizedHandlers = new Set();

/**
 * Registers a callback for 401 answers of protected endpoints.
 * @param {Function} handler
 * @returns {Function} Unsubscribe function.
 */
export function onPlatformUnauthorized(handler) {
    unauthorizedHandlers.add(handler);
    return () => unauthorizedHandlers.delete(handler);
}

/**
 * Registers the JWT / Accept-Language / 401 interceptors on an axios instance.
 * Used by both the IAM/linking client ({@link PlatformApi}) and the module client ({@link BaseApi}).
 * @param {import('axios').AxiosInstance} http
 * @returns {import('axios').AxiosInstance}
 */
export function applyPlatformInterceptors(http) {
    http.interceptors.request.use(config => {
        const token = getAuthToken();
        if (token) config.headers.Authorization = `Bearer ${token}`;
        // The API localizes the problem-details titles (en / es).
        config.headers['Accept-Language'] = i18n.global.locale.value || 'es';
        return config;
    });

    http.interceptors.response.use(
        response => response,
        error => {
            const status = error.response?.status;
            const isAuthCall = /\/tokens$/.test(error.config?.url ?? '') && error.config?.method === 'post';
            if (status === 401 && !isAuthCall) unauthorizedHandlers.forEach(handler => handler(error));
            return Promise.reject(error);
        }
    );
    return http;
}

/** Single axios instance for the real backend (shared so the interceptors are registered once). */
const platformHttp = applyPlatformInterceptors(axios.create({
    baseURL: platformApiUrl,
    headers: { 'Content-Type': 'application/json' }
}));

/**
 * Base class for gateways of the NextPath Platform API (same shape as {@link BaseApi}, which talks to json-server).
 *
 * @class PlatformApi
 */
export class PlatformApi {
    get http() {
        return platformHttp;
    }
}

/**
 * Extracts a readable message from an API error (RFC 9457 problem details).
 * @param {unknown} error - Axios error.
 * @returns {{status: number, title: string, detail: string}}
 */
export function describeApiError(error) {
    const data = error?.response?.data ?? {};
    return {
        status: error?.response?.status ?? 0,
        title: typeof data.title === 'string' ? data.title : '',
        detail: typeof data.detail === 'string' ? data.detail : ''
    };
}
