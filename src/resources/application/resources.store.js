import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ResourcesApi } from '../infrastructure/resources-api.js';
import { VocationalResourceAssembler } from '../infrastructure/vocational-resource.assembler.js';
import { describeApiError } from '../../shared/infrastructure/platform-api.js';
import { openFile } from '../../shared/infrastructure/protected-file.js';

const resourcesApi = new ResourcesApi();

export const useResourcesStore = defineStore('resources', () => {
    const resources = ref([]);
    const query = ref('');
    const loaded = ref(false);
    const errors = ref([]);

    const filteredResources = computed(() => resources.value.filter(resource => resource.matches(query.value)));

    async function fetchResources(psychologistId = null) {
        try {
            const response = await resourcesApi.getResources(psychologistId);
            resources.value = VocationalResourceAssembler.toEntitiesFromResponse(response);
            loaded.value = true;
        } catch (error) {
            errors.value.push(error);
        }
    }

    async function uploadResource({ title, category, description, file }) {
        const form = new FormData();
        form.append('title', title.trim());
        form.append('category', category);
        if (description?.trim()) form.append('description', description.trim());
        form.append('file', file);
        try {
            const response = await resourcesApi.uploadResource(form);
            resources.value.unshift(VocationalResourceAssembler.toEntityFromResource(response.data));
            return { ok: true };
        } catch (error) {
            const { title: problem, detail } = describeApiError(error);
            return { ok: false, message: detail || problem };
        }
    }

    async function deleteResource(id) {
        try {
            await resourcesApi.deleteResource(id);
            resources.value = resources.value.filter(resource => resource.id !== id);
            return true;
        } catch (error) {
            errors.value.push(error);
            return false;
        }
    }

    function downloadResource(resource) {
        return openFile(resource.fileUrl, resource.fileName);
    }

    return {
        resources, query, loaded, errors, filteredResources,
        fetchResources, uploadResource, deleteResource, downloadResource
    };
});

export default useResourcesStore;
