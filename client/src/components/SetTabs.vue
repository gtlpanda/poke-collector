<script setup lang="ts">
import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CardGrid from "./CardGrid.vue";

// Add more sets here as they become available
// Verify set IDs via GET /api/sets
const SETS = [
  { label: "Perfect Order", setId: "me3" },
  { label: "Ascended Heroes", setId: "me2pt5" },
  { label: "Phantasmal Flames", setId: "me2" },
  { label: "Mega Evolution", setId: "me1" },
  { label: "Black Bolt", setId: "zsv10pt5" },
  { label: "White Flare", setId: "rsv10pt5" },
  { label: "Destined Rivals", setId: "sv10" },
  { label: "Journey Together", setId: "sv9" },
  { label: "Prismatic Evolutions", setId: "sv8pt5" },
  { label: "Surging Sparks", setId: "sv8" },
  { label: "Stellar Crown", setId: "sv7" },
  { label: "Shrouded Fable", setId: "sv6pt5" },
  { label: "Twilight Masquerade", setId: "sv6" },
  { label: "Temporal Forces", setId: "sv5" },
  { label: "Paldean Fates", setId: "sv4pt5" },
  { label: "Paradox Rift", setId: "sv4" },
  { label: "151", setId: "sv3pt5" },
  { label: "Obsidian Flames", setId: "sv3" },
  { label: "Paldea Evolved", setId: "sv2" },
  { label: "Scarlet & Violet", setId: "sv1" },
  // SWSH era
  { label: "Crown Zenith", setId: "swsh12pt5" },
  { label: "Silver Tempest", setId: "swsh12" },
  { label: "Lost Origin", setId: "swsh11" },
  { label: "Astral Radiance", setId: "swsh10" },
  { label: "Brilliant Stars", setId: "swsh9" },
  { label: "Fusion Strike", setId: "swsh8" },
  { label: "Celebrations", setId: "cel25" },
  { label: "Evolving Skies", setId: "swsh7" },
  { label: "Chilling Reign", setId: "swsh6" },
  { label: "Battle Styles", setId: "swsh5" },
  { label: "Shining Fates", setId: "swsh45" },
  { label: "Vivid Voltage", setId: "swsh4" },
  { label: "Champion's Path", setId: "swsh35" },
  { label: "Darkness Ablaze", setId: "swsh3" },
  { label: "Rebel Clash", setId: "swsh2" },
  { label: "Sword & Shield", setId: "swsh1" },
  // SM era
  { label: "Cosmic Eclipse", setId: "sm12" },
  { label: "Hidden Fates", setId: "sm115" },
  { label: "Unified Minds", setId: "sm11" },
  { label: "Unbroken Bonds", setId: "sm10" },
  { label: "Team Up", setId: "sm9" },
  { label: "Lost Thunder", setId: "sm8" },
  { label: "Dragon Majesty", setId: "sm75" },
  { label: "Celestial Storm", setId: "sm7" },
  { label: "Forbidden Light", setId: "sm6" },
  { label: "Ultra Prism", setId: "sm5" },
  { label: "Crimson Invasion", setId: "sm4" },
  { label: "Shining Legends", setId: "sm35" },
  { label: "Burning Shadows", setId: "sm3" },
  { label: "Guardians Rising", setId: "sm2" },
  { label: "Sun & Moon", setId: "sm1" },
  // XY era
  { label: "Evolutions", setId: "xy12" },
  { label: "Steam Siege", setId: "xy11" },
  { label: "Fates Collide", setId: "xy10" },
  { label: "Generations", setId: "g1" },
  { label: "BREAKpoint", setId: "xy9" },
  { label: "BREAKthrough", setId: "xy8" },
  { label: "Ancient Origins", setId: "xy7" },
  { label: "Roaring Skies", setId: "xy6" },
  { label: "Primal Clash", setId: "xy5" },
  // Promos
  { label: "SV Promos", setId: "svp" },
  { label: "SWSH Promos", setId: "swshp" },
  { label: "SM Promos", setId: "smp" },
  { label: "XY Promos", setId: "xyp" },
] as const;

const route = useRoute();
const querySet = route.query.set as string | undefined;
// If ?card= is present but ?set= is not, infer the set from the card ID prefix
const cardParam = route.query.card as string | undefined;
const inferredSet = !querySet && cardParam ? cardParam.split("-")[0] : undefined;
const initialSet = SETS.find((s) => s.setId === (querySet ?? inferredSet))?.setId ?? SETS[0].setId;
const activeSet = ref<string>(initialSet);

const activeLabel = computed(
  () => SETS.find((s) => s.setId === activeSet.value)?.label ?? SETS[0].label,
);

defineEmits<{
  requireAuth: [];
}>();
</script>

<template>
  <div>
    <Select v-model="activeSet">
      <SelectTrigger class="w-[260px] bg-muted/50">
        <SelectValue :placeholder="activeLabel" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="s in SETS" :key="s.setId" :value="s.setId">
          {{ s.label }}
        </SelectItem>
      </SelectContent>
    </Select>

    <div class="mt-4">
      <CardGrid
        :key="activeSet"
        :set-id="activeSet"
        @require-auth="$emit('requireAuth')"
      />
    </div>
  </div>
</template>
