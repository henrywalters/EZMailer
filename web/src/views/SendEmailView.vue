<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api';
import { Email, Sender, senderAddress, Template } from '../types';
import { attempt, useLoader } from '../useLoader';

const router = useRouter();
const {data, error} = useLoader(async () => {
  const [senders, templates] = await Promise.all([api.get<Sender[]>('senders'), api.get<Template[]>('templates')]);
  return {senders, templates};
}, {senders: [] as Sender[], templates: [] as Template[]});

const form = reactive({senderId: '', templateId: '', subject: '', to: '', cc: '', bcc: '', priority: 'normal', context: '{}'});
const sending = ref(false);
const selectedSender = computed(() => data.value.senders.find((s) => s.id === form.senderId));

async function send() {
  let context: unknown;
  try {
    context = JSON.parse(form.context || '{}');
  } catch {
    error.value = 'Context is not valid JSON';
    return;
  }
  sending.value = true;
  await attempt(error, async () => {
    const email = await api.post<Email>('emails', {
      senderId: form.senderId,
      templateId: form.templateId,
      subject: form.subject,
      to: form.to,
      cc: form.cc || undefined,
      bcc: form.bcc || undefined,
      priority: form.priority,
      context,
    });
    await router.push(`/emails/${email.id}`);
  });
  sending.value = false;
}
</script>

<template>
  <header>
    <h2>Send email</h2>
    <RouterLink to="/emails" class="button secondary">Back</RouterLink>
  </header>
  <p v-if="error" class="error">{{ error }}</p>

  <form class="panel" @submit.prevent="send">
    <div class="row">
      <label class="grow">From
        <select v-model="form.senderId" required>
          <option value="" disabled>Choose a sender</option>
          <option v-for="sender in data.senders" :key="sender.id" :value="sender.id">{{ sender.name }} &lt;{{ senderAddress(sender) }}&gt;</option>
        </select>
      </label>
      <label class="grow">Template
        <select v-model="form.templateId" required>
          <option value="" disabled>Choose a template</option>
          <option v-for="t in data.templates" :key="t.id" :value="t.id">{{ t.name }} v{{ t.version }}</option>
        </select>
      </label>
      <label>Priority
        <select v-model="form.priority">
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
      </label>
    </div>
    <p v-if="selectedSender && !selectedSender.smtpAccount" class="error">This sender has no SMTP account, so the email will fail. Choose one on the Senders page.</p>
    <label>Subject <input v-model="form.subject" required></label>
    <label>To <input v-model="form.to" required placeholder="a@example.com, b@example.com"></label>
    <div class="row">
      <label class="grow">Cc <input v-model="form.cc"></label>
      <label class="grow">Bcc <input v-model="form.bcc"></label>
    </div>
    <label>Template context (JSON) <textarea v-model="form.context" class="short" spellcheck="false"></textarea></label>
    <div class="actions">
      <button type="submit" :disabled="sending">Queue email</button>
    </div>
  </form>
</template>
