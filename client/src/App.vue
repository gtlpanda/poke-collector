<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import UserMenu from "./components/UserMenu.vue";
import AuthForm from "./components/AuthForm.vue";
import { Dialog, DialogContent } from "./components/ui/dialog";
import AppFooter from "./components/AppFooter.vue";
import { useAuth } from "./composables/useAuth";
import { DISCORD_URL } from "@/lib/links";
import { siteConfig } from "@/lib/siteConfig";

const { user, init, logout } = useAuth();
const copied = ref(false);

async function handleLogout() {
  try {
    await logout();
  } catch {
    // ignore
  }
}

async function copyShareLink() {
  if (!user.value) return;
  const url = `${window.location.origin}/u/${user.value.username}`;
  await navigator.clipboard.writeText(url);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
const route = useRoute();
const showAuth = ref(false);
const mobileMenuOpen = ref(false);

// Close mobile menu on route change
watch(() => route.path, () => { mobileMenuOpen.value = false; });
const authMode = ref<"login" | "register">("login");

function openAuth(mode: "login" | "register" = "register") {
  authMode.value = mode;
  showAuth.value = true;
}

onMounted(() => {
  init();
});
</script>

<template>
  <div class="dark min-h-screen bg-background text-foreground relative overflow-hidden">
    <!-- Ambient background gradient -->
    <div class="ambient-bg" aria-hidden="true" />

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
      <!-- Header -->
      <header class="mb-8">
        <nav class="flex items-center justify-between">
          <!-- Left: Logo -->
          <RouterLink to="/" class="flex items-center gap-2.5 hover:opacity-80 transition-opacity flex-shrink-0">
            <div class="relative w-7 h-7 rounded-full border-2 border-foreground/30 overflow-hidden flex-shrink-0">
              <div class="absolute top-0 left-0 right-0 h-1/2 bg-purple-500/80" />
              <div class="absolute bottom-0 left-0 right-0 h-1/2 bg-foreground/10" />
              <div class="absolute top-1/2 left-0 right-0 h-[2px] bg-foreground/30 -translate-y-1/2" />
              <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-foreground/30 bg-background" />
            </div>
            <span class="text-lg font-bold tracking-tight font-mono">{{ siteConfig.name }}</span>
          </RouterLink>

          <!-- Center: Nav links (desktop) -->
          <div class="hidden md:flex items-center gap-6">
            <RouterLink to="/collect" class="text-sm py-2 text-muted-foreground hover:text-foreground transition-colors" active-class="text-foreground">
              Collect
            </RouterLink>
            <RouterLink to="/feed" class="text-sm py-2 text-muted-foreground hover:text-foreground transition-colors" active-class="text-foreground">
              Feed
            </RouterLink>
            <RouterLink to="/releases" class="text-sm py-2 text-muted-foreground hover:text-foreground transition-colors" active-class="text-foreground">
              Releases
            </RouterLink>
            <RouterLink to="/testimonials" class="text-sm py-2 text-muted-foreground hover:text-foreground transition-colors" active-class="text-foreground">
              Testimonials
            </RouterLink>
            <RouterLink to="/why-premium" class="text-sm py-2 text-purple-400 hover:text-purple-300 transition-colors" active-class="text-purple-300">
              Premium
            </RouterLink>
            <RouterLink to="/blog" class="text-sm py-2 text-muted-foreground hover:text-foreground transition-colors" active-class="text-foreground">
              Blog
            </RouterLink>
            <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" rel="noopener noreferrer" class="text-sm px-3 py-2 rounded-lg border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 transition-colors">
              Join Discord
            </a>
          </div>

          <!-- Right: Auth (desktop) + Hamburger (mobile) -->
          <div class="flex items-center gap-2">
            <div class="hidden md:block">
              <UserMenu @show-auth="openAuth" />
            </div>
            <button
              class="md:hidden p-2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Toggle menu"
              @click="mobileMenuOpen = !mobileMenuOpen"
            >
              <svg v-if="!mobileMenuOpen" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <svg v-else class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </nav>

        <!-- Mobile menu -->
        <Transition name="mobile-menu">
          <div v-if="mobileMenuOpen" class="md:hidden mt-4 pb-2 border-b border-border/30 space-y-1">
            <RouterLink to="/collect" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
              Collect
            </RouterLink>
            <RouterLink to="/feed" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
              Feed
            </RouterLink>
            <RouterLink to="/releases" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
              Releases
            </RouterLink>
            <RouterLink to="/testimonials" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
              Testimonials
            </RouterLink>
            <RouterLink to="/blog" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
              Blog
            </RouterLink>
            <RouterLink to="/why-premium" class="block py-3 px-3 text-sm rounded-lg text-purple-400 hover:bg-purple-500/10 transition-colors">
              Premium
            </RouterLink>
            <a v-if="DISCORD_URL" :href="DISCORD_URL" target="_blank" rel="noopener noreferrer" class="block py-3 px-3 text-sm rounded-lg text-indigo-400 hover:bg-indigo-500/10 transition-colors">
              Join Discord
            </a>
            <template v-if="user">
              <div class="border-t border-border/30 my-1" />
              <RouterLink :to="`/u/${user.username}`" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
                Profile
              </RouterLink>
              <RouterLink to="/matches" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
                Matches
              </RouterLink>
              <RouterLink to="/alerts" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
                Alerts
              </RouterLink>
              <RouterLink to="/settings" class="block py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" active-class="text-foreground bg-muted/50">
                Settings
              </RouterLink>
              <button class="w-full text-left py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" @click="copyShareLink">
                {{ copied ? "Copied!" : "Share profile" }}
              </button>
              <button class="w-full text-left py-3 px-3 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" @click="handleLogout">
                Sign out
              </button>
            </template>
            <template v-else>
              <div class="border-t border-border/30 my-1" />
              <div class="flex gap-2 px-3 py-2">
                <button class="flex-1 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors" @click="openAuth('login')">
                  Sign in
                </button>
                <button class="flex-1 py-2 text-sm rounded-lg border border-border/50 text-foreground hover:bg-muted/50 transition-colors" @click="openAuth('register')">
                  Sign up
                </button>
              </div>
            </template>
          </div>
        </Transition>
      </header>

      <!-- Main content -->
      <main>
        <RouterView :key="$route.path" @require-auth="openAuth('register')" />
      </main>

      <AppFooter />
    </div>

    <!-- Auth dialog -->
    <Dialog v-model:open="showAuth">
      <DialogContent class="p-0 border-0 bg-transparent shadow-none max-w-sm">
        <AuthForm :initial-mode="authMode" @success="showAuth = false" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.ambient-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 80% 60% at 20% 20%, rgba(168, 85, 247, 0.04) 0%, transparent 60%),
    radial-gradient(ellipse 60% 80% at 80% 80%, rgba(192, 132, 252, 0.03) 0%, transparent 60%),
    radial-gradient(ellipse 70% 50% at 50% 50%, rgba(139, 92, 246, 0.02) 0%, transparent 60%);
  animation: ambientShift 20s ease-in-out infinite alternate;
}

@keyframes ambientShift {
  0% {
    background-position: 0% 0%, 100% 100%, 50% 50%;
    opacity: 0.6;
  }
  50% {
    opacity: 1;
  }
  100% {
    background-position: 100% 100%, 0% 0%, 50% 50%;
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ambient-bg { animation: none; opacity: 0.6; }
}

/* Mobile menu transition */
.mobile-menu-enter-active { transition: all 0.2s ease-out; }
.mobile-menu-leave-active { transition: all 0.15s ease-in; }
.mobile-menu-enter-from { opacity: 0; transform: translateY(-8px); }
.mobile-menu-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
