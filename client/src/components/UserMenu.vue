<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/composables/useAuth";

const router = useRouter();
const { user, logout } = useAuth();
const copied = ref(false);

defineEmits<{
  "show-auth": [mode: "login" | "register"];
}>();

async function handleLogout() {
  try {
    await logout();
  } catch {
    // ignore
  }
}

async function copyShareLink() {
  if (!user.value) return;
  const url = `${window.location.origin}/u/${user.value.username}`;
  await navigator.clipboard.writeText(url);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>

<template>
  <div class="flex items-center gap-1.5">
    <template v-if="user">
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="ghost" size="sm">
            {{ user.username }}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem @click="router.push(`/u/${user!.username}`)">
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem @click="router.push('/matches')">
            Matches
          </DropdownMenuItem>
          <DropdownMenuItem @click="router.push('/alerts')">
            Alerts
          </DropdownMenuItem>
          <DropdownMenuItem @click="router.push('/settings')">
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem @click="copyShareLink">
            {{ copied ? "Copied!" : "Share profile" }}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem @click="handleLogout">
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </template>
    <template v-else>
      <Button variant="ghost" size="sm" class="h-11" @click="$emit('show-auth', 'login')">
        Sign in
      </Button>
      <Button variant="outline" size="sm" class="h-11" @click="$emit('show-auth', 'register')">
        Sign up
      </Button>
    </template>
  </div>
</template>
