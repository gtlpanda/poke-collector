<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useHead } from "@unhead/vue/legacy";
import { fetchProfile, type PublicProfile } from "@/lib/profile-api";
import * as followApi from "@/lib/follow-api";
import { useAuth } from "@/composables/useAuth";

import { BASE_URL } from "@/composables/useSeo";
import { siteConfig } from "@/lib/siteConfig";
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`;
import type { CardStatus, BulkImportResult, AcquisitionType } from "@/lib/collection-api";
import { removeCardStatus, setCardStatus, bulkRemoveCards, bulkSetAcquisition } from "@/lib/collection-api";
import { fetchCards } from "@/lib/api";
import CsvImportDialog from "@/components/CsvImportDialog.vue";
import CardLightbox from "@/components/CardLightbox.vue";
import type { PokemonCard } from "@/lib/types";
import { rarityBadgeColor, rarityLabel } from "@/lib/rarity";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

const route = useRoute();
const username = route.params.username as string;

// Dynamic SEO for profile pages
const pageTitle = computed(() => {
  if (!profile.value) return `${username}'s Collection | ${siteConfig.name}`;
  const owned = Object.values(profile.value.collection).filter(s => s === "owned").length;
  return `${profile.value.username}'s Collection (${owned} cards) | ${siteConfig.name}`;
});

const pageDescription = computed(() => {
  if (!profile.value) return `View ${username}'s Pokemon TCG chase card collection on ${siteConfig.name}.`;
  const owned = Object.values(profile.value.collection).filter(s => s === "owned").length;
  const wishlist = Object.values(profile.value.collection).filter(s => s === "wishlist").length;
  return `${profile.value.username} owns ${owned} and wants ${wishlist} chase cards. View their full Pokemon TCG collection.`;
});

useHead({
  title: pageTitle,
  meta: [
    { name: "description", content: pageDescription },
    { property: "og:type", content: "profile" },
    { property: "og:site_name", content: siteConfig.name },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: pageDescription },
    { property: "og:url", content: `${BASE_URL}/u/${username}` },
    { property: "og:image", content: DEFAULT_IMAGE },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: pageDescription },
    { name: "twitter:image", content: DEFAULT_IMAGE },
  ],
  link: [{ rel: "canonical", href: `${BASE_URL}/u/${username}` }],
});

const { user } = useAuth();
const isOwnProfile = computed(() => user.value?.username === username);

const profile = ref<PublicProfile | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

// Follow state
const followStatus = ref<followApi.FollowStatus | null>(null);
const followLoading = ref(false);

// Cards per set
const setCards = ref<Record<string, PokemonCard[]>>({});

const SETS = [
  { label: "Perfect Order", setId: "me3" },
  { label: "Ascended Heroes", setId: "me2pt5" },
  { label: "Phantasmal Flames", setId: "me2" },
  { label: "Mega Evolution", setId: "me1" },
  { label: "Black Bolt", setId: "zsv10pt5" },
  { label: "White Flare", setId: "rsv10pt5" },
  { label: "Destined Rivals", setId: "sv10" },
  { label: "Journey Together", setId: "sv9" },
  { label: "Prismatic Evolutions", setId: "sv8pt5" },
  { label: "Surging Sparks", setId: "sv8" },
  { label: "Stellar Crown", setId: "sv7" },
  { label: "Shrouded Fable", setId: "sv6pt5" },
  { label: "Twilight Masquerade", setId: "sv6" },
  { label: "Temporal Forces", setId: "sv5" },
  { label: "Paldean Fates", setId: "sv4pt5" },
  { label: "Paradox Rift", setId: "sv4" },
  { label: "151", setId: "sv3pt5" },
  { label: "Obsidian Flames", setId: "sv3" },
  { label: "Paldea Evolved", setId: "sv2" },
  { label: "Scarlet & Violet", setId: "sv1" },
  // SWSH era
  { label: "Crown Zenith", setId: "swsh12pt5" },
  { label: "Silver Tempest", setId: "swsh12" },
  { label: "Lost Origin", setId: "swsh11" },
  { label: "Astral Radiance", setId: "swsh10" },
  { label: "Brilliant Stars", setId: "swsh9" },
  { label: "Fusion Strike", setId: "swsh8" },
  { label: "Celebrations", setId: "cel25" },
  { label: "Evolving Skies", setId: "swsh7" },
  { label: "Chilling Reign", setId: "swsh6" },
  { label: "Battle Styles", setId: "swsh5" },
  { label: "Shining Fates", setId: "swsh45" },
  { label: "Vivid Voltage", setId: "swsh4" },
  { label: "Champion's Path", setId: "swsh35" },
  { label: "Darkness Ablaze", setId: "swsh3" },
  { label: "Rebel Clash", setId: "swsh2" },
  { label: "Sword & Shield", setId: "swsh1" },
  // SM era
  { label: "Cosmic Eclipse", setId: "sm12" },
  { label: "Hidden Fates", setId: "sm115" },
  { label: "Unified Minds", setId: "sm11" },
  { label: "Unbroken Bonds", setId: "sm10" },
  { label: "Team Up", setId: "sm9" },
  { label: "Lost Thunder", setId: "sm8" },
  { label: "Dragon Majesty", setId: "sm75" },
  { label: "Celestial Storm", setId: "sm7" },
  { label: "Forbidden Light", setId: "sm6" },
  { label: "Ultra Prism", setId: "sm5" },
  { label: "Crimson Invasion", setId: "sm4" },
  { label: "Shining Legends", setId: "sm35" },
  { label: "Burning Shadows", setId: "sm3" },
  { label: "Guardians Rising", setId: "sm2" },
  { label: "Sun & Moon", setId: "sm1" },
  // XY era
  { label: "Evolutions", setId: "xy12" },
  { label: "Steam Siege", setId: "xy11" },
  { label: "Fates Collide", setId: "xy10" },
  { label: "Generations", setId: "g1" },
  { label: "BREAKpoint", setId: "xy9" },
  { label: "BREAKthrough", setId: "xy8" },
  { label: "Ancient Origins", setId: "xy7" },
  { label: "Roaring Skies", setId: "xy6" },
  { label: "Primal Clash", setId: "xy5" },
  // Promos
  { label: "SV Promos", setId: "svp" },
  { label: "SWSH Promos", setId: "swshp" },
  { label: "SM Promos", setId: "smp" },
  { label: "XY Promos", setId: "xyp" },
] as const;

