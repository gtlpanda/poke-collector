<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { useAuth } from "@/composables/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import * as matchesApi from "@/lib/matches-api";
import { fetchCards } from "@/lib/api";
import type { PokemonCard } from "@/lib/types";

useSeo({
  title: "Wishlist Matches",
  description: "See who has cards from your wishlist and who wants cards you own.",
  url: `${BASE_URL}/matches`,
  noindex: true,
});

const { user } = useAuth();

const matches = ref<matchesApi.MatchesResponse>({ canSell: [], canBuy: [] });
const cardMap = ref<Record<string, PokemonCard>>({});
const loading = ref(true);
const error = ref<string | null>(null);
const activeTab = ref<"buy" | "sell">("buy");

interface GroupedMatch {
  username: string;
  cardIds: string[];
}

function groupByUser(flat: matchesApi.WishlistMatch[]): GroupedMatch[] {
  const map = new Map<string, string[]>();
  for (const m of flat) {
    const list = map.get(m.username) ?? [];
    list.push(m.cardId);
    map.set(m.username, list);
  }
  return [...map.entries()]
    .map(([username, cardIds]) => ({ username, cardIds }))
    .sort((a, b) => b.cardIds.length - a.cardIds.length);
}

const buyGroups = computed(() => groupByUser(matches.value.canBuy));
const sellGroups = computed(() => groupByUser(matches.value.canSell));
const activeGroups = computed(() => activeTab.value === "buy" ? buyGroups.value : sellGroups.value);

onMounted(async () => {
  if (!user.value) {
    loading.value = false;
    return;
  }

  try {
    matches.value = await matchesApi.getMatches();

    // Collect all unique card IDs from both directions
    const allCardIds = new Set([
      ...matches.value.canSell.map((m) => m.cardId),
      ...matches.value.canBuy.map((m) => m.cardId),
    ]);

    // Group by set ID for batch fetching
    const setIds = new Set([...allCardIds].map((id) => id.split("-")[0]));
    const map: Record<string, PokemonCard> = {};
    const results = await Promise.allSettled([...setIds].map((s) => fetchCards(s)));
    for (const result of results) {
      if (result.status === "fulfilled") {
        for (const c of result.value) {
          if (allCardIds.has(c.id)) map[c.id] = c;
        }
      }
    }
    cardMap.value = map;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to load matches";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div>
      <h2 class="text-2xl font-bold">Wishlist Matches</h2>
      <p class="text-sm text-muted-foreground mt-1">
        Cards that match between your collection and other users' wishlists.
      </p>
    </div>

    <!-- Not logged in -->
    <div v-if="!user" class="text-center py-16">
      <p class="text-muted-foreground">Sign in to see wishlist matches.</p>
    </div>

    <!-- Loading -->
    <div v-else-if="loading" class="space-y-3">
      <Skeleton v-for="i in 4" :key="i" class="h-24 rounded-lg" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
    </div>

    <!-- Content -->
    <template v-else>
      <!-- Tabs -->
      <div class="flex gap-1 p-1 rounded-lg bg-muted/50 w-fit">
        <button
          class="px-4 py-2 text-sm rounded-md transition-colors"
          :class="activeTab === 'buy'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'"
          @click="activeTab = 'buy'"
        >
          Cards You Want
          <span v-if="matches.canBuy.length" class="ml-1.5 text-xs px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
            {{ matches.canBuy.length }}
          </span>
        </button>
        <button
          class="px-4 py-2 text-sm rounded-md transition-colors"
          :class="activeTab === 'sell'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'"
          @click="activeTab = 'sell'"
        >
          Cards You Have
          <span v-if="matches.canSell.length" class="ml-1.5 text-xs px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
            {{ matches.canSell.length }}
          </span>
        </button>
      </div>

      <!-- Tab description -->
      <p class="text-sm text-muted-foreground">
        <template v-if="activeTab === 'buy'">
          These users own cards from your wishlist. Reach out to see if they're willing to sell.
        </template>
        <template v-else>
          These users want cards you own. You could offer to sell to them.
        </template>
      </p>

      <!-- Empty state -->
      <div v-if="activeGroups.length === 0" class="text-center py-16 space-y-3">
        <p class="text-muted-foreground">
          <template v-if="activeTab === 'buy'">
            No matches yet. Add cards to your wishlist and matches will appear when other users own them.
          </template>
          <template v-else>
            No matches yet. Other users' wishlists will match against your owned cards automatically.
          </template>
        </p>
        <p class="text-sm text-muted-foreground">
          Browse the <RouterLink to="/collect" class="text-purple-400 hover:text-purple-300">collection</RouterLink> to add cards.
        </p>
      </div>

      <!-- Match groups -->
      <div v-else class="space-y-4">
        <div
          v-for="group in activeGroups"
          :key="group.username"
          class="rounded-lg border border-border/50 bg-card overflow-hidden"
        >
          <!-- User header -->
          <div class="flex items-center justify-between px-4 py-3 border-b border-border/30">
            <RouterLink
              :to="`/u/${group.username}`"
              class="font-semibold hover:text-purple-400 transition-colors"
            >
              {{ group.username }}
            </RouterLink>
            <span class="text-xs text-muted-foreground">
              {{ group.cardIds.length }} {{ group.cardIds.length === 1 ? 'card' : 'cards' }}
            </span>
          </div>

          <!-- Card grid -->
          <div class="p-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
            <div
              v-for="cardId in group.cardIds"
              :key="cardId"
              class="group relative"
            >
              <div class="aspect-[2.5/3.5] rounded-md overflow-hidden bg-muted/30">
                <img
                  v-if="cardMap[cardId]"
                  :src="cardMap[cardId].imageSmall"
                  :alt="cardMap[cardId].name"
                  class="w-full h-full object-cover"
                  loading="lazy"
                />
                <div v-else class="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                  {{ cardId }}
                </div>
              </div>
              <!-- Card info tooltip on hover -->
              <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 opacity-0 group-hover:opacity-100 transition-opacity rounded-b-md">
                <p class="text-[10px] text-white truncate">{{ cardMap[cardId]?.name ?? cardId }}</p>
                <p v-if="cardMap[cardId]?.tcgplayer?.prices?.market != null" class="text-[10px] text-emerald-400 font-semibold">
                  ${{ cardMap[cardId].tcgplayer!.prices!.market!.toFixed(2) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
