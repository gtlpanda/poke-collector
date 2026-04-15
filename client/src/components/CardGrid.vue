<script setup lang="ts">
import { ref, computed, toRef, watch, onUnmounted } from "vue";
import { useRoute } from "vue-router";
import { useCards } from "@/composables/useCards";
import { useCollection, type CardStatus } from "@/composables/useCollection";
import { useAuth } from "@/composables/useAuth";
import type { PokemonCard } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CardItem from "./CardItem.vue";
import CardSkeleton from "./CardSkeleton.vue";
import RarityFilter from "./RarityFilter.vue";
import CardLightbox from "./CardLightbox.vue";
import Confetti from "./Confetti.vue";

const props = defineProps<{
  setId: string;
}>();

const emit = defineEmits<{
  requireAuth: [];
}>();

const setIdRef = toRef(props, "setId");
const { cards, filteredCards, loading, error, activeRarity, reload } = useCards(setIdRef);
const { statuses, toggleStatus, ownedCount, wishlistCount } = useCollection(setIdRef);
const { user } = useAuth();

// Status filter: "all" | "owned" | "wishlist" | "missing"
const statusFilter = ref<string>("all");
const searchQuery = ref("");
watch(setIdRef, () => { searchQuery.value = ""; });

const displayCards = computed(() => {
  let result = filteredCards.value;
  if (statusFilter.value === "owned") {
    result = result.filter((c) => statuses.value[c.id] === "owned");
  } else if (statusFilter.value === "wishlist") {
    result = result.filter((c) => statuses.value[c.id] === "wishlist");
  } else if (statusFilter.value === "missing") {
    result = result.filter((c) => !statuses.value[c.id]);
  }
  const q = searchQuery.value.trim().toLowerCase();
  if (q) {
    result = result.filter((c) => c.name.toLowerCase().includes(q));
  }
  return result;
});

const selectedCard = ref<PokemonCard | null>(null);
const lightboxOpen = ref(false);

function openLightbox(card: PokemonCard) {
  selectedCard.value = card;
  lightboxOpen.value = true;
}

// Auto-open lightbox from ?card= query param
const route = useRoute();
const cardParam = route.query.card as string | undefined;
if (cardParam) {
  const unwatch = watch(cards, (loaded) => {
    if (loaded.length === 0) return;
    const match = loaded.find((c) => c.id === cardParam);
    if (match) {
      openLightbox(match);
      unwatch();
    }
  }, { immediate: true });
  onUnmounted(() => unwatch());
}

const confettiRef = ref<InstanceType<typeof Confetti> | null>(null);
const milestoneMessage = ref<string | null>(null);

function handleToggleStatus(cardId: string, status: CardStatus) {
  const prevOwned = ownedCount.value;
  toggleStatus(cardId, status);

  // Check milestones after toggling owned
  if (status === "owned" && cards.value.length > 0) {
    const newOwned = prevOwned + 1;
    const total = cards.value.length;
    const pct = Math.round((newOwned / total) * 100);

    if (newOwned === 1) {
      milestoneMessage.value = "First card! The collection begins.";
      confettiRef.value?.burst();
    } else if (pct === 50 && Math.round((prevOwned / total) * 100) < 50) {
      milestoneMessage.value = "50% complete! Halfway there!";
      confettiRef.value?.burst();
    } else if (newOwned === total) {
      milestoneMessage.value = "100%! Set complete! You're a legend.";
      confettiRef.value?.burst();
    }

    if (milestoneMessage.value) {
      setTimeout(() => (milestoneMessage.value = null), 3000);
    }
  }
}
</script>

