<script setup lang="ts">
import { siteConfig } from "@/lib/siteConfig";
</script>

<template>
  <!-- Spacer so sticky footer doesn't cover content -->
  <div class="h-20" />

  <footer class="fixed bottom-0 left-0 right-0 z-40 border-t border-border/30 bg-background/80 backdrop-blur-md">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
      <p class="text-sm text-muted-foreground">
        {{ siteConfig.name }}
      </p>
      <a href="https://www.buymeacoffee.com/shortpokepanda" target="_blank" rel="noopener noreferrer">
        <img
          src="https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=☕️&slug=shortpokepanda&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff"
          alt="Buy me a coffee"
          class="h-9"
        />
      </a>
    </div>
  </footer>
</template>