const activeSet = ref<string>("all");
const showImport = ref(false);

// Share dropdown
const showShareMenu = ref(false);
const linkCopied = ref(false);

function profileUrl(): string {
  return `${BASE_URL}/u/${username}`;
}

async function copyProfileLink() {
  try {
    await navigator.clipboard.writeText(profileUrl());
    linkCopied.value = true;
    setTimeout(() => { linkCopied.value = false; }, 2000);
  } catch { /* clipboard not available */ }
}

function shareToX() {
  const text = totalValue.value > 0
    ? `Check out${isOwnProfile.value ? " my" : ` ${username}'s`} Pokemon TCG collection on ${siteConfig.name}! ${totalOwned.value} chase cards worth ${formatPrice(totalValue.value)}`
    : `Check out${isOwnProfile.value ? " my" : ` ${username}'s`} Pokemon TCG collection on ${siteConfig.name}! ${totalOwned.value} chase cards`;
  const url = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(profileUrl())}`;
  window.open(url, "_blank");
  showShareMenu.value = false;
}

function shareToReddit() {
  const title = isOwnProfile.value
    ? `My Pokemon TCG chase card collection (${totalOwned.value} cards)`
    : `${username}'s Pokemon TCG chase card collection (${totalOwned.value} cards)`;
  const url = `https://www.reddit.com/submit?url=${encodeURIComponent(profileUrl())}&title=${encodeURIComponent(title)}`;
  window.open(url, "_blank");
  showShareMenu.value = false;
}

const shareMenuRef = ref<HTMLElement | null>(null);

function handleClickOutside(e: MouseEvent) {
  if (showShareMenu.value && shareMenuRef.value && !shareMenuRef.value.contains(e.target as Node)) {
    showShareMenu.value = false;
  }
}

onMounted(() => document.addEventListener("click", handleClickOutside));
onUnmounted(() => document.removeEventListener("click", handleClickOutside));

// Lightbox
const selectedCard = ref<PokemonCard | null>(null);
const lightboxOpen = ref(false);

function openLightbox(card: PokemonCard) {
  selectedCard.value = card;
  lightboxOpen.value = true;
}

// Select mode for bulk operations
const selectMode = ref(false);
const selected = ref(new Set<string>());
const bulkLoading = ref(false);

function toggleSelect(cardId: string) {
  const s = new Set(selected.value);
  if (s.has(cardId)) s.delete(cardId);
  else s.add(cardId);
  selected.value = s;
}

function selectAll() {
  const visible = activeSet.value === "all"
    ? allCollectedCards.value.map((c) => c.card.id)
    : filteredSetCards(activeSet.value).map((c) => c.id);
  selected.value = new Set(visible);
}

function exitSelectMode() {
  selectMode.value = false;
  selected.value = new Set();
}

async function removeSelected() {
  if (selected.value.size === 0 || !profile.value) return;
  const ids = [...selected.value].filter((id) => profile.value!.collection[id]);
  if (ids.length === 0) return;
  if (!confirm(`Remove ${ids.length} card${ids.length === 1 ? '' : 's'} from your collection?`)) return;
  bulkLoading.value = true;
  try {
    await bulkRemoveCards(ids);
    for (const id of ids) {
      delete profile.value.collection[id];
      delete profile.value.acquisitions[id];
    }
    profile.value = { ...profile.value, collection: { ...profile.value.collection }, acquisitions: { ...profile.value.acquisitions } };
    exitSelectMode();
  } catch { /* keep selection on error */ }
  finally { bulkLoading.value = false; }
}

async function markSelectedAs(acq: AcquisitionType) {
  if (selected.value.size === 0 || !profile.value) return;
  bulkLoading.value = true;
  try {
    const ids = [...selected.value].filter((id) => profile.value!.collection[id] === "owned");
    await bulkSetAcquisition(ids, acq);
    for (const id of ids) {
      profile.value.acquisitions[id] = acq;
    }
    profile.value = { ...profile.value, acquisitions: { ...profile.value.acquisitions } };
    exitSelectMode();
  } catch { /* keep selection on error */ }
  finally { bulkLoading.value = false; }
}

// Single card remove (tap X on own profile)
async function removeCard(cardId: string) {
  if (!profile.value) return;
  try {
    await removeCardStatus(cardId);
    delete profile.value.collection[cardId];
    delete profile.value.acquisitions[cardId];
    profile.value = { ...profile.value, collection: { ...profile.value.collection }, acquisitions: { ...profile.value.acquisitions } };
  } catch { /* silently fail */ }
}

