<script setup lang="ts">
import { ref } from "vue";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DISCORD_URL } from "@/lib/links";

useSeo({
  title: "Community Drops",
  description:
    "Real Pokemon TCG drops from the community Discord. See what collectors are pulling.",
  url: `${BASE_URL}/testimonials`,
});

interface Drop {
  image: string;
  user: string;
  caption: string;
  date: string;
}

const drops: Drop[] = [
  { image: "/testimonials/drop-16.webp", user: "SSLUCKYDONKEY", caption: "Amazon order placed, $118.80", date: "4/9/26" },
  { image: "/testimonials/drop-17.webp", user: "Sabrina", caption: "THANK YOU BASED ALERTS", date: "4/9/26" },
  { image: "/testimonials/drop-18.webp", user: "Cassidy", caption: "Last night! 2 items from Walmart", date: "4/9/26" },
  { image: "/testimonials/drop-19.webp", user: "Sabrina", caption: "Walmart delivery, 3 items arriving Wed", date: "4/8/26" },
  { image: "/testimonials/drop-20.webp", user: "sarah", caption: "Perfect Order 3Pk Blister for $5.97 at Walmart", date: "4/8/26" },
  { image: "/testimonials/drop-21.webp", user: "SSLUCKYDONKEY", caption: "5x Mega Evolution-Ascended Heroes Mini Tins, $53.55", date: "4/8/26" },
  { image: "/testimonials/drop-01.webp", user: "depressedgary", caption: "Hell yeah, two Target preorders at $64.94 each", date: "4/7/26" },
  { image: "/testimonials/drop-02.webp", user: "Wally West", caption: "Massive haul day, every set represented", date: "4/6/26" },
  { image: "/testimonials/drop-03.webp", user: "depressedgary", caption: "How we ended the night", date: "4/3/26" },
  { image: "/testimonials/drop-04.webp", user: "SSLUCKYDONKEY", caption: "Prismatic Evolutions ETBs secured", date: "4/3/26" },
  { image: "/testimonials/drop-05.webp", user: "Tyler", caption: "Double drop from Target, $35.53 each", date: "4/3/26" },
  { image: "/testimonials/drop-06.webp", user: "Wally West", caption: "Ascended Heroes + Mega Evolution + Prismatic", date: "3/31/26" },
  { image: "/testimonials/drop-07.webp", user: "DaVision", caption: "Perfect Order packs + One Piece", date: "3/31/26" },
  { image: "/testimonials/drop-08.webp", user: "DaVision", caption: "Perfect Order ETBs on launch day", date: "3/27/26" },
  { image: "/testimonials/drop-09.webp", user: "SSLUCKYDONKEY", caption: "Three orders placed, all shipping", date: "3/26/26" },
  { image: "/testimonials/drop-10.webp", user: "sarah", caption: "All thanks to the Alerts. $19.97", date: "3/26/26" },
  { image: "/testimonials/drop-11.webp", user: "Darknorth", caption: "5x Prismatic Evolutions ETBs from Walmart", date: "3/26/26" },
  { image: "/testimonials/drop-12.webp", user: "Cassidy", caption: "3x Perfect Order ETBs, $165", date: "3/26/26" },
  { image: "/testimonials/drop-13.webp", user: "Tyler", caption: "5 items arriving Saturday", date: "3/26/26" },
  { image: "/testimonials/drop-14.webp", user: "depressedgary", caption: "Nice, 4x Ascended Heroes from Five Below", date: "3/26/26" },
  { image: "/testimonials/drop-15.webp", user: "Orion", caption: "Dragon Ball Super pre-order secured", date: "3/25/26" },
];

const selectedDrop = ref<Drop | null>(null);
const lightboxOpen = ref(false);

function openDrop(drop: Drop) {
  selectedDrop.value = drop;
  lightboxOpen.value = true;
}
</script>

<template>
  <div class="space-y-8">
    <div>
      <h2 class="text-2xl font-bold">Community Drops</h2>
      <p class="text-muted-foreground mt-1">
        Real hits from the community<template v-if="DISCORD_URL">
        <a
          :href="DISCORD_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="text-indigo-400 hover:text-indigo-300"
        > Discord</a></template>.
        Join and share yours.
      </p>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      <div
        v-for="(drop, i) in drops"
        :key="i"
        class="group cursor-pointer rounded-lg overflow-hidden border border-border/50 bg-card transition-all duration-200 hover:shadow-lg hover:shadow-black/20 hover:border-border card-entrance"
        :style="{ animationDelay: `${i * 50}ms` }"
        @click="openDrop(drop)"
      >
        <div class="aspect-square overflow-hidden">
          <img
            :src="drop.image"
            :alt="`${drop.user}'s drop`"
            class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        </div>
        <div class="p-3 space-y-1">
          <p class="text-sm font-semibold truncate">{{ drop.user }}</p>
          <p class="text-sm text-muted-foreground truncate">{{ drop.caption }}</p>
          <p class="text-xs text-muted-foreground">{{ drop.date }}</p>
        </div>
      </div>
    </div>

    <div v-if="DISCORD_URL" class="text-center">
      <a :href="DISCORD_URL" target="_blank" rel="noopener noreferrer">
        <Button variant="outline" size="default" class="gap-1.5 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
          Join the Discord
        </Button>
      </a>
    </div>

    <!-- Lightbox -->
    <Dialog v-model:open="lightboxOpen">
      <DialogContent
        v-if="selectedDrop"
        class="max-w-2xl p-0 overflow-hidden bg-card border-border/50"
      >
        <div class="p-4">
          <img
            :src="selectedDrop.image"
            :alt="`${selectedDrop.user}'s drop`"
            class="w-full rounded-lg"
          />
        </div>
        <div class="px-4 pb-4 space-y-1">
          <p class="font-semibold">{{ selectedDrop.user }}</p>
          <p class="text-sm text-muted-foreground">{{ selectedDrop.caption }}</p>
          <p class="text-xs text-muted-foreground">{{ selectedDrop.date }}</p>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
@keyframes cardEntrance {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.card-entrance { animation: cardEntrance 0.4s ease-out both; }
@media (prefers-reduced-motion: reduce) { .card-entrance { animation: none; } }
</style>
