<script setup lang="ts">
import { computed } from 'vue';
import { api } from '../api';
import { can } from '../session';
import { Template } from '../types';
import { useLoader } from '../useLoader';

const {data: templates, error} = useLoader(() => api.get<Template[]>('templates'), []);

const groups = computed(() => {
  const byName = new Map<string, Template[]>();
  for (const template of templates.value) {
    byName.set(template.name, [...(byName.get(template.name) ?? []), template]);
  }
  return [...byName.entries()].map(([name, versions]) => ({name, versions}));
});
</script>

<template>
  <header>
    <h2>Templates</h2>
    <RouterLink v-if="can('MANAGE')" class="button" to="/templates/new">New template</RouterLink>
  </header>
  <p class="hint">Templates are <a href="https://handlebarsjs.com/guide/" target="_blank" rel="noopener">Handlebars</a> HTML. Each version has its own ID; duplicate a template to start a new version without changing what existing callers send.</p>
  <p v-if="error" class="error">{{ error }}</p>

  <table v-if="groups.length">
    <thead><tr><th>Name</th><th>Versions</th></tr></thead>
    <tbody>
      <tr v-for="group in groups" :key="group.name">
        <td>{{ group.name }}</td>
        <td class="versions">
          <RouterLink v-for="t in group.versions" :key="t.id" :to="`/templates/${t.id}`" class="tag">v{{ t.version }}</RouterLink>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else class="empty">No templates yet.</p>
</template>
