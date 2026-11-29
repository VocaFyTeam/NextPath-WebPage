<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useIamStore } from '../../../iam/application/iam.store.js';
import { useLinkingStore } from '../../../linking/application/linking.store.js';
import { useTestBuilderStore } from '../../application/test-builder.store.js';
import { DRAFT_AREAS } from '../../domain/model/test-draft.entity.js';

const { t } = useI18n();
const toast = useToast();
const iamStore = useIamStore();
const linkingStore = useLinkingStore();
const store = useTestBuilderStore();

const loading = ref(true);
const chatText = ref('');
const chatLog = ref(null);
const assignVisible = ref(false);
const selectedStudents = ref([]);
const deleteVisible = ref(false);

const draft = computed(() => store.draft);
const editable = computed(() => draft.value?.isDraft ?? false);
const canGenerate = computed(() => store.brief.objective.trim() && !store.generating);

onMounted(async () => {
  store.startNew();
  await Promise.all([
    store.fetchMyTests(iamStore.currentUser.id).catch(() => null),
    linkingStore.fetchMyLinks().catch(() => null)
  ]);
  loading.value = false;
});

function notify(result, successKey) {
  toast.add(result.ok
    ? { severity: 'success', summary: t(successKey), life: 3000 }
    : { severity: 'error', summary: t('common.error'), detail: result.message, life: 4500 });
}

async function generate(text = '') {
  const result = await store.sendMessage(text);
  if (!result.ok) notify(result);
  chatText.value = '';
  await nextTick();
  chatLog.value?.scrollTo({ top: chatLog.value.scrollHeight, behavior: 'smooth' });
}

function sendChat() {
  if (!chatText.value.trim() || !canGenerate.value) return;
  generate(chatText.value);
}

async function save() {
  if (!draft.value.isComplete) return toast.add({ severity: 'warn', summary: t('aiTests.incomplete'), life: 3500 });
  notify(await store.saveDraft(), 'aiTests.saved');
}

function openAssign() {
  if (editable.value && !draft.value.isComplete) {
    return toast.add({ severity: 'warn', summary: t('aiTests.incomplete'), life: 3500 });
  }
  selectedStudents.value = [...draft.value.assignedStudentIds];
  assignVisible.value = true;
}

async function publish() {
  const result = await store.publish(selectedStudents.value);
  if (result.ok) assignVisible.value = false;
  notify(result, 'aiTests.published');
}

async function confirmDelete() {
  const result = await store.deleteDraft(draft.value.id);
  deleteVisible.value = false;
  notify(result, 'aiTests.deleted');
}
</script>

