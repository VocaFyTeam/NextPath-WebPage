import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';

const studentProfilesEndpointPath = import.meta.env.VITE_STUDENT_PROFILES_ENDPOINT_PATH;
const studentGroupsEndpointPath = import.meta.env.VITE_STUDENT_GROUPS_ENDPOINT_PATH;
const usersEndpointPath = import.meta.env.VITE_USERS_ENDPOINT_PATH;
const testsEndpointPath = import.meta.env.VITE_VOCATIONAL_TESTS_ENDPOINT_PATH;
const resultsEndpointPath = import.meta.env.VITE_TEST_RESULTS_ENDPOINT_PATH;
const tasksEndpointPath = import.meta.env.VITE_TASKS_ENDPOINT_PATH;
const favoritesEndpointPath = import.meta.env.VITE_FAVORITES_ENDPOINT_PATH;
const careersEndpointPath = import.meta.env.VITE_CAREERS_ENDPOINT_PATH;

export class MonitoringApi extends BaseApi {
    #studentProfilesEndpoint;
    #studentGroupsEndpoint;
    #usersEndpoint;
    #testsEndpoint;
    #resultsEndpoint;
    #tasksEndpoint;
    #favoritesEndpoint;
    #careersEndpoint;

    constructor() {
        super();
        this.#studentProfilesEndpoint = new BaseEndpoint(this, studentProfilesEndpointPath);
        this.#studentGroupsEndpoint = new BaseEndpoint(this, studentGroupsEndpointPath);
        this.#usersEndpoint = new BaseEndpoint(this, usersEndpointPath);
        this.#testsEndpoint = new BaseEndpoint(this, testsEndpointPath);
        this.#resultsEndpoint = new BaseEndpoint(this, resultsEndpointPath);
        this.#tasksEndpoint = new BaseEndpoint(this, tasksEndpointPath);
        this.#favoritesEndpoint = new BaseEndpoint(this, favoritesEndpointPath);
        this.#careersEndpoint = new BaseEndpoint(this, careersEndpointPath);
    }

    getStudentProfiles(psychologistId) {
        return this.#studentProfilesEndpoint.getAll({ psychologistId });
    }

    getStudentProfileByStudentId(studentId) {
        return this.#studentProfilesEndpoint.getAll({ studentId });
    }

    createStudentProfile(resource) {
        return this.#studentProfilesEndpoint.create(resource);
    }

    patchStudentProfile(id, changes) {
        return this.#studentProfilesEndpoint.patch(id, changes);
    }

    getStudentGroups(psychologistId) {
        return this.#studentGroupsEndpoint.getAll({ psychologistId });
    }

    createStudentGroup(resource) {
        return this.#studentGroupsEndpoint.create(resource);
    }

    getStudents() {
        return this.#usersEndpoint.getAll({ role: 'student' });
    }

    getTests() {
        return this.#testsEndpoint.getAll({ _sort: 'order', _order: 'asc' });
    }

    getResults() {
        return this.#resultsEndpoint.getAll();
    }

    getTasks() {
        return this.#tasksEndpoint.getAll();
    }

    getFavorites() {
        return this.#favoritesEndpoint.getAll();
    }

    getCareers() {
        return this.#careersEndpoint.getAll();
    }
}
