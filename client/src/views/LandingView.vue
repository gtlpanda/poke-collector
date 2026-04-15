<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { Button } from "@/components/ui/button";
import { DISCORD_URL, WHOP_URL } from "@/lib/links";
import { siteConfig } from "@/lib/siteConfig";

useSeo({
  title: "Pokemon TCG Collection Tracker & Restock Alerts",
  description:
    "Track your Pokemon TCG chase cards, build digital binders, and get real-time restock alerts. Join thousands of collectors.",
  url: BASE_URL,
});

const features = [
  {
    icon: "clipboard",
    title: "Chase Card Tracker",
    description:
      "Track every SIR, SAR, IR, and Hyper Rare across 60+ sets. Mark cards as owned or wishlisted and see exactly what you still need.",
  },
  {
    icon: "book",
    title: "Digital Binders",
    description:
      "Build and share custom binders of your best pulls. Drag-and-drop card arrangement with public sharing links.",
  },
  {
    icon: "bell",
    title: "Restock Alerts",
    description:
      "Real-time Discord notifications when Pokemon cards restock at Target, Walmart, Best Buy, Pokemon Center, and 50+ retailers. Free members get community alerts; premium members get instant pings.",
  },
  {
    icon: "calendar",
    title: "Release Calendar",
    description:
      "Every upcoming Pokemon TCG expansion in one place. Release dates, countdown timers, and set details so you can plan your budget and preorders.",
  },
];

const steps = [
  {
    num: "1",
    title: "Join the Discord",
    description: "Join the free community of collectors.",
  },
  {
    num: "2",
    title: "Track your collection",
    description: "Sign up free and start marking your chase cards across 60+ sets.",
  },
  {
    num: "3",
    title: "Go premium for instant alerts",
    description: "Get real-time restock pings for $3.99/mo. 3-day free trial.",
  },
];

const drops = [
  { image: "/testimonials/drop-01.webp", user: "depressedgary", caption: "Two Target preorders at $64.94 each" },
  { image: "/testimonials/drop-02.webp", user: "Wally West", caption: "Massive haul day" },
  { image: "/testimonials/drop-04.webp", user: "SSLUCKYDONKEY", caption: "Prismatic Evolutions ETBs secured" },
  { image: "/testimonials/drop-05.webp", user: "Tyler", caption: "Double drop from Target" },
  { image: "/testimonials/drop-06.webp", user: "Wally West", caption: "Ascended Heroes + Mega Evolution" },
  { image: "/testimonials/drop-10.webp", user: "sarah", caption: "All thanks to the Alerts" },
  { image: "/testimonials/drop-11.webp", user: "Darknorth", caption: "5x Prismatic Evolutions ETBs" },
  { image: "/testimonials/drop-12.webp", user: "Cassidy", caption: "3x Perfect Order ETBs" },
];

const stats = [
  { value: "24/7", label: "Monitoring uptime" },
  { value: "50+", label: "Stores monitored" },
  { value: "500+", label: "Chase cards" },
];

const faqs = [
  {
    q: "Is the collection tracker free?",
    a: "Yes. Sign up for a free account to track your chase cards, build binders, and share your collection with anyone.",
  },
  {
    q: "What are the premium alerts?",
    a: "Our premium Discord bot monitors 50+ retailers and sends real-time notifications when Pokemon TCG products restock. Members regularly secure Prismatic Evolutions ETBs, Perfect Order boxes, and other high-demand products at retail price.",
  },
  {
    q: "What retailers do you monitor?",
    a: "Walmart, Target, Best Buy, Pokemon Center, GameStop, Amazon, Sam's Club, Costco, and many more. We cover US, Canada, Australia, UK, and Europe.",
  },
  {
    q: "How fast are the alerts?",
    a: "Alerts fire within seconds of a restock going live. Speed is everything when inventory sells out in minutes.",
  },
  {
    q: "What happens after my free trial?",
    a: "After 3 days, you're charged $3.99/month. You can cancel anytime through Whop with one click. No hoops, no emails.",
  },
];

// Marquee animation for drops
const marqueeRef = ref<HTMLElement | null>(null);
const marqueePaused = ref(false);
let animationId: number;
let scrollPos = 0;

function animateMarquee() {
  if (!marqueeRef.value) return;
  if (!marqueePaused.value) {
    scrollPos += 0.5;
    const track = marqueeRef.value;
    if (scrollPos >= track.scrollWidth / 2) scrollPos = 0;
    track.style.transform = `translateX(-${scrollPos}px)`;
  }
  animationId = requestAnimationFrame(animateMarquee);
}

