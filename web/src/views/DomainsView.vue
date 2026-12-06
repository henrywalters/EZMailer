<script setup lang="ts">
import { ref } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { Domain } from '../types';
import { attempt, useLoader } from '../useLoader';

const {data: domains, error, reload} = useLoader(() => api.get<Domain[]>('domains'), []);
const newDomain = ref('');
const editingId = ref('');
const editingValue = ref('');

async function create() {
  if (await attempt(error, () => api.post('domains', {domain: newDomain.value.trim()}))) {
    newDomain.value = '';
    await reload();
  }
}

async function save(domain: Domain) {
  if (await attempt(error, () => api.put(`domains/${domain.id}`, {domain: editingValue.value.trim()}))) {
    editingId.value = '';
    await reload();
  }
}

async function remove(domain: Domain) {
  if (confirm(`Delete ${domain.domain}? Its senders and webhooks are deleted too.`)) {
    await attempt(error, () => api.delete(`domains/${domain.id}`));
    await reload();
  }
}
</script>

<template>
  <header><h2>Domains</h2></header>
  <p class="hint">The domains your senders send from. Make sure each one has SPF and DKIM records for the SMTP server that sends its mail.</p>
  <p v-if="error" class="error">{{ error }}</p>

  <form v-if="can('MANAGE')" class="inline" @submit.prevent="create">
    <input v-model="newDomain" required placeholder="example.com">
    <button type="submit">Add domain</button>
  </form>

  <table v-if="domains.length">
    <tbody>
      <tr v-for="domain in domains" :key="domain.id">
        <td v-if="editingId === domain.id">
          <form class="inline" @submit.prevent="save(domain)">
            <input v-model="editingValue" required>
            <button type="submit">Save</button>
            <button type="button" class="secondary" @click="editingId = ''">Cancel</button>
          </form>
        </td>
        <td v-else>{{ domain.domain }}</td>
        <td class="actions">
          <template v-if="can('MANAGE') && editingId !== domain.id">
            <button class="secondary" @click="editingId = domain.id; editingValue = domain.domain">Rename</button>
            <button class="danger" @click="remove(domain)">Delete</button>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else class="empty">No domains yet.</p>
</template>
