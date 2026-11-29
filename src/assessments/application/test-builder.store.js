import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { AssessmentsApi } from '../insfrastructure/assessments-api.js';
import { TestDraftAssembler } from '../insfrastructure/test-draft.assembler.js';
import { extractResources } from '../../shared/infrastructure/base-assembler.js';
import { describeApiError } from '../../shared/infrastructure/platform-api.js';

const assessmentsApi = new AssessmentsApi();

const emptyBrief = () => ({ objective: '', interestArea: '', questionCount: 10, characteristics: '' });

export const useTestBuilderStore = defineStore('test-builder', () => {
    const tests = ref([]);
    const draft = ref(null);
    const brief = ref(emptyBrief());
    const conversation = ref([]);
    const generating = ref(false);
    const saving = ref(false);

    const drafts = computed(() => tests.value.filter(test => test.status === 'draft'));
    const published = computed(() => tests.value.filter(test => test.status !== 'draft'));

    const failure = error => {
        const { title, detail } = describeApiError(error);
        return { ok: false, message: detail || title };
    };

    async function fetchMyTests(psychologistId) {
        const response = await assessmentsApi.getTests();
        tests.value = extractResources(response, 'vocational-tests')
            .filter(test => String(test.authorPsychologistId) === String(psychologistId));
    }

    function startNew() {
        draft.value = null;
        brief.value = emptyBrief();
        conversation.value = [];
    }

    async function openTest(test) {
        const response = await assessmentsApi.getQuestionsByTestId(test.id);
        draft.value = TestDraftAssembler.toEntity(test, extractResources(response, 'test-questions'));
        conversation.value = [];
        brief.value = { ...emptyBrief(), objective: test.description, questionCount: draft.value.questions.length || 10 };
    }

    async function sendMessage(text) {
        const message = (text ?? '').trim();
        if (message) conversation.value.push({ role: 'user', text: message });
        generating.value = true;
        try {
            const response = await assessmentsApi.generateTestDraft({
                draftId: draft.value?.isDraft ? draft.value.id : null,
                ...brief.value,
                questionCount: Number(brief.value.questionCount),
                conversation: conversation.value
            });
            draft.value = TestDraftAssembler.toEntityFromResponse(response);
            if (response.data.assistantMessage) conversation.value.push({ role: 'assistant', text: response.data.assistantMessage });
            upsert(response.data.test);
            return { ok: true };
        } catch (error) {
            return failure(error);
        } finally {
            generating.value = false;
        }
    }

    async function saveDraft() {
        saving.value = true;
        try {
            const response = await assessmentsApi.updateTestDraft(draft.value.id, TestDraftAssembler.toResource(draft.value));
            draft.value = TestDraftAssembler.toEntityFromResponse(response);
            upsert(response.data.test);
            return { ok: true };
        } catch (error) {
            return failure(error);
        } finally {
            saving.value = false;
        }
    }

    async function publish(studentIds) {
        saving.value = true;
        try {
            if (draft.value.isDraft) {
                const saved = await saveDraft();
                if (!saved.ok) return saved;
            }
            const response = await assessmentsApi.publishTest(draft.value.id, studentIds);
            draft.value.status = response.data.status;
            draft.value.assignedStudentIds = (response.data.assignedStudentIds ?? []).map(String);
            upsert(response.data);
            return { ok: true };
        } catch (error) {
            return failure(error);
        } finally {
            saving.value = false;
        }
    }

    async function deleteDraft(id) {
        try {
            await assessmentsApi.deleteTest(id);
            tests.value = tests.value.filter(test => test.id !== id);
            if (draft.value?.id === id) startNew();
            return { ok: true };
        } catch (error) {
            return failure(error);
        }
    }

    function upsert(test) {
        const index = tests.value.findIndex(item => item.id === test.id);
        if (index >= 0) tests.value.splice(index, 1, test);
        else tests.value.unshift(test);
    }

    return {
        tests, drafts, published, draft, brief, conversation, generating, saving,
        fetchMyTests, startNew, openTest, sendMessage, saveDraft, publish, deleteDraft
    };
});

export default useTestBuilderStore;
