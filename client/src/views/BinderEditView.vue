<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";
import { useSeo } from "@/composables/useSeo";
import { useAuth } from "@/composables/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import BinderPage from "@/components/BinderPage.vue";
import * as binderApi from "@/lib/binder-api";
import { fetchCards } from "@/lib/api";
import { getAllUserCardStatuses } from "@/lib/collection-api";
import type { PokemonCard } from "@/lib/types";

useSeo({ title: "Edit Binder", noindex: true });

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const username = route.params.username as string;
const slug = route.params.slug as string;

const binder = ref<binderApi.BinderWithCards | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
const saving = ref(false);

// Card positions in the binder (cardId array, index = position)
const binderCards = ref<string[]>([]);

// All user's owned/wishlist cards for the picker
const availableCards = ref<PokemonCard[]>([]);
const allCardMap = ref<Record<string, PokemonCard>>({});

// Pagination
const currentPage = ref(0);
const CARDS_PER_PAGE = 9;

const totalPages = computed(() => Math.max(1, Math.ceil(binderCards.value.length / CARDS_PER_PAGE) + 1));

const pageCards = computed(() => {
  const start = currentPage.value * CARDS_PER_PAGE;
  const cardIds = binderCards.value.slice(start, start + CARDS_PER_PAGE);
  return cardIds.map((id) => allCardMap.value[id] ?? null);
});

// Cards not already in the binder
const pickerCards = computed(() =>
  availableCards.value.filter((c) => !binderCards.value.includes(c.id))
);

function addCard(card: PokemonCard) {
  binderCards.value.push(card.id);
}

function removeCard(pageIndex: number) {
  const globalIndex = currentPage.value * CARDS_PER_PAGE + pageIndex;
  binderCards.value.splice(globalIndex, 1);
}

async function save() {
  if (!binder.value) return;
  saving.value = true;
  try {
    await binderApi.updateBinderCards(
      binder.value.id,
      binderCards.value.map((cardId, i) => ({ cardId, position: i }))
    );
  } catch (err) {
    console.error("Failed to save:", err);
    error.value = "Failed to save. Please try again.";
  } finally {
    saving.value = false;
  }
}

// Load all card data for the set IDs we need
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

async function loadPickerCards() {
  // Load all sets' cards in parallel
  const allCards: PokemonCard[] = [];
  const results = await Promise.allSettled(SETS.map((s) => fetchCards(s)));
  for (const result of results) {
    if (result.status === "fulfilled") allCards.push(...result.value);
  }

  // Build lookup map
  const map: Record<string, PokemonCard> = {};
  for (const c of allCards) map[c.id] = c;
  allCardMap.value = map;

  // Get user's collection to filter picker
  try {
    const statuses = await getAllUserCardStatuses();
    const collectedIds = Object.keys(statuses);
    availableCards.value = allCards.filter((c) => collectedIds.includes(c.id));
  } catch {
    availableCards.value = allCards;
  }
}

onMounted(async () => {
  // Auth guard: only the binder owner can edit
  if (!user.value || user.value.username !== username) {
    router.replace(`/u/${username}/binders/${slug}`);
    return;
  }

  try {
    binder.value = await binderApi.fetchBinder(username, slug);
    binderCards.value = binder.value.cards.map((c) => c.cardId);
    await loadPickerCards();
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
    <div v-if="loading" class="space-y-4">
      <Skeleton class="h-8 w-48" />
      <Skeleton class="h-64 w-full" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive">{{ error }}</p>
      <RouterLink to="/" class="text-sm text-muted-foreground hover:text-foreground mt-4 inline-block">
        Back to home
      </RouterLink>
    </div>

    <template v-else-if="binder">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold">{{ binder.name }}</h2>
          <p v-if="binder.description" class="text-sm text-muted-foreground">{{ binder.description }}</p>
        </div>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="save" :disabled="saving">
            {{ saving ? "Saving..." : "Save" }}
          </Button>
          <RouterLink :to="`/u/${username}/binders/${slug}`">
            <Button variant="ghost" size="sm">View</Button>
          </RouterLink>
        </div>
      </div>

      <!-- Binder + Picker layout -->
      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Binder page -->
        <div class="flex-1 max-w-md mx-auto lg:mx-0">
          <BinderPage
            :cards="pageCards"
            :page-number="currentPage + 1"
            :editable="true"
            @remove-card="removeCard"
          />

          <!-- Page navigation -->
          <div class="flex items-center justify-center gap-3 mt-4">
            <Button
              variant="ghost" size="sm"
              :disabled="currentPage === 0"
              @click="currentPage--"
            >
              Previous
            </Button>
            <span class="text-sm text-muted-foreground">
              {{ currentPage + 1 }} / {{ totalPages }}
            </span>
            <Button
              variant="ghost" size="sm"
              :disabled="currentPage >= totalPages - 1"
              @click="currentPage++"
            >
              Next
            </Button>
          </div>
        </div>

        <!-- Card picker -->
        <div class="flex-1 space-y-3">
          <h3 class="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Your Collection ({{ pickerCards.length }} cards)
          </h3>
          <div class="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[600px] overflow-y-auto pr-1">
            <div
              v-for="card in pickerCards"
              :key="card.id"
              class="cursor-pointer rounded-lg border border-border/50 overflow-hidden hover:border-purple-500/50 transition-colors"
              @click="addCard(card)"
            >
              <img
                :src="card.imageSmall"
                :alt="card.name"
                class="w-full aspect-[2.5/3.5] object-cover"
                loading="lazy"
              />
            </div>
          </div>
          <p class="text-xs text-muted-foreground">Click a card to add it to your binder.</p>
        </div>
      </div>
    </template>
  </div>
</template>
