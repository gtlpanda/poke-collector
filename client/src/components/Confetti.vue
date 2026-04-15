<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";

const props = defineProps<{
  active: boolean;
  color?: string;
}>();

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  rotation: number;
  scale: number;
  velocityX: number;
  velocityY: number;
  delay: number;
}

const particles = ref<Particle[]>([]);
let nextId = 0;

const COLORS = [
  "#f59e0b", "#a855f7", "#38bdf8", "#22c55e", "#ec4899",
  "#f97316", "#6366f1", "#14b8a6",
];

function burst() {
  const newParticles: Particle[] = [];
  for (let i = 0; i < 40; i++) {
    const angle = (Math.random() * Math.PI * 2);
    const velocity = 3 + Math.random() * 6;
    newParticles.push({
      id: nextId++,
      x: 50,
      y: 50,
      color: props.color ?? COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * 360,
      scale: 0.5 + Math.random() * 1,
      velocityX: Math.cos(angle) * velocity,
      velocityY: Math.sin(angle) * velocity - 3,
      delay: Math.random() * 0.2,
    });
  }
  particles.value = newParticles;

  setTimeout(() => {
    particles.value = [];
  }, 2000);
}

defineExpose({ burst });
</script>

<template>
  <div v-if="particles.length > 0" class="confetti-container" aria-hidden="true">
    <div
      v-for="p in particles"
      :key="p.id"
      class="confetti-particle"
      :style="{
        '--x': `${p.velocityX * 30}px`,
        '--y': `${p.velocityY * 30}px`,
        '--r': `${p.rotation + 360}deg`,
        '--color': p.color,
        '--scale': p.scale,
        '--delay': `${p.delay}s`,
        left: `${p.x}%`,
        top: `${p.y}%`,
      }"
    />
  </div>
</template>

<style scoped>
.confetti-container {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 100;
  overflow: hidden;
}

.confetti-particle {
  position: absolute;
  width: 8px;
  height: 8px;
  background: var(--color);
  border-radius: 2px;
  transform: scale(var(--scale));
  animation: confettiFall 1.5s ease-out var(--delay) forwards;
}

@keyframes confettiFall {
  0% {
    transform: scale(var(--scale)) rotate(0deg) translate(0, 0);
    opacity: 1;
  }
  100% {
    transform: scale(var(--scale)) rotate(var(--r)) translate(var(--x), calc(var(--y) + 200px));
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .confetti-particle { animation: none; display: none; }
}
</style>
