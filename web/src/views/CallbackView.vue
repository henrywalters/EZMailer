<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { hauth, loadSession } from '../session';

const router = useRouter();
const error = ref('');

onMounted(async () => {
  try {
    const returnTo = await hauth.handleCallback();
    await loadSession();
    await router.replace(returnTo);
  } catch (e) {
    error.value = (e as Error).message;
  }
});
</script>

<template>
  <div class="loading">
    <template v-if="error">
      <p class="error">Sign-in failed: {{ error }}</p>
      <button @click="hauth.login('/')">Try again</button>
    </template>
    <template v-else>Signing in…</template>
  </div>
</template>
