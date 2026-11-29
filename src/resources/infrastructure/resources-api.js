import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { BaseEndpoint } from '../../shared/infrastructure/base-endpoint.js';

const resourcesEndpointPath = import.meta.env.VITE_RESOURCES_ENDPOINT_PATH;

export class ResourcesApi extends BaseApi {
    #resourcesEndpoint;

    constructor() {
        super();
        this.#resourcesEndpoint = new BaseEndpoint(this, resourcesEndpointPath);
    }

    getResources(psychologistId) {
        return this.#resourcesEndpoint.getAll(psychologistId ? { psychologistId } : {});
    }

    uploadResource(formData) {
        return this.http.post(resourcesEndpointPath, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    }

    deleteResource(id) {
        return this.#resourcesEndpoint.delete(id);
    }
}
