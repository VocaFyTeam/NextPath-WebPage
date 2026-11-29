<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useIamStore } from '../../../iam/application/iam.store.js';
import { useLinkingStore } from '../../application/linking.store.js';
import { PsychologistCapacity } from '../../domain/model/psychologist-capacity.entity.js';
import { formatDate } from '../format-date.js';


const { t, locale } = useI18n();
const toast = useToast();
const iamStore = useIamStore();
const store = useLinkingStore();

const psychologistId = computed(() => iamStore.currentUser?.id);
const settings = reactive({ maxStudents: 10, isAcceptingRequests: true });
const presentation = reactive({ description: '', availabilityNote: '' });
const settingsError = ref('');
const presentationError = ref('');
const showHistory = ref(false);
const loadError = ref(false);

onMounted(async () => {
  await store.fetchPsychologistOverview(psychologistId.value);
  loadError.value = !store.linksLoaded || !store.capacity;
});

watch(() => store.capacity, capacity => {
  if (!capacity) return;
  settings.maxStudents = capacity.maxStudents;
  settings.isAcceptingRequests = capacity.isAcceptingRequests;
}, { immediate: true });

watch(() => store.ownProfile, profile => {
  if (!profile) return;
  presentation.description = profile.description ?? '';
  presentation.availabilityNote = profile.availabilityNote ?? '';
}, { immediate: true });

const date = value => formatDate(value, locale.value);
const capacity = computed(() => store.capacity);
const capacityLabel = computed(() => capacity.value
    ? t('linking.capacity.label', { active: capacity.value.activeStudents, max: capacity.value.maxStudents })
    : '');

function notify(result, successKey) {
  toast.add(result.ok
      ? { severity: 'success', summary: t(successKey), life: 3000 }
      : { severity: 'error', summary: t('linking.errors.generic'), detail: result.message, life: 5500 });
}

async function accept(request) {
  const result = await store.acceptRequest(request.id, psychologistId.value);
  notify(result, 'linking.requests.accepted');
}

async function reject(request) {
  if (!window.confirm(t('linking.requests.confirmReject', { name: request.student.fullName }))) return;
  const result = await store.rejectRequest(request.id, psychologistId.value);
  notify(result, 'linking.requests.rejected');
}

async function endLink(student) {
  if (!window.confirm(t('linking.students.confirmEnd', { name: student.fullName }))) return;
  const reason = window.prompt(t('linking.status.endReasonPrompt')) ?? '';
  const result = await store.endAssignment(student.assignmentId, reason, psychologistId.value);
  notify(result, 'linking.status.ended');
}

async function saveSettings() {
  settingsError.value = '';
  const max = Number(settings.maxStudents);
  if (!Number.isInteger(max) || max < PsychologistCapacity.MIN || max > PsychologistCapacity.MAX) {
    settingsError.value = t('linking.capacity.invalid', { min: PsychologistCapacity.MIN, max: PsychologistCapacity.MAX });
    return;
  }
  if (capacity.value && max < capacity.value.activeStudents) {
    settingsError.value = t('linking.capacity.belowActive', { n: capacity.value.activeStudents });
    return;
  }
  const result = await store.updateCapacity(psychologistId.value, max, settings.isAcceptingRequests);
  if (!result.ok) settingsError.value = result.message || t('linking.errors.generic');
  else toast.add({ severity: 'success', summary: t('linking.capacity.saved'), life: 2500 });
}

async function toggleAccepting() {
  const previous = settings.isAcceptingRequests;
  settings.isAcceptingRequests = !previous;
  await saveSettings();
  if (settingsError.value) settings.isAcceptingRequests = previous;
}

async function savePresentation() {
  presentationError.value = '';
  const result = await store.updatePresentation(psychologistId.value, presentation);
  if (!result.ok) presentationError.value = result.message || t('linking.errors.generic');
  else toast.add({ severity: 'success', summary: t('linking.profile.saved'), life: 2500 });
}
</script>

