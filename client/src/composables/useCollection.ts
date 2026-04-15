import { ref, computed, watch, type Ref } from "vue";
import type { CardStatus } from "@/lib/collection-api";
import * as collectionApi from "@/lib/collection-api";
import { useAuth } from "./useAuth";

export type { CardStatus };

export function useCollection(setId: Ref<string>) {
  const statuses = ref<Record<string, CardStatus>>({});
  const loading = ref(false);
  const { user } = useAuth();

  async function load() {
    if (!setId.value || !user.value) {
      statuses.value = {};
      return;
    }
    loading.value = true;
    try {
      statuses.value = await collectionApi.fetchCollectionStatuses(setId.value);
    } catch {
      statuses.value = {};
    } finally {
      loading.value = false;
    }
  }

  const inflight = new Set<string>();

  async function toggleStatus(cardId: string, status: CardStatus) {
    if (inflight.has(cardId)) return;
    inflight.add(cardId);
    const current = statuses.value[cardId];

    if (current === status) {
      // Toggle off
      delete statuses.value[cardId];
      statuses.value = { ...statuses.value }; // trigger reactivity
      try {
        await collectionApi.removeCardStatus(cardId);
      } catch {
        statuses.value = { ...statuses.value, [cardId]: status };
      } finally {
        inflight.delete(cardId);
      }
    } else {
      // Set new status (optimistic)
      statuses.value = { ...statuses.value, [cardId]: status };
      try {
        await collectionApi.setCardStatus(cardId, status);
      } catch {
        if (current) {
          statuses.value = { ...statuses.value, [cardId]: current };
        } else {
          const copy = { ...statuses.value };
          delete copy[cardId];
          statuses.value = copy;
        }
      } finally {
        inflight.delete(cardId);
      }
    }
  }

  const ownedCount = computed(
    () => Object.values(statuses.value).filter((s) => s === "owned").length
  );
  const wishlistCount = computed(
    () => Object.values(statuses.value).filter((s) => s === "wishlist").length
  );

  // Reload when user or set changes
  watch([user, setId], load, { immediate: true });

  return { statuses, loading, toggleStatus, ownedCount, wishlistCount, reload: load };
}
