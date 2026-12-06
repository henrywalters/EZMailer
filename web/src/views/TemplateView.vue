<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api';
import { can } from '../session';
import { Template } from '../types';
import { attempt } from '../useLoader';

const props = defineProps<{id?: string}>();
const router = useRouter();

const template = ref<Template | null>(null);
const name = ref('');
const body = ref('<h1>Hello {{name}}</h1>\n<p>Thanks for signing up.</p>');
const context = ref('{\n  "name": "Ada"\n}');
const preview = ref('');
const previewVersion = ref(0);
const previewError = ref('');
const error = ref('');
const saved = ref('');

async function load() {
  if (!props.id) {
    template.value = null;
    return;
  }
  if (await attempt(error, async () => {
    template.value = await api.get<Template>(`templates/${props.id}`);
  })) {
    name.value = template.value!.name;
    body.value = template.value!.body;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
let latestPreview = 0;
watch([body, context], () => {
  clearTimeout(timer);
  timer = setTimeout(renderPreview, 300);
});

async function renderPreview() {
  const request = ++latestPreview;
  let parsed: unknown;
  try {
    parsed = context.value.trim() ? JSON.parse(context.value) : {};
  } catch {
    previewError.value = 'Sample context is not valid JSON';
    return;
  }
  try {
    const html = (await api.post<{html: string}>('templates/preview', {body: body.value, context: parsed})).html;
    if (request === latestPreview) {
      preview.value = html;
      previewVersion.value++;
      previewError.value = '';
    }
  } catch (e) {
    if (request === latestPreview) {
      previewError.value = (e as Error).message;
    }
  }
}

async function save() {
  saved.value = '';
  if (template.value) {
    if (await attempt(error, () => api.put(`templates/${template.value!.id}`, {body: body.value}))) {
      saved.value = 'Saved';
    }
  } else if (await attempt(error, async () => {
    const created = await api.post<Template>('templates', {name: name.value.trim(), body: body.value});
    await router.replace(`/templates/${created.id}`);
  })) {
    saved.value = 'Created';
  }
}

async function duplicate() {
  await attempt(error, async () => {
    const copy = await api.post<Template>(`templates/${template.value!.id}/duplicate`);
    await router.push(`/templates/${copy.id}`);
  });
}

async function remove() {
  if (confirm(`Delete ${template.value!.name} v${template.value!.version}? Callers using this template ID will start failing.`)) {
    if (await attempt(error, () => api.delete(`templates/${template.value!.id}`))) {
      await router.push('/templates');
    }
  }
}

async function copyId() {
  await navigator.clipboard.writeText(template.value!.id);
}

watch(() => props.id, async () => {
  await load();
  await renderPreview();
});
onMounted(async () => {
  await load();
  await renderPreview();
});
</script>

<template>
  <header>
    <h2 v-if="template">{{ template.name }} <span class="tag">v{{ template.version }}</span></h2>
    <h2 v-else>New template</h2>
    <div class="actions">
      <RouterLink to="/templates" class="button secondary">Back</RouterLink>
      <template v-if="template && can('MANAGE')">
        <button class="secondary" @click="duplicate">Duplicate as new version</button>
        <button class="danger" @click="remove">Delete</button>
      </template>
    </div>
  </header>
  <p v-if="template" class="hint">Template ID <code class="id" title="Copy" @click="copyId">{{ template.id }}</code></p>
  <p v-if="error" class="error">{{ error }}</p>

  <form class="editor" @submit.prevent="save">
    <div class="column">
      <label v-if="!template">Name <input v-model="name" required placeholder="welcome"></label>
      <label class="grow">Body <textarea v-model="body" spellcheck="false" :readonly="!can('MANAGE')"></textarea></label>
      <label>Sample context (JSON) <textarea v-model="context" class="short" spellcheck="false"></textarea></label>
      <div v-if="can('MANAGE')" class="actions">
        <button type="submit">{{ template ? 'Save' : 'Create' }}</button>
        <span class="hint">{{ saved }}</span>
      </div>
    </div>
    <div class="column">
      <span>Preview</span>
      <p v-if="previewError" class="error">{{ previewError }}</p>
      <iframe :key="previewVersion" sandbox="" :srcdoc="preview" title="Template preview"></iframe>
    </div>
  </form>
</template>
