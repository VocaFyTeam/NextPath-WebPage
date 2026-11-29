import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { LinkingApi } from '../infrastructure/linking-api.js';
import { LinkingAssembler } from '../infrastructure/linking.assembler.js';
import { describeApiError } from '../../shared/infrastructure/platform-api.js';

const linkingApi = new LinkingApi();

const newestFirst = (a, b) => String(b).localeCompare(String(a));


export const useLinkingStore = defineStore('linking', () => {
    const profiles = ref([]);
    const requests = ref([]);
    const assignments = ref([]);
    const capacity = ref(null);
    const ownProfile = ref(null);
    const loading = ref(false);
    const linksLoaded = ref(false);
    const busy = ref(false);
    const errors = ref([]);

    // ----- Shared -----
    const activeAssignments = computed(() => assignments.value.filter(a => a.isActive));
    const endedAssignments = computed(() => assignments.value.filter(a => !a.isActive)
        .sort((a, b) => newestFirst(a.endedAt ?? a.startedAt, b.endedAt ?? b.startedAt)));
    const pendingRequests = computed(() => requests.value.filter(r => r.isPending)
        .sort((a, b) => newestFirst(b.requestedAt, a.requestedAt)));
    const resolvedRequests = computed(() => requests.value.filter(r => !r.isPending)
        .sort((a, b) => newestFirst(a.respondedAt ?? a.requestedAt, b.respondedAt ?? b.requestedAt)));

    // ----- Student -----
    const activeAssignment = computed(() => activeAssignments.value[0] ?? null);
    const pendingRequest = computed(() => pendingRequests.value[0] ?? null);
    const hasActiveLink = computed(() => activeAssignment.value !== null);
    const latestRequest = computed(() =>
        [...requests.value].sort((a, b) => newestFirst(a.requestedAt, b.requestedAt))[0] ?? null);

    const linkState = computed(() => {
        if (activeAssignment.value) return 'active';
        if (pendingRequest.value) return 'pending';
        if (latestRequest.value?.isRejected) return 'rejected';
        return 'none';
    });

    const rejectedByPsychologistIds = computed(() => {
        const latestByPsychologist = new Map();
        [...requests.value].sort((a, b) => newestFirst(b.requestedAt, a.requestedAt))
            .forEach(request => latestByPsychologist.set(request.psychologistId, request));
        return new Set([...latestByPsychologist.values()].filter(r => r.isRejected).map(r => r.psychologistId));
    });

    const canSendRequest = computed(() => linkState.value === 'none' || linkState.value === 'rejected');

    // ----- Psychologist -----
    const linkedStudents = computed(() => activeAssignments.value.map(assignment => ({
        studentId: assignment.studentId,
        fullName: assignment.student.fullName,
        email: assignment.student.email,
        schoolOrUniversity: assignment.student.schoolOrUniversity,
        currentCycle: assignment.student.currentCycle,
        assignmentId: assignment.id,
        since: assignment.startedAt
    })));

    function isLinkedStudent(studentId) {
        return activeAssignments.value.some(assignment => assignment.studentId === String(studentId));
    }

    function linkedStudent(studentId) {
        return linkedStudents.value.find(student => student.studentId === String(studentId)) ?? null;
    }

    // ----- Loading -----
    async function fetchMyLinks() {
        try {
            const [requestsResponse, assignmentsResponse] = await Promise.all([
                linkingApi.getRequests(), linkingApi.getAssignments()
            ]);
            requests.value = LinkingAssembler.toRequestsFromResponse(requestsResponse);
            assignments.value = LinkingAssembler.toAssignmentsFromResponse(assignmentsResponse);
            linksLoaded.value = true;
            return true;
        } catch (error) {
            errors.value.push(error);
            return false;
        }
    }

    async function fetchProfiles() {
        try {
            profiles.value = LinkingAssembler.toProfilesFromResponse(await linkingApi.getAvailablePsychologists());
        } catch (error) {
            errors.value.push(error);
        }
    }

    async function fetchStudentOverview() {
        loading.value = true;
        try {
            await Promise.all([fetchMyLinks(), fetchProfiles()]);
        } finally {
            loading.value = false;
        }
    }

    async function fetchCapacity(psychologistId) {
        try {
            capacity.value = LinkingAssembler.toCapacityFromResource((await linkingApi.getCapacity(psychologistId)).data);
        } catch (error) {
            errors.value.push(error);
        }
    }

    async function fetchOwnProfile(psychologistId) {
        try {
            ownProfile.value = (await linkingApi.getPsychologist(psychologistId)).data;
        } catch (error) {
            errors.value.push(error);
        }
    }

    async function fetchPsychologistOverview(psychologistId) {
        loading.value = true;
        try {
            await Promise.all([fetchMyLinks(), fetchCapacity(psychologistId), fetchOwnProfile(psychologistId)]);
        } finally {
            loading.value = false;
        }
    }

    async function mutate(action, refresh) {
        busy.value = true;
        try {
            const response = await action();
            await refresh();
            return { ok: true, data: response?.data };
        } catch (error) {
            errors.value.push(error);
            const { status, title, detail } = describeApiError(error);
            // Refresh anyway: a 409 usually means the state changed (e.g. capacity reached meanwhile).
            if (status) await refresh();
            return { ok: false, status, message: title || detail };
        } finally {
            busy.value = false;
        }
    }

    // ----- Student actions -----
    function sendRequest(psychologistId, message) {
        return mutate(() => linkingApi.createRequest({ psychologistId, message: (message ?? '').trim() || null }),
            () => Promise.all([fetchMyLinks(), fetchProfiles()]));
    }

    function cancelRequest(requestId) {
        return mutate(() => linkingApi.cancelRequest(requestId), fetchMyLinks);
    }

    // ----- Psychologist actions -----
    function acceptRequest(requestId, psychologistId) {
        return mutate(() => linkingApi.acceptRequest(requestId),
            () => Promise.all([fetchMyLinks(), fetchCapacity(psychologistId)]));
    }

    function rejectRequest(requestId, psychologistId) {
        return mutate(() => linkingApi.rejectRequest(requestId),
            () => Promise.all([fetchMyLinks(), fetchCapacity(psychologistId)]));
    }

    function updateCapacity(psychologistId, maxStudents, isAcceptingRequests) {
        return mutate(() => linkingApi.updateCapacity(psychologistId, { maxStudents: Number(maxStudents), isAcceptingRequests }),
            () => fetchCapacity(psychologistId));
    }

    function updatePresentation(psychologistId, { description, availabilityNote }) {
        const profile = ownProfile.value;
        if (!profile) return Promise.resolve({ ok: false });
        return mutate(() => linkingApi.updatePsychologist(psychologistId, {
            professionalLicense: profile.professionalLicense,
            specialty: profile.specialty,
            description: description ?? '',
            availabilityNote: availabilityNote ?? ''
        }), () => fetchOwnProfile(psychologistId));
    }

    // ----- Both -----
    function endAssignment(assignmentId, reason, psychologistId = null) {
        return mutate(() => linkingApi.endAssignment(assignmentId, reason),
            () => Promise.all([fetchMyLinks(), psychologistId ? fetchCapacity(psychologistId) : null]));
    }

    function reset() {
        profiles.value = [];
        requests.value = [];
        assignments.value = [];
        capacity.value = null;
        ownProfile.value = null;
        linksLoaded.value = false;
    }

    return {
        profiles, requests, assignments, capacity, ownProfile, loading, linksLoaded, busy, errors,
        activeAssignments, endedAssignments, pendingRequests, resolvedRequests,
        activeAssignment, pendingRequest, hasActiveLink, latestRequest, linkState, rejectedByPsychologistIds,
        canSendRequest, linkedStudents, isLinkedStudent, linkedStudent,
        fetchMyLinks, fetchProfiles, fetchStudentOverview, fetchCapacity, fetchOwnProfile, fetchPsychologistOverview,
        sendRequest, cancelRequest, acceptRequest, rejectRequest, updateCapacity, updatePresentation, endAssignment,
        reset
    };
});

export default useLinkingStore;
