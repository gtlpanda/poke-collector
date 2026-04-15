<script setup lang="ts">
import { computed } from "vue";
import type { PokemonCard } from "@/lib/types";

const props = defineProps<{
  cards: (PokemonCard | null)[];  // exactly 9 slots
  pageNumber: number;
  editable?: boolean;
}>();

defineEmits<{
  slotClick: [index: number];
  removeCard: [index: number];
}>();

const SLOTS = 9;
const slots = computed(() => {
  const result: (PokemonCard | null)[] = [];
  for (let i = 0; i < SLOTS; i++) {
    result.push(props.cards[i] ?? null);
  }
  return result;
});
</script>

<template>
  <div class="binder-page">
    <!-- Binder texture background -->
    <div class="binder-surface">
      <div class="binder-grid">
        <div
          v-for="(card, i) in slots"
          :key="i"
          class="binder-pocket"
          :class="{ 'binder-pocket-filled': card, 'cursor-pointer': card || editable }"
          @click="card ? $emit('slotClick', i) : editable ? $emit('slotClick', i) : undefined"
        >
          <!-- Card in pocket -->
          <div v-if="card" class="binder-card-wrapper">
            <img
              :src="card.imageLarge || card.imageSmall"
              :alt="card.name"
              class="binder-card-img"
              loading="lazy"
            />
            <!-- Remove button (edit mode) -->
            <button
              v-if="editable"
              class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity z-10"
              @click.stop="$emit('removeCard', i)"
            >
              x
            </button>
          </div>
          <!-- Empty pocket -->
          <div v-else class="binder-pocket-empty">
            <span v-if="editable" class="text-[10px] text-muted-foreground/30">+</span>
          </div>
        </div>
      </div>
      <!-- Page number -->
      <div class="text-center mt-3 text-xs text-muted-foreground/40">
        Page {{ pageNumber }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.binder-page {
  perspective: 1200px;
}

.binder-surface {
  background: linear-gradient(135deg, oklch(0.15 0.02 290) 0%, oklch(0.12 0.015 280) 100%);
  border: 1px solid oklch(1 0 0 / 0.08);
  border-radius: 12px;
  padding: 20px;
  box-shadow:
    inset 0 1px 0 oklch(1 0 0 / 0.05),
    0 4px 20px oklch(0 0 0 / 0.3);
}

.binder-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.binder-pocket {
  aspect-ratio: 2.5 / 3.5;
  border-radius: 6px;
  border: 1px solid oklch(1 0 0 / 0.06);
  background: oklch(0.1 0.01 290 / 0.5);
  position: relative;
  overflow: hidden;
  transition: border-color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.binder-pocket:hover {
  border-color: oklch(1 0 0 / 0.12);
}

.binder-pocket-filled {
  border-color: oklch(1 0 0 / 0.1);
  background: transparent;
  transition: border-color 0.2s, transform 0.2s ease-out;
}

.binder-pocket-filled:hover {
  border-color: oklch(0.7 0.15 300 / 0.4);
  transform: scale(1.03);
  z-index: 1;
}

.binder-card-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  group: true;
}

.binder-card-wrapper:hover .absolute {
  opacity: 1;
}

.binder-card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
}

.binder-pocket-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

@media (prefers-reduced-motion: reduce) {
  .binder-page { perspective: none; }
}
</style>