// Toggle card status (owned/wishlist) on own profile
async function toggleCardStatus(cardId: string, status: CardStatus) {
  if (!profile.value) return;
  const current = profile.value.collection[cardId];
  if (current === status) {
    // Same status: remove it
    await removeCard(cardId);
    return;
  }
  // Different status or no status: set it
  const prev = current;
  profile.value.collection[cardId] = status;
  profile.value = { ...profile.value, collection: { ...profile.value.collection } };
  try {
    await setCardStatus(cardId, status);
  } catch {
    // Revert on failure
    if (prev) {
      profile.value.collection[cardId] = prev;
    } else {
      delete profile.value.collection[cardId];
    }
    profile.value = { ...profile.value, collection: { ...profile.value.collection } };
  }
}

// Single card acquisition toggle
async function cycleAcquisition(cardId: string) {
  if (!profile.value) return;
  const current = profile.value.acquisitions[cardId];
  const next: AcquisitionType | null = !current ? "pulled" : current === "pulled" ? "bought" : null;
  try {
    await bulkSetAcquisition([cardId], next);
    if (next) {
      profile.value.acquisitions[cardId] = next;
    } else {
      delete profile.value.acquisitions[cardId];
    }
    profile.value = { ...profile.value, acquisitions: { ...profile.value.acquisitions } };
  } catch { /* silently fail */ }
}

function handleImportComplete(result: BulkImportResult) {
  if (!profile.value) return;
  for (const cardId of [...result.added, ...result.upgraded]) {
    profile.value.collection[cardId] = "owned";
  }
  profile.value = { ...profile.value, collection: { ...profile.value.collection } };
}

const activeSetLabel = computed(() => {
  if (activeSet.value === "all") return `All (${totalOwned.value + totalWishlist.value})`;
  const s = SETS.find((s) => s.setId === activeSet.value);
  const count = setOwnedCount(activeSet.value);
  return s ? `${s.label}${count > 0 ? ` (${count})` : ""}` : "All";
});

watch(activeSet, (v) => {
  if (v !== "all") loadSetCards(v);
});

const totalOwned = computed(() =>
  profile.value
    ? Object.values(profile.value.collection).filter((s) => s === "owned").length
    : 0
);
const totalWishlist = computed(() =>
  profile.value
    ? Object.values(profile.value.collection).filter((s) => s === "wishlist").length
    : 0
);

function setOwnedCount(setId: string): number {
  if (!profile.value) return 0;
  return Object.entries(profile.value.collection).filter(
    ([id, s]) => id.startsWith(`${setId}-`) && s === "owned"
  ).length;
}

function setWishlistCount(setId: string): number {
  if (!profile.value) return 0;
  return Object.entries(profile.value.collection).filter(
    ([id, s]) => id.startsWith(`${setId}-`) && s === "wishlist"
  ).length;
}

// Status filter: "collected" (owned+wishlist), "owned", "wishlist", "all"
const statusFilter = ref<"collected" | "owned" | "wishlist" | "all">("collected");
const searchQuery = ref("");
watch(activeSet, () => { searchQuery.value = ""; });

function cardStatus(cardId: string): CardStatus | undefined {
  return profile.value?.collection[cardId];
}

function filteredSetCards(setId: string): PokemonCard[] {
  let result = setCards.value[setId] ?? [];
  if (statusFilter.value === "owned") result = result.filter((c) => cardStatus(c.id) === "owned");
  else if (statusFilter.value === "wishlist") result = result.filter((c) => cardStatus(c.id) === "wishlist");
  else if (statusFilter.value === "collected") result = result.filter((c) => cardStatus(c.id));
  const q = searchQuery.value.trim().toLowerCase();
  if (q) result = result.filter((c) => c.name.toLowerCase().includes(q));
  return result;
}

// ── Portfolio Value Dashboard ────────────────────────────────────────
const portfolioReady = computed(() => {
  // True when at least some set cards have loaded
  return Object.keys(setCards.value).length > 0;
});

interface ValuedCard {
  card: PokemonCard;
  price: number;
}

const ownedWithPrices = computed<ValuedCard[]>(() => {
  if (!profile.value) return [];
  const result: ValuedCard[] = [];
  for (const s of SETS) {
    const cards = setCards.value[s.setId];
    if (!cards) continue;
    for (const card of cards) {
      if (cardStatus(card.id) === "owned") {
        const price = card.tcgplayer?.prices?.market ?? card.tcgplayer?.prices?.mid ?? 0;
        if (price > 0) result.push({ card, price });
      }
    }
  }
  return result;
});

const totalValue = computed(() =>
  ownedWithPrices.value.reduce((sum, v) => sum + v.price, 0)
);

const topCards = computed(() =>
  [...ownedWithPrices.value].sort((a, b) => b.price - a.price).slice(0, 5)
);

interface RarityValue { label: string; abbr: string; value: number; count: number; color: string }

