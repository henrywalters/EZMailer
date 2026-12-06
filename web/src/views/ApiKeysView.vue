<script setup lang="ts">
import { ref } from 'vue';
import { api } from '../api';
import { ApiKey, formatDate } from '../types';
import { attempt, useLoader } from '../useLoader';

const {data: keys, error, reload} = useLoader(() => api.get<ApiKey[]>('api-keys'), []);
const name = ref('');
const created = ref<{name: string, token: string} | null>(null);
const copied = ref(false);

async function create() {
  await attempt(error, async () => {
    const result = await api.post<{apiKey: ApiKey, token: string}>('api-keys', {name: name.value.trim()});
    created.value = {name: result.apiKey.name, token: result.token};
    copied.value = false;
    name.value = '';
    await reload();
  });
}

async function copy() {
  await navigator.clipboard.writeText(created.value!.token);
  copied.value = true;
}

async function revoke(key: ApiKey) {
  if (confirm(`Revoke ${key.name}? Anything using it stops working immediately.`)) {
    await attempt(error, () => api.delete(`api-keys/${key.id}`));
    await reload();
  }
}
</script>

<template>
  <header><h2>API keys</h2></header>
  <p class="hint">
    Services such as haccounting use an API key to send email for this organization.
    Send it as the <code>Authorization</code> header, which is what ezmailer-client does.
    A key can read everything and send email, but cannot change settings.
  </p>
  <p v-if="error" class="error">{{ error }}</p>

  <div v-if="created" class="panel secret">
    <h3>{{ created.name }} created</h3>
    <p>Copy this key now. EZMailer only stores a hash of it, so it cannot be shown again.</p>
    <code class="token">{{ created.token }}</code>
    <div class="actions">
      <button @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
      <button class="secondary" @click="created = null">Done</button>
    </div>
  </div>

  <form class="inline" @submit.prevent="create">
    <input v-model="name" required placeholder="haccounting production">
    <button type="submit">Create key</button>
  </form>

  <table v-if="keys.length">
    <thead><tr><th>Name</th><th>Created</th><th>Created by</th><th>Last used</th><th></th></tr></thead>
    <tbody>
      <tr v-for="key in keys" :key="key.id">
        <td>{{ key.name }}</td>
        <td>{{ formatDate(key.createdAt) }}</td>
        <td>{{ key.createdBy }}</td>
        <td>{{ formatDate(key.lastUsedAt) }}</td>
        <td class="actions"><button class="danger" @click="revoke(key)">Revoke</button></td>
      </tr>
    </tbody>
  </table>
  <p v-else class="empty">No API keys yet.</p>
</template>
