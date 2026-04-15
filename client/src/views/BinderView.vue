<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useHead } from "@unhead/vue/legacy";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import BinderPage from "@/components/BinderPage.vue";
import CardLightbox from "@/components/CardLightbox.vue";
import { useAuth } from "@/composables/useAuth";
import * as binderApi from "@/lib/binder-api";
import { fetchCards } from "@/lib/api";
import type { PokemonCard } from "@/lib/types";

const { user } = useAuth();
const isOwner = computed(() => user.value?.username === username);

import { BASE_URL } from "@/composables/useSeo";
import { siteConfig } from "@/lib/siteConfig";
const route = useRoute();
const username = route.params.username as string;
const slug = route.params.slug as string;

const binder = ref<binderApi.BinderWithCards | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const allCardMap = ref<Record<string, PokemonCard>>({});
const currentPage = ref(0);
const flipDirection = ref<"next" | "prev" | null>(null);

// Lightbox state
const selectedCard = ref<PokemonCard | null>(null);
const lightboxOpen = ref(false);

function openLightbox(index: number) {
  const card = pageCards.value[index];
  if (card) {
    selectedCard.value = card;
    lightboxOpen.value = true;
  }
}

const CARDS_PER_PAGE = 9;

const pageTitle = computed(() =>
  binder.value ? `${binder.value.name} | ${username}'s Binder | ${siteConfig.name}` : `Binder | ${siteConfig.name}`
);

const pageDescription = computed(() =>
  binder.value
    ? `View ${binder.value.name} binder by ${username} on ${siteConfig.name}`
    : `View binder on ${siteConfig.name}`
);

useHead({
  title: pageTitle,
  meta: [
    { name: "description", content: pageDescription },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: pageDescription },
    { property: "og:url", content: `${BASE_URL}/u/${username}/binders/${slug}` },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: siteConfig.name },
    { property: "og:image", content: `${BASE_URL}/og-image.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: pageDescription },
    { name: "twitter:image", content: `${BASE_URL}/og-image.png` },
  ],
  link: [{ rel: "canonical", href: `${BASE_URL}/u/${username}/binders/${slug}` }],
});

const totalPages = computed(() =>
  binder.value ? Math.max(1, Math.ceil(binder.value.cards.length / CARDS_PER_PAGE)) : 1
);

const pageCards = computed(() => {
  if (!binder.value) return [];
  const start = currentPage.value * CARDS_PER_PAGE;
  return binder.value.cards
    .slice(start, start + CARDS_PER_PAGE)
    .map((c) => allCardMap.value[c.cardId] ?? null);
});

function nextPage() {
  if (currentPage.value >= totalPages.value - 1) return;
  flipDirection.value = "next";
  setTimeout(() => {
    currentPage.value++;
    flipDirection.value = null;
  }, 500);
}

function prevPage() {
  if (currentPage.value <= 0) return;
  flipDirection.value = "prev";
  setTimeout(() => {
    currentPage.value--;
    flipDirection.value = null;
  }, 500);
}

const SETS = [
  "me3", "me2pt5", "me2", "me1", "zsv10pt5", "rsv10pt5",
  "sv10", "sv9", "sv8pt5", "sv8", "sv7", "sv6pt5", "sv6", "sv5", "sv4pt5",
  "sv4", "sv3pt5", "sv3", "sv2", "sv1",
  "swsh12pt5", "swsh12", "swsh11", "swsh10", "swsh9", "swsh8",
  "cel25", "swsh7", "swsh6", "swsh5", "swsh45", "swsh4", "swsh35",
  "swsh3", "swsh2", "swsh1",
  "sm12", "sm115", "sm11", "sm10", "sm9", "sm8", "sm75",
  "sm7", "sm6", "sm5", "sm4", "sm35", "sm3", "sm2", "sm1",
  "xy12", "xy11", "xy10", "g1", "xy9", "xy8", "xy7", "xy6", "xy5",
  "svp", "swshp", "smp", "xyp",
];

onMounted(async () => {
  try {
    binder.value = await binderApi.fetchBinder(username, slug);

    // Figure out which sets we need
    const setIds = new Set(binder.value.cards.map((c) => c.cardId.split("-")[0]));
    const setsToLoad = SETS.filter((s) => setIds.has(s));

    const map: Record<string, PokemonCard> = {};
    const results = await Promise.allSettled(setsToLoad.map((s) => fetchCards(s)));
    for (const result of results) {
      if (result.status === "fulfilled") {
        for (const c of result.value) map[c.id] = c;
      }
    }
    allCardMap.value = map;
  } catch (e: any) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Loading -->
    <div v-if="loading" class="space-y-4 max-w-2xl mx-auto">
      <Skeleton class="h-8 w-48 mx-auto" />
      <Skeleton class="aspect-[3/4] w-full rounded-xl" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
      <RouterLink :to="`/u/${username}`" class="text-sm text-muted-foreground hover:text-foreground mt-4 inline-block">
        Back to profile
      </RouterLink>
    </div>

    <template v-else-if="binder">
      <!-- Header -->
      <div class="text-center space-y-2">
        <h2 class="text-2xl font-bold">{{ binder.name }}</h2>
        <p v-if="binder.description" class="text-sm text-muted-foreground">{{ binder.description }}</p>
        <p class="text-xs text-muted-foreground">
          by <RouterLink :to="`/u/${username}`" class="text-purple-400 hover:text-purple-300">{{ username }}</RouterLink>
          · {{ binder.cards.length }} cards
        </p>
        <RouterLink v-if="isOwner" :to="`/u/${username}/binders/${slug}/edit`">
          <Button variant="outline" size="sm" class="mt-2">Edit Binder</Button>
        </RouterLink>
      </div>

      <!-- Binder with page flip -->
      <div class="max-w-2xl mx-auto">
        <div
          class="binder-flip-container"
          :class="{
            'flip-next': flipDirection === 'next',
            'flip-prev': flipDirection === 'prev',
          }"
        >
          <BinderPage
            :cards="pageCards"
            :page-number="currentPage + 1"
            @slot-click="openLightbox"
          />
        </div>

        <!-- Page navigation -->
        <div class="flex items-center justify-center gap-4 mt-4">
          <Button
            variant="ghost" size="sm"
            :disabled="currentPage === 0 || flipDirection !== null"
            @click="prevPage"
          >
            Previous
          </Button>
          <span class="text-sm text-muted-foreground">
            {{ currentPage + 1 }} / {{ totalPages }}
          </span>
          <Button
            variant="ghost" size="sm"
            :disabled="currentPage >= totalPages - 1 || flipDirection !== null"
            @click="nextPage"
          >
            Next
          </Button>
        </div>
      </div>
    </template>

    <!-- Card lightbox -->
    <CardLightbox
      :card="selectedCard"
      v-model:open="lightboxOpen"
    />
  </div>
</template>

<style scoped>
.binder-flip-container {
  transition: transform 0.3s ease-in-out;
  transform-style: preserve-3d;
  perspective: 1200px;
}

.flip-next {
  animation: flipNext 0.5s ease-in-out;
}

.flip-prev {
  animation: flipPrev 0.5s ease-in-out;
}

@keyframes flipNext {
  0% { transform: rotateY(0deg); }
  50% { transform: rotateY(-15deg) scale(0.95); }
  100% { transform: rotateY(0deg); }
}

@keyframes flipPrev {
  0% { transform: rotateY(0deg); }
  50% { transform: rotateY(15deg) scale(0.95); }
  100% { transform: rotateY(0deg); }
}

@media (prefers-reduced-motion: reduce) {
  .flip-next, .flip-prev { animation: none; }
}
</style>