const valueByRarity = computed<RarityValue[]>(() => {
  const map = new Map<string, { value: number; count: number }>();
  for (const { card, price } of ownedWithPrices.value) {
    const r = card.rarity;
    const existing = map.get(r) ?? { value: 0, count: 0 };
    existing.value += price;
    existing.count++;
    map.set(r, existing);
  }
  const colorMap: Record<string, string> = {
    "Special Illustration Rare": "#f59e0b",
    "Special Art Rare": "#a855f7",
    "Hyper Rare": "#38bdf8",
    "Mega Hyper Rare": "#ef4444",
    "Illustration Rare": "#10b981",
    "Ultra Rare": "#a855f7",
    "Double Rare": "#f59e0b",
    "ACE SPEC Rare": "#f43f5e",
    "Shiny Rare": "#38bdf8",
    "Shiny Ultra Rare": "#38bdf8",
    "Black White Rare": "#d4d4d8",
    "Rare Ultra": "#a855f7",
    "Rare Secret": "#f59e0b",
    "Rare Rainbow": "#38bdf8",
    "Rare Holo V": "#f59e0b",
    "Rare Holo VSTAR": "#f59e0b",
    "Rare Holo VMAX": "#f59e0b",
    "Radiant Rare": "#10b981",
    "Amazing Rare": "#10b981",
    "Rare Holo GX": "#a855f7",
    "Rare Prism Star": "#f59e0b",
    "Rare Shining": "#10b981",
    "Rare Holo EX": "#a855f7",
    "Rare BREAK": "#38bdf8",
    "Promo": "#f43f5e",
  };
  return [...map.entries()]
    .map(([rarity, data]) => ({
      label: rarity,
      abbr: rarityLabel(rarity),
      value: data.value,
      count: data.count,
      color: colorMap[rarity] ?? "#6b7280",
    }))
    .sort((a, b) => b.value - a.value);
});

const valueBySet = computed(() => {
  const map = new Map<string, { label: string; value: number; count: number }>();
  for (const s of SETS) {
    const cards = setCards.value[s.setId];
    if (!cards) continue;
    let setVal = 0;
    let setCount = 0;
    for (const card of cards) {
      if (cardStatus(card.id) === "owned") {
        const price = card.tcgplayer?.prices?.market ?? card.tcgplayer?.prices?.mid ?? 0;
        if (price > 0) { setVal += price; setCount++; }
      }
    }
    if (setVal > 0) map.set(s.setId, { label: s.label, value: setVal, count: setCount });
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
});

const maxSetValue = computed(() => Math.max(...valueBySet.value.map((s) => s.value), 1));

function formatPrice(n: number): string {
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(2)}`;
}

// Donut chart SVG path helper
function donutSegments(data: { value: number; color: string }[], radius = 40, cx = 50, cy = 50) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return [];
  const segs: { d: string; color: string }[] = [];
  let angle = -90;
  for (const item of data) {
    const pct = item.value / total;
    const sweep = pct * 360;
    const startRad = (angle * Math.PI) / 180;
    const endRad = ((angle + sweep) * Math.PI) / 180;
    const largeArc = sweep > 180 ? 1 : 0;
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    // Handle full circle (single segment = 100%)
    if (pct >= 0.999) {
      segs.push({
        d: `M ${cx - radius} ${cy} A ${radius} ${radius} 0 1 1 ${cx + radius} ${cy} A ${radius} ${radius} 0 1 1 ${cx - radius} ${cy}`,
        color: item.color,
      });
    } else {
      segs.push({ d: `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`, color: item.color });
    }
    angle += sweep;
  }
  return segs;
}

// All collected cards across all loaded sets (including extra sets from collection), respecting statusFilter
const allCollectedCards = computed(() => {
  if (!profile.value) return [];
  const all: { card: PokemonCard; setId: string }[] = [];
  const seen = new Set<string>();

  // Search ALL loaded sets, not just SETS (covers extra sets from collection)
  for (const [setId, cards] of Object.entries(setCards.value)) {
    if (!cards) continue;
    for (const card of cards) {
      const status = cardStatus(card.id);
      if (statusFilter.value === "all") {
        all.push({ card, setId });
        seen.add(card.id);
      } else if (statusFilter.value === "owned" && status === "owned") {
        all.push({ card, setId });
        seen.add(card.id);
      } else if (statusFilter.value === "wishlist" && status === "wishlist") {
        all.push({ card, setId });
        seen.add(card.id);
      } else if (statusFilter.value === "collected" && status) {
        all.push({ card, setId });
        seen.add(card.id);
      }
    }
  }
  const q = searchQuery.value.trim().toLowerCase();
  if (q) return all.filter((entry) => entry.card.name.toLowerCase().includes(q));
  return all;
});

// Cards in collection but not visible in any loaded set data (orphaned entries)
const orphanedCardIds = computed(() => {
  if (!profile.value) return [];
  const visibleIds = new Set<string>();
  for (const cards of Object.values(setCards.value)) {
    if (!cards) continue;
    for (const card of cards) visibleIds.add(card.id);
  }
  return Object.keys(profile.value.collection).filter((id) => !visibleIds.has(id));
});

async function removeOrphaned() {
  if (orphanedCardIds.value.length === 0 || !profile.value) return;
  if (!confirm(`Remove ${orphanedCardIds.value.length} cards that can't be displayed? These are cards from sets or rarities not currently tracked.`)) return;
  try {
    await bulkRemoveCards(orphanedCardIds.value);
    for (const id of orphanedCardIds.value) {
      delete profile.value.collection[id];
      delete profile.value.acquisitions[id];
    }
    profile.value = { ...profile.value, collection: { ...profile.value.collection }, acquisitions: { ...profile.value.acquisitions } };
  } catch { /* silently fail */ }
}

async function loadSetCards(setId: string) {
  if (setCards.value[setId]) return;
  try {
    setCards.value[setId] = await fetchCards(setId);
  } catch {
    setCards.value[setId] = [];
  }
}

async function toggleFollow() {
  if (followLoading.value || !followStatus.value) return;
  followLoading.value = true;
  try {
    if (followStatus.value.isFollowing) {
      followStatus.value = await followApi.unfollowUser(username);
    } else {
      followStatus.value = await followApi.followUser(username);
    }
  } catch {
    // Silently fail, keep current state
  } finally {
    followLoading.value = false;
  }
}

