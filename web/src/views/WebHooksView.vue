<script setup lang="ts">
import { reactive, ref } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { Domain, Sender, senderAddress, WebHook, WebHookType } from '../types';
import { attempt, useLoader } from '../useLoader';

const {data, error, reload} = useLoader(async () => {
  const [webhooks, domains, senders] = await Promise.all([
    api.get<WebHook[]>('webhooks'),
    api.get<Domain[]>('domains'),
    api.get<Sender[]>('senders'),
  ]);
  return {webhooks, domains, senders};
}, {webhooks: [] as WebHook[], domains: [] as Domain[], senders: [] as Sender[]});

const labels: Record<WebHookType, string> = {email_sent: 'Email sent', email_opened: 'Email opened'};
const blank = () => ({id: '', type: 'email_sent' as WebHookType, endpoint: '', domainId: '', senderId: ''});
const form = reactive(blank());
const editing = ref(false);

function edit(webhook?: WebHook) {
  Object.assign(form, blank(), webhook ? {
    id: webhook.id,
    type: webhook.type,
    endpoint: webhook.endpoint,
    domainId: webhook.domain?.id ?? '',
    senderId: webhook.sender?.id ?? '',
  } : {});
  editing.value = true;
}

async function save() {
  const body = {type: form.type, endpoint: form.endpoint.trim(), domainId: form.domainId || null, senderId: form.senderId || null};
  if (await attempt(error, () => form.id ? api.put(`webhooks/${form.id}`, body) : api.post('webhooks', body))) {
    editing.value = false;
    await reload();
  }
}

async function remove(webhook: WebHook) {
  if (confirm(`Delete the webhook to ${webhook.endpoint}?`)) {
    await attempt(error, () => api.delete(`webhooks/${webhook.id}`));
    await reload();
  }
}

function scope(webhook: WebHook) {
  if (webhook.sender) {
    return `sender ${webhook.sender.email}`;
  }
  return webhook.domain ? `domain ${webhook.domain.domain}` : 'all emails';
}
</script>

<template>
  <header>
    <h2>Webhooks</h2>
    <button v-if="can('MANAGE')" @click="edit()">Add webhook</button>
  </header>
  <p class="hint">EZMailer POSTs <code>{timestamp, type, email}</code> as JSON to each matching endpoint when an email is sent or opened.</p>
  <p v-if="error" class="error">{{ error }}</p>

  <form v-if="editing" class="panel" @submit.prevent="save">
    <h3>{{ form.id ? 'Edit webhook' : 'New webhook' }}</h3>
    <div class="row">
      <label>Event
        <select v-model="form.type">
          <option v-for="(label, type) in labels" :key="type" :value="type">{{ label }}</option>
        </select>
      </label>
      <label class="grow">Endpoint <input v-model="form.endpoint" type="url" required placeholder="https://example.com/hooks/email"></label>
    </div>
    <div class="row">
      <label class="grow">Only for domain
        <select v-model="form.domainId">
          <option value="">Any domain</option>
          <option v-for="domain in data.domains" :key="domain.id" :value="domain.id">{{ domain.domain }}</option>
        </select>
      </label>
      <label class="grow">Only for sender
        <select v-model="form.senderId">
          <option value="">Any sender</option>
          <option v-for="sender in data.senders" :key="sender.id" :value="sender.id">{{ senderAddress(sender) }}</option>
        </select>
      </label>
    </div>
    <div class="actions">
      <button type="submit">Save</button>
      <button type="button" class="secondary" @click="editing = false">Cancel</button>
    </div>
  </form>

  <table v-if="data.webhooks.length">
    <thead><tr><th>Event</th><th>Endpoint</th><th>Scope</th><th></th></tr></thead>
    <tbody>
      <tr v-for="webhook in data.webhooks" :key="webhook.id">
        <td>{{ labels[webhook.type] }}</td>
        <td class="truncate">{{ webhook.endpoint }}</td>
        <td>{{ scope(webhook) }}</td>
        <td class="actions">
          <template v-if="can('MANAGE')">
            <button class="secondary" @click="edit(webhook)">Edit</button>
            <button class="danger" @click="remove(webhook)">Delete</button>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else-if="!editing" class="empty">No webhooks yet.</p>
</template>
