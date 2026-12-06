<script setup lang="ts">
import { computed } from 'vue';
import { api } from '../api';
import { Email, formatDate, senderAddress } from '../types';
import { useLoader } from '../useLoader';

const props = defineProps<{id: string}>();
const {data: email, error} = useLoader(() => api.get<Email>(`emails/${props.id}`), null as Email | null);

const bodyWithoutTracking = computed(() =>
  email.value?.body.replace(new RegExp(`<img[^>]*/tracking/${props.id}"[^>]*>`, 'g'), '') ?? '');
</script>

<template>
  <header>
    <h2>{{ email?.subject ?? 'Email' }}</h2>
    <RouterLink to="/emails" class="button secondary">Back</RouterLink>
  </header>
  <p v-if="error" class="error">{{ error }}</p>
  <template v-if="email">
    <dl class="details">
      <dt>Status</dt><dd><span :class="['tag', email.status]">{{ email.status }}</span> after {{ email.attempts }} attempt(s)</dd>
      <template v-if="email.lastError"><dt>Last error</dt><dd class="error">{{ email.lastError }}</dd></template>
      <dt>From</dt><dd>{{ email.sender?.name }} &lt;{{ senderAddress(email.sender) }}&gt;</dd>
      <dt>To</dt><dd>{{ email.to }}</dd>
      <template v-if="email.cc"><dt>Cc</dt><dd>{{ email.cc }}</dd></template>
      <template v-if="email.bcc"><dt>Bcc</dt><dd>{{ email.bcc }}</dd></template>
      <dt>Priority</dt><dd>{{ email.priority }}</dd>
      <dt>Created</dt><dd>{{ formatDate(email.createdAt) }}</dd>
      <dt>Sent</dt><dd>{{ formatDate(email.sentAt) }}</dd>
      <dt>First opened</dt><dd>{{ formatDate(email.firstOpenedAt ?? null) }}</dd>
      <dt>Last opened</dt><dd>{{ formatDate(email.lastOpenedAt ?? null) }}</dd>
      <dt>ID</dt><dd><code>{{ email.id }}</code></dd>
    </dl>
    <iframe class="email-body" sandbox="" :srcdoc="bodyWithoutTracking" title="Email body"></iframe>
  </template>
</template>