onMounted(async () => {
  try {
    profile.value = await fetchProfile(username);

    // Only load card data for sets the user actually has cards in
    const setsWithCards = new Set(
      Object.keys(profile.value.collection).map((id) => id.split("-")[0])
    );

    const [, followResult] = await Promise.all([
      Promise.allSettled([...setsWithCards].map((sid) => loadSetCards(sid))),
      followApi.getFollowStatus(username).catch(() => null),
    ]);
    if (followResult) followStatus.value = followResult;

  } catch (e) {
    error.value = e instanceof Error ? e.message : "Failed to load profile";
  } finally {
    loading.value = false;
  }

  // Auto-open lightbox from ?card= query param (must happen AFTER loading=false
  // so the CardLightbox component is mounted in the DOM)
  const cardParam = route.query.card as string | undefined;
  if (cardParam && profile.value) {
    const setId = cardParam.split("-")[0];
    await loadSetCards(setId);
    const cards = setCards.value[setId];
    const match = cards?.find((c) => c.id === cardParam);
    if (match) {
      // nextTick ensures the template has rendered before we open
      await nextTick();
      openLightbox(match);
    }
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Loading -->
    <div v-if="loading" class="space-y-4">
      <Skeleton class="h-8 w-48" />
      <Skeleton class="h-4 w-32" />
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
        <Skeleton v-for="i in 8" :key="i" class="aspect-[2.5/3.5] rounded" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive text-lg">{{ error }}</p>
      <RouterLink to="/" class="text-sm text-muted-foreground hover:text-foreground mt-4 inline-block">
        Back to home
      </RouterLink>
    </div>

    <!-- Profile -->
    <template v-else-if="profile">
      <div class="space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 class="text-2xl font-bold">{{ profile.username }}'s Collection</h2>
          <div class="flex items-center gap-3 flex-wrap">
            <button
              v-if="user && !isOwnProfile"
              class="px-4 py-1.5 text-sm font-medium rounded-lg transition-colors"
              :class="followStatus?.isFollowing
                ? 'bg-muted text-muted-foreground hover:bg-destructive/20 hover:text-destructive'
                : 'bg-purple-600 text-white hover:bg-purple-500'"
              :disabled="followLoading"
              @click="toggleFollow"
            >
              {{ followStatus?.isFollowing ? 'Following' : 'Follow' }}
            </button>
            <button
              v-if="isOwnProfile && !selectMode"
              class="text-sm text-purple-400 hover:text-purple-300 transition-colors py-2 px-1"
              @click="showImport = true"
            >
              Import CSV
            </button>
            <button
              v-if="isOwnProfile && !selectMode"
              class="text-sm text-purple-400 hover:text-purple-300 transition-colors py-2 px-1"
              @click="selectMode = true"
            >
              Select
            </button>
            <button
              v-if="isOwnProfile && selectMode"
              class="text-sm text-muted-foreground hover:text-foreground transition-colors py-2 px-1"
              @click="exitSelectMode"
            >
              Cancel
            </button>
            <div ref="shareMenuRef" class="relative">
              <button
                class="text-sm text-purple-400 hover:text-purple-300 transition-colors py-2 px-1"
                @click="showShareMenu = !showShareMenu"
              >
                Share
              </button>
              <div
                v-if="showShareMenu"
                class="absolute right-0 top-full mt-1 z-50 bg-card border border-border rounded-lg shadow-lg py-1 min-w-[160px]"
              >
                <button
                  class="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                  @click="copyProfileLink"
                >
                  {{ linkCopied ? 'Copied!' : 'Copy Link' }}
                </button>
                <button
                  class="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                  @click="shareToX"
                >
                  Share to X
                </button>
                <button
                  class="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                  @click="shareToReddit"
                >
                  Share to Reddit
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
          <span><span class="text-green-400 font-medium">{{ totalOwned }}</span> owned</span>
          <span><span class="text-pink-400 font-medium">{{ totalWishlist }}</span> wishlist</span>
          <template v-if="followStatus">
            <RouterLink :to="`/u/${username}/followers`" class="hover:text-foreground transition-colors">
              <span class="text-foreground font-medium">{{ followStatus.followers }}</span> followers
            </RouterLink>
            <RouterLink :to="`/u/${username}/following`" class="hover:text-foreground transition-colors">
              <span class="text-foreground font-medium">{{ followStatus.followingCount }}</span> following
            </RouterLink>
          </template>
          <span>Collecting since {{ new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) }}</span>
        </div>
      </div>

      <!-- Portfolio Value Dashboard -->
      <div v-if="portfolioReady && totalValue > 0" class="bg-card border border-border/50 rounded-xl p-5 space-y-5">
        <div class="flex items-start gap-6 flex-wrap">
          <!-- Left: donut + total value -->
          <div class="flex items-center gap-4">
            <svg v-if="valueByRarity.length > 0" viewBox="0 0 100 100" class="w-20 h-20 flex-shrink-0">
              <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" class="text-muted/30" stroke-width="8" />
              <path
                v-for="(seg, i) in donutSegments(valueByRarity, 40)"
                :key="i"
                :d="seg.d"
                fill="none"
                :stroke="seg.color"
                stroke-width="8"
                stroke-linecap="round"
              />
            </svg>
            <div class="space-y-1">
              <p class="text-2xl font-bold text-foreground">{{ formatPrice(totalValue) }}</p>
              <p class="text-xs text-muted-foreground">
                {{ ownedWithPrices.length }} owned cards with price data
              </p>
            </div>
          </div>

          <!-- Right: rarity breakdown -->
          <div class="flex-1 min-w-[200px] space-y-1.5">
            <p class="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">By Rarity</p>
            <div v-for="r in valueByRarity" :key="r.label" class="flex items-center gap-2 text-sm">
              <span class="w-2 h-2 rounded-full flex-shrink-0" :style="{ backgroundColor: r.color }" />
              <span class="text-muted-foreground w-10 flex-shrink-0">{{ r.abbr }}</span>
              <span class="font-medium text-foreground w-16 text-right flex-shrink-0">{{ formatPrice(r.value) }}</span>
              <span class="text-xs text-muted-foreground">({{ r.count }})</span>
            </div>
          </div>
        </div>

        <!-- Value by set (horizontal bars) -->
        <div v-if="valueBySet.length > 1" class="space-y-2">
          <p class="text-xs font-semibold text-muted-foreground uppercase tracking-wider">By Set</p>
          <div v-for="s in valueBySet.slice(0, 6)" :key="s.label" class="space-y-0.5">
            <div class="flex items-center justify-between text-xs">
              <span class="text-muted-foreground truncate">{{ s.label }}</span>
              <span class="font-medium text-foreground ml-2">{{ formatPrice(s.value) }}</span>
            </div>
            <div class="h-1.5 bg-muted/50 rounded-full overflow-hidden">
              <div
                class="h-full bg-purple-500/60 rounded-full transition-all duration-500"
                :style="{ width: `${(s.value / maxSetValue) * 100}%` }"
              />
            </div>
          </div>
        </div>

        <!-- Top cards -->
        <div v-if="topCards.length > 0" class="space-y-2">
          <p class="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Most Valuable</p>
          <div class="flex gap-3 overflow-x-auto pb-1">
            <div
              v-for="v in topCards"
              :key="v.card.id"
              class="flex-shrink-0 flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-2 cursor-pointer hover:bg-muted/50 transition-colors"
              @click="openLightbox(v.card)"
            >
              <img
                :src="v.card.imageSmall"
                :alt="v.card.name"
                class="w-8 h-11 rounded object-cover"
                loading="lazy"
              />
              <div class="min-w-0">
                <p class="text-xs font-medium truncate max-w-[120px]">{{ v.card.name }}</p>
                <p class="text-xs text-purple-400 font-semibold">{{ formatPrice(v.price) }}</p>
              </div>
            </div>
          </div>
        </div>

        <p class="text-xs text-muted-foreground pt-2 border-t border-border/30">
          Prices from TCGPlayer. Market values update periodically and may not reflect current listings.
        </p>
      </div>

      <!-- Status filter -->
      <div class="flex items-center gap-1.5 flex-wrap">
        <button
          v-for="sf in [
            { value: 'collected', label: 'Collected', count: totalOwned + totalWishlist },
            { value: 'owned', label: 'Owned', count: totalOwned },
            { value: 'wishlist', label: 'Wishlist', count: totalWishlist },
            { value: 'all', label: 'All Cards' },
          ]"
          :key="sf.value"
          class="px-3 py-2 text-sm rounded-lg transition-colors"
          :class="statusFilter === sf.value
            ? sf.value === 'owned' ? 'bg-green-500/20 text-green-400'
              : sf.value === 'wishlist' ? 'bg-pink-500/20 text-pink-400'
              : 'bg-muted text-foreground'
            : 'text-muted-foreground hover:text-foreground'"
          @click="statusFilter = sf.value as any"
        >
          {{ sf.label }}
          <span v-if="sf.count !== undefined" class="ml-1 opacity-60">{{ sf.count }}</span>
        </button>
        <RouterLink
          :to="`/u/${username}/binders`"
          class="px-3 py-2 text-sm rounded-lg transition-colors text-muted-foreground hover:text-foreground"
        >
          Binders
        </RouterLink>
      </div>

      <div class="flex items-center gap-3 flex-wrap">
        <Input
          v-model="searchQuery"
          placeholder="Search cards..."
          class="max-w-xs bg-muted/50"
        />
        <Select v-model="activeSet">
          <SelectTrigger class="w-64 bg-muted/50">
          <SelectValue :placeholder="activeSetLabel" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            All ({{ totalOwned + totalWishlist }})
          </SelectItem>
          <SelectItem v-for="s in SETS" :key="s.setId" :value="s.setId">
            {{ s.label }}
            <span v-if="setOwnedCount(s.setId) > 0" class="text-green-400 ml-1">
              ({{ setOwnedCount(s.setId) }})
            </span>
          </SelectItem>
        </SelectContent>
        </Select>
      </div>

      <!-- Select mode action bar -->
      <div v-if="selectMode" class="flex items-center gap-2 flex-wrap bg-muted/50 rounded-lg px-4 py-3">
        <button
          class="text-xs text-purple-400 hover:text-purple-300 transition-colors"
          @click="selected.size > 0 ? (selected = new Set()) : selectAll()"
        >
          {{ selected.size > 0 ? 'Deselect All' : 'Select All' }}
        </button>
        <span class="text-xs text-muted-foreground">{{ selected.size }} selected</span>
        <div class="flex-1" />
        <div class="flex items-center gap-1.5">
          <button
            class="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 transition-colors disabled:opacity-50"
            :disabled="selected.size === 0 || bulkLoading"
            @click="markSelectedAs('pulled')"
          >
            Mark Pulled
          </button>
          <button
            class="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors disabled:opacity-50"
            :disabled="selected.size === 0 || bulkLoading"
            @click="markSelectedAs('bought')"
          >
            Mark Bought
          </button>
        </div>
        <div class="w-px h-5 bg-border/50" />
        <button
          class="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/30 ring-1 ring-red-500/20 transition-colors disabled:opacity-50"
          :disabled="selected.size === 0 || bulkLoading"
          @click="removeSelected"
        >
          Remove
        </button>
      </div>

      <!-- All collected cards -->
      <div v-if="activeSet === 'all'" class="mt-4">
        <div v-if="allCollectedCards.length === 0" class="flex flex-col items-center justify-center py-16 gap-4 text-center">
          <template v-if="isOwnProfile && statusFilter === 'collected' && totalOwned === 0 && totalWishlist === 0">
            <div class="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <span class="text-2xl">+</span>
            </div>
            <div>
              <p class="text-foreground font-medium">Your collection is empty</p>
              <p class="text-sm text-muted-foreground mt-1">Start tracking cards from any set, or import your collection from a CSV.</p>
            </div>
            <div class="flex items-center gap-3">
              <RouterLink to="/collect" class="px-4 py-2 text-sm font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors">
                Browse Sets
              </RouterLink>
              <button class="px-4 py-2 text-sm font-medium rounded-lg border border-border text-foreground hover:bg-muted transition-colors" @click="showImport = true">
                Import CSV
              </button>
            </div>
          </template>
          <p v-else-if="!isOwnProfile && totalOwned === 0 && totalWishlist === 0" class="text-muted-foreground">
            {{ profile.username }} hasn't started collecting yet.
          </p>
          <p v-else class="text-muted-foreground">
            {{ searchQuery.trim() ? `No cards matching "${searchQuery.trim()}".` : statusFilter === 'all' ? 'No cards loaded yet.' : `No ${statusFilter === 'collected' ? 'collected' : statusFilter} cards yet.` }}
          </p>
        </div>
        <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          <Card
            v-for="{ card } in allCollectedCards"
            :key="card.id"
            class="overflow-hidden border-border/50 transition-all duration-200 group"
            :class="{
              'ring-2 ring-green-500/50': cardStatus(card.id) === 'owned' && !selected.has(card.id),
              'ring-2 ring-pink-500/50': cardStatus(card.id) === 'wishlist' && !selected.has(card.id),
              'ring-2 ring-purple-500': selected.has(card.id),
              'opacity-40': statusFilter === 'all' && !cardStatus(card.id),
              'cursor-pointer': true,
            }"
            @click="selectMode ? toggleSelect(card.id) : openLightbox(card)"
          >
            <CardContent class="p-2">
              <div class="w-full aspect-[2.5/3.5] rounded bg-muted relative overflow-hidden">
                <img :src="card.imageSmall" :alt="card.name" class="absolute inset-0 w-full h-full object-cover rounded" />
                <!-- Select checkbox -->
                <div v-if="selectMode" class="absolute top-1.5 left-1.5 w-5 h-5 rounded border-2 flex items-center justify-center text-xs font-bold transition-colors"
                  :class="selected.has(card.id) ? 'bg-purple-500 border-purple-500 text-white' : 'border-white/70 bg-black/30'"
                >
                  <span v-if="selected.has(card.id)">&#10003;</span>
                </div>
              </div>
            </CardContent>
            <CardFooter class="flex flex-col items-start gap-1 p-3 pt-0">
              <div class="flex items-center justify-between w-full">
                <p class="font-semibold text-sm truncate">{{ card.name }} <span class="text-muted-foreground font-normal">#{{ card.number }}</span></p>
                <div v-if="isOwnProfile && !selectMode" class="flex gap-0.5 flex-shrink-0 ml-1" @click.stop>
                  <button
                    class="w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors"
                    :class="cardStatus(card.id) === 'owned'
                      ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
                    :aria-label="cardStatus(card.id) === 'owned' ? 'Remove from owned' : 'Mark as owned'"
                    @click="toggleCardStatus(card.id, 'owned')"
                  >&#10003;</button>
                  <button
                    class="w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors"
                    :class="cardStatus(card.id) === 'wishlist'
                      ? 'bg-pink-500/20 text-pink-400 hover:bg-pink-500/30'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
                    :aria-label="cardStatus(card.id) === 'wishlist' ? 'Remove from wishlist' : 'Add to wishlist'"
                    @click="toggleCardStatus(card.id, 'wishlist')"
                  >&#9829;</button>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <Badge variant="outline" class="text-xs border" :class="rarityBadgeColor(card.rarity)">
                  {{ rarityLabel(card.rarity) }}
                </Badge>
                <Badge
                  v-if="profile?.acquisitions[card.id] === 'pulled'"
                  variant="outline"
                  class="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30"
                  :class="{ 'cursor-pointer': isOwnProfile && !selectMode }"
                  @click.stop="isOwnProfile && !selectMode && cycleAcquisition(card.id)"
                >
                  Pulled
                </Badge>
                <Badge
                  v-if="profile?.acquisitions[card.id] === 'bought'"
                  variant="outline"
                  class="text-xs bg-blue-500/20 text-blue-400 border-blue-500/30"
                  :class="{ 'cursor-pointer': isOwnProfile && !selectMode }"
                  @click.stop="isOwnProfile && !selectMode && cycleAcquisition(card.id)"
                >
                  Bought
                </Badge>
                <button
                  v-if="isOwnProfile && !selectMode && cardStatus(card.id) === 'owned' && !profile?.acquisitions[card.id]"
                  class="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  @click.stop="cycleAcquisition(card.id)"
                >
                  + tag
                </button>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>

      <!-- Individual set cards -->
      <div v-else class="mt-4">
        <div v-if="!setCards[activeSet]" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          <Skeleton v-for="i in 8" :key="i" class="aspect-[2.5/3.5] rounded" />
        </div>

        <div v-else-if="filteredSetCards(activeSet).length === 0" class="text-center py-8 text-muted-foreground">
          {{ searchQuery.trim() ? `No cards matching "${searchQuery.trim()}".` : statusFilter === 'all' ? 'No chase cards in this set.' : 'No collected cards in this set yet.' }}
        </div>

        <div v-else class="space-y-3">
          <div class="flex items-center gap-3 text-sm">
            <span class="text-green-400">{{ setOwnedCount(activeSet) }}</span>
            <span class="text-muted-foreground">owned</span>
            <span class="text-muted-foreground">·</span>
            <span class="text-pink-400">{{ setWishlistCount(activeSet) }}</span>
            <span class="text-muted-foreground">wishlist</span>
            <span class="text-muted-foreground">·</span>
            <span class="text-muted-foreground">{{ setCards[activeSet].length - setOwnedCount(activeSet) - setWishlistCount(activeSet) }} missing</span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
            <Card
              v-for="card in filteredSetCards(activeSet)"
              :key="card.id"
              class="overflow-hidden border-border/50 transition-all duration-200 group"
              :class="{
                'ring-2 ring-green-500/50': cardStatus(card.id) === 'owned' && !selected.has(card.id),
                'ring-2 ring-pink-500/50': cardStatus(card.id) === 'wishlist' && !selected.has(card.id),
                'ring-2 ring-purple-500': selected.has(card.id),
                'opacity-40': statusFilter === 'all' && !cardStatus(card.id),
                'cursor-pointer': true,
              }"
            @click="selectMode ? toggleSelect(card.id) : openLightbox(card)"
            >
              <CardContent class="p-2">
                <div class="w-full aspect-[2.5/3.5] rounded bg-muted relative overflow-hidden">
                  <img :src="card.imageSmall" :alt="card.name" class="absolute inset-0 w-full h-full object-cover rounded" />
                  <div v-if="selectMode" class="absolute top-1.5 left-1.5 w-5 h-5 rounded border-2 flex items-center justify-center text-xs font-bold transition-colors"
                    :class="selected.has(card.id) ? 'bg-purple-500 border-purple-500 text-white' : 'border-white/70 bg-black/30'"
                  >
                    <span v-if="selected.has(card.id)">&#10003;</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter class="flex flex-col items-start gap-1 p-3 pt-0">
                <div class="flex items-center justify-between w-full">
                  <p class="font-semibold text-sm truncate">{{ card.name }} <span class="text-muted-foreground font-normal">#{{ card.number }}</span></p>
                  <div v-if="isOwnProfile && !selectMode" class="flex gap-0.5 flex-shrink-0 ml-1" @click.stop>
                    <button
                      class="w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors"
                      :class="cardStatus(card.id) === 'owned'
                        ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
                      :aria-label="cardStatus(card.id) === 'owned' ? 'Remove from owned' : 'Mark as owned'"
                      @click="toggleCardStatus(card.id, 'owned')"
                    >&#10003;</button>
                    <button
                      class="w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors"
                      :class="cardStatus(card.id) === 'wishlist'
                        ? 'bg-pink-500/20 text-pink-400 hover:bg-pink-500/30'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
                      :aria-label="cardStatus(card.id) === 'wishlist' ? 'Remove from wishlist' : 'Add to wishlist'"
                      @click="toggleCardStatus(card.id, 'wishlist')"
                    >&#9829;</button>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" class="text-xs border" :class="rarityBadgeColor(card.rarity)">
                    {{ rarityLabel(card.rarity) }}
                  </Badge>
                  <Badge
                    v-if="profile?.acquisitions[card.id] === 'pulled'"
                    variant="outline"
                    class="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30"
                    :class="{ 'cursor-pointer': isOwnProfile && !selectMode }"
                    @click.stop="isOwnProfile && !selectMode && cycleAcquisition(card.id)"
                  >
                    Pulled
                  </Badge>
                  <Badge
                    v-if="profile?.acquisitions[card.id] === 'bought'"
                    variant="outline"
                    class="text-xs bg-blue-500/20 text-blue-400 border-blue-500/30"
                    :class="{ 'cursor-pointer': isOwnProfile && !selectMode }"
                    @click.stop="isOwnProfile && !selectMode && cycleAcquisition(card.id)"
                  >
                    Bought
                  </Badge>
                  <button
                    v-if="isOwnProfile && !selectMode && cardStatus(card.id) === 'owned' && !profile?.acquisitions[card.id]"
                    class="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    @click.stop="cycleAcquisition(card.id)"
                  >
                    + tag
                  </button>
                </div>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
      <!-- Orphaned cards notice -->
      <div v-if="isOwnProfile && orphanedCardIds.length > 0" class="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p class="text-sm text-amber-400 font-medium">{{ orphanedCardIds.length }} hidden card{{ orphanedCardIds.length === 1 ? '' : 's' }}</p>
          <p class="text-xs text-muted-foreground">Cards from sets or rarities not currently tracked. These count toward your total but can't be displayed.</p>
        </div>
        <button
          class="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/30 ring-1 ring-red-500/20 transition-colors"
          @click="removeOrphaned"
        >
          Remove Hidden Cards
        </button>
      </div>

      <CardLightbox :card="selectedCard" v-model:open="lightboxOpen" />
      <CsvImportDialog
        v-model:open="showImport"
        @imported="handleImportComplete"
      />
    </template>
  </div>
</template>
