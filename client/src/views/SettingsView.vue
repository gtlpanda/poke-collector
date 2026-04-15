<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/composables/useAuth";
import { changePassword } from "@/lib/auth-api";
import { validatePassword } from "@/lib/password";

const router = useRouter();
const { user, loading, init } = useAuth();

const currentPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const submitting = ref(false);
const error = ref<string | null>(null);
const success = ref(false);

onMounted(async () => {
  await init();
  if (!loading.value && !user.value) {
    router.replace("/collect");
  }
});

async function handleSubmit() {
  if (submitting.value) return;
  error.value = null;
  success.value = false;

  const pwError = validatePassword(newPassword.value);
  if (pwError) {
    error.value = pwError;
    return;
  }

  if (newPassword.value !== confirmPassword.value) {
    error.value = "Passwords do not match";
    return;
  }

  submitting.value = true;
  try {
    await changePassword(currentPassword.value, newPassword.value);
    success.value = true;
    currentPassword.value = "";
    newPassword.value = "";
    confirmPassword.value = "";
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-start justify-center px-4 pt-24">
    <div class="w-full max-w-sm space-y-6">
      <h1 class="text-2xl font-bold">Settings</h1>

      <Card class="border-border/50">
        <CardHeader>
          <CardTitle class="text-lg">Change password</CardTitle>
        </CardHeader>
        <form @submit.prevent="handleSubmit">
          <CardContent class="space-y-4">
            <div class="space-y-2">
              <Label for="current-password">Current password</Label>
              <Input
                id="current-password"
                v-model="currentPassword"
                type="password"
                placeholder="••••••••"
                required
                autocomplete="current-password"
              />
            </div>

            <div class="space-y-2">
              <Label for="new-password">New password</Label>
              <Input
                id="new-password"
                v-model="newPassword"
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
              <Label for="confirm-new-password">Confirm new password</Label>
              <Input
                id="confirm-new-password"
                v-model="confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                autocomplete="new-password"
              />
            </div>

            <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
            <p v-if="success" class="text-sm text-green-600">Password updated successfully.</p>
          </CardContent>

          <CardFooter>
            <Button type="submit" class="w-full" :disabled="submitting">
              {{ submitting ? "..." : "Update password" }}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  </div>
</template>
