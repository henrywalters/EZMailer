<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { Email, EmailStatus, formatDate, senderAddress } from '../types';
import { useLoader } from '../useLoader';

const PAGE = 50;
const status = ref<EmailStatus | ''>('');
const offset = ref(0);

const {data: emails, error, loading, reload} = useLoader(() => {
  const params = new URLSearchParams({limit: String(PAGE), offset: String(offset.value)});
  if (status.value) {
    params.set('status', status.value);
  }
  return api.get<Email[]>(`emails?${params}`);
}, []);

watch(status, () => {
  offset.value = 0;
  reload();
});
watch(offset, reload);
</script>

<template>
  <header>
    <h2>Emails</h2>
    <div class="actions">
      <select v-model="status">
        <option value="">All</option>
        <option value="pending">Pending</option>
        <option value="sent">Sent</option>
        <option value="rejected">Rejected</option>
      </select>
      <button class="secondary" :disabled="loading" @click="reload">Refresh</button>
      <RouterLink v-if="can('SEND')" class="button" to="/emails/new">Send email</RouterLink>
    </div>
  </header>
  <p v-if="error" class="error">{{ error }}</p>

  <table v-if="emails.length">
    <thead><tr><th>Created</th><th>Subject</th><th>From</th><th>To</th><th>Status</th><th>Opened</th></tr></thead>
    <tbody>
      <tr v-for="email in emails" :key="email.id" class="clickable" @click="$router.push(`/emails/${email.id}`)">
        <td>{{ formatDate(email.createdAt) }}</td>
        <td>{{ email.subject }}</td>
        <td>{{ senderAddress(email.sender) }}</td>
        <td class="truncate">{{ email.to }}</td>
        <td><span :class="['tag', email.status]">{{ email.status }}</span></td>
        <td>{{ email.firstOpenedAt ? formatDate(email.lastOpenedAt) : '—' }}</td>
      </tr>
    </tbody>
  </table>
  <p v-else-if="!loading" class="empty">No emails{{ status ? ` with status ${status}` : '' }}.</p>

  <div class="pager">
    <button class="secondary" :disabled="offset === 0" @click="offset = Math.max(0, offset - PAGE)">Newer</button>
    <button class="secondary" :disabled="emails.length < PAGE" @click="offset += PAGE">Older</button>
  </div>
</template>
