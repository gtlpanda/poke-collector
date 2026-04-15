<script setup lang="ts">
import { ref, computed } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { resetPassword } from "@/lib/auth-api";
import { validatePassword } from "@/lib/password";

const route = useRoute();
const token = computed(() => (route.query.token as string) ?? "");

const password = ref("");
const confirmPassword = ref("");
const submitting = ref(false);
const success = ref(false);
const error = ref<string | null>(null);

async function handleSubmit() {
  if (submitting.value) return;
  error.value = null;

  const pwError = validatePassword(password.value);
  if (pwError) {
    error.value = pwError;
    return;
  }

  if (password.value !== confirmPassword.value) {
    error.value = "Passwords do not match";
    return;
  }

  submitting.value = true;
  try {
    await resetPassword(token.value, password.value);
    success.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-4">
    <Card class="w-full max-w-sm border-border/50">
      <template v-if="!token">
        <CardHeader>
          <CardTitle class="text-xl">Invalid link</CardTitle>
        </CardHeader>
        <CardContent>
          <p class="text-sm text-muted-foreground">
            This password reset link is invalid. Please request a new one.
          </p>
        </CardContent>
        <CardFooter>
          <RouterLink
            to="/forgot-password"
            class="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Request new link
          </RouterLink>
        </CardFooter>
      </template>

      <template v-else-if="success">
        <CardHeader>
          <CardTitle class="text-xl">Password reset</CardTitle>
        </CardHeader>
        <CardContent>
          <p class="text-sm text-muted-foreground">
            Your password has been updated. You can now sign in with your new password.
          </p>
        </CardContent>
        <CardFooter>
          <RouterLink
            to="/collect"
            class="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign in
          </RouterLink>
        </CardFooter>
      </template>

      <template v-else>
        <CardHeader>
          <CardTitle class="text-xl">Choose a new password</CardTitle>
        </CardHeader>
        <form @submit.prevent="handleSubmit">
          <CardContent class="space-y-4">
            <div class="space-y-2">
              <Label for="password">New password</Label>
              <Input
                id="password"
                v-model="password"
                type="password"
                placeholder="••••••••"
                required
                autocomplete="new-password"
              />
              <p class="text-xs text-muted-foreground">
                8+ characters, uppercase, lowercase, and a number
              </p>
            </div>
            <div class="space-y-2">
              <Label for="confirm-password">Confirm password</Label>
              <Input
                id="confirm-password"
                v-model="confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                autocomplete="new-password"
              />
            </div>
            <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
          </CardContent>
          <CardFooter class="flex flex-col gap-3">
            <Button type="submit" class="w-full" :disabled="submitting">
              {{ submitting ? "..." : "Reset password" }}
            </Button>
            <RouterLink
              to="/collect"
              class="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to sign in
            </RouterLink>
          </CardFooter>
        </form>
      </template>
    </Card>
  </div>
</template>
