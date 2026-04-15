<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useHead } from "@unhead/vue/legacy";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllReleases, daysUntil, timeAgo, countdown, type Release } from "@/lib/releases";
import { formatDate } from "@/lib/dates";

useSeo({
  title: "Release Timeline",
  description: "Upcoming and past Pokemon TCG set releases. Track launch dates for Mega Evolution and Scarlet & Violet era sets.",
  url: `${BASE_URL}/releases`,
});

const releases = getAllReleases();

const upcoming = computed(() => releases.filter((r) => r.status === "upcoming"));
const released = computed(() => releases.filter((r) => r.status === "released"));

// JSON-LD ItemList for upcoming releases
const releasesJsonLd = computed(() => JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Upcoming Pokemon TCG Releases",
  itemListElement: upcoming.value.map((r, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Event",
      name: r.name,
      startDate: r.date,
      location: { "@type": "VirtualLocation", url: `${BASE_URL}/releases` },
    },
  })),
}));

useHead({
  script: [{ type: "application/ld+json", innerHTML: releasesJsonLd }],
});

function seriesColor(series: string): string {
  if (series === "Mega Evolution") return "bg-purple-500/20 text-purple-400 border-amber-500/30";
  return "bg-sky-500/20 text-sky-400 border-sky-500/30";
}

</script>

<template>
  <div class="space-y-8">
    <div>
      <h2 class="text-2xl font-bold">Release Timeline</h2>
      <p class="text-muted-foreground mt-1">
        Upcoming and past Pokemon TCG set releases.
      </p>
    </div>

    <!-- Timeline -->
    <div class="relative">
      <!-- Vertical line -->
      <div class="absolute left-4 top-0 bottom-0 w-px bg-border/50" />

      <!-- Upcoming section -->
      <div v-if="upcoming.length > 0" class="mb-8">
        <h3 class="text-sm font-semibold text-muted-foreground uppercase tracking-wider ml-12 mb-4">
          Upcoming
        </h3>
        <div
          v-for="(release, i) in upcoming"
          :key="release.name"
          class="relative flex gap-4 pb-8 timeline-entry"
          :style="{ animationDelay: `${i * 80}ms` }"
        >
          <!-- Dot (pulsing amber for upcoming) -->
          <div class="relative z-10 flex-shrink-0 w-8 flex justify-center">
            <div class="w-3 h-3 rounded-full bg-purple-500 ring-4 ring-amber-500/20 animate-pulse" />
          </div>

          <!-- Content card -->
          <div class="flex-1 bg-card border border-border/50 rounded-lg p-4 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h4 class="font-semibold text-lg">{{ release.name }}</h4>
                <p class="text-sm text-muted-foreground">{{ formatDate(release.date) }}</p>
              </div>
              <div class="flex flex-col items-end gap-1.5">
                <Badge variant="outline" class="border" :class="seriesColor(release.series)">
                  {{ release.series }}
                </Badge>
                <span class="text-sm font-semibold text-purple-400">
                  {{ countdown(release.date) }}
                </span>
              </div>
            </div>

            <!-- Countdown bar -->
            <div class="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                class="h-full bg-purple-500/60 rounded-full transition-all duration-500"
                :style="{
                  width: `${Math.max(5, 100 - Math.min(100, daysUntil(release.date)))}%`,
                }"
              />
            </div>

            <!-- Products -->
            <div v-if="release.products" class="flex flex-wrap gap-1.5">
              <span
                v-for="p in release.products"
                :key="p"
                class="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
              >
                {{ p }}
              </span>
            </div>

            <!-- Notify CTA -->
            <a href="https://discord.gg/qxCfp8WthD" target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm" class="text-xs text-indigo-400 hover:text-indigo-300 mt-1 -ml-2">
                Get notified on Discord
              </Button>
            </a>
          </div>
        </div>
      </div>

      <!-- Released section -->
      <div>
        <h3 class="text-sm font-semibold text-muted-foreground uppercase tracking-wider ml-12 mb-4">
          Released
        </h3>
        <div
          v-for="(release, i) in released"
          :key="release.name"
          class="relative flex gap-4 pb-6 timeline-entry"
          :style="{ animationDelay: `${(upcoming.length + i) * 60}ms` }"
        >
          <!-- Dot (green check for released) -->
          <div class="relative z-10 flex-shrink-0 w-8 flex justify-center">
            <div class="w-3 h-3 rounded-full bg-green-500/80" />
          </div>

          <!-- Content card -->
          <div class="flex-1 bg-card/50 border border-border/30 rounded-lg p-4 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h4 class="font-semibold">{{ release.name }}</h4>
                <p class="text-xs text-muted-foreground">
                  {{ formatDate(release.date) }} · {{ timeAgo(release.date) }}
                </p>
              </div>
              <Badge variant="outline" class="border text-xs" :class="seriesColor(release.series)">
                {{ release.series }}
              </Badge>
            </div>

            <!-- Products -->
            <div v-if="release.products" class="flex flex-wrap gap-1.5">
              <span
                v-for="p in release.products"
                :key="p"
                class="text-xs px-2 py-0.5 rounded-full bg-muted/50 text-muted-foreground"
              >
                {{ p }}
              </span>
            </div>

            <!-- Browse link -->
            <RouterLink
              v-if="release.setId"
              :to="`/collect?set=${release.setId}`"
              class="text-xs text-emerald-400 hover:text-emerald-300 inline-block mt-1"
            >
              Browse chase cards →
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes timelineEntry {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}
.timeline-entry { animation: timelineEntry 0.4s ease-out both; }
@media (prefers-reduced-motion: reduce) { .timeline-entry { animation: none; } }
</style>
