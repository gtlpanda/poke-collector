<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { Button } from "@/components/ui/button";
import { DISCORD_URL, WHOP_URL } from "@/lib/links";
import { siteConfig } from "@/lib/siteConfig";

useSeo({
  title: "Why Premium Alerts",
  description: `Beat scalpers, save money, and never miss a Pokemon TCG drop. Real-time alerts from ${siteConfig.name} premium Discord.`,
  url: `${BASE_URL}/why-premium`,
});

const benefits = [
  {
    icon: "bolt",
    title: "Beat scalpers to the drop",
    description: "Real-time alerts help you buy products the moment they go live, before bots and resellers wipe out inventory.",
  },
  {
    icon: "dollar",
    title: "Save money",
    description: "Avoid inflated resale prices by purchasing at retail instead of paying secondary market markups.",
  },
  {
    icon: "bell",
    title: "Never miss limited releases",
    description: "Stay instantly informed about restocks of high-demand sets, promo boxes, and exclusive drops.",
  },
  {
    icon: "search",
    title: "Shop more efficiently",
    description: "Skip constant page refreshing and let alerts do the work for you across multiple retailers.",
  },
  {
    icon: "trophy",
    title: "Gain a competitive edge",
    description: "Be among the first to secure popular items, whether for collecting, grading, or playing.",
  },
  {
    icon: "users",
    title: "Join a community of collectors",
    description: "Connect with fellow Pokemon TCG enthusiasts, share pulls, trade tips, and celebrate hits together.",
  },
];
</script>

<template>
  <div class="space-y-12">
    <!-- Hero -->
    <div class="text-center max-w-2xl mx-auto space-y-4">
      <h1 class="text-3xl sm:text-4xl font-bold leading-tight">
        Never miss a Pokemon TCG drop again
      </h1>
      <p class="text-lg text-muted-foreground">
        Our premium alerts give you real-time notifications when Pokemon cards restock at retail.
        Stop paying scalper prices. Start collecting smarter.
      </p>
      <div class="flex items-center justify-center gap-3 pt-2">
        <a v-if="WHOP_URL" :href="WHOP_URL" target="_blank" rel="noopener noreferrer">
          <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 h-12">
            Get Premium Alerts
          </Button>
        </a>
        <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="lg" class="h-12">
            Join Free Discord
          </Button>
        </a>
      </div>
    </div>

    <!-- Benefits grid -->
    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="(benefit, i) in benefits"
        :key="i"
        class="bg-card border border-border/50 rounded-xl p-6 space-y-3 benefit-entrance"
        :style="{ animationDelay: `${i * 80}ms` }"
      >
        <div class="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400">
          <svg v-if="benefit.icon === 'bolt'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          <svg v-else-if="benefit.icon === 'dollar'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <svg v-else-if="benefit.icon === 'bell'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          <svg v-else-if="benefit.icon === 'search'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <svg v-else-if="benefit.icon === 'trophy'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          <svg v-else-if="benefit.icon === 'users'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
        </div>
        <h3 class="font-semibold text-lg">{{ benefit.title }}</h3>
        <p class="text-sm text-muted-foreground leading-relaxed">{{ benefit.description }}</p>
      </div>
    </div>

    <!-- Social proof -->
    <div class="bg-card border border-border/50 rounded-xl p-8 text-center space-y-4">
      <p class="text-2xl font-bold">Collectors are hitting drops every day</p>
      <p class="text-muted-foreground max-w-lg mx-auto">
        Our community members regularly secure Prismatic Evolutions ETBs, Perfect Order booster boxes,
        and other high demand products at retail price. Check the
        <RouterLink to="/testimonials" class="text-purple-400 hover:text-purple-300 underline">testimonials</RouterLink>
        to see real hits.
      </p>
      <a v-if="WHOP_URL" :href="WHOP_URL" target="_blank" rel="noopener noreferrer">
        <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 mt-2 h-12">
          Start Getting Alerts
        </Button>
      </a>
    </div>

    <!-- FAQ -->
    <div class="max-w-2xl mx-auto space-y-6">
      <h2 class="text-2xl font-bold text-center">Common Questions</h2>
      <div class="space-y-4">
        <div class="bg-card border border-border/50 rounded-lg p-5">
          <h3 class="font-semibold mb-2">What retailers do you monitor?</h3>
          <p class="text-sm text-muted-foreground">We monitor Walmart, Target, Best Buy, Pokemon Center, GameStop, Amazon, and more. New retailers are added regularly.</p>
        </div>
        <div class="bg-card border border-border/50 rounded-lg p-5">
          <h3 class="font-semibold mb-2">How fast are the alerts?</h3>
          <p class="text-sm text-muted-foreground">Alerts fire within seconds of a restock going live. Speed is everything when inventory sells out in minutes.</p>
        </div>
        <div class="bg-card border border-border/50 rounded-lg p-5">
          <h3 class="font-semibold mb-2">Is there a free tier?</h3>
          <p class="text-sm text-muted-foreground">Yes! Join our <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" class="text-purple-400 hover:text-purple-300 underline">free Discord</a><template v-else>free community</template> for community discussion and delayed alerts. Premium members get real-time alerts first.</p>
        </div>
        <div class="bg-card border border-border/50 rounded-lg p-5">
          <h3 class="font-semibold mb-2">Can I cancel anytime?</h3>
          <p class="text-sm text-muted-foreground">Absolutely. No contracts, no commitments. Cancel through Whop anytime.</p>
        </div>
      </div>
    </div>

    <!-- Final CTA -->
    <div class="text-center space-y-4 pb-8">
      <p class="text-xl font-bold">Stop paying scalper prices. Start collecting smarter.</p>
      <div class="flex items-center justify-center gap-3">
        <a v-if="WHOP_URL" :href="WHOP_URL" target="_blank" rel="noopener noreferrer">
          <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 h-12">
            Get Premium Alerts
          </Button>
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes benefitEntrance {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.benefit-entrance { animation: benefitEntrance 0.4s ease-out both; }
@media (prefers-reduced-motion: reduce) { .benefit-entrance { animation: none; } }
</style>
