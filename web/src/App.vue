<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { can, hauth, organization, selectOrganization, session } from './session';

const route = useRoute();
const isCallback = computed(() => route.path === '/callback');

const links = [
  {to: '/emails', label: 'Emails'},
  {to: '/templates', label: 'Templates'},
  {to: '/senders', label: 'Senders'},
  {to: '/domains', label: 'Domains'},
  {to: '/smtp', label: 'SMTP accounts'},
  {to: '/webhooks', label: 'Webhooks'},
  {to: '/api-keys', label: 'API keys', manage: true},
];
</script>

<template>
  <RouterView v-if="isCallback" />
  <div v-else-if="session.claims" class="layout">
    <aside>
      <h1>EZMailer</h1>
      <label class="org">
        <span>Organization</span>
        <select :value="session.organizationId ?? ''" @change="selectOrganization(($event.target as HTMLSelectElement).value || null)">
          <option value="" disabled>Choose…</option>
          <option v-for="org in session.claims.organizations" :key="org.id" :value="org.id">{{ org.name }}</option>
        </select>
      </label>
      <nav v-if="organization">
        <template v-for="link in links" :key="link.to">
          <RouterLink v-if="!link.manage || can('MANAGE')" :to="link.to">{{ link.label }}</RouterLink>
        </template>
      </nav>
      <div class="me">
        <img v-if="session.claims.picture" :src="session.claims.picture" alt="" referrerpolicy="no-referrer">
        <div>
          <div>{{ session.claims.name || session.claims.email }}</div>
          <small>{{ session.claims.privileges.join(', ') || 'no EZMailer privileges' }}</small>
        </div>
      </div>
      <button class="link" @click="hauth.logout()">Sign out</button>
    </aside>
    <main>
      <div v-if="session.claims.organizations.length === 0" class="panel">
        <h2>No organizations</h2>
        <p>Your HAuth account is not a member of any organization. Create one or ask to be added in the HAuth dashboard, then sign in again.</p>
      </div>
      <div v-else-if="!organization" class="panel">
        <h2>Choose an organization</h2>
        <p>EZMailer keeps SMTP accounts, senders, templates and emails per HAuth organization.</p>
        <button v-for="org in session.claims.organizations" :key="org.id" @click="selectOrganization(org.id)">{{ org.name }}</button>
      </div>
      <div v-else-if="!can('VIEW')" class="panel">
        <h2>No access</h2>
        <p>You need the EZMailer <code>VIEW</code> privilege. Ask an administrator to grant it in the HAuth dashboard, then sign in again.</p>
      </div>
      <RouterView v-else :key="session.organizationId ?? ''" />
    </main>
  </div>
  <div v-else class="loading">Signing in…</div>
</template>
