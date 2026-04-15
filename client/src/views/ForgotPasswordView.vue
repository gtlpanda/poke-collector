<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { forgotPassword } from "@/lib/auth-api";

const email = ref("");
const submitting = ref(false);
const sent = ref(false);
const error = ref<string | null>(null);

async function handleSubmit() {
  if (submitting.value) return;
  error.value = null;
  submitting.value = true;
  try {
    await forgotPassword(email.value);
    sent.value = true;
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
      <template v-if="!sent">
        <CardHeader>
          <CardTitle class="text-xl">Reset your password</CardTitle>
          <p class="text-sm text-muted-foreground">
            Enter your email and we'll send you a link to reset your password.
          </p>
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
            <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
          </CardContent>
          <CardFooter class="flex flex-col gap-3">
            <Button type="submit" class="w-full" :disabled="submitting">
              {{ submitting ? "..." : "Send reset link" }}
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

      <template v-else>
        <CardHeader>
          <CardTitle class="text-xl">Check your email</CardTitle>
        </CardHeader>
        <CardContent>
          <p class="text-sm text-muted-foreground">
            If an account exists for <strong>{{ email }}</strong>, we've sent a password reset link.
            Check your inbox (and spam folder).
          </p>
        </CardContent>
        <CardFooter>
          <RouterLink
            to="/collect"
            class="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Back to sign in
          </RouterLink>
        </CardFooter>
      </template>
    </Card>
  </div>
</template>
