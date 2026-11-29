/**
 * Browser storage of the signed-in session (user + JWT).
 * "Remember me" keeps it in localStorage; otherwise it lives in sessionStorage.
 *
 * Shared by the IAM store (writes it) and the Platform API client (reads the token).
 */
const SESSION_KEY = 'nextpath-user';

function storages() {
    try {
        return [localStorage, sessionStorage];
    } catch {
        return [];
    }
}

/** @returns {?Object} Stored payload ({ ...user, token }) or null. */
export function readAuthSession() {
    for (const storage of storages()) {
        try {
            const raw = storage.getItem(SESSION_KEY);
            if (raw) return JSON.parse(raw);
        } catch { /* corrupted value: ignore it */ }
    }
    return null;
}

/**
 * @param {Object} user - Plain user data.
 * @param {?string} token - JWT returned by the Platform API (null in mock mode).
 * @param {boolean} rememberMe - Keep the session after closing the browser.
 */
export function writeAuthSession(user, token, rememberMe) {
    clearAuthSession();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(SESSION_KEY, JSON.stringify({ ...user, token: token ?? null }));
}

export function clearAuthSession() {
    for (const storage of storages()) storage.removeItem(SESSION_KEY);
}

/** @returns {?string} Current JWT, or null when signed out / mock mode. */
export function getAuthToken() {
    return readAuthSession()?.token ?? null;
}
