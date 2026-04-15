import { ref, watch, computed, type Ref } from "vue";
import type { PokemonCard, RarityFilter } from "@/lib/types";
import { fetchCards } from "@/lib/api";

export function useCards(setId: Ref<string>) {
  const cards = ref<PokemonCard[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const activeRarity = ref<RarityFilter>("all");

  const filteredCards = computed(() => {
    if (activeRarity.value === "all") return cards.value;
    return cards.value.filter((c) => c.rarity === activeRarity.value);
  });

  async function load() {
    if (!setId.value) return;
    loading.value = true;
    error.value = null;
    try {
      cards.value = await fetchCards(setId.value);
    } catch (e) {
      error.value = e instanceof Error ? e.message : "Unknown error";
    } finally {
      loading.value = false;
    }
  }

  watch(setId, load, { immediate: true });

  return { cards, filteredCards, loading, error, activeRarity, reload: load };
}
