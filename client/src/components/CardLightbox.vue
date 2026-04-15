<script setup lang="ts">
import { ref, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PokemonCard } from "@/lib/types";
import { useAuth } from "@/composables/useAuth";
import { rarityBadgeColor } from "@/lib/rarity";
import { fetchCardStats, type CardCommunityStats } from "@/lib/api";
import * as alertApi from "@/lib/alert-api";

const router = useRouter();
const route = useRoute();

const { user } = useAuth();

const alertTarget = ref<string>("");
const existingAlert = ref<alertApi.PriceAlert | null>(null);
const alertSaving = ref(false);
const alertMessage = ref<string | null>(null);
const communityStats = ref<CardCommunityStats | null>(null);

const props = defineProps<{
  card: PokemonCard | null;
  open: boolean;
}>();

defineEmits<{
  "update:open": [value: boolean];
}>();

// URL sync: update ?card= query param when lightbox opens/closes
// Track if we've ever opened so we don't strip ?card= on initial mount
const hasOpened = ref(false);
watch(() => [props.open, props.card] as const, ([open, card]) => {
  if (open) hasOpened.value = true;
  const currentCard = route.query.card as string | undefined;
  if (open && card) {
    if (currentCard !== card.id) {
      router.replace({ query: { ...route.query, card: card.id } });
    }
  } else if (!open && currentCard && hasOpened.value) {
    // Only remove ?card= if user explicitly closed the lightbox (not on initial mount)
    const { card: _, ...rest } = route.query;
    router.replace({ query: rest });
  }
});

const linkCopied = ref(false);

function copyLink() {
  const url = new URL(window.location.href);
  if (props.card) url.searchParams.set("card", props.card.id);
  navigator.clipboard.writeText(url.toString()).then(() => {
    linkCopied.value = true;
    setTimeout(() => (linkCopied.value = false), 2000);
  }).catch(() => { /* clipboard not available */ });
}

// Holo tilt for large card image
const tiltX = ref(0);
const tiltY = ref(0);
const holoX = ref(50);
const holoY = ref(50);
const isHovering = ref(false);
const cardImageRef = ref<HTMLElement | null>(null);
const entered = ref(false);

// Reset entrance animation + load alert when dialog opens
watch(() => props.open, async (open) => {
  if (open) {
    entered.value = false;
    setTimeout(() => (entered.value = true), 50);

    // Load community stats for this card
    communityStats.value = null;
    if (props.card) {
      fetchCardStats(props.card.id).then((s) => (communityStats.value = s)).catch(() => {});
    }

    // Load existing alert for this card
    existingAlert.value = null;
    alertTarget.value = "";
    alertMessage.value = null;
    if (user.value && props.card) {
      try {
        existingAlert.value = await alertApi.getAlertForCard(props.card.id);
        if (existingAlert.value) {
          alertTarget.value = existingAlert.value.targetPrice.toFixed(2);
        }
      } catch {
        alertMessage.value = "Couldn't load existing alert";
        setTimeout(() => (alertMessage.value = null), 2000);
      }
    }
  }
});

async function saveAlert() {
  if (!props.card || alertSaving.value) return;
  const price = parseFloat(alertTarget.value);
  if (isNaN(price) || price <= 0) {
    alertMessage.value = "Enter a price above $0";
    setTimeout(() => (alertMessage.value = null), 2000);
    return;
  }

  alertSaving.value = true;
  try {
    existingAlert.value = await alertApi.createAlert(props.card.id, price);
    alertMessage.value = `Alert set for $${price.toFixed(2)}`;
    setTimeout(() => (alertMessage.value = null), 2000);
  } catch {
    alertMessage.value = "Failed to set alert";
    setTimeout(() => (alertMessage.value = null), 2000);
  } finally {
    alertSaving.value = false;
  }
}

async function removeAlert() {
  if (!props.card || alertSaving.value) return;
  alertSaving.value = true;
  try {
    await alertApi.deleteAlert(props.card.id);
    existingAlert.value = null;
    alertTarget.value = "";
    alertMessage.value = "Alert removed";
    setTimeout(() => (alertMessage.value = null), 2000);
  } catch {
    alertMessage.value = "Failed to remove alert";
    setTimeout(() => (alertMessage.value = null), 2000);
  } finally {
    alertSaving.value = false;
  }
}

function handleMouseMove(e: MouseEvent) {
  if (!cardImageRef.value) return;
  const rect = cardImageRef.value.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  tiltX.value = (y - 0.5) * -12;
  tiltY.value = (x - 0.5) * 12;
  holoX.value = x * 100;
  holoY.value = y * 100;
  isHovering.value = true;
}

