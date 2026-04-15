<script setup lang="ts">
import SetTabs from "@/components/SetTabs.vue";
import { useSeo } from "@/composables/useSeo";

useSeo({
  title: "Browse Chase Cards",
  description:
    "Browse and track Special Illustration Rare, Special Art Rare, and Hyper Rare Pokemon cards across 60+ sets from 2015 to 2026. Build your wishlist and share your collection.",
});

defineEmits<{
  requireAuth: [];
}>();
</script>

<template>
  <SetTabs @require-auth="$emit('requireAuth')" />
</template>
