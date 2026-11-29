<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useIamStore } from '../../../iam/application/iam.store.js';
import { useMessagingStore } from '../../application/messaging.store.js';
import { useLinkingStore } from '../../../linking/application/linking.store.js';
import { isPlatformAuth } from '../../../shared/infrastructure/platform-config.js';
import { assetUrl } from '../../../shared/infrastructure/asset-url.js';
import ChatPanel from '../components/chat-panel.vue';
import LinkRequiredNotice from '../../../linking/presentation/components/link-required-notice.vue';

const route = useRoute();
const iamStore = useIamStore();
const store = useMessagingStore();
const linkingStore = useLinkingStore();
const loading = ref(true);
const search = ref('');
const lockState = ref('');

onMounted(async () => {
  if (isPlatformAuth && !await linkingStore.fetchMyLinks()) {
    lockState.value = 'error';
    loading.value = false;
    return;
  }
  if (isPlatformAuth && !linkingStore.linkedStudents.length) {
    lockState.value = 'locked';
    loading.value = false;
    return;
  }
  await store.fetchPsychologistConversations(iamStore.currentUser.id);
  const requestedId = typeof route.query.studentId === 'string' ? route.query.studentId : null;
  const requested = contacts.value.find(contact => contact.studentId === requestedId);
  const keep = contacts.value.find(contact => contact.conversationId && contact.conversationId === store.activeConversationId);
  const target = requested ?? keep ?? contacts.value.find(contact => contact.conversationId);
  if (target) await openContact(target);
  loading.value = false;
});

const contacts = computed(() => {
  if (!isPlatformAuth) {
    return store.conversations.map(conversation => ({
      key: conversation.id, studentId: conversation.studentId, name: conversation.studentName,
      avatarUrl: conversation.studentAvatarUrl, conversationId: conversation.id
    }));
  }
  return linkingStore.linkedStudents.map(student => {
    const conversation = store.conversations.find(c => c.studentId === student.studentId);
    return {
      key: student.studentId, studentId: student.studentId, name: student.fullName,
      avatarUrl: conversation?.studentAvatarUrl ?? assetUrl('/images/avatars/student.svg'),
      conversationId: conversation?.id ?? null
    };
  });
});

const normalize = text => (text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const visibleContacts = computed(() =>
    contacts.value.filter(contact => normalize(contact.name).includes(normalize(search.value))));

const activeConversationAllowed = computed(() =>
    Boolean(store.activeConversation) && contacts.value.some(contact => contact.conversationId === store.activeConversationId));

async function openContact(contact) {
  if (contact.conversationId) {
    await store.openConversation(contact.conversationId);
    return;
  }
  const conversation = await store.findOrCreateConversation({
    studentId: contact.studentId, studentName: contact.name,
    psychologistId: iamStore.currentUser.id, psychologistName: iamStore.currentUser.fullName
  });
  if (conversation) await store.openConversation(conversation.id);
}
</script>

<template>
  <link-required-notice v-if="lockState === 'locked'" role="psychologist" />
  <p v-else-if="lockState === 'error'" class="np-empty"><i class="pi pi-exclamation-circle"></i>{{ $t('linking.errors.load') }}</p>
  <div v-else class="messages">
    <aside class="messages__sidebar">
      <h1 class="np-page-title messages__title">{{ $t('messages.title') }}</h1>
      <div class="messages__list-panel">
        <label class="messages__search">
          <span class="sr-only">{{ $t('messages.searchPlaceholder') }}</span>
          <input v-model="search" type="search" :placeholder="$t('messages.searchPlaceholder')" />
        </label>
        <ul class="messages__list" :aria-label="$t('messages.conversations')">
          <li v-for="contact in visibleContacts" :key="contact.key">
            <button type="button" class="contact" :class="{ 'is-active': contact.conversationId && contact.conversationId === store.activeConversationId }"
                    :aria-current="contact.conversationId && contact.conversationId === store.activeConversationId ? 'true' : undefined"
                    @click="openContact(contact)">
              <img :src="contact.avatarUrl" alt="" />
              <span>{{ contact.name }}</span>
            </button>
          </li>
        </ul>
        <p v-if="!loading && !visibleContacts.length" class="np-empty">{{ $t('messages.noConversations') }}</p>
      </div>
    </aside>

    <chat-panel v-if="activeConversationAllowed" :conversation="store.activeConversation" :messages="store.messages"
                viewer-role="psychologist" :viewer-avatar="iamStore.currentUser.avatarUrl"
                @send="text => store.sendMessage(text, 'psychologist')">
      <template #header-actions>
        <router-link :to="{ name: 'student-monitoring', query: { studentId: store.activeConversation.studentId } }"
                     class="np-btn np-btn--sm messages__profile">
          {{ $t('messages.viewStudentProfile') }}
        </router-link>
      </template>
    </chat-panel>
    <p v-else-if="!loading" class="np-empty">{{ $t('messages.select') }}</p>
  </div>
</template>

<style scoped>
.messages {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) minmax(0, 1.75fr);
  margin: -26px -34px -40px;
  min-height: calc(100vh - var(--np-topbar-height));
}

.messages__sidebar {
  display: flex;
  flex-direction: column;
  padding: 20px 14px 18px;
  border-right: 2px solid #5c5c5c;
}

.messages__title {
  margin: 0 0 22px;
}

.messages__list-panel {
  flex: 1;
  padding: 10px 6px;
  border: 1px solid var(--np-border-strong);
  background: var(--np-surface);
}

.messages__search input {
  width: 100%;
  height: 30px;
  margin-bottom: 14px;
  padding: 0 12px;
  border: 1px solid #5c5c5c;
  font-size: 12px;
}

.messages__search input:focus {
  outline: 2px solid var(--np-primary-muted);
}

.messages__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.contact {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--np-border);
  background: var(--np-surface-alt);
  color: var(--np-primary);
  font-family: var(--np-font-heading);
  font-size: 15px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.contact img {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
}

.contact:hover,
.contact.is-active {
  border-color: var(--np-primary);
}

.contact.is-active {
  background: var(--np-primary-soft);
}

.messages__profile {
  border-radius: 0;
  font-family: var(--np-font-body);
  font-weight: 500;
  font-size: 11px;
}

@media (max-width: 900px) {
  .messages {
    grid-template-columns: 1fr;
    margin: -18px -16px -32px;
  }

  .messages__sidebar {
    border-right: 0;
    border-bottom: 2px solid #5c5c5c;
  }
}
</style>