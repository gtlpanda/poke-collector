<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PokemonCard } from "@/lib/types";
import type { CardStatus } from "@/lib/collection-api";
import { rarityBadgeColor, rarityLabel } from "@/lib/rarity";

const props = defineProps<{
  card: PokemonCard;
  index: number;
  status?: CardStatus;
  loggedIn: boolean;
}>();

const emit = defineEmits<{
  select: [card: PokemonCard];
  toggleStatus: [cardId: string, status: CardStatus];
  requireAuth: [];
}>();

function handleToggle(status: CardStatus) {
  if (!props.loggedIn) {
    emit("requireAuth");
    return;
  }
  emit("toggleStatus", props.card.id, status);
}

const imageLoaded = ref(false);
const imageError = ref(false);

// 3D Holographic tilt
const cardRef = ref<HTMLElement | null>(null);
const tiltX = ref(0);
const tiltY = ref(0);
const holoX = ref(50);
const holoY = ref(50);
const isHovering = ref(false);

function handleMouseMove(e: MouseEvent) {
  if (!cardRef.value) return;
  const rect = cardRef.value.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;

  // Only tilt when mouse is over the image area (top ~75% of card)
  if (y > 0.75) {
    tiltX.value = 0;
    tiltY.value = 0;
    isHovering.value = false;
    return;
  }

  tiltX.value = (y - 0.5) * -8;
  tiltY.value = (x - 0.5) * 8;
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

// Sparkle particles for SIR/SAR
const sparkles = ref<{ id: number; x: number; y: number; delay: number; size: number }[]>([]);
let sparkleId = 0;

function generateSparkles() {
  const rarity = props.card.rarity;
  if (!rarity.includes("Illustration") && !rarity.includes("Art") && !rarity.includes("Hyper")) return;

  const count = rarity.includes("Special") || rarity.includes("Hyper") ? 6 : 3;
  sparkles.value = Array.from({ length: count }, () => ({
    id: sparkleId++,
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 4,
    size: 2 + Math.random() * 3,
  }));
}

onMounted(generateSparkles);

function rarityGlow(rarity: string): string {
  if (rarity === "Illustration Rare") return "rgba(16, 185, 129, 0.15)";
  if (rarity.includes("Illustration")) return "rgba(245, 158, 11, 0.15)";
  if (rarity.includes("Art")) return "rgba(168, 85, 247, 0.15)";
  if (rarity.includes("Hyper")) return "rgba(56, 189, 248, 0.15)";
  return "transparent";
}
</script>

<template>
  <div
    ref="cardRef"
    class="card-perspective card-entrance"
    :style="{ animationDelay: `${index * 50}ms` }"
    @mousemove="handleMouseMove"
    @mouseleave="handleMouseLeave"
  >
    <Card
      class="overflow-hidden border-border/50 cursor-pointer transition-shadow duration-300 relative"
      :class="{
        'owned-glow': status === 'owned',
        'wishlist-glow': status === 'wishlist',
      }"
      :style="{
        transform: `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
        transition: isHovering ? 'transform 0.1s ease-out' : 'transform 0.4s ease-out',
      }"
      @click="$emit('select', card)"
    >
      <CardContent class="p-2 relative">
        <div class="w-full aspect-[2.5/3.5] rounded bg-muted relative overflow-hidden">
          <img
            v-if="!imageError"
            :src="props.card.imageSmall"
            :alt="`${props.card.name} - ${props.card.rarity}`"
            class="absolute inset-0 w-full h-full object-cover rounded transition-opacity duration-300"
            :class="imageLoaded ? 'opacity-100' : 'opacity-0'"
            @load="imageLoaded = true"
            @error="imageError = true"
          />
          <div
            v-if="!imageLoaded && !imageError"
            class="absolute inset-0 animate-pulse bg-muted"
          />
          <div
            v-if="imageError"
            class="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm"
          >
            Image unavailable
          </div>

          <!-- Holographic overlay -->
          <div
            v-if="isHovering && imageLoaded"
            class="absolute inset-0 rounded pointer-events-none holo-overlay"
            :style="{
              background: `radial-gradient(circle at ${holoX}% ${holoY}%, rgba(255,255,255,0.15) 0%, rgba(120,200,255,0.08) 25%, rgba(200,120,255,0.08) 50%, rgba(255,200,120,0.05) 75%, transparent 100%)`,
            }"
          />

          <!-- Rarity sparkle particles -->
          <div
            v-for="s in sparkles"
            :key="s.id"
            class="sparkle"
            :style="{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: `${s.delay}s`,
              '--sparkle-color': rarityGlow(card.rarity),
            }"
          />
        </div>
      </CardContent>
      <CardFooter class="flex flex-col items-start gap-1.5 p-3 pt-0">
        <div class="flex items-center justify-between w-full">
          <p class="font-semibold text-sm truncate">{{ props.card.name }} <span class="text-muted-foreground font-normal">#{{ props.card.number }}</span></p>
          <span
            v-if="props.card.tcgplayer?.prices?.market != null"
            class="text-xs font-semibold text-emerald-400 whitespace-nowrap ml-1"
          >
            ${{ props.card.tcgplayer.prices.market.toFixed(2) }}
          </span>
        </div>
        <div class="flex items-center justify-between w-full">
          <div class="flex items-center gap-1.5">
            <Badge
              variant="outline"
              class="text-xs border badge-shimmer"
              :class="rarityBadgeColor(props.card.rarity)"
              :aria-label="props.card.rarity"
            >
              {{ rarityLabel(props.card.rarity) }}
            </Badge>
            <Badge
              v-if="status === 'owned'"
              class="text-xs bg-green-500/20 text-green-400 border-green-500/30 badge-shimmer"
              variant="outline"
            >
              Owned
            </Badge>
            <Badge
              v-if="status === 'wishlist'"
              class="text-xs bg-pink-500/20 text-pink-400 border-pink-500/30 badge-shimmer"
              variant="outline"
            >
              Want
            </Badge>
          </div>
          <div class="flex gap-1" @click.stop>
            <Button
              variant="ghost"
              size="icon-sm"
              class="h-7 w-7 rounded-full"
              :class="status === 'owned'
                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
              :aria-label="status === 'owned' ? 'Remove from owned' : 'Mark as owned'"
              @click="handleToggle('owned')"
            >
              ✓
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              class="h-7 w-7 rounded-full"
              :class="status === 'wishlist'
                ? 'bg-pink-500/20 text-pink-400 hover:bg-pink-500/30'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
              :aria-label="status === 'wishlist' ? 'Remove from wishlist' : 'Add to wishlist'"
              @click="handleToggle('wishlist')"
            >
              ♥
            </Button>
          </div>
        </div>
      </CardFooter>
    </Card>
  </div>
</template>

<style scoped>
/* Perspective container */
.card-perspective {
  perspective: 800px;
  transform-style: preserve-3d;
}

/* Card entrance animation */
@keyframes cardEntrance {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.card-entrance {
  animation: cardEntrance 0.4s ease-out both;
}

/* Holographic overlay shimmer */
.holo-overlay {
  mix-blend-mode: overlay;
  z-index: 10;
}

/* Owned card glow pulse */
.owned-glow {
  animation: glowPulseGreen 2.5s ease-in-out infinite;
}

@keyframes glowPulseGreen {
  0%, 100% { box-shadow: 0 0 8px rgba(34, 197, 94, 0.3), inset 0 0 8px rgba(34, 197, 94, 0.05); }
  50% { box-shadow: 0 0 20px rgba(34, 197, 94, 0.5), inset 0 0 12px rgba(34, 197, 94, 0.1); }
}

/* Wishlist card glow pulse */
.wishlist-glow {
  animation: glowPulsePink 2.5s ease-in-out infinite;
}

@keyframes glowPulsePink {
  0%, 100% { box-shadow: 0 0 8px rgba(236, 72, 153, 0.3), inset 0 0 8px rgba(236, 72, 153, 0.05); }
  50% { box-shadow: 0 0 20px rgba(236, 72, 153, 0.5), inset 0 0 12px rgba(236, 72, 153, 0.1); }
}

/* Badge shimmer sweep */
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

/* Sparkle particles */
.sparkle {
  position: absolute;
  border-radius: 50%;
  background: white;
  pointer-events: none;
  z-index: 5;
  opacity: 0;
  animation: sparkleFloat 4s ease-in-out infinite;
  box-shadow: 0 0 4px var(--sparkle-color, rgba(255, 255, 255, 0.3));
}

@keyframes sparkleFloat {
  0%, 100% { opacity: 0; transform: scale(0) translateY(0); }
  20% { opacity: 0.8; transform: scale(1) translateY(-4px); }
  50% { opacity: 0.4; transform: scale(0.8) translateY(-8px); }
  80% { opacity: 0; transform: scale(0) translateY(-12px); }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .card-entrance { animation: none; }
  .owned-glow, .wishlist-glow { animation: none; }
  .badge-shimmer::after { animation: none; }
  .sparkle { animation: none; display: none; }
  .holo-overlay { display: none; }
}
</style>