<template>
  <div class="np-page builder">
    <header class="builder__header">
      <div>
        <h1 class="np-page-title">{{ $t('aiTests.title') }}</h1>
        <p class="builder__subtitle">{{ $t('aiTests.subtitle') }}</p>
      </div>
      <button type="button" class="np-btn" @click="store.startNew()"><i class="pi pi-plus" aria-hidden="true"></i> {{ $t('aiTests.newTest') }}</button>
    </header>

    <div class="builder__layout">
      <aside class="np-card builder__list" :aria-busy="loading">
        <template v-for="group in [{ key: 'myDrafts', items: store.drafts }, { key: 'myPublished', items: store.published }]" :key="group.key">
          <h2>{{ $t(`aiTests.${group.key}`) }}</h2>
          <p v-if="!group.items.length" class="builder__muted">{{ $t('aiTests.none') }}</p>
          <button v-for="test in group.items" :key="test.id" type="button" class="builder__item"
                  :class="{ 'builder__item--active': draft?.id === test.id }" @click="store.openTest(test)">
            <span>{{ test.title }}</span>
            <small class="builder__chip" :class="`builder__chip--${test.status}`">{{ $t(`aiTests.status.${test.status}`) }}</small>
          </button>
        </template>
      </aside>

      <section class="builder__main">
        <div class="np-card builder__assistant">
          <form class="builder__brief" @submit.prevent="generate()">
            <label class="builder__field builder__field--wide">
              {{ $t('aiTests.objective') }}
              <input v-model="store.brief.objective" :placeholder="$t('aiTests.objectivePlaceholder')" maxlength="300" required />
            </label>
            <label class="builder__field">
              {{ $t('aiTests.area') }}
              <input v-model="store.brief.interestArea" :placeholder="$t('aiTests.areaPlaceholder')" maxlength="120" />
            </label>
            <label class="builder__field">
              {{ $t('aiTests.questionCount') }}
              <input v-model.number="store.brief.questionCount" type="number" min="3" max="30" />
            </label>
            <label class="builder__field builder__field--wide">
              {{ $t('aiTests.characteristics') }}
              <input v-model="store.brief.characteristics" :placeholder="$t('aiTests.characteristicsPlaceholder')" maxlength="300" />
            </label>
            <button type="submit" class="np-btn" :disabled="!canGenerate || (draft && !editable)">
              <i class="pi" :class="store.generating ? 'pi-spin pi-spinner' : 'pi-sparkles'" aria-hidden="true"></i> {{ $t('aiTests.generate') }}
            </button>
          </form>

          <div class="builder__chat">
            <h2>{{ $t('aiTests.chatTitle') }}</h2>
            <div ref="chatLog" class="builder__log" aria-live="polite">
              <p v-if="!store.conversation.length && !store.generating" class="builder__muted">{{ $t('aiTests.chatEmpty') }}</p>
              <p v-for="(message, index) in store.conversation" :key="index" class="builder__bubble" :class="`builder__bubble--${message.role}`">
                <strong>{{ message.role === 'user' ? $t('aiTests.you') : $t('aiTests.assistant') }}:</strong> {{ message.text }}
              </p>
              <p v-if="store.generating" class="builder__muted"><i class="pi pi-spin pi-spinner" aria-hidden="true"></i> {{ $t('aiTests.generating') }}</p>
            </div>
            <form class="builder__send" @submit.prevent="sendChat">
              <input v-model="chatText" :placeholder="$t('aiTests.chatPlaceholder')" :disabled="!draft || !editable" maxlength="600" />
              <button type="submit" class="np-btn np-btn--sm" :disabled="!draft || !editable || !chatText.trim() || !canGenerate">{{ $t('aiTests.send') }}</button>
            </form>
          </div>
        </div>

        <div v-if="draft" class="np-card builder__editor">
          <h2>{{ $t('aiTests.editor') }} <small class="builder__chip" :class="`builder__chip--${draft.status}`">{{ $t(`aiTests.status.${draft.status}`) }}</small></h2>
          <p v-if="!editable" class="builder__muted">{{ $t('aiTests.readOnly') }}</p>

          <fieldset class="builder__meta" :disabled="!editable">
            <label class="builder__field builder__field--wide">{{ $t('aiTests.testTitle') }}<input v-model="draft.title" maxlength="100" /></label>
            <label class="builder__field">{{ $t('aiTests.duration') }}<input v-model.number="draft.durationMinutes" type="number" min="1" max="180" /></label>
            <label class="builder__field builder__field--wide">{{ $t('aiTests.description') }}<pv-textarea v-model="draft.description" rows="2" auto-resize maxlength="500" /></label>
            <label class="builder__field builder__field--wide">{{ $t('aiTests.instructions') }}<pv-textarea v-model="draft.instructions" rows="2" auto-resize maxlength="500" /></label>
          </fieldset>

          <ol class="builder__questions">
            <li v-for="(question, qIndex) in draft.questions" :key="qIndex" class="builder__question">
              <fieldset :disabled="!editable">
                <legend>{{ $t('aiTests.question', { n: qIndex + 1 }) }}</legend>
                <div class="builder__row">
                  <input v-model="question.text" maxlength="500" :aria-label="$t('aiTests.question', { n: qIndex + 1 })" />
                  <button v-if="editable" type="button" class="np-btn np-btn--ghost np-btn--sm" @click="draft.removeQuestion(qIndex)">{{ $t('aiTests.remove') }}</button>
                </div>
                <div v-for="(option, oIndex) in question.options" :key="oIndex" class="builder__row builder__row--option">
                  <span class="builder__code">{{ String.fromCharCode(65 + oIndex) }}</span>
                  <input v-model="option.text" maxlength="240" :aria-label="`${$t('aiTests.option')} ${String.fromCharCode(65 + oIndex)}`" />
                  <select v-model="option.area" :aria-label="$t('aiTests.area')">
                    <option v-for="area in DRAFT_AREAS" :key="area" :value="area">{{ $t(`aiTests.areas.${area}`) }}</option>
                  </select>
                  <button v-if="editable && question.options.length > 2" type="button" class="np-btn np-btn--ghost np-btn--sm"
                          @click="draft.removeOption(question, oIndex)" :aria-label="$t('aiTests.remove')"><i class="pi pi-times" aria-hidden="true"></i></button>
                </div>
                <button v-if="editable && question.options.length < 6" type="button" class="np-btn np-btn--ghost np-btn--sm"
                        @click="draft.addOption(question)">{{ $t('aiTests.addOption') }}</button>
              </fieldset>
            </li>
          </ol>
          <button v-if="editable" type="button" class="np-btn np-btn--ghost" @click="draft.addQuestion()">{{ $t('aiTests.addQuestion') }}</button>

          <div v-if="draft.guide.length" class="builder__guide">
            <h3>{{ $t('aiTests.resultsGuide') }}</h3>
            <dl>
              <template v-for="item in draft.guide" :key="item.area">
                <dt>{{ $t(`aiTests.areas.${item.area}`) }}</dt>
                <dd>{{ item.interpretation }}</dd>
              </template>
            </dl>
          </div>

          <div class="builder__actions">
            <button v-if="editable" type="button" class="np-btn np-btn--ghost builder__danger" @click="deleteVisible = true">{{ $t('aiTests.deleteDraft') }}</button>
            <button v-if="editable" type="button" class="np-btn np-btn--ghost" :disabled="store.saving" @click="save">{{ $t('aiTests.save') }}</button>
            <button type="button" class="np-btn" :disabled="store.saving" @click="openAssign">{{ editable ? $t('aiTests.approve') : $t('aiTests.assign') }}</button>
          </div>
        </div>
      </section>
    </div>

    <pv-dialog v-model:visible="assignVisible" modal :header="$t('aiTests.assignTitle', { title: draft?.title })"
               :style="{ width: '460px' }" :breakpoints="{ '640px': '94vw' }">
      <p class="builder__muted">{{ $t('aiTests.assignHint') }}</p>
      <p v-if="!linkingStore.linkedStudents.length">{{ $t('aiTests.noStudents') }}</p>
      <label v-for="student in linkingStore.linkedStudents" :key="student.studentId" class="builder__check">
        <input v-model="selectedStudents" type="checkbox" :value="String(student.studentId)" /> {{ student.fullName }}
      </label>
      <template #footer>
        <button type="button" class="np-btn np-btn--ghost" @click="assignVisible = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="np-btn" :disabled="store.saving" @click="publish">
          <i v-if="store.saving" class="pi pi-spin pi-spinner" aria-hidden="true"></i> {{ editable ? $t('aiTests.approve') : $t('aiTests.assign') }}
        </button>
      </template>
    </pv-dialog>

    <pv-dialog v-model:visible="deleteVisible" modal :header="$t('aiTests.deleteDraft')"
               :style="{ width: '420px' }" :breakpoints="{ '640px': '94vw' }">
      <p>{{ $t('aiTests.deleteConfirm', { title: draft?.title }) }}</p>
      <template #footer>
        <button type="button" class="np-btn np-btn--ghost" @click="deleteVisible = false">{{ $t('common.cancel') }}</button>
        <button type="button" class="np-btn builder__danger" @click="confirmDelete">{{ $t('resources.delete') }}</button>
      </template>
    </pv-dialog>
  </div>
