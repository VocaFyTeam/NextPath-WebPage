import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';
import { PlatformApi } from '../../shared/infrastructure/platform-api.js';

const usersEndpointPath = import.meta.env.VITE_USERS_ENDPOINT_PATH;
const platformTokensEndpointPath = import.meta.env.VITE_PLATFORM_TOKENS_ENDPOINT_PATH || '/api/v1/tokens';
const platformUsersEndpointPath = import.meta.env.VITE_PLATFORM_USERS_ENDPOINT_PATH || '/api/v1/users';

/**
 * Simulated IAM gateway over json-server (only used when VITE_AUTH_MODE="mock").
 *
 * @class IamApi
 */
export class IamApi extends BaseApi {
    /** @type {BaseEndpoint} */
    #usersEndpoint;

    constructor() {
        super();
        this.#usersEndpoint = new BaseEndpoint(this, usersEndpointPath);
    }


    getUsersByEmail(email) {
        return this.#usersEndpoint.getAll({ email });
    }

    createUser(resource) {
        return this.#usersEndpoint.create(resource);
    }
}

/**
 * Real IAM gateway (NextPath Platform API):
 * POST /api/v1/tokens (sign in, returns the JWT), DELETE /api/v1/tokens (sign out) and POST /api/v1/users (sign up).
 *
 * @class PlatformIamApi
 */
export class PlatformIamApi extends PlatformApi {
    /** @param {{email: string, password: string}} resource */
    signIn(resource) {
        return this.http.post(platformTokensEndpointPath, resource);
    }

    /** Closes the session in the API (the token stops working). */
    signOut() {
        return this.http.delete(platformTokensEndpointPath);
    }

    /** @param {Object} resource - SignUpResource of the API. */
    signUp(resource) {
        return this.http.post(platformUsersEndpointPath, resource);
    }
}
