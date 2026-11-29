import { BaseApi } from '../../shared/infrastructure/base-api.js'
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js'

const testsEndpointPath = import.meta.env.VITE_VOCATIONAL_TESTS_ENDPOINT_PATH;
const questionsEndpointPath = import.meta.env.VITE_TEST_QUESTIONS_ENDPOINT_PATH;
const resultsEndpointPath = import.meta.env.VITE_TEST_RESULTS_ENDPOINT_PATH;
const careersEndpointPath = import.meta.env.VITE_CAREERS_ENDPOINT_PATH;
const assessmentVersionsEndpointPath = import.meta.env.VITE_ASSESSMENT_VERSIONS_ENDPOINT_PATH;

export class AssessmentsApi extends BaseApi {
    #testsEndpoint;
    #questionsEndpoint;
    #resultsEndpoint;
    #careersEndpoint;
    #assessmentVersionsEndpoint;

    constructor() {
        super();
        this.#testsEndpoint = new BaseEndpoint(this, testsEndpointPath);
        this.#questionsEndpoint = new BaseEndpoint(this, questionsEndpointPath);
        this.#resultsEndpoint = new BaseEndpoint(this, resultsEndpointPath);
        this.#careersEndpoint = new BaseEndpoint(this, careersEndpointPath);
        this.#assessmentVersionsEndpoint = new BaseEndpoint(this, assessmentVersionsEndpointPath);
    }

    getTests() {
        return this.#testsEndpoint.getAll({ _sort: 'order', _order: 'asc' });
    }

    getTestById(id) {
        return this.#testsEndpoint.getById(id);
    }

    getQuestionsByTestId(testId) {
        return this.#questionsEndpoint.getAll({ testId, _sort: 'order', _order: 'asc' });
    }

    startAssessment(testId, studentId) {
        return this.#assessmentVersionsEndpoint.create({ testId, studentId });
    }

    getResultsByStudentId(studentId) {
        return this.#resultsEndpoint.getAll({ studentId });
    }

    getResultById(id) {
        return this.#resultsEndpoint.getById(id);
    }

    createResult(resource) {
        return this.#resultsEndpoint.create(resource);
    }

    updateResult(resource) {
        return this.#resultsEndpoint.update(resource.id, resource);
    }


    generateTestDraft(resource) {
        return this.http.post(`${testsEndpointPath}/drafts/generate`, resource);
    }

    updateTestDraft(id, resource) {
        return this.#testsEndpoint.update(id, resource);
    }

    publishTest(id, studentIds) {
        return this.http.post(`${testsEndpointPath}/${id}/publication`, { studentIds });
    }

    deleteTest(id) {
        return this.#testsEndpoint.delete(id);
    }

    getCareerProfiles() {
        return this.#careersEndpoint.getAll();
    }
}