<template>
  <div class="np-page requests">
    <header>
      <h1 class="np-page-title np-page-title--normal">{{ $t('linking.requests.title') }}</h1>
      <p class="np-page-subtitle">{{ $t('linking.requests.subtitle') }}</p>
    </header>

    <p v-if="loadError" class="requests__error" role="alert">{{ $t('linking.errors.load') }}</p>

    <div class="requests__top">
      <!-- Capacity indicator and settings -->
      <section class="np-panel capacity" aria-labelledby="capacity-title">
        <h2 id="capacity-title" class="np-section-title">{{ $t('linking.capacity.title') }}</h2>
        <template v-if="capacity">
          <p class="capacity__value" :class="{ 'is-full': capacity.isFull }">{{ capacityLabel }}</p>
          <div class="capacity__bar" role="progressbar" :aria-valuenow="capacity.activeStudents" aria-valuemin="0"
               :aria-valuemax="capacity.maxStudents" :aria-label="capacityLabel">
            <span :style="{ width: `${capacity.usagePercent}%` }"></span>
          </div>
          <p class="capacity__hint">
            <template v-if="!capacity.isAcceptingRequests">{{ $t('linking.capacity.paused') }}</template>
            <template v-else-if="capacity.isFull">{{ $t('linking.capacity.full') }}</template>
            <template v-else>{{ $t('linking.capacity.slots', { n: capacity.availableSlots }) }}</template>
          </p>

          <form class="capacity__form" novalidate @submit.prevent="saveSettings">
            <label for="capacity-max">{{ $t('linking.capacity.max') }}</label>
            <div class="capacity__row">
              <input id="capacity-max" v-model.number="settings.maxStudents" type="number"
                     :min="PsychologistCapacity.MIN" :max="PsychologistCapacity.MAX" />
              <button type="submit" class="np-btn np-btn--sm" :disabled="store.busy">{{ $t('linking.capacity.save') }}</button>
            </div>
            <button type="button" class="np-btn np-btn--sm" :class="{ 'np-btn--ghost': settings.isAcceptingRequests }"
                    :disabled="store.busy" @click="toggleAccepting">
              <i :class="settings.isAcceptingRequests ? 'pi pi-pause' : 'pi pi-play'" aria-hidden="true"></i>
              {{ $t(settings.isAcceptingRequests ? 'linking.capacity.pause' : 'linking.capacity.resume') }}
            </button>
            <p v-if="settingsError" class="requests__error" role="alert">{{ settingsError }}</p>
          </form>
        </template>
        <div v-else class="np-skeleton" style="height: 120px"></div>
      </section>

      <!-- Public presentation shown to students -->
      <section class="np-panel presentation" aria-labelledby="presentation-title">
        <h2 id="presentation-title" class="np-section-title">{{ $t('linking.profile.title') }}</h2>
        <form class="presentation__form" novalidate @submit.prevent="savePresentation">
          <label for="presentation-description">{{ $t('linking.profile.description') }}</label>
          <textarea id="presentation-description" v-model="presentation.description" rows="4" maxlength="1000"
                    :placeholder="$t('linking.profile.descriptionPlaceholder')"></textarea>
          <label for="presentation-availability">{{ $t('linking.profile.availability') }}</label>
          <input id="presentation-availability" v-model="presentation.availabilityNote" type="text" maxlength="255"
                 :placeholder="$t('linking.profile.availabilityPlaceholder')" />
          <p v-if="presentationError" class="requests__error" role="alert">{{ presentationError }}</p>
          <button type="submit" class="np-btn np-btn--sm" :disabled="store.busy || !store.ownProfile">{{ $t('linking.profile.save') }}</button>
        </form>
      </section>
    </div>

    <!-- Pending requests -->
    <section class="np-panel" aria-labelledby="pending-title">
      <h2 id="pending-title" class="np-section-title">{{ $t('linking.requests.pending', { n: store.pendingRequests.length }) }}</h2>
      <ul v-if="store.pendingRequests.length" class="request-list">
        <li v-for="request in store.pendingRequests" :key="request.id" class="request-item">
          <div class="request-item__body">
            <strong>{{ request.student.fullName }}</strong>
            <span>{{ request.student.email }}</span>
            <span>{{ $t('linking.requests.studentInfo', { school: request.student.schoolOrUniversity, cycle: request.student.currentCycle }) }}</span>
            <span class="request-item__date">{{ $t('linking.requests.sentOn', { date: date(request.requestedAt) }) }}</span>
            <blockquote v-if="request.message">{{ request.message }}</blockquote>
          </div>
          <div class="request-item__actions">
            <button type="button" class="np-btn np-btn--sm" :disabled="store.busy || capacity?.isFull"
                    :title="capacity?.isFull ? $t('linking.capacity.full') : undefined" @click="accept(request)">
              <i class="pi pi-check" aria-hidden="true"></i> {{ $t('linking.requests.accept') }}
            </button>
            <button type="button" class="np-btn np-btn--sm np-btn--ghost" :disabled="store.busy" @click="reject(request)">
              <i class="pi pi-times" aria-hidden="true"></i> {{ $t('linking.requests.reject') }}
            </button>
          </div>
        </li>
      </ul>
      <p v-else-if="!store.loading" class="np-empty"><i class="pi pi-inbox"></i>{{ $t('linking.requests.empty') }}</p>
      <div v-else class="np-skeleton" style="height: 70px"></div>
    </section>

    <!-- Linked students -->
    <section class="np-panel" aria-labelledby="linked-title">
      <h2 id="linked-title" class="np-section-title">{{ $t('linking.students.title', { n: store.linkedStudents.length }) }}</h2>
      <ul v-if="store.linkedStudents.length" class="request-list">
        <li v-for="student in store.linkedStudents" :key="student.assignmentId" class="request-item">
          <div class="request-item__body">
            <strong>{{ student.fullName }}</strong>
            <span>{{ student.email }}</span>
            <span>{{ $t('linking.requests.studentInfo', { school: student.schoolOrUniversity, cycle: student.currentCycle }) }}</span>
            <span class="request-item__date">{{ $t('linking.students.since', { date: date(student.since) }) }}</span>
          </div>
          <div class="request-item__actions">
            <router-link :to="{ name: 'psychologist-messages', query: { studentId: student.studentId } }" class="np-btn np-btn--sm">
              <i class="pi pi-comment" aria-hidden="true"></i> {{ $t('nav.messages') }}
            </router-link>
            <button type="button" class="np-btn np-btn--sm np-btn--ghost" :disabled="store.busy" @click="endLink(student)">
              {{ $t('linking.status.end') }}
            </button>
          </div>
        </li>
      </ul>
      <p v-else-if="!store.loading" class="np-empty"><i class="pi pi-users"></i>{{ $t('linking.students.empty') }}</p>
    </section>

    <!-- History -->
    <section v-if="store.resolvedRequests.length || store.endedAssignments.length" class="np-panel history">
      <button type="button" class="history__toggle" :aria-expanded="showHistory" @click="showHistory = !showHistory">
        <i :class="showHistory ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" aria-hidden="true"></i>
        {{ $t('linking.history.title') }}
      </button>
      <ul v-if="showHistory">
        <li v-for="request in store.resolvedRequests" :key="`r-${request.id}`">
          <span class="history__chip" :class="`history__chip--${request.status.toLowerCase()}`">{{ $t(request.statusKey) }}</span>
          {{ $t('linking.history.requestFrom', { name: request.student.fullName, date: date(request.respondedAt ?? request.requestedAt) }) }}
        </li>
        <li v-for="assignment in store.endedAssignments" :key="`a-${assignment.id}`">
          <span class="history__chip history__chip--ended">{{ $t('linking.assignmentStatus.ended') }}</span>
          {{ $t('linking.history.assignment', { name: assignment.student.fullName, from: date(assignment.startedAt), to: date(assignment.endedAt) }) }}
          <em v-if="assignment.endReason"> — {{ assignment.endReason }}</em>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.requests__error {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fff1f0;
  color: #b42318;
  font-size: 12px;
}

