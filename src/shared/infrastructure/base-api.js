import axios from 'axios';
import { applyPlatformInterceptors } from './platform-api.js';
import { moduleApiUrl } from './platform-config.js';

/**
 * Shared axios instance for the bounded-context gateways (assessments, careers, community, tasks...).
 * Base URL = VITE_NEXTPATH_API_URL + VITE_NEXTPATH_API_BASE_PATH (e.g. ".../api/v1"), so the
 * endpoint paths of the .env files ("/vocational-tests", "/careers"...) stay unchanged.
 * It carries the same JWT / Accept-Language / 401 handling as the IAM client.
 */
const moduleHttp = applyPlatformInterceptors(axios.create({
    baseURL: moduleApiUrl,
    headers: {
        'Content-Type': 'application/json'
    }
}));

export class BaseApi {

    get http() {
        return moduleHttp;
    }
}
