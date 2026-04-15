<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/composables/useAuth";

const props = defineProps<{
  initialMode?: "login" | "register";
}>();

const emit = defineEmits<{
  success: [];
}>();

const { login, register } = useAuth();

const mode = ref<"login" | "register">(props.initialMode ?? "login");
const email = ref("");
const username = ref("");
const password = ref("");
const error = ref<string | null>(null);
const submitting = ref(false);

async function handleSubmit() {
  if (submitting.value) return;
  error.value = null;
  submitting.value = true;
  try {
    if (mode.value === "register") {
      await register(email.value, username.value, password.value);
    } else {
      await login(email.value, password.value);
    }
    emit("success");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    submitting.value = false;
  }
}

function toggleMode() {
  mode.value = mode.value === "login" ? "register" : "login";
  error.value = null;
}
</script>

<template>
  <Card class="w-full max-w-sm mx-auto border-border/50">
    <CardHeader>
      <CardTitle class="text-xl">
        {{ mode === "login" ? "Sign in" : "Create account" }}
      </CardTitle>
    </CardHeader>
    <form @submit.prevent="handleSubmit">
      <CardContent class="space-y-4">
        <div class="space-y-2">
          <Label for="email">Email</Label>
          <Input
            id="email"
            v-model="email"
            type="email"
            placeholder="you@example.com"
            required
            autocomplete="email"
          />
        </div>

        <div v-if="mode === 'register'" class="space-y-2">
          <Label for="username">Username</Label>
          <Input
            id="username"
            v-model="username"
            type="text"
            placeholder="Choose a username"
            required
            autocomplete="username"
          />
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <Label for="password">Password</Label>
            <RouterLink
              v-if="mode === 'login'"
              to="/forgot-password"
              class="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Forgot password?
            </RouterLink>
          </div>
          <Input
            id="password"
            v-model="password"
            type="password"
            placeholder="••••••••"
            required
            autocomplete="current-password"
          />
          <p v-if="mode === 'register'" class="text-xs text-muted-foreground">
            8+ characters, uppercase, lowercase, and a number
          </p>
        </div>

        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      </CardContent>

      <CardFooter class="flex flex-col gap-3">
        <Button type="submit" class="w-full" :disabled="submitting">
          {{ submitting ? "..." : mode === "login" ? "Sign in" : "Create account" }}
        </Button>
        <button
          type="button"
          class="text-sm text-muted-foreground hover:text-foreground transition-colors"
          @click="toggleMode"
        >
          {{
            mode === "login"
              ? "Don't have an account? Sign up"
              : "Already have an account? Sign in"
          }}
        </button>
      </CardFooter>
    </form>
  </Card>
</template>