</template>

<style scoped>
.builder {
  gap: 16px;
  padding-top: 14px;
}

.builder__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.builder__subtitle,
.builder__muted {
  margin: 4px 0 0;
  font-size: 13px;
  opacity: 0.75;
}

.builder__layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.builder__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.builder__list h2,
.builder__chat h2,
.builder__editor h2 {
  margin: 6px 0 4px;
  color: var(--np-primary);
  font-size: 15px;
}

.builder__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 8px 10px;
  border: 1px solid var(--np-border);
  border-radius: 6px;
  background: var(--np-surface);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.builder__item--active {
  border-color: var(--np-primary);
  outline: 2px solid var(--np-primary-muted);
}

.builder__chip {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.builder__chip--draft {
  background: #fff4d6;
  color: #7a5200;
}

.builder__chip--published {
  background: #d7f2ec;
  color: #0d6e66;
}

.builder__main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.builder__assistant {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
}

.builder__brief,
.builder__meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-content: start;
  margin: 0;
  padding: 0;
  border: 0;
}

.builder__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 600;
}

.builder__field--wide {
  grid-column: 1 / -1;
}

.builder input:not([type='checkbox']),
.builder select {
  height: 36px;
  min-width: 0;
  padding: 0 10px;
  border: 1px solid var(--np-border);
  border-radius: 6px;
  background: var(--np-surface);
  font: inherit;
  font-size: 13px;
  font-weight: 400;
}

.builder__chat {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.builder__log {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 220px;
  padding: 10px;
  overflow-y: auto;
  border: 1px solid var(--np-border);
  border-radius: 6px;
}

.builder__bubble {
  max-width: 92%;
  margin: 0;
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.4;
}

.builder__bubble--user {
  align-self: flex-end;
  background: var(--np-primary);
  color: #fff;
}

.builder__bubble--assistant {
  align-self: flex-start;
  background: var(--np-primary-muted);
}

.builder__send,
.builder__row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.builder__send input,
.builder__row input {
  flex: 1;
}

.builder__editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.builder__questions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.builder__question fieldset {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--np-border);
  border-radius: 8px;
}

.builder__question legend {
  padding: 0 4px;
  font-size: 12.5px;
  font-weight: 700;
}

.builder__row--option {
  padding-left: 10px;
}

.builder__row--option select {
  width: 150px;
}

.builder__code {
  width: 18px;
  font-weight: 700;
  text-align: center;
}

.builder__guide dl {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 6px 12px;
  margin: 0;
  font-size: 13px;
}

.builder__guide dt {
  font-weight: 700;
}

.builder__guide dd {
  margin: 0;
}

.builder__guide h3 {
  margin: 0 0 6px;
  font-size: 14px;
}

.builder__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.builder__danger {
  color: #b3261e;
}

.builder__check {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 0;
  font-size: 14px;
}

@media (max-width: 1100px) {
  .builder__assistant {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 860px) {
  .builder__layout {
    grid-template-columns: 1fr;
  }

  .builder__row--option {
    flex-wrap: wrap;
  }

  .builder__row--option select {
    width: 100%;
  }
}
</style>