onMounted(() => {
  animationId = requestAnimationFrame(animateMarquee);
});

onUnmounted(() => {
  cancelAnimationFrame(animationId);
});
</script>

<template>
  <div class="landing-page -mx-4 sm:-mx-6 lg:-mx-8 -mt-8">
    <!-- Hero -->
    <section class="relative px-4 sm:px-6 lg:px-8 pt-20 pb-24 overflow-hidden">
      <!-- Subtle glow behind hero -->
      <div
        class="absolute top-0 left-1/4 w-[800px] h-[400px] rounded-full opacity-20 blur-[120px] pointer-events-none"
        style="background: radial-gradient(ellipse, oklch(0.6 0.2 300), transparent 70%)"
        aria-hidden="true"
      />

      <div class="max-w-5xl mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
        <!-- Left: text (left-aligned) -->
        <div class="space-y-6">
          <!-- Badge -->
          <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-sm text-purple-300">
            <span class="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Live now, monitoring 50+ stores
          </div>

          <h1 class="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.1] tracking-tight text-balance">
            Stop chasing restocks.<br />
            <span class="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-purple-600">
              Start pulling chase cards.
            </span>
          </h1>

          <p class="text-lg text-muted-foreground leading-relaxed max-w-lg">
            Tired of refreshing Target at 3am? We track restocks across 50+ stores
            so you don't have to. Plus free tools to track your collection, build binders,
            and share your pulls with thousands of collectors.
          </p>

          <div class="flex flex-wrap items-center gap-3 pt-2">
            <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" rel="noopener noreferrer">
              <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 gap-2 text-base h-12">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path
                    d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 3.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"
                  />
                </svg>
                Join Discord
              </Button>
            </a>
            <RouterLink to="/collect">
              <Button variant="outline" size="lg" class="px-8 text-base h-12">
                Track Your Collection
              </Button>
            </RouterLink>
          </div>
        </div>

        <!-- Right: Stats + social proof card -->
        <div class="space-y-6">
          <div class="grid grid-cols-3 gap-4">
            <div v-for="stat in stats" :key="stat.label" class="bg-card border border-border/50 rounded-lg p-4 space-y-1">
              <p class="text-2xl font-bold text-purple-400">{{ stat.value }}</p>
              <p class="text-sm text-muted-foreground">{{ stat.label }}</p>
            </div>
          </div>
          <!-- Mini social proof -->
          <div class="bg-card border border-border/50 rounded-lg p-4 flex items-center gap-3">
            <div class="flex -space-x-2 flex-shrink-0">
              <div class="w-8 h-8 rounded-full bg-purple-500/30 border-2 border-background flex items-center justify-center text-xs font-bold text-purple-300">W</div>
              <div class="w-8 h-8 rounded-full bg-green-500/30 border-2 border-background flex items-center justify-center text-xs font-bold text-green-300">T</div>
              <div class="w-8 h-8 rounded-full bg-blue-500/30 border-2 border-background flex items-center justify-center text-xs font-bold text-blue-300">S</div>
              <div class="w-8 h-8 rounded-full bg-pink-500/30 border-2 border-background flex items-center justify-center text-xs font-bold text-pink-300">C</div>
            </div>
            <p class="text-sm text-muted-foreground">
              <span class="text-foreground font-medium">Collectors are securing drops daily.</span>
              Prismatic Evolutions ETBs, Perfect Order boxes, and more at retail.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Discord mockup section -->
    <section class="px-4 sm:px-6 lg:px-8 pt-12 pb-20">
      <div class="max-w-5xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
        <!-- Left: text -->
        <div class="space-y-6">
          <p class="text-sm font-semibold text-purple-400 uppercase tracking-wider">Real-time Alerts</p>
          <h2 class="text-3xl sm:text-4xl font-bold leading-tight text-balance">
            Never miss a restock again
          </h2>
          <p class="text-muted-foreground text-lg leading-relaxed">
            Our monitors track 50+ retailers around the clock. When Pokemon TCG
            products restock, you get a Discord notification within seconds, before
            bots and scalpers clear the shelves.
          </p>
          <div class="flex gap-3 pt-2">
            <a v-if="WHOP_URL" :href="WHOP_URL" target="_blank" rel="noopener noreferrer">
              <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-6 h-12">
                Get Premium Alerts
              </Button>
            </a>
          </div>
        </div>

        <!-- Right: Discord channel mockup -->
        <div class="bg-[oklch(0.16_0.015_290)] border border-border/50 rounded-xl overflow-hidden shadow-2xl shadow-black/40">
          <!-- Channel header -->
          <div class="px-4 py-3 border-b border-border/30 flex items-center gap-2">
            <span class="text-muted-foreground text-sm">#</span>
            <span class="font-semibold text-sm">restock-alerts</span>
            <span class="ml-auto text-xs text-muted-foreground">{{ siteConfig.name }}</span>
          </div>
          <!-- Messages -->
          <div class="p-4 space-y-4">
            <div class="flex gap-3">
              <div class="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              </div>
              <div class="space-y-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-red-400">RESTOCK ALERT</span>
                  <span class="text-xs text-muted-foreground">2m ago</span>
                </div>
                <div class="bg-[oklch(0.14_0.01_290)] rounded-lg p-3 text-sm space-y-1">
                  <p class="font-medium">Prismatic Evolutions Elite Trainer Box</p>
                  <div class="flex gap-4 text-xs text-muted-foreground">
                    <span>Store: <span class="text-foreground">Target</span></span>
                    <span>Price: <span class="text-green-400">$54.99</span></span>
                    <span class="text-green-400">In Stock ✓</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex gap-3">
              <div class="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div class="space-y-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-yellow-400">PRICE DROP</span>
                  <span class="text-xs text-muted-foreground">8m ago</span>
                </div>
                <div class="bg-[oklch(0.14_0.01_290)] rounded-lg p-3 text-sm space-y-1">
                  <p class="font-medium">Perfect Order Booster Bundle</p>
                  <div class="flex gap-4 text-xs text-muted-foreground">
                    <span>Store: <span class="text-foreground">Walmart</span></span>
                    <span>Price: <span class="text-green-400">$24.97</span> <span class="line-through">$34.99</span></span>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex gap-3">
              <div class="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                <svg class="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
              </div>
              <div class="space-y-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-purple-400">NEW RELEASE</span>
                  <span class="text-xs text-muted-foreground">15m ago</span>
                </div>
                <div class="bg-[oklch(0.14_0.01_290)] rounded-lg p-3 text-sm space-y-1">
                  <p class="font-medium">Mega Evolution: Perfect Order pre-orders live</p>
                  <div class="flex gap-4 text-xs text-muted-foreground">
                    <span>Store: <span class="text-foreground">Pokemon Center</span></span>
                    <span>Price: <span class="text-green-400">$44.99</span></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works (SB7 Plan) -->
    <section class="px-4 sm:px-6 lg:px-8 py-12">
      <div class="max-w-3xl mx-auto">
        <p class="text-sm font-semibold text-purple-400 uppercase tracking-wider text-center mb-8">How It Works</p>
        <div class="grid sm:grid-cols-3 gap-6">
          <div v-for="step in steps" :key="step.num" class="relative">
            <div class="flex items-start gap-4 sm:flex-col sm:items-center sm:text-center">
              <div class="w-10 h-10 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 font-bold flex-shrink-0">
                {{ step.num }}
              </div>
              <div>
                <h3 class="font-semibold text-base mb-1">{{ step.title }}</h3>
                <p class="text-sm text-muted-foreground leading-relaxed">{{ step.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section class="px-4 sm:px-6 lg:px-8 pt-12 pb-20">
      <div class="max-w-5xl mx-auto">
        <div class="text-center mb-12 space-y-3">
          <p class="text-sm font-semibold text-purple-400 uppercase tracking-wider">Free Tools</p>
          <h2 class="text-3xl sm:text-4xl font-bold text-balance">Built for collectors, not casual fans</h2>
        </div>

        <div class="grid gap-6 sm:grid-cols-2">
          <div
            v-for="(feature, i) in features"
            :key="i"
            class="bg-card border border-border/50 rounded-xl p-6 space-y-3 feature-entrance hover:border-purple-500/20 transition-colors"
            :style="{ animationDelay: `${i * 80}ms` }"
          >
            <div class="w-10 h-10 rounded-lg bg-purple-500/15 flex items-center justify-center text-purple-400">
              <svg v-if="feature.icon === 'clipboard'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
              <svg v-else-if="feature.icon === 'book'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              <svg v-else-if="feature.icon === 'bell'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              <svg v-else-if="feature.icon === 'calendar'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <h3 class="font-semibold text-lg">{{ feature.title }}</h3>
            <p class="text-sm text-muted-foreground leading-relaxed">
              {{ feature.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Community drops / social proof -->
    <section class="pt-12 pb-20 overflow-hidden">
      <div class="px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center mb-10 space-y-3">
        <p class="text-sm font-semibold text-purple-400 uppercase tracking-wider">Community</p>
        <h2 class="text-3xl sm:text-4xl font-bold text-balance">Collectors are hitting drops every day</h2>
        <p class="text-muted-foreground max-w-xl mx-auto">
          Real screenshots from the community Discord. These collectors secured products at retail before they sold out.
        </p>
      </div>

      <!-- Scrolling drops marquee -->
      <div
        class="relative"
        @mouseenter="marqueePaused = true"
        @mouseleave="marqueePaused = false"
      >
        <div class="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        <div class="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
        <div ref="marqueeRef" class="flex gap-4 will-change-transform" style="width: max-content">
          <div
            v-for="(drop, i) in [...drops, ...drops]"
            :key="i"
            class="flex-shrink-0 w-52 rounded-lg overflow-hidden border border-border/50 bg-card"
          >
            <div class="aspect-square overflow-hidden">
              <img
                :src="drop.image"
                :alt="`${drop.user}'s drop`"
                class="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div class="p-3 space-y-0.5">
              <p class="text-sm font-semibold truncate">{{ drop.user }}</p>
              <p class="text-xs text-muted-foreground truncate">{{ drop.caption }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="text-center mt-8">
        <RouterLink to="/testimonials">
          <Button variant="outline" size="default" class="gap-1.5">
            View all community drops
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </RouterLink>
      </div>
    </section>

    <!-- Premium CTA -->
    <section class="px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      <div class="max-w-3xl mx-auto">
        <div class="bg-gradient-to-br from-purple-500/10 to-purple-900/10 border border-purple-500/20 rounded-2xl p-8 sm:p-12 text-center space-y-6">
          <p class="text-sm font-semibold text-purple-400 uppercase tracking-wider">Premium</p>
          <h2 class="text-3xl sm:text-4xl font-bold text-balance">While scalpers refresh, you get pinged</h2>
          <p class="text-muted-foreground max-w-lg mx-auto text-lg">
            Get pinged within seconds of a restock. Access exclusive channels where members
            share live intel on in-store stock. Plus weekly product giveaways and tools to
            check store inventory near you.
          </p>
          <div class="flex items-center justify-center gap-2 text-3xl font-bold">
            <span class="text-purple-400">$3.99</span>
            <span class="text-base font-normal text-muted-foreground">/month</span>
          </div>
          <div class="flex items-center justify-center gap-3 pt-2">
            <a v-if="WHOP_URL" :href="WHOP_URL" target="_blank" rel="noopener noreferrer">
              <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 text-base h-12">
                Start Free Trial
              </Button>
            </a>
          </div>
          <p class="text-xs text-muted-foreground">3 days free. Cancel anytime.</p>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="px-4 sm:px-6 lg:px-8 py-12">
      <div class="max-w-2xl mx-auto space-y-8">
        <h2 class="text-2xl font-bold text-center">Quick Answers</h2>
        <div class="space-y-4">
          <div
            v-for="(faq, i) in faqs"
            :key="i"
            class="bg-card border border-border/50 rounded-lg p-5"
          >
            <h3 class="font-semibold mb-2">{{ faq.q }}</h3>
            <p class="text-sm text-muted-foreground leading-relaxed">{{ faq.a }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Final CTA -->
    <section class="px-4 sm:px-6 lg:px-8 pt-8 pb-20 text-center space-y-6">
      <h2 class="text-2xl sm:text-3xl font-bold text-balance">Stop paying scalper prices. Start collecting smarter.</h2>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" rel="noopener noreferrer">
          <Button size="lg" class="bg-purple-600 hover:bg-purple-500 text-white px-8 gap-2 text-base h-12">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 3.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"
              />
            </svg>
            Join Discord
          </Button>
        </a>
        <RouterLink to="/collect">
          <Button variant="outline" size="lg" class="px-8 text-base h-12">
            Track Your Collection
          </Button>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
@keyframes featureEntrance {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.feature-entrance {
  animation: featureEntrance 0.4s ease-out both;
}
@media (prefers-reduced-motion: reduce) {
  .feature-entrance {
    animation: none;
  }
}
</style>
