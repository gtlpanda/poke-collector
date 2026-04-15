<script setup lang="ts">
import { useSeo } from "@/composables/useSeo";
import { Button } from "@/components/ui/button";

useSeo({
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist.",
  noindex: true,
});
</script>

<template>
  <div class="flex flex-col items-center justify-center min-h-[50vh] space-y-6 text-center">
    <p class="text-8xl font-bold text-muted-foreground/30">404</p>
    <h1 class="text-2xl font-bold">Page not found</h1>
    <p class="text-muted-foreground max-w-md">
      The page you're looking for doesn't exist or has been moved.
    </p>
    <div class="flex gap-3">
      <RouterLink to="/">
        <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-6 h-12">
          Go Home
        </Button>
      </RouterLink>
      <RouterLink to="/collect">
        <Button variant="outline" size="lg" class="px-6 h-12">
          Track Your Collection
        </Button>
      </RouterLink>
    </div>
  </div>
</template>
