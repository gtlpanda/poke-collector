<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useHead } from "@unhead/vue/legacy";
import { useSeo, BASE_URL } from "@/composables/useSeo";
import { blogPosts } from "@/content/blog/posts";
import { formatDate } from "@/lib/dates";
import { siteConfig } from "@/lib/siteConfig";

useSeo({
  title: "Pokemon TCG Blog",
  description: "Pokemon TCG community content: chase card rankings, set guides, price analysis, and collection tips.",
  url: `${BASE_URL}/blog`,
});

// JSON-LD ItemList for blog articles
const blogJsonLd = computed(() => JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `${siteConfig.name} Blog`,
  itemListElement: blogPosts.map((post, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "BlogPosting",
      headline: post.title,
      url: `${BASE_URL}/blog/${post.slug}`,
      datePublished: post.published_at,
    },
  })),
}));

useHead({
  script: [{ type: "application/ld+json", innerHTML: blogJsonLd }],
});

const latestPost = computed(() => blogPosts[0] ?? null);
const olderPosts = computed(() => blogPosts.slice(1));
</script>

<template>
  <div class="space-y-8">
    <div>
      <h2 class="text-2xl font-bold">Blog</h2>
      <p class="text-muted-foreground mt-1">
        Chase card rankings, set guides, and collection tips from the community.
      </p>
    </div>

    <div v-if="blogPosts.length === 0" class="text-center py-16">
      <p class="text-muted-foreground">No posts yet. Check back soon.</p>
    </div>

    <template v-else>
      <!-- Featured (latest) post -->
      <RouterLink
        v-if="latestPost"
        :to="`/blog/${latestPost.slug}`"
        class="group block bg-card rounded-xl border border-border/50 overflow-hidden hover:border-border transition-colors"
      >
        <img
          v-if="latestPost.heroImage"
          :src="latestPost.heroImage"
          :alt="latestPost.title"
          class="w-full h-48 sm:h-56 object-cover"
        />
        <div class="p-6 sm:p-8 space-y-3">
          <div class="flex items-center gap-3 text-xs text-muted-foreground">
            <span class="text-purple-400 font-medium uppercase tracking-wider">Latest</span>
            <time :datetime="latestPost.published_at">{{ formatDate(latestPost.published_at) }}</time>
            <span>{{ latestPost.reading_time }} min read</span>
          </div>
          <h3 class="text-xl sm:text-2xl font-bold group-hover:text-purple-400 transition-colors">
            {{ latestPost.title }}
          </h3>
          <p class="text-muted-foreground line-clamp-2">{{ latestPost.excerpt }}</p>
          <div class="flex flex-wrap gap-2 pt-1">
            <span
              v-for="tag in latestPost.tags.slice(0, 5)"
              :key="tag"
              class="text-xs px-2 py-0.5 rounded-full bg-muted/50 text-muted-foreground"
            >
              {{ tag }}
            </span>
          </div>
        </div>
      </RouterLink>

      <!-- Older posts grid -->
      <div v-if="olderPosts.length > 0" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="post in olderPosts"
          :key="post.slug"
          :to="`/blog/${post.slug}`"
          class="group bg-card rounded-xl border border-border/50 overflow-hidden hover:border-border transition-colors"
        >
          <img
            v-if="post.heroImage"
            :src="post.heroImage"
            :alt="post.title"
            class="w-full h-32 object-cover"
          />
          <div class="p-5 space-y-2">
          <time :datetime="post.published_at" class="text-xs text-muted-foreground">
            {{ formatDate(post.published_at) }}
          </time>
          <h3 class="font-semibold group-hover:text-purple-400 transition-colors line-clamp-2">
            {{ post.title }}
          </h3>
          <p class="text-sm text-muted-foreground line-clamp-2">{{ post.excerpt }}</p>
          <span class="text-xs text-muted-foreground">{{ post.reading_time }} min read</span>
          </div>
        </RouterLink>
      </div>
    </template>
  </div>
</template>
