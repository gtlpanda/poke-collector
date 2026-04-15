<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { RouterLink } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { useAuth } from "@/composables/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import * as alertApi from "@/lib/alert-api";
import { fetchCards } from "@/lib/api";
import type { PokemonCard } from "@/lib/types";
import { usePush } from "@/composables/usePush";

const { supported: pushSupported, subscribed: pushSubscribed, loading: pushLoading, subscribe: pushSubscribe, unsubscribe: pushUnsubscribe } = usePush();

async function togglePush() {
  if (pushSubscribed.value) {
    await pushUnsubscribe();
  } else {
    await pushSubscribe();
  }
}

useSeo({
  title: "Price Alerts",
  description: "Your Pokemon TCG price alerts. Track when cards hit your target price.",
  url: `${BASE_URL}/alerts`,
  noindex: true,
});

const { user } = useAuth();

const alerts = ref<alertApi.PriceAlert[]>([]);
const cardMap = ref<Record<string, PokemonCard>>({});
const loading = ref(true);
const error = ref<string | null>(null);
const deleting = ref<Set<string>>(new Set());

const alertsWithCards = computed(() =>
  alerts.value.map((a) => ({
    alert: a,
    card: cardMap.value[a.cardId] ?? null,
  }))
);

const triggeredAlerts = computed(() =>
  alertsWithCards.value.filter((a) => {
    if (!a.card?.tcgplayer?.prices?.market) return false;
    return a.card.tcgplayer.prices.market <= a.alert.targetPrice;
  })
);

const watchingAlerts = computed(() =>
  alertsWithCards.value.filter((a) => {
    if (!a.card?.tcgplayer?.prices?.market) return true;
    return a.card.tcgplayer.prices.market > a.alert.targetPrice;
  })
);

const deleteError = ref<string | null>(null);

async function removeAlert(cardId: string) {
  deleting.value.add(cardId);
  deleteError.value = null;
  try {
    await alertApi.deleteAlert(cardId);
    alerts.value = alerts.value.filter((a) => a.cardId !== cardId);
  } catch {
    deleteError.value = "Failed to remove alert. Try again.";
    setTimeout(() => (deleteError.value = null), 3000);
  }
  deleting.value.delete(cardId);
}

onMounted(async () => {
  if (!user.value) {
    loading.value = false;
    return;
  }

  try {
    alerts.value = await alertApi.getAlerts();

    // Load card data for all sets referenced by alerts (no hardcoded list)
    const setIds = new Set(alerts.value.map((a) => a.cardId.split("-")[0]));
    const setsToLoad = [...setIds];

    const map: Record<string, PokemonCard> = {};
    const results = await Promise.allSettled(setsToLoad.map((s) => fetchCards(s)));
    for (const result of results) {
      if (result.status === "fulfilled") {
        for (const c of result.value) map[c.id] = c;
      }
    }
    cardMap.value = map;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to load alerts";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="space-y-6">
    <div>
      <div class="flex items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold">Price Alerts</h2>
          <p v-if="deleteError" class="text-sm text-destructive mt-1">{{ deleteError }}</p>
          <p class="text-sm text-muted-foreground mt-1">
            Track when cards hit your target price.
          </p>
        </div>
        <button
          v-if="user && pushSupported"
          class="flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :class="pushSubscribed
            ? 'bg-emerald-500/20 text-emerald-400'
            : 'bg-muted text-muted-foreground hover:text-foreground'"
          :disabled="pushLoading"
          @click="togglePush"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {{ pushSubscribed ? 'Notifications on' : 'Enable notifications' }}
        </button>
      </div>
    </div>

    <!-- Not logged in -->
    <div v-if="!user" class="text-center py-16">
      <p class="text-muted-foreground">Sign in to set price alerts on cards.</p>
    </div>

    <!-- Loading -->
    <div v-else-if="loading" class="space-y-3">
      <Skeleton v-for="i in 4" :key="i" class="h-20 rounded-lg" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
    </div>

    <!-- Empty -->
    <div v-else-if="alerts.length === 0" class="text-center py-16 space-y-3">
      <p class="text-muted-foreground">No price alerts set.</p>
      <p class="text-sm text-muted-foreground">
        Click any card in the <RouterLink to="/collect" class="text-purple-400 hover:text-purple-300">collection</RouterLink> to set a target price.
      </p>
    </div>

    <template v-else>
      <!-- Triggered alerts (price hit target) -->
      <div v-if="triggeredAlerts.length > 0" class="space-y-3">
        <h3 class="text-sm font-semibold text-emerald-400 uppercase tracking-wider">Price Reached</h3>
        <div class="space-y-2">
          <div
            v-for="{ alert, card } in triggeredAlerts"
            :key="alert.cardId"
            class="flex items-center gap-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
          >
            <img
              v-if="card"
              :src="card.imageSmall"
              :alt="card?.name"
              class="w-12 h-16 rounded object-cover flex-shrink-0"
            />
            <div class="flex-1 min-w-0">
              <p class="font-medium truncate">{{ card?.name ?? alert.cardId }}</p>
              <div class="flex items-center gap-2 text-sm">
                <span class="text-emerald-400 font-semibold">${{ card?.tcgplayer?.prices?.market?.toFixed(2) }}</span>
                <span class="text-muted-foreground">market</span>
                <span class="text-muted-foreground">·</span>
                <span class="text-muted-foreground">target ${{ alert.targetPrice.toFixed(2) }}</span>
              </div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
              <a
                v-if="card?.tcgplayer?.url"
                :href="card.tcgplayer.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button size="sm" class="h-8 bg-emerald-600 hover:bg-emerald-500 text-white text-xs">
                  Buy Now
                </Button>
              </a>
              <button
                class="text-xs text-muted-foreground hover:text-destructive transition-colors"
                :disabled="deleting.has(alert.cardId)"
                @click="removeAlert(alert.cardId)"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Watching alerts -->
      <div v-if="watchingAlerts.length > 0" class="space-y-3">
        <h3 class="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Watching</h3>
        <div class="space-y-2">
          <div
            v-for="{ alert, card } in watchingAlerts"
            :key="alert.cardId"
            class="flex items-center gap-4 p-3 rounded-lg bg-card border border-border/50"
          >
            <img
              v-if="card"
              :src="card.imageSmall"
              :alt="card?.name"
              class="w-12 h-16 rounded object-cover flex-shrink-0"
            />
            <div class="flex-1 min-w-0">
              <p class="font-medium truncate">{{ card?.name ?? alert.cardId }}</p>
              <div class="flex items-center gap-2 text-sm">
                <span class="text-foreground">${{ card?.tcgplayer?.prices?.market?.toFixed(2) ?? '?' }}</span>
                <span class="text-muted-foreground">market</span>
                <span class="text-muted-foreground">·</span>
                <span class="text-purple-400">target ${{ alert.targetPrice.toFixed(2) }}</span>
                <span v-if="card?.tcgplayer?.prices?.market" class="text-xs text-muted-foreground">
                  (${{ (card.tcgplayer.prices.market - alert.targetPrice).toFixed(2) }} away)
                </span>
              </div>
            </div>
            <button
              class="text-xs text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
              :disabled="deleting.has(alert.cardId)"
              @click="removeAlert(alert.cardId)"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
