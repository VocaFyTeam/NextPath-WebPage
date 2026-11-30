<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useToast } from 'primevue/usetoast';
import { useIamStore } from '../../../iam/application/iam.store.js';
import { useMonitoringStore } from '../../application/monitoring.store.js';
import { GroupReport } from '../../domain/model/group-report.js';
import GroupComparisonChart from '../components/group-comparison-chart.vue';

const router = useRouter();
const { t } = useI18n();
const iamStore = useIamStore();
const store = useMonitoringStore();
const toast = useToast();
const loading = ref(true);
const selectedGroupIds = ref([]);
const newGroup = ref({ name: '', description: '' });
const creatingGroup = ref(false);
const assigningStudentId = ref(null);

onMounted(async () => {
  await store.ensureLoaded(iamStore.currentUser.id);
  selectedGroupIds.value = store.groups.map(group => group.id);
  loading.value = false;
});

const groupOptions = computed(() => store.groups.map(group => ({ label: group.name, value: group.id })));
const comparison = computed(() => store.groupComparison(selectedGroupIds.value));
const series = computed(() => comparison.value.map(item => ({ id: item.group.id, name: item.group.name, shares: item.shares })));
const selectedStudents = computed(() => comparison.value.flatMap(item => item.students));
const hasEvaluatedStudents = computed(() => selectedStudents.value.some(student => student.latestResult));

async function createGroup() {
  if (!newGroup.value.name.trim()) return;
  creatingGroup.value = true;
  try {
    const group = await store.createGroup(newGroup.value);
    selectedGroupIds.value = [...selectedGroupIds.value, group.id];
    newGroup.value = { name: '', description: '' };
    toast.add({ severity: 'success', summary: t('reports.groupCreated'), life: 2500 });
  } catch (error) {
    toast.add({ severity: 'error', summary: t('reports.groupCreateError'), detail: error?.response?.data?.detail, life: 4000 });
  } finally {
    creatingGroup.value = false;
  }
}

async function assignGroup(student, event) {
  const groupId = event.target.value || null;
  if (groupId === student.groupId) return;
  assigningStudentId.value = student.studentId;
  try {
    const saved = await store.assignStudentToGroup(student.studentId, groupId);
    if ((saved.groupId ?? null) !== groupId) throw new Error('not-saved');
    toast.add({ severity: 'success', summary: groupId ? t('reports.assigned') : t('reports.unassigned'), life: 2000 });
  } catch (error) {
    event.target.value = student.groupId ?? '';
    toast.add({ severity: 'error', summary: t('reports.assignError'), detail: error?.response?.data?.detail, life: 4000 });
  } finally {
    assigningStudentId.value = null;
  }
}

const demandedCareers = computed(() =>
    GroupReport.careerDemand(selectedStudents.value).slice(0, 5)
        .map(item => ({ ...item, name: store.careerName(item.careerId) })));

const findings = computed(() => {
  const items = [];
  const [first, second] = comparison.value;
  if (!first) return items;
  const dims = GroupReport.topDimensions(first.shares, 2);
  items.push(t('reports.findingDominant', {
    value: GroupReport.shareWithDominant(first.students, dims), group: first.group.name,
    first: t(`dimensions.${dims[0]}.name`), second: t(`dimensions.${dims[1]}.name`)
  }));
  if (second) {
    const dimension = GroupReport.biggestAdvantage(first.shares, second.shares);
    items.push(t('reports.findingCompare', { other: second.group.name, group: first.group.name, dimension: t(`dimensions.${dimension}.name`) }));
  }
  if (demandedCareers.value[0]) {
    items.push(t('reports.findingAction', { career: demandedCareers.value[0].name }));
  }
  return items;
});

watch(selectedGroupIds, (value, oldValue) => {
  if (!value.length && oldValue?.length) selectedGroupIds.value = [oldValue[0]];
});

function exportReport() {
  window.print();
}

function organizeWorkshop() {
  router.push({ name: 'counseling-sessions', query: { new: 'group', groupId: selectedGroupIds.value[0] } });
}
</script>

