<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useLinkingStore } from '../../application/linking.store.js';
import { formatDate } from '../format-date.js';


const { t, locale } = useI18n();
const toast = useToast();
const store = useLinkingStore();

const search = ref('');
const dialogVisible = ref(false);
const selectedProfile = ref(null);
const requestMessage = ref('');
const dialogError = ref('');
const loadError = ref(false);

onMounted(async () => {
  await store.fetchStudentOverview();
  loadError.value = !store.linksLoaded;
});

const normalize = text => (text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const visibleProfiles = computed(() => {
  const term = normalize(search.value);
  return store.profiles.filter(profile =>
      !term || [profile.fullName, profile.specialty, profile.description].some(value => normalize(value).includes(term)));
});

const date = value => formatDate(value, locale.value);

/** @returns {string} Why the request button is disabled for this profile ('' when enabled). */
function blockedReason(profile) {
  if (store.linkState === 'active') return t('linking.find.blockedActive');
  if (store.linkState === 'pending') return t('linking.find.blockedPending');
  if (store.rejectedByPsychologistIds.has(profile.id)) return t('linking.find.blockedRejected');
  return '';
}

function openRequest(profile) {
  selectedProfile.value = profile;
  requestMessage.value = '';
  dialogError.value = '';
  dialogVisible.value = true;
}

async function sendRequest() {
  if (!selectedProfile.value) return;
  dialogError.value = '';
  const result = await store.sendRequest(selectedProfile.value.id, requestMessage.value);
  if (!result.ok) {
    dialogError.value = result.message || t('linking.errors.generic');
    return;
  }
  dialogVisible.value = false;
  toast.add({ severity: 'success', summary: t('linking.find.sent'), detail: t('linking.find.sentDetail', { name: selectedProfile.value.displayName }), life: 4000 });
}

async function cancelPending() {
  if (!store.pendingRequest || !window.confirm(t('linking.status.confirmCancel'))) return;
  const result = await store.cancelRequest(store.pendingRequest.id);
  toast.add(result.ok
      ? { severity: 'info', summary: t('linking.status.cancelled'), life: 3000 }
      : { severity: 'error', summary: t('linking.errors.generic'), detail: result.message, life: 5000 });
}

async function endLink() {
  const assignment = store.activeAssignment;
  if (!assignment || !window.confirm(t('linking.status.confirmEnd', { name: assignment.psychologist.fullName }))) return;
  const reason = window.prompt(t('linking.status.endReasonPrompt')) ?? '';
  const result = await store.endAssignment(assignment.id, reason);
  toast.add(result.ok
      ? { severity: 'info', summary: t('linking.status.ended'), life: 3000 }
      : { severity: 'error', summary: t('linking.errors.generic'), detail: result.message, life: 5000 });
}
</script>

<template>
  <div class="np-page find">
    <header>
      <h1 class="np-page-title np-page-title--normal">{{ $t('linking.find.title') }}</h1>
      <p class="np-page-subtitle">{{ $t('linking.find.subtitle') }}</p>
    </header>

    <p v-if="loadError" class="find__error" role="alert">{{ $t('linking.errors.load') }}</p>

    <!-- Current state of the student's link -->
    <section class="np-panel status" :class="`status--${store.linkState}`" aria-live="polite">
      <template v-if="store.loading && !store.linksLoaded">
        <div class="np-skeleton" style="height: 60px"></div>
      </template>
      <template v-else-if="store.linkState === 'active'">
        <div class="status__body">
          <span class="status__badge">{{ $t('linking.requestStatus.accepted') }}</span>
          <h2>{{ $t('linking.status.activeTitle', { name: store.activeAssignment.psychologist.fullName }) }}</h2>
          <p>{{ $t('linking.status.activeDetail', { specialty: store.activeAssignment.psychologist.specialty, date: date(store.activeAssignment.startedAt) }) }}</p>
          <p v-if="store.activeAssignment.psychologist.availabilityNote" class="status__muted">
            <i class="pi pi-clock" aria-hidden="true"></i> {{ store.activeAssignment.psychologist.availabilityNote }}
          </p>
        </div>
        <div class="status__actions">
          <router-link :to="{ name: 'student-messages' }" class="np-btn np-btn--sm">{{ $t('nav.messages') }}</router-link>
          <router-link :to="{ name: 'student-sessions' }" class="np-btn np-btn--sm">{{ $t('nav.sessions') }}</router-link>
          <button type="button" class="np-btn np-btn--sm np-btn--ghost" :disabled="store.busy" @click="endLink">{{ $t('linking.status.end') }}</button>
        </div>
      </template>
      <template v-else-if="store.linkState === 'pending'">
        <div class="status__body">
          <span class="status__badge">{{ $t('linking.requestStatus.pending') }}</span>
          <h2>{{ $t('linking.status.pendingTitle', { name: store.pendingRequest.psychologist.fullName }) }}</h2>
          <p>{{ $t('linking.status.pendingDetail', { date: date(store.pendingRequest.requestedAt) }) }}</p>
        </div>
        <div class="status__actions">
          <button type="button" class="np-btn np-btn--sm np-btn--ghost" :disabled="store.busy" @click="cancelPending">{{ $t('linking.status.cancel') }}</button>
        </div>
      </template>
      <template v-else-if="store.linkState === 'rejected'">
        <div class="status__body">
          <span class="status__badge">{{ $t('linking.requestStatus.rejected') }}</span>
          <h2>{{ $t('linking.status.rejectedTitle', { name: store.latestRequest.psychologist.fullName }) }}</h2>
          <p>{{ $t('linking.status.rejectedDetail') }}</p>
        </div>
      </template>
      <template v-else>
        <div class="status__body">
          <span class="status__badge">{{ $t('linking.status.noneBadge') }}</span>
          <h2>{{ $t('linking.status.noneTitle') }}</h2>
          <p>{{ $t('linking.status.noneDetail') }}</p>
        </div>
      </template>
    </section>

    <!-- Directory -->
    <section aria-labelledby="directory-title" class="directory">
      <header class="directory__header">
        <h2 id="directory-title" class="np-section-title">{{ $t('linking.find.available') }}</h2>
        <label class="directory__search">
          <span class="sr-only">{{ $t('linking.find.search') }}</span>
          <i class="pi pi-search" aria-hidden="true"></i>
          <input v-model="search" type="search" :placeholder="$t('linking.find.search')" />
        </label>
      </header>

      <div v-if="store.loading && !store.profiles.length" class="directory__grid">
        <div v-for="n in 3" :key="n" class="np-skeleton" style="height: 190px"></div>
      </div>
      <ul v-else-if="visibleProfiles.length" class="directory__grid">
        <li v-for="profile in visibleProfiles" :key="profile.id" class="np-card profile">
          <div class="profile__head">
            <img :src="profile.avatarUrl" alt="" />
            <div>
              <h3>{{ profile.displayName }}</h3>
              <span class="profile__specialty">{{ profile.specialty }}</span>
            </div>
          </div>
          <p class="profile__description">{{ profile.description || $t('linking.find.noDescription') }}</p>
          <p v-if="profile.availabilityNote" class="profile__meta"><i class="pi pi-clock" aria-hidden="true"></i> {{ profile.availabilityNote }}</p>
          <p class="profile__meta"><i class="pi pi-users" aria-hidden="true"></i> {{ $t('linking.find.slots', { n: profile.availableSlots }) }}</p>
          <p v-if="profile.professionalLicense" class="profile__meta"><i class="pi pi-id-card" aria-hidden="true"></i> {{ $t('linking.find.license', { license: profile.professionalLicense }) }}</p>
          <button type="button" class="np-btn np-btn--sm profile__cta" :disabled="Boolean(blockedReason(profile)) || store.busy"
                  :title="blockedReason(profile) || undefined" @click="openRequest(profile)">
            {{ $t('linking.find.request') }}
          </button>
          <small v-if="blockedReason(profile)" class="profile__blocked">{{ blockedReason(profile) }}</small>
        </li>
      </ul>
      <p v-else class="np-empty"><i class="pi pi-user"></i>{{ $t(search ? 'linking.find.noResults' : 'linking.find.empty') }}</p>
    </section>

    <!-- History -->
    <section v-if="store.resolvedRequests.length || store.endedAssignments.length" class="np-panel history" aria-labelledby="history-title">
      <h2 id="history-title" class="np-section-title">{{ $t('linking.history.title') }}</h2>
      <ul>
        <li v-for="request in store.resolvedRequests" :key="`r-${request.id}`">
          <span class="history__chip" :class="`history__chip--${request.status.toLowerCase()}`">{{ $t(request.statusKey) }}</span>
          {{ $t('linking.history.request', { name: request.psychologist.fullName, date: date(request.requestedAt) }) }}
        </li>
        <li v-for="assignment in store.endedAssignments" :key="`a-${assignment.id}`">
          <span class="history__chip history__chip--ended">{{ $t('linking.assignmentStatus.ended') }}</span>
          {{ $t('linking.history.assignment', { name: assignment.psychologist.fullName, from: date(assignment.startedAt), to: date(assignment.endedAt) }) }}
        </li>
      </ul>
    </section>

    <pv-dialog v-model:visible="dialogVisible" modal :header="$t('linking.find.dialogTitle')" :style="{ width: '440px', maxWidth: '92vw' }">
      <form class="request-form" @submit.prevent="sendRequest">
        <p>{{ $t('linking.find.dialogIntro', { name: selectedProfile?.displayName }) }}</p>
        <label for="request-message">{{ $t('linking.find.messageLabel') }}</label>
        <textarea id="request-message" v-model="requestMessage" rows="4" maxlength="500" :placeholder="$t('linking.find.messagePlaceholder')"></textarea>
        <small>{{ requestMessage.length }}/500</small>
        <p v-if="dialogError" class="find__error" role="alert">{{ dialogError }}</p>
        <div class="request-form__actions">
          <button type="button" class="np-btn np-btn--ghost np-btn--sm" @click="dialogVisible = false">{{ $t('common.cancel') }}</button>
          <button type="submit" class="np-btn np-btn--sm" :disabled="store.busy">
            <i v-if="store.busy" class="pi pi-spin pi-spinner" aria-hidden="true"></i>
            {{ $t('linking.find.send') }}
          </button>
        </div>
      </form>
    </pv-dialog>
  </div>
</template>

<style scoped>
.find__error {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fff1f0;
  color: #b42318;
  font-size: 12px;
}

.status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  border-left: 4px solid var(--np-border-strong);
}

