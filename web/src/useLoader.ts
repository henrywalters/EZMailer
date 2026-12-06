import { ref, Ref, watch } from 'vue';
import { session } from './session';

export function useLoader<T>(load: () => Promise<T>, initial: T) {
  const data = ref(initial) as Ref<T>;
  const error = ref('');
  const loading = ref(false);

  async function reload() {
    if (!session.organizationId) {
      return;
    }
    loading.value = true;
    error.value = '';
    try {
      data.value = await load();
    } catch (e) {
      error.value = (e as Error).message;
    } finally {
      loading.value = false;
    }
  }

  watch(() => session.organizationId, reload, {immediate: true});

  return {data, error, loading, reload};
}

export async function attempt(error: Ref<string>, action: () => Promise<unknown>) {
  error.value = '';
  try {
    await action();
    return true;
  } catch (e) {
    error.value = (e as Error).message;
    return false;
  }
}
