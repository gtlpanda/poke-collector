<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { Skeleton } from "@/components/ui/skeleton";
import * as followApi from "@/lib/follow-api";
import type { FollowUser } from "@/lib/follow-api";

const route = useRoute();
const username = computed(() => route.params.username as string);
const listType = computed(() => {
  return route.path.endsWith("/following") ? "following" : "followers";
});

const title = computed(() =>
  listType.value === "followers"
    ? `${username.value}'s Followers`
    : `${username.value} is Following`
);

useSeo({
  title: title.value,
  description: `See who ${username.value} ${listType.value === "followers" ? "is followed by" : "follows"}.`,
  url: `${BASE_URL}/u/${username.value}/${listType.value}`,
});

const users = ref<FollowUser[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

async function loadData() {
  loading.value = true;
  error.value = null;
  try {
    users.value =
      listType.value === "followers"
        ? await followApi.getFollowers(username.value)
        : await followApi.getFollowing(username.value);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to load";
  } finally {
    loading.value = false;
  }
}

// React to route param changes (same component reused for different users/modes)
watch([username, listType], () => loadData(), { immediate: true });
</script>

<template>
  <div class="space-y-6">
    <div>
      <RouterLink
        :to="`/u/${username}`"
        class="text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        &larr; {{ username }}'s profile
      </RouterLink>
      <h2 class="text-2xl font-bold mt-2">{{ title }}</h2>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-3">
      <Skeleton v-for="i in 5" :key="i" class="h-14 rounded-lg" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
    </div>

    <!-- Empty -->
    <div v-else-if="users.length === 0" class="text-center py-16">
      <p class="text-muted-foreground">
        {{ listType === "followers" ? "No followers yet." : "Not following anyone yet." }}
      </p>
    </div>

    <!-- List -->
    <div v-else class="space-y-2">
      <RouterLink
        v-for="u in users"
        :key="u.username"
        :to="`/u/${u.username}`"
        class="flex items-center gap-3 p-3 rounded-lg bg-card border border-border/50 hover:border-purple-500/30 transition-colors"
      >
        <div class="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-sm font-bold text-purple-400 flex-shrink-0">
          {{ u.username[0].toUpperCase() }}
        </div>
        <div class="min-w-0">
          <p class="font-medium truncate">{{ u.username }}</p>
          <p class="text-xs text-muted-foreground">
            {{ listType === "followers" ? "Following since" : "Followed since" }}
            {{ new Date(u.createdAt).toLocaleDateString() }}
          </p>
        </div>
      </RouterLink>
    </div>
  </div>
</template>
