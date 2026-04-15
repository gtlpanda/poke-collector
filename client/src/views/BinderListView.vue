<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { useAuth } from "@/composables/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import * as binderApi from "@/lib/binder-api";
import type { Binder } from "@/lib/binder-api";

const route = useRoute();
const username = route.params.username as string;
const { user } = useAuth();

useSeo({
  title: `${username}'s Binders`,
  description: `Browse ${username}'s digital Pokemon TCG card binders.`,
  url: `${BASE_URL}/u/${username}/binders`,
});

const binders = ref<Binder[]>([]);
const loading = ref(true);
const showCreate = ref(false);
const newName = ref("");
const newDesc = ref("");
const creating = ref(false);
const createError = ref<string | null>(null);

const isOwner = ref(false);

onMounted(async () => {
  try {
    binders.value = await binderApi.fetchUserBinders(username);
    isOwner.value = user.value?.username === username;
  } finally {
    loading.value = false;
  }
});

async function handleCreate() {
  if (!newName.value.trim()) return;
  creating.value = true;
  createError.value = null;
  try {
    const binder = await binderApi.createBinder(newName.value.trim(), newDesc.value.trim() || undefined);
    binders.value.unshift(binder);
    showCreate.value = false;
    newName.value = "";
    newDesc.value = "";
  } catch (e: any) {
    createError.value = e.message;
  } finally {
    creating.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold">{{ username }}'s Binders</h2>
        <p class="text-sm text-muted-foreground">{{ binders.length }} binder{{ binders.length === 1 ? "" : "s" }}</p>
      </div>
      <Button v-if="isOwner" variant="outline" size="sm" @click="showCreate = true">
        New Binder
      </Button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton v-for="i in 3" :key="i" class="h-32 rounded-xl" />
    </div>

    <!-- Empty -->
    <div v-else-if="binders.length === 0" class="text-center py-16">
      <p class="text-muted-foreground">No binders yet.</p>
      <Button v-if="isOwner" variant="outline" size="sm" class="mt-4" @click="showCreate = true">
        Create your first binder
      </Button>
    </div>

    <!-- Binder grid -->
    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="b in binders"
        :key="b.id"
        :to="`/u/${username}/binders/${b.slug}`"
        class="group bg-card border border-border/50 rounded-xl p-5 space-y-2 hover:border-purple-500/30 transition-colors"
      >
        <h3 class="font-semibold group-hover:text-purple-400 transition-colors">{{ b.name }}</h3>
        <p v-if="b.description" class="text-sm text-muted-foreground line-clamp-2">{{ b.description }}</p>
        <p class="text-xs text-muted-foreground">Created {{ new Date(b.createdAt).toLocaleDateString() }}</p>
        <div v-if="isOwner" class="flex items-center gap-3 pt-1">
          <RouterLink :to="`/u/${username}/binders/${b.slug}/edit`" class="text-xs text-purple-400 hover:text-purple-300" @click.stop>Edit</RouterLink>
          <span class="text-xs text-muted-foreground">View →</span>
        </div>
      </RouterLink>
    </div>

    <!-- Create dialog -->
    <Dialog v-model:open="showCreate">
      <DialogContent class="max-w-sm">
        <DialogTitle class="text-lg font-bold">New Binder</DialogTitle>
        <DialogDescription class="text-sm text-muted-foreground">
          Create a digital binder to organize your cards.
        </DialogDescription>
        <form @submit.prevent="handleCreate" class="space-y-4 mt-4">
          <Input v-model="newName" placeholder="Binder name" required />
          <Input v-model="newDesc" placeholder="Description (optional)" />
          <p v-if="createError" class="text-sm text-destructive">{{ createError }}</p>
          <Button type="submit" class="w-full" :disabled="creating">
            {{ creating ? "Creating..." : "Create Binder" }}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
