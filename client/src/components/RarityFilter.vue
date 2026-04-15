<script setup lang="ts">
import { computed } from "vue";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PokemonCard, RarityFilter } from "@/lib/types";
import { rarityLabel } from "@/lib/rarity";

const props = defineProps<{
  modelValue: RarityFilter;
  disabled?: boolean;
  cards: PokemonCard[];
  filteredCount: number;
}>();

defineEmits<{
  "update:modelValue": [value: RarityFilter];
}>();

function rarityActiveColor(rarity: string): string {
  if (rarity === "Illustration Rare") return "data-[state=on]:bg-emerald-500/20 data-[state=on]:text-emerald-400";
  if (rarity.includes("Illustration")) return "data-[state=on]:bg-amber-500/20 data-[state=on]:text-amber-400";
  if (rarity.includes("Art")) return "data-[state=on]:bg-purple-500/20 data-[state=on]:text-purple-400";
  if (rarity.includes("Hyper")) return "data-[state=on]:bg-sky-500/20 data-[state=on]:text-sky-400";
  if (rarity.includes("ACE SPEC")) return "data-[state=on]:bg-rose-500/20 data-[state=on]:text-rose-400";
  if (rarity.includes("Shiny")) return "data-[state=on]:bg-sky-500/20 data-[state=on]:text-sky-400";
  if (rarity.includes("Black White")) return "data-[state=on]:bg-foreground/10 data-[state=on]:text-foreground";
  if (rarity === "Ultra Rare" || rarity === "Double Rare") return "data-[state=on]:bg-purple-500/20 data-[state=on]:text-purple-400";
  if (rarity.includes("Rainbow") || rarity.includes("Secret")) return "data-[state=on]:bg-sky-500/20 data-[state=on]:text-sky-400";
  if (rarity.includes("Ultra") || rarity.includes("GX") || rarity.includes("EX")) return "data-[state=on]:bg-purple-500/20 data-[state=on]:text-purple-400";
  if (rarity.includes("VSTAR") || rarity.includes("VMAX") || rarity.includes("V")) return "data-[state=on]:bg-amber-500/20 data-[state=on]:text-amber-400";
  if (rarity.includes("Radiant") || rarity.includes("Amazing")) return "data-[state=on]:bg-emerald-500/20 data-[state=on]:text-emerald-400";
  if (rarity.includes("Prism")) return "data-[state=on]:bg-amber-500/20 data-[state=on]:text-amber-400";
  if (rarity.includes("Shining")) return "data-[state=on]:bg-emerald-500/20 data-[state=on]:text-emerald-400";
  if (rarity.includes("BREAK")) return "data-[state=on]:bg-sky-500/20 data-[state=on]:text-sky-400";
  if (rarity === "Promo") return "data-[state=on]:bg-rose-500/20 data-[state=on]:text-rose-400";
  return "";
}

const availableRarities = computed(() => {
  const seen = new Set<string>();
  for (const card of props.cards) {
    seen.add(card.rarity);
  }
  return Array.from(seen).sort();
});
</script>

<template>
  <div class="flex items-center gap-3 flex-wrap">
    <ToggleGroup
      type="single"
      :model-value="modelValue"
      @update:model-value="
        (val) => {
          if (val) $emit('update:modelValue', val as RarityFilter);
        }
      "
      class="gap-1"
    >
      <ToggleGroupItem
        value="all"
        :disabled="disabled"
        class="px-3 h-11 text-sm min-w-[44px]"
      >
        All
      </ToggleGroupItem>
      <ToggleGroupItem
        v-for="rarity in availableRarities"
        :key="rarity"
        :value="rarity"
        :disabled="disabled"
        class="px-3 h-11 text-sm min-w-[44px]"
        :class="rarityActiveColor(rarity)"
      >
        {{ rarityLabel(rarity) }}
      </ToggleGroupItem>
    </ToggleGroup>
    <span class="text-sm text-muted-foreground">
      {{ filteredCount }} {{ filteredCount === 1 ? "card" : "cards" }}
    </span>
  </div>
</template>