.status--active {
  border-left-color: var(--np-primary);
}

.status--pending {
  border-left-color: #d4a017;
}

.status--rejected {
  border-left-color: var(--np-danger);
}

.status__body h2 {
  margin: 6px 0 4px;
  font-size: 18px;
  color: var(--np-ink);
}

.status__body p {
  margin: 0;
  font-size: 13px;
}

.status__muted {
  margin-top: 4px !important;
  color: var(--np-muted);
}

.status__badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--np-primary-soft);
  color: var(--np-primary);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}

.status__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.directory {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.directory__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.directory__search {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--np-border);
  background: var(--np-surface);
}

.directory__search input {
  height: 34px;
  min-width: 220px;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 13px;
}

.directory__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.profile {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
}

.profile__head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.profile__head img {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
}

.profile__head h3 {
  margin: 0;
  font-size: 15px;
}

.profile__specialty {
  color: var(--np-primary);
  font-size: 12px;
  font-weight: 600;
}

.profile__description {
  flex: 1;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
}

.profile__meta {
  margin: 0;
  color: var(--np-muted);
  font-size: 12px;
}

.profile__cta {
  align-self: flex-start;
  margin-top: 6px;
}

.profile__blocked {
  color: var(--np-muted);
  font-size: 11px;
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

.request-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
}

.request-form p {
  margin: 0 0 6px;
}

.request-form label {
  font-weight: 700;
}

.request-form textarea {
  padding: 8px;
  border: 1px solid var(--np-border);
  font-size: 13px;
  resize: vertical;
}

.request-form small {
  align-self: flex-end;
  color: var(--np-muted);
}

.request-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}
</style>
