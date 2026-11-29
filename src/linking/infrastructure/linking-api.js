import { PlatformApi } from '../../shared/infrastructure/platform-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';

const psychologistsEndpointPath = import.meta.env.VITE_PLATFORM_PSYCHOLOGISTS_ENDPOINT_PATH || '/api/v1/psychologists';
const linkRequestsEndpointPath = import.meta.env.VITE_PLATFORM_LINK_REQUESTS_ENDPOINT_PATH || '/api/v1/link-requests';
const assignmentsEndpointPath = import.meta.env.VITE_PLATFORM_ASSIGNMENTS_ENDPOINT_PATH || '/api/v1/assignments';

/**
 * Gateway of the student-psychologist linking flow on the NextPath Platform API.
 * Every call carries the JWT (see platform-api.js).
 *
 * @class LinkingApi
 * @extends PlatformApi
 */
export class LinkingApi extends PlatformApi {
    #psychologistsEndpoint;
    #requestsEndpoint;
    #assignmentsEndpoint;

    constructor() {
        super();
        this.#psychologistsEndpoint = new BaseEndpoint(this, psychologistsEndpointPath);
        this.#requestsEndpoint = new BaseEndpoint(this, linkRequestsEndpointPath);
        this.#assignmentsEndpoint = new BaseEndpoint(this, assignmentsEndpointPath);
    }

    // ----- Psychologist directory and profile -----
    /** Available psychologists (paused or full ones are not returned). */
    getAvailablePsychologists() {
        return this.#psychologistsEndpoint.getAll();
    }

    /** Own full profile (psychologist). */
    getPsychologist(psychologistId) {
        return this.#psychologistsEndpoint.getById(psychologistId);
    }

    /** @param {{professionalLicense: string, specialty: string, description: string, availabilityNote: string}} resource */
    updatePsychologist(psychologistId, resource) {
        return this.#psychologistsEndpoint.update(psychologistId, resource);
    }

    getCapacity(psychologistId) {
        return this.http.get(`${psychologistsEndpointPath}/${psychologistId}/capacity`);
    }

    /** @param {{maxStudents: number, isAcceptingRequests: boolean}} resource */
    updateCapacity(psychologistId, resource) {
        return this.http.put(`${psychologistsEndpointPath}/${psychologistId}/capacity`, resource);
    }

    // ----- Requests -----
    /** @param {string} [status] - PENDING, ACCEPTED, REJECTED or CANCELLED. */
    getRequests(status) {
        return this.#requestsEndpoint.getAll(status ? { status } : {});
    }

    /** @param {{psychologistId: string, message: string}} resource */
    createRequest(resource) {
        return this.#requestsEndpoint.create(resource);
    }

    acceptRequest(requestId) {
        return this.http.patch(`${linkRequestsEndpointPath}/${requestId}/accept`);
    }

    rejectRequest(requestId) {
        return this.http.patch(`${linkRequestsEndpointPath}/${requestId}/reject`);
    }

    cancelRequest(requestId) {
        return this.http.patch(`${linkRequestsEndpointPath}/${requestId}/cancel`);
    }

    // ----- Assignments -----
    /** @param {string} [status] - ACTIVE or ENDED. */
    getAssignments(status) {
        return this.#assignmentsEndpoint.getAll(status ? { status } : {});
    }

    endAssignment(assignmentId, reason) {
        return this.http.patch(`${assignmentsEndpointPath}/${assignmentId}/end`, { reason: reason || null });
    }
}