function handleMouseLeave() {
  tiltX.value = 0;
  tiltY.value = 0;
  holoX.value = 50;
  holoY.value = 50;
  isHovering.value = false;
}

</script>

<template>
  <Dialog :open="props.open" @update:open="$emit('update:open', $event)">
    <DialogContent
      v-if="props.card"
      class="sm:max-w-xl p-0 bg-card border-border/50 max-h-[90vh] overflow-y-auto"
    >
      <!-- Card image with holo tilt -->
      <div
        ref="cardImageRef"
        class="p-4 lightbox-perspective"
        @mousemove="handleMouseMove"
        @mouseleave="handleMouseLeave"
      >
        <div
          class="relative rounded-lg overflow-hidden"
          :class="entered ? 'lightbox-card-entered' : 'lightbox-card-entering'"
          :style="{
            transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
            transition: isHovering ? 'transform 0.1s ease-out' : 'transform 0.4s ease-out',
          }"
        >
          <img
            :src="props.card.imageLarge || props.card.imageSmall"
            :alt="`${props.card.name} - ${props.card.rarity}`"
            class="w-full rounded-lg"
          />
          <!-- Holo overlay -->
          <div
            v-if="isHovering"
            class="absolute inset-0 rounded-lg pointer-events-none"
            :style="{
              background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,0.2) 0%, rgba(120,200,255,0.1) 25%, rgba(200,120,255,0.1) 50%, rgba(255,200,120,0.06) 75%, transparent 100%)`,
              mixBlendMode: 'overlay',
            }"
          />
          <!-- Edge glow on hover -->
          <div
            v-if="isHovering"
            class="absolute inset-0 rounded-lg pointer-events-none"
            :style="{
              boxShadow: `0 0 30px rgba(120, 200, 255, 0.15), 0 0 60px rgba(200, 120, 255, 0.08)`,
            }"
          />
        </div>
      </div>

      <!-- Card details with stagger entrance -->
      <div class="px-4 pb-4 space-y-2" :class="entered ? 'lightbox-details-entered' : 'lightbox-details-entering'">
        <DialogTitle class="text-lg font-bold">
          {{ props.card.name }}
        </DialogTitle>
        <DialogDescription class="sr-only">
          Details for {{ props.card.name }}
        </DialogDescription>
        <div class="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            class="border badge-shimmer"
            :class="rarityBadgeColor(props.card.rarity)"
          >
            {{ props.card.rarity }}
          </Badge>
          <span v-if="props.card.hp" class="text-sm text-muted-foreground">
            {{ props.card.hp }} HP
          </span>
        </div>
        <p v-if="props.card.artist" class="text-sm text-muted-foreground">
          Illustrated by {{ props.card.artist }}
        </p>
        <div class="flex items-center justify-between">
          <p class="text-xs text-muted-foreground">
            #{{ props.card.number }} · {{ props.card.setName }}
          </p>
          <button
            class="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            @click.stop="copyLink"
          >
            {{ linkCopied ? 'Copied!' : 'Copy Link' }}
          </button>
        </div>

        <!-- Community stats -->
        <div v-if="communityStats && (communityStats.owned > 0 || communityStats.wishlisted > 0)" class="flex items-center gap-4 text-xs text-muted-foreground">
          <span v-if="communityStats.owned > 0">
            <span class="text-green-400 font-medium">{{ communityStats.owned }}</span> {{ communityStats.owned === 1 ? 'member owns' : 'members own' }} this card
          </span>
          <span v-if="communityStats.wishlisted > 0">
            <span class="text-pink-400 font-medium">{{ communityStats.wishlisted }}</span> wishlisted
          </span>
        </div>

        <!-- TCGplayer prices -->
        <div v-if="props.card.tcgplayer?.prices" class="pt-2 border-t border-border/30">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs text-muted-foreground">TCGplayer Prices</span>
            <a
              v-if="props.card.tcgplayer.url"
              :href="props.card.tcgplayer.url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-xs text-indigo-400 hover:text-indigo-300"
              @click.stop
            >
              View on TCGplayer
            </a>
          </div>
          <div class="grid grid-cols-4 gap-2 text-center">
            <div v-if="props.card.tcgplayer.prices.low != null" class="space-y-0.5">
              <p class="text-xs text-muted-foreground uppercase tracking-wider">Low</p>
              <p class="text-sm font-medium">${{ props.card.tcgplayer.prices.low.toFixed(2) }}</p>
            </div>
            <div v-if="props.card.tcgplayer.prices.market != null" class="space-y-0.5">
              <p class="text-xs text-muted-foreground uppercase tracking-wider">Market</p>
              <p class="text-sm font-semibold text-emerald-400">${{ props.card.tcgplayer.prices.market.toFixed(2) }}</p>
            </div>
            <div v-if="props.card.tcgplayer.prices.mid != null" class="space-y-0.5">
              <p class="text-xs text-muted-foreground uppercase tracking-wider">Mid</p>
              <p class="text-sm font-medium">${{ props.card.tcgplayer.prices.mid.toFixed(2) }}</p>
            </div>
            <div v-if="props.card.tcgplayer.prices.high != null" class="space-y-0.5">
              <p class="text-xs text-muted-foreground uppercase tracking-wider">High</p>
              <p class="text-sm font-medium text-muted-foreground">${{ props.card.tcgplayer.prices.high.toFixed(2) }}</p>
            </div>
          </div>
          <p v-if="props.card.tcgplayer.updatedAt" class="text-xs text-muted-foreground mt-1.5">
            Updated {{ props.card.tcgplayer.updatedAt }}
          </p>

        </div>

        <!-- Price Alert (always visible for logged-in users) -->
        <div v-if="user">
          <div class="pt-3 border-t border-border/30">
            <div v-if="existingAlert" class="flex items-center gap-2">
              <span class="text-xs text-muted-foreground">Alert at</span>
              <span class="text-sm font-semibold text-purple-400">${{ existingAlert.targetPrice.toFixed(2) }}</span>
              <span v-if="props.card.tcgplayer?.prices?.market != null" class="text-xs text-muted-foreground">(market: ${{ props.card.tcgplayer.prices.market.toFixed(2) }})</span>
              <button
                class="ml-auto text-xs text-muted-foreground hover:text-destructive transition-colors"
                :disabled="alertSaving"
                @click.stop="removeAlert"
              >
                Remove
              </button>
            </div>
            <div v-else class="flex items-center gap-2">
              <span class="text-xs text-muted-foreground whitespace-nowrap">Price alert $</span>
              <input
                v-model="alertTarget"
                type="number"
                step="0.01"
                min="0.01"
                max="100000"
                placeholder="0.00"
                class="w-20 h-8 px-2 text-sm bg-muted/50 border border-border/50 rounded text-foreground focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 focus:outline-none"
                @click.stop
                @keydown.enter.stop="saveAlert"
              />
              <Button
                size="sm"
                class="h-8 px-3 text-xs bg-purple-600 hover:bg-purple-500 text-white"
                :disabled="alertSaving || !alertTarget"
                @click.stop="saveAlert"
              >
                Set Alert
              </Button>
            </div>
            <p v-if="alertMessage" class="text-xs mt-1" :class="alertMessage.includes('Failed') || alertMessage.includes('Enter') ? 'text-destructive' : 'text-emerald-400'">
              {{ alertMessage }}
            </p>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
.lightbox-perspective {
  perspective: 1000px;
}

/* Card image entrance — scale up with slight rotation */
.lightbox-card-entering {
  opacity: 0;
  transform: perspective(1000px) scale(0.8) rotateY(-8deg) !important;
}

.lightbox-card-entered {
  animation: lightboxCardEnter 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes lightboxCardEnter {
  from {
    opacity: 0;
    transform: perspective(1000px) scale(0.8) rotateY(-8deg);
  }
  to {
    opacity: 1;
    transform: perspective(1000px) scale(1) rotateY(0deg);
  }
}

/* Details stagger in after card */
.lightbox-details-entering {
  opacity: 0;
  transform: translateY(10px);
}

.lightbox-details-entered {
  animation: lightboxDetailsEnter 0.4s ease-out 0.2s forwards;
  opacity: 0;
}

@keyframes lightboxDetailsEnter {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Badge shimmer (same as CardItem) */
.badge-shimmer {
  position: relative;
  overflow: hidden;
}

.badge-shimmer::after {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.15) 50%,
    transparent 100%
  );
  animation: shimmerSweep 3.5s ease-in-out infinite;
}

@keyframes shimmerSweep {
  0%, 85% { left: -100%; }
  100% { left: 200%; }
}

@media (prefers-reduced-motion: reduce) {
  .lightbox-card-entered,
  .lightbox-details-entered { animation: none; opacity: 1; transform: none; }
  .lightbox-card-entering { opacity: 1; transform: none !important; }
  .lightbox-details-entering { opacity: 1; transform: none; }
  .badge-shimmer::after { animation: none; }
}
</style>