<template>
  <div class="space-y-4">
    <Input
      v-model="searchQuery"
      placeholder="Search cards..."
      class="max-w-xs bg-muted/50"
    />

    <RarityFilter
      v-model="activeRarity"
      :disabled="loading"
      :cards="cards"
      :filtered-count="displayCards.length"
    />

    <!-- Collection progress (only when logged in) -->
    <div v-if="user && cards.length > 0" class="flex items-center gap-4 flex-wrap">
      <div class="flex items-center gap-2 text-sm">
        <span class="text-green-400">{{ ownedCount }}</span>
        <span class="text-muted-foreground">owned</span>
        <span class="text-muted-foreground">·</span>
        <span class="text-pink-400">{{ wishlistCount }}</span>
        <span class="text-muted-foreground">wishlist</span>
        <span class="text-muted-foreground">·</span>
        <span class="text-muted-foreground">{{ cards.length - ownedCount - wishlistCount }} missing</span>
      </div>

      <!-- Progress bar -->
      <div class="flex-1 min-w-[120px] h-2 bg-muted rounded-full overflow-hidden">
        <div
          class="h-full bg-green-500 transition-all duration-500 ease-out relative overflow-hidden"
          :style="{ width: `${(ownedCount / cards.length) * 100}%` }"
        >
          <div class="absolute inset-0 progress-shine" />
        </div>
      </div>
      <span class="text-xs text-muted-foreground">
        {{ Math.round((ownedCount / cards.length) * 100) }}%
      </span>

      <!-- Status filter chips -->
      <div class="flex gap-1">
        <Button
          v-for="sf in [
            { value: 'all', label: 'All' },
            { value: 'owned', label: 'Owned' },
            { value: 'wishlist', label: 'Wishlist' },
            { value: 'missing', label: 'Missing' },
          ]"
          :key="sf.value"
          variant="ghost"
          size="sm"
          class="h-7 px-2 text-xs"
          :class="{
            'bg-muted': statusFilter === sf.value,
          }"
          @click="statusFilter = sf.value"
        >
          {{ sf.label }}
        </Button>
      </div>
    </div>

    <!-- Loading -->
    <div
      v-if="loading"
      class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5"
    >
      <CardSkeleton v-for="i in 8" :key="i" />
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="flex flex-col items-center justify-center py-16 gap-4"
    >
      <p class="text-destructive text-sm">{{ error }}</p>
      <Button variant="outline" size="sm" @click="reload">Retry</Button>
    </div>

    <!-- Empty -->
    <div
      v-else-if="displayCards.length === 0"
      class="flex flex-col items-center justify-center py-16 gap-2"
    >
      <p class="text-muted-foreground">
        {{ searchQuery.trim() ? `No cards matching "${searchQuery.trim()}".` : 'No cards found for this filter.' }}
      </p>
      <p class="text-sm text-muted-foreground">
        {{ searchQuery.trim() ? 'Try a different search term, or clear the search.' : 'Try selecting a different rarity or status.' }}
      </p>
    </div>

    <!-- Cards -->
    <div
      v-else
      class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5"
    >
      <CardItem
        v-for="(card, i) in displayCards"
        :key="card.id"
        :card="card"
        :index="i"
        :status="statuses[card.id]"
        :logged-in="!!user"
        @select="openLightbox"
        @toggle-status="handleToggleStatus"
        @require-auth="emit('requireAuth')"
      />
    </div>

    <CardLightbox
      :card="selectedCard"
      v-model:open="lightboxOpen"
    />

    <!-- Milestone celebration -->
    <Confetti ref="confettiRef" :active="false" />
    <Transition name="toast">
      <div
        v-if="milestoneMessage"
        class="fixed bottom-8 left-1/2 -translate-x-1/2 bg-card border border-border/50 rounded-lg px-6 py-3 shadow-2xl z-50 text-sm font-medium"
      >
        {{ milestoneMessage }}
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.toast-enter-active { transition: all 0.3s ease-out; }
.toast-leave-active { transition: all 0.3s ease-in; }
.toast-enter-from { opacity: 0; transform: translate(-50%, 20px); }
.toast-leave-to { opacity: 0; transform: translate(-50%, 20px); }

.progress-shine {
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%);
  animation: progressShine 2s ease-in-out infinite;
}

@keyframes progressShine {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(200%); }
}

@media (prefers-reduced-motion: reduce) {
  .progress-shine { animation: none; }
}
</style>