<template>
  <div class="np-page report">
    <section class="report__toolbar">
      <label for="group-select" class="report__toolbar-label">{{ $t('reports.selectGroup') }}</label>
      <pv-multi-select input-id="group-select" v-model="selectedGroupIds" :options="groupOptions" option-label="label" option-value="value"
                       display="comma" class="report__select np-no-print" :show-toggle-all="false" :placeholder="$t('reports.selectGroup')" />
      <span class="report__print-groups">{{ comparison.map(item => item.group.name).join(' ; ') }}</span>
      <button type="button" class="np-btn report__export np-no-print" @click="exportReport">{{ $t('reports.export') }}</button>
    </section>

    <p v-if="!loading && !store.groups.length" class="np-empty np-no-print">{{ $t('reports.noGroups') }}</p>

    <div class="report__grid">
      <section class="np-panel report__chart">
        <h1 class="report__title">{{ $t('reports.comparisonTitle') }}</h1>
        <div v-if="loading" class="np-skeleton" style="height: 220px"></div>
        <group-comparison-chart v-else-if="hasEvaluatedStudents" :series="series" />
        <p v-else class="np-empty">{{ store.groups.length ? $t('reports.noStudentsInGroups') : $t('reports.noData') }}</p>
      </section>

      <section class="np-panel report__careers">
        <h2>{{ $t('reports.demandedCareers') }}</h2>
        <ul v-if="demandedCareers.length">
          <li v-for="career in demandedCareers" :key="career.careerId">
            <strong>{{ career.name }}</strong>
            <span>{{ $t('reports.preference', { value: career.percentage }) }}</span>
          </li>
        </ul>
        <p v-else-if="!loading" class="np-empty">{{ $t('reports.noData') }}</p>
      </section>
    </div>

    <section class="report__findings">
      <h2>{{ $t('reports.findingsTitle') }}</h2>
      <ul v-if="hasEvaluatedStudents">
        <li v-for="(finding, i) in findings" :key="i">{{ finding }}</li>
      </ul>
      <p v-else-if="!loading" class="np-empty">{{ $t('reports.noData') }}</p>
      <div class="report__findings-actions np-no-print">
        <button type="button" class="np-btn report__workshop" :disabled="!selectedGroupIds.length" @click="organizeWorkshop">{{ $t('reports.organizeWorkshop') }}</button>
      </div>
    </section>

    <section class="np-panel report__groups np-no-print">
      <h2>{{ $t('reports.manageGroups') }}</h2>
      <form class="report__group-form" @submit.prevent="createGroup">
        <input v-model="newGroup.name" class="report__input" maxlength="50" required :placeholder="$t('reports.groupName')" :aria-label="$t('reports.groupName')" />
        <input v-model="newGroup.description" class="report__input" maxlength="200" :placeholder="$t('reports.groupDescription')" :aria-label="$t('reports.groupDescription')" />
        <button type="submit" class="np-btn" :disabled="creatingGroup || !newGroup.name.trim()">{{ $t('reports.createGroup') }}</button>
      </form>

      <table v-if="store.students.length" class="report__students">
        <thead>
          <tr><th>{{ $t('reports.student') }}</th><th>{{ $t('reports.group') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="student in store.students" :key="student.studentId">
            <td>{{ student.fullName }}</td>
            <td>
              <select class="report__input" :value="student.groupId ?? ''" :disabled="!store.groups.length || assigningStudentId === student.studentId"
                      :aria-label="$t('reports.group') + ' ' + student.fullName" @change="assignGroup(student, $event)">
                <option value="">{{ $t('reports.noGroup') }}</option>
                <option v-for="group in store.groups" :key="group.id" :value="group.id">{{ group.name }}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else-if="!loading" class="np-empty">{{ $t('reports.noLinkedStudents') }}</p>
    </section>
  </div>
</template>

<style scoped>
.report {
  gap: 14px;
}

.report__toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid var(--np-border);
  background: var(--np-surface);
}

.report__toolbar-label {
  font-family: var(--np-font-heading);
  font-size: 15px;
  font-weight: 600;
  color: var(--np-ink);
}

.report__select {
  min-width: 180px;
  font-size: 12px;
}

.report__select :deep(.p-multiselect-label) {
  padding: 4px 8px;
  font-size: 12px;
}

.report__print-groups {
  display: none;
}

.report__export {
  margin-left: auto;
  border-radius: 0;
  background: var(--np-primary-dark);
  font-family: var(--np-font-body);
  font-weight: 500;
}

.report__export:hover {
  background: var(--np-primary-dark-hover);
}

.report__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 12px;
}

.report__chart {
  padding: 20px 18px 22px;
}

.report__title {
  margin: 0 0 22px;
  color: var(--np-primary);
  font-size: 19px;
  font-weight: 600;
}

.report__careers {
  padding: 12px 10px;
}

.report__careers h2 {
  margin: 0 0 12px;
  font-family: var(--np-font-heading);
  font-size: 15px;
  font-weight: 600;
  color: var(--np-ink);
}

.report__careers ul {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.report__careers li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 8px;
  border: 1px solid var(--np-border-strong);
  background: var(--np-surface-alt);
  font-size: 11.5px;
}

.report__careers strong {
  min-width: 100px;
  font-size: 11.5px;
}

.report__careers span {
  color: var(--np-muted);
}

.report__findings {
  padding: 10px 16px 14px;
  border: 1px solid var(--np-primary);
  background: var(--np-surface);
}

.report__findings h2 {
  margin: 0 0 6px;
  color: var(--np-primary);
  font-size: 19px;
  font-weight: 600;
}

.report__findings ul {
  margin: 0;
  padding-left: 32px;
  font-size: 12px;
  line-height: 1.5;
}

.report__findings-actions {
  display: flex;
  justify-content: flex-end;
}

.report__workshop {
  border-radius: 0;
  font-family: var(--np-font-body);
  font-weight: 500;
}

.report__groups {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
}

.report__groups h2 {
  margin: 0;
  font-family: var(--np-font-heading);
  font-size: 15px;
  font-weight: 600;
  color: var(--np-ink);
}

.report__group-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.report__input {
  padding: 5px 8px;
  border: 1px solid var(--np-border-strong);
  background: var(--np-surface);
  font-size: 12px;
}

.report__students {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.report__students th,
.report__students td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--np-border);
  text-align: left;
}

@media (max-width: 1000px) {
  .report__grid {
    grid-template-columns: 1fr;
  }
}

@media print {
  .report__print-groups {
    display: inline;
    font-weight: 600;
  }

  .report__grid {
    grid-template-columns: 1.7fr 1fr;
  }
}
</style>
