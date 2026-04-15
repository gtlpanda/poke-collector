import { ref, readonly } from "vue";
import type { SafeUser } from "@/lib/auth-api";
import * as authApi from "@/lib/auth-api";

const user = ref<SafeUser | null>(null);
const loading = ref(true);
const initialized = ref(false);

export function useAuth() {
  async function init() {
    if (initialized.value) return;
    loading.value = true;
    try {
      user.value = await authApi.fetchMe();
    } catch {
      user.value = null;
    } finally {
      loading.value = false;
      initialized.value = true;
    }
  }

  async function login(email: string, password: string) {
    user.value = await authApi.login(email, password);
  }

  async function register(email: string, username: string, password: string) {
    user.value = await authApi.register(email, username, password);
  }

  async function logout() {
    await authApi.logout();
    user.value = null;
  }

  return {
    user: readonly(user),
    loading: readonly(loading),
    init,
    login,
    register,
    logout,
  };
}