.requests__top {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}

.capacity,
.presentation {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.capacity__value {
  margin: 4px 0 0;
  color: var(--np-primary);
  font-family: var(--np-font-heading);
  font-size: 26px;
  font-weight: 700;
}

.capacity__value.is-full {
  color: var(--np-danger);
}

.capacity__bar {
  height: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--np-surface-alt);
}

.capacity__bar span {
  display: block;
  height: 100%;
  background: var(--np-primary);
  transition: width 0.3s ease;
}

.capacity__hint {
  margin: 0;
  color: var(--np-muted);
  font-size: 12px;
}

.capacity__form,
.presentation__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
}

.capacity__form label,
.presentation__form label {
  font-weight: 700;
  color: var(--np-ink);
}

.capacity__row {
  display: flex;
  gap: 8px;
}

.capacity__row input,
.presentation__form input,
.presentation__form textarea {
  padding: 6px 10px;
  border: 1px solid var(--np-border);
  background: var(--np-surface-alt);
  font-size: 13px;
}

.capacity__row input {
  width: 90px;
}

.presentation__form textarea {
  resize: vertical;
}

.capacity__form > .np-btn,
.presentation__form > .np-btn {
  align-self: flex-start;
}

.request-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.request-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--np-border);
  background: var(--np-surface-alt);
}

.request-item__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12.5px;
}

.request-item__body strong {
  font-size: 14px;
  color: var(--np-ink);
}

.request-item__date {
  color: var(--np-primary);
  font-weight: 600;
}

.request-item blockquote {
  margin: 6px 0 0;
  padding: 6px 10px;
  border-left: 3px solid var(--np-primary-muted);
  background: var(--np-surface);
  font-style: italic;
}

.request-item__actions {
  display: flex;
  gap: 8px;
}

.history__toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--np-primary);
  font-family: var(--np-font-heading);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.history ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}

.history__chip {
  display: inline-block;
  min-width: 86px;
  margin-right: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--np-surface-alt);
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  text-transform: uppercase;
}

.history__chip--accepted {
  background: var(--np-primary-soft);
  color: var(--np-primary);
}

.history__chip--rejected {
  background: #fff1f0;
  color: #b42318;
}

@media (max-width: 900px) {
  .requests__top {
    grid-template-columns: 1fr;
  }
}
</style>
