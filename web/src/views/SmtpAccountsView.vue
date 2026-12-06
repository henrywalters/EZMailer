<script setup lang="ts">
import { reactive, ref } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { SmtpAccount, SmtpSecurity } from '../types';
import { attempt, useLoader } from '../useLoader';

const {data: accounts, error, reload} = useLoader(() => api.get<SmtpAccount[]>('smtp-accounts'), []);

const defaultPorts: Record<SmtpSecurity, number> = {tls: 465, starttls: 587, none: 25};
const blank = () => ({id: '', name: '', host: '', port: 465, security: 'tls' as SmtpSecurity, username: '', password: '', hasPassword: false, clearPassword: false});
const form = reactive(blank());
const editing = ref(false);
const verifying = ref<Record<string, string>>({});

function edit(account?: SmtpAccount) {
  Object.assign(form, blank(), account ? {...account, username: account.username ?? '', password: ''} : {});
  editing.value = true;
}

function changeSecurity(security: SmtpSecurity) {
  if (Object.values(defaultPorts).includes(form.port)) {
    form.port = defaultPorts[security];
  }
  form.security = security;
}

async function save() {
  const body: Record<string, unknown> = {name: form.name, host: form.host, port: Number(form.port), security: form.security, username: form.username};
  if (form.password) {
    body.password = form.password;
  } else if (form.clearPassword || !form.id) {
    body.password = '';
  }
  const ok = await attempt(error, () => form.id ? api.put(`smtp-accounts/${form.id}`, body) : api.post('smtp-accounts', body));
  if (ok) {
    editing.value = false;
    await reload();
  }
}

async function verify(account: SmtpAccount) {
  verifying.value[account.id] = 'Checking…';
  try {
    const result = await api.post<{ok: boolean, error?: string}>(`smtp-accounts/${account.id}/verify`);
    verifying.value[account.id] = result.ok ? '✓ Connected and authenticated' : `✗ ${result.error}`;
  } catch (e) {
    verifying.value[account.id] = `✗ ${(e as Error).message}`;
  }
}

async function remove(account: SmtpAccount) {
  if (confirm(`Delete ${account.name}? Senders using it will stop sending until you pick another account.`)) {
    await attempt(error, () => api.delete(`smtp-accounts/${account.id}`));
    await reload();
  }
}
</script>

<template>
  <header>
    <h2>SMTP accounts</h2>
    <button v-if="can('MANAGE')" @click="edit()">Add account</button>
  </header>
  <p class="hint">Each sender sends through one of these accounts. Passwords are encrypted at rest and never sent back to the browser.</p>
  <p v-if="error" class="error">{{ error }}</p>

  <form v-if="editing" class="panel" @submit.prevent="save">
    <h3>{{ form.id ? 'Edit account' : 'New account' }}</h3>
    <label>Name <input v-model="form.name" required placeholder="Fastmail"></label>
    <div class="row">
      <label class="grow">Host <input v-model="form.host" required placeholder="smtp.example.com"></label>
      <label>Security
        <select :value="form.security" @change="changeSecurity(($event.target as HTMLSelectElement).value as SmtpSecurity)">
          <option value="tls">TLS</option>
          <option value="starttls">STARTTLS</option>
          <option value="none">None</option>
        </select>
      </label>
      <label>Port <input v-model.number="form.port" type="number" min="1" max="65535" required></label>
    </div>
    <div class="row">
      <label class="grow">Username <input v-model="form.username" autocomplete="off"></label>
      <label class="grow">Password
        <input v-model="form.password" type="password" autocomplete="new-password" :placeholder="form.hasPassword ? 'Unchanged' : ''" :disabled="form.clearPassword">
      </label>
    </div>
    <label v-if="form.hasPassword" class="check"><input v-model="form.clearPassword" type="checkbox"> Remove stored password</label>
    <div class="actions">
      <button type="submit">Save</button>
      <button type="button" class="secondary" @click="editing = false">Cancel</button>
    </div>
  </form>

  <table v-if="accounts.length">
    <thead><tr><th>Name</th><th>Server</th><th>Username</th><th></th></tr></thead>
    <tbody>
      <tr v-for="account in accounts" :key="account.id">
        <td>{{ account.name }}</td>
        <td>{{ account.host }}:{{ account.port }} <span class="tag">{{ account.security }}</span></td>
        <td>{{ account.username || '—' }} <span v-if="account.hasPassword" class="tag">password set</span></td>
        <td class="actions">
          <template v-if="can('MANAGE')">
            <span class="hint">{{ verifying[account.id] }}</span>
            <button class="secondary" @click="verify(account)">Test</button>
            <button class="secondary" @click="edit(account)">Edit</button>
            <button class="danger" @click="remove(account)">Delete</button>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else-if="!editing" class="empty">No SMTP accounts yet.</p>
</template>
