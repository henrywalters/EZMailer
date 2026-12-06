<script setup lang="ts">
import { reactive, ref } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { Domain, Sender, senderAddress, SmtpAccount } from '../types';
import { attempt, useLoader } from '../useLoader';

const {data, error, reload} = useLoader(async () => {
  const [senders, domains, accounts] = await Promise.all([
    api.get<Sender[]>('senders'),
    api.get<Domain[]>('domains'),
    api.get<SmtpAccount[]>('smtp-accounts'),
  ]);
  return {senders, domains, accounts};
}, {senders: [] as Sender[], domains: [] as Domain[], accounts: [] as SmtpAccount[]});

const blank = () => ({id: '', name: '', email: '', domainId: '', smtpAccountId: ''});
const form = reactive(blank());
const editing = ref(false);

function edit(sender?: Sender) {
  Object.assign(form, blank(), sender ? {
    id: sender.id,
    name: sender.name,
    email: sender.email,
    domainId: sender.domain.id,
    smtpAccountId: sender.smtpAccount?.id ?? '',
  } : {
    domainId: data.value.domains[0]?.id ?? '',
    smtpAccountId: data.value.accounts[0]?.id ?? '',
  });
  editing.value = true;
}

async function save() {
  const body = {name: form.name, email: form.email.trim(), domainId: form.domainId, smtpAccountId: form.smtpAccountId || null};
  if (await attempt(error, () => form.id ? api.put(`senders/${form.id}`, body) : api.post('senders', body))) {
    editing.value = false;
    await reload();
  }
}

async function remove(sender: Sender) {
  if (confirm(`Delete ${senderAddress(sender)}?`)) {
    await attempt(error, () => api.delete(`senders/${sender.id}`));
    await reload();
  }
}

async function copy(text: string) {
  await navigator.clipboard.writeText(text);
}
</script>

<template>
  <header>
    <h2>Senders</h2>
    <button v-if="can('MANAGE')" :disabled="!data.domains.length" @click="edit()">Add sender</button>
  </header>
  <p v-if="can('MANAGE') && !data.domains.length" class="hint">Add a domain before creating senders.</p>
  <p v-if="error" class="error">{{ error }}</p>

  <form v-if="editing" class="panel" @submit.prevent="save">
    <h3>{{ form.id ? 'Edit sender' : 'New sender' }}</h3>
    <label>Display name <input v-model="form.name" placeholder="Henry Walters"></label>
    <div class="row">
      <label class="grow">Address <input v-model="form.email" required placeholder="noreply"></label>
      <label class="grow">Domain
        <select v-model="form.domainId" required>
          <option v-for="domain in data.domains" :key="domain.id" :value="domain.id">@{{ domain.domain }}</option>
        </select>
      </label>
    </div>
    <label>SMTP account
      <select v-model="form.smtpAccountId">
        <option value="">None (emails will fail until one is chosen)</option>
        <option v-for="account in data.accounts" :key="account.id" :value="account.id">{{ account.name }} ({{ account.host }})</option>
      </select>
    </label>
    <div class="actions">
      <button type="submit">Save</button>
      <button type="button" class="secondary" @click="editing = false">Cancel</button>
    </div>
  </form>

  <table v-if="data.senders.length">
    <thead><tr><th>Sender</th><th>SMTP account</th><th>ID</th><th></th></tr></thead>
    <tbody>
      <tr v-for="sender in data.senders" :key="sender.id">
        <td>{{ sender.name }} &lt;{{ senderAddress(sender) }}&gt;</td>
        <td>{{ sender.smtpAccount?.name ?? '' }}<span v-if="!sender.smtpAccount" class="tag warn">none</span></td>
        <td><code class="id" title="Copy" @click="copy(sender.id)">{{ sender.id }}</code></td>
        <td class="actions">
          <template v-if="can('MANAGE')">
            <button class="secondary" @click="edit(sender)">Edit</button>
            <button class="danger" @click="remove(sender)">Delete</button>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else-if="!editing" class="empty">No senders yet.</p>
</template>
