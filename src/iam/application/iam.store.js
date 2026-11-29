import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { IamApi, PlatformIamApi } from '../infrastructure/iam-api.js';
import { UserAssembler } from '../infrastructure/user.assembler.js';
import { User } from '../domain/model/user.entity.js';
import { clearAuthSession, readAuthSession, writeAuthSession } from '../../shared/infrastructure/auth-session.js';
import { describeApiError, onPlatformUnauthorized } from '../../shared/infrastructure/platform-api.js';
import { isPlatformAuth } from '../../shared/infrastructure/platform-config.js';

const iamApi = new IamApi();
const platformIamApi = new PlatformIamApi();


function readStoredSession() {
    const stored = readAuthSession();
    if (!stored) return null;
    // A platform session without token (e.g. stored by the old mock login) is not valid anymore.
    if (isPlatformAuth && !stored.token) return null;
    // eslint-disable-next-line no-unused-vars
    const { token, ...user } = stored;
    return new User(user);
}

/** Plain object to persist (avatarUrl is rebuilt by the entity). */
function toStoredUser(user) {
    return { id: user.id, userId: user.userId, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role };
}

/**
 * Maps a Platform API error to the view's error (i18n key + optional message from the API).
 * @returns {{ok: false, errorKey: string, errorMessage?: string}}
 */
function toFailure(error, fallbackByStatus) {
    const { status, title, detail } = describeApiError(error);
    if (!status) return { ok: false, errorKey: 'auth.errors.platformServer' };
    const errorKey = fallbackByStatus[status];
    if (errorKey) return { ok: false, errorKey };
    return { ok: false, errorKey: 'auth.errors.platformServer', errorMessage: title || detail };
}

export const useIamStore = defineStore('iam', () => {
    const currentUser = ref(readStoredSession());
    const loading = ref(false);
    const errors = ref([]);

    const isSignedIn = computed(() => currentUser.value !== null);
    const isStudent = computed(() => currentUser.value?.role === 'student');

    const homeRoute = computed(() =>
        currentUser.value?.role === 'psychologist' ? { name: 'psychologist-home' } : { name: 'student-home' });

    const user = computed(() => currentUser.value);
    const isAuthenticated = isSignedIn;

    // Expired or revoked token: drop the local session; the router guard sends the user to the login.
    onPlatformUnauthorized(() => {
        if (!currentUser.value) return;
        currentUser.value = null;
        clearAuthSession();
        if (typeof window !== 'undefined' && !window.location.pathname.endsWith('/login')) {
            window.location.assign(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/login`);
        }
    });


    async function signIn(command) {
        if (!command.isValid()) return { ok: false, errorKey: 'auth.errors.required' };
        loading.value = true;
        try {
            return isPlatformAuth ? await signInWithPlatform(command) : await signInWithMock(command);
        } finally {
            loading.value = false;
        }
    }

    async function signInWithPlatform(command) {
        try {
            const response = await platformIamApi.signIn({ email: command.email, password: command.password });
            currentUser.value = UserAssembler.toEntityFromAuthenticatedResource(response.data);
            writeAuthSession(toStoredUser(currentUser.value), response.data.token, command.rememberMe);
            return { ok: true };
        } catch (error) {
            errors.value.push(error);
            return toFailure(error, { 401: 'auth.errors.invalidCredentials', 400: 'auth.errors.required' });
        }
    }

    async function signInWithMock(command) {
        try {
            const response = await iamApi.getUsersByEmail(command.email);
            const resource = (response.data ?? []).find(u => u.password === command.password);
            if (!resource) return { ok: false, errorKey: 'auth.errors.invalidCredentials' };
            currentUser.value = UserAssembler.toEntityFromResource(resource);
            writeAuthSession(toStoredUser(currentUser.value), null, command.rememberMe);
            return { ok: true };
        } catch (error) {
            errors.value.push(error);
            return { ok: false, errorKey: 'auth.errors.server' };
        }
    }


    async function signUp(command) {
        if (!command.isValid()) return { ok: false, errorKey: 'auth.errors.signUpRequired' };
        loading.value = true;
        try {
            return isPlatformAuth ? await signUpWithPlatform(command) : await signUpWithMock(command);
        } finally {
            loading.value = false;
        }
    }

    async function signUpWithPlatform(command) {
        if (!command.hasProfileData()) return { ok: false, errorKey: 'auth.errors.profileRequired' };
        if (!command.meetsPlatformPasswordPolicy()) return { ok: false, errorKey: 'auth.errors.passwordPolicy' };
        try {
            await platformIamApi.signUp(UserAssembler.toPlatformSignUpResource(command));
        } catch (error) {
            errors.value.push(error);
            return toFailure(error, { 409: 'auth.errors.emailTaken' });
        }
        // The API does not return a token on sign-up: sign in with the same credentials.
        return signInWithPlatform({ email: command.email, password: command.password, rememberMe: true });
    }

    async function signUpWithMock(command) {
        try {
            const existing = await iamApi.getUsersByEmail(command.email);
            if ((existing.data ?? []).length > 0) return { ok: false, errorKey: 'auth.errors.emailTaken' };
            const response = await iamApi.createUser(UserAssembler.toResourceFromSignUpCommand(command));
            currentUser.value = UserAssembler.toEntityFromResource(response.data);
            writeAuthSession(toStoredUser(currentUser.value), null, true);
            return { ok: true };
        } catch (error) {
            errors.value.push(error);
            return { ok: false, errorKey: 'auth.errors.server' };
        }
    }

    function signOut() {
        if (isPlatformAuth && currentUser.value) {
            // Best effort: revokes the session in the API (the request still carries the token).
            platformIamApi.signOut().catch(() => { /* already invalid or offline */ });
        }
        currentUser.value = null;
        // Cleared on the next tick so the DELETE above can still read the token.
        setTimeout(clearAuthSession, 0);
    }

    function restoreSession() {
        currentUser.value = readStoredSession();
    }

    return {
        currentUser, user, loading, errors,
        isSignedIn, isAuthenticated, isStudent, homeRoute,
        signIn, signUp, signOut, logout: signOut, restoreSession
    };
});

export default useIamStore;
