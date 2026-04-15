<script setup lang="ts">
import { ref, onMounted } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { useAuth } from "@/composables/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import CardLightbox from "@/components/CardLightbox.vue";
import * as feedApi from "@/lib/feed-api";
import { fetchCards } from "@/lib/api";
import type { PokemonCard } from "@/lib/types";
import { rarityTextColor, rarityLabel } from "@/lib/rarity";
import { timeAgo } from "@/lib/dates";

useSeo({
  title: "Pull Feed",
  description: "See what Pokemon TCG chase cards collectors are pulling. Real-time feed from the community.",
  url: `${BASE_URL}/feed`,
});

const { user } = useAuth();

const events = ref<feedApi.PullEvent[]>([]);
const cardMap = ref<Record<string, PokemonCard>>({});
const loading = ref(true);
const loadingMore = ref(false);
const error = ref<string | null>(null);
const filter = ref<"all" | "following">("all");
const hasMore = ref(true);

const PAGE_SIZE = 20;

// Lightbox
const selectedCard = ref<PokemonCard | null>(null);
const lightboxOpen = ref(false);

function openLightbox(card: PokemonCard) {
  selectedCard.value = card;
  lightboxOpen.value = true;
}

// 3D tilt on card image only
function handleTiltMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  el.style.transform = `perspective(400px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.03)`;
}

function handleTiltLeave(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement;
  el.style.transform = "";
}

async function loadCards(pullEvents: feedApi.PullEvent[]) {
  const setIds = new Set(pullEvents.map((e) => e.cardId.split("-")[0]));
  const setsToLoad = [...setIds].filter((s) => !Object.keys(cardMap.value).some((k) => k.startsWith(s + "-")));

  if (setsToLoad.length === 0) return;

  const results = await Promise.allSettled(setsToLoad.map((s) => fetchCards(s)));
  const newMap = { ...cardMap.value };
  for (const result of results) {
    if (result.status === "fulfilled") {
      for (const c of result.value) newMap[c.id] = c;
    }
  }
  cardMap.value = newMap;
}

async function loadFeed() {
  loading.value = true;
  error.value = null;
  events.value = [];
  hasMore.value = true;

  try {
    const data = await feedApi.getFeed(filter.value, PAGE_SIZE, 0);
    events.value = data;
    hasMore.value = data.length === PAGE_SIZE;
    await loadCards(data);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to load feed";
  } finally {
    loading.value = false;
  }
}

async function loadMore() {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;

  try {
    const data = await feedApi.getFeed(filter.value, PAGE_SIZE, events.value.length);
    events.value = [...events.value, ...data];
    hasMore.value = data.length === PAGE_SIZE;
    await loadCards(data);
  } catch {
    error.value = "Failed to load more. Try again.";
  } finally {
    loadingMore.value = false;
  }
}

function switchFilter(f: "all" | "following") {
  if (filter.value === f) return;
  filter.value = f;
  loadFeed();
}

const route = useRoute();

onMounted(async () => {
  await loadFeed();

  // Auto-open lightbox from ?card= query param
  const cardParam = route.query.card as string | undefined;
  if (cardParam) {
    // If card isn't in the feed's cardMap, load its set explicitly
    if (!cardMap.value[cardParam]) {
      const setId = cardParam.split("-")[0];
      const results = await Promise.allSettled([fetchCards(setId)]);
      for (const result of results) {
        if (result.status === "fulfilled") {
          const newMap = { ...cardMap.value };
          for (const c of result.value) newMap[c.id] = c;
          cardMap.value = newMap;
        }
      }
    }
    if (cardMap.value[cardParam]) {
      openLightbox(cardMap.value[cardParam]);
    }
  }
});
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold">Pull Feed</h2>
        <p class="text-sm text-muted-foreground mt-1">See what collectors are pulling.</p>
      </div>

      <!-- Filter -->
      <div class="flex gap-1.5">
        <button
          class="px-3 py-2 text-sm rounded-lg transition-colors"
          :class="filter === 'all' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'"
          @click="switchFilter('all')"
        >
          Everyone
        </button>
        <button
          v-if="user"
          class="px-3 py-2 text-sm rounded-lg transition-colors"
          :class="filter === 'following' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'"
          @click="switchFilter('following')"
        >
          Following
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="i in 6" :key="i" class="bg-card border border-border/50 rounded-lg overflow-hidden">
        <Skeleton class="aspect-[2.5/3.5]" />
        <div class="p-3 space-y-2">
          <Skeleton class="h-3.5 w-3/4" />
          <Skeleton class="h-3 w-1/2" />
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
      <Button variant="outline" size="sm" class="mt-4" @click="loadFeed">Retry</Button>
    </div>

    <!-- Empty -->
    <div v-else-if="events.length === 0" class="text-center py-16 space-y-3">
      <p class="text-muted-foreground">
        {{ filter === "following" ? "No pulls from people you follow yet." : "No pulls yet. Be the first!" }}
      </p>
      <RouterLink v-if="filter === 'all'" to="/collect">
        <Button variant="outline" size="sm">Start Collecting</Button>
      </RouterLink>
    </div>

    <!-- Feed grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="event in events"
        :key="event.id"
        class="bg-card border border-border/50 rounded-lg overflow-hidden hover:border-border/80 transition-colors"
      >
        <!-- Card image with 3D tilt -->
        <div
          v-if="cardMap[event.cardId]"
          class="cursor-pointer bg-muted/30"
          @click="openLightbox(cardMap[event.cardId])"
        >
          <img
            :src="cardMap[event.cardId].imageSmall"
            :alt="cardMap[event.cardId].name"
            class="w-full aspect-[2.5/3.5] object-cover transition-transform duration-200 ease-out"
            loading="lazy"
            @mousemove="handleTiltMove"
            @mouseleave="handleTiltLeave"
          />
        </div>
        <div v-else class="w-full aspect-[2.5/3.5] bg-muted/30" />

        <!-- Pull info -->
        <div class="p-3 space-y-1">
          <p class="text-sm leading-snug">
            <RouterLink :to="`/u/${event.username}`" class="font-semibold hover:text-purple-400 transition-colors">
              {{ event.username }}
            </RouterLink>
            <span class="text-muted-foreground"> pulled </span>
            <span class="font-medium">{{ cardMap[event.cardId]?.name ?? event.cardId }}</span>
          </p>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span
                v-if="cardMap[event.cardId]?.rarity"
                :class="rarityTextColor(cardMap[event.cardId].rarity)"
                class="font-medium flex-shrink-0"
              >
                {{ rarityLabel(cardMap[event.cardId].rarity) }}
              </span>
              <span v-if="cardMap[event.cardId]?.setName" class="truncate">{{ cardMap[event.cardId].setName }}</span>
              <span class="flex-shrink-0">{{ timeAgo(event.createdAt) }}</span>
            </div>
            <span
              v-if="cardMap[event.cardId]?.tcgplayer?.prices?.market"
              class="text-xs font-semibold text-emerald-400 flex-shrink-0"
            >
              ${{ cardMap[event.cardId].tcgplayer!.prices!.market!.toFixed(2) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Load more -->
      <div v-if="hasMore" class="flex items-center justify-center sm:col-span-2 lg:col-span-3 pt-2">
        <Button
          variant="outline"
          size="sm"
          :disabled="loadingMore"
          @click="loadMore"
        >
          {{ loadingMore ? "Loading..." : "Load More" }}
        </Button>
      </div>
    </div>

    <CardLightbox :card="selectedCard" v-model:open="lightboxOpen" />
  </div>
</template>
