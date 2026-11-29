<script setup>
/**
 * Shown instead of messages / sessions when there is no ACTIVE student-psychologist link
 * (rule of the linking proposal). The backend enforces the same rule for sessions.
 */
defineProps({
  /** 'student' shows the link to "Buscar psicólogo"; 'psychologist' the link to "Solicitudes recibidas". */
  role: { type: String, default: 'student' },
  /** 'pending' when the student is waiting for an answer. */
  state: { type: String, default: 'none' }
});
</script>

<template>
  <section class="np-panel link-required" role="status">
    <i class="pi pi-lock link-required__icon" aria-hidden="true"></i>
    <h2>{{ $t('linking.required.title') }}</h2>
    <p v-if="role === 'psychologist'">{{ $t('linking.required.psychologist') }}</p>
    <p v-else-if="state === 'pending'">{{ $t('linking.required.pending') }}</p>
    <p v-else>{{ $t('linking.required.student') }}</p>
    <router-link v-if="role === 'psychologist'" :to="{ name: 'received-requests' }" class="np-btn">
      {{ $t('linking.required.goToRequests') }}
    </router-link>
    <router-link v-else :to="{ name: 'find-psychologist' }" class="np-btn">
      {{ $t(state === 'pending' ? 'linking.required.viewRequest' : 'linking.required.findPsychologist') }}
    </router-link>
  </section>
</template>

<style scoped>
.link-required {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 560px;
  margin: 40px auto;
  text-align: center;
}

.link-required h2 {
  margin: 0;
  color: var(--np-primary);
  font-size: 20px;
}

.link-required p {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.5;
}

.link-required__icon {
  font-size: 30px;
  color: var(--np-primary-muted);
}
</style>
