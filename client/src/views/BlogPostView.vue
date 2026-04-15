<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useHead } from "@unhead/vue/legacy";
import { blogPosts } from "@/content/blog/posts";
import { useMarkdown } from "@/composables/useMarkdown";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

import { BASE_URL } from "@/composables/useSeo";
import { siteConfig } from "@/lib/siteConfig";
import { formatDate } from "@/lib/dates";
const route = useRoute();
const { renderMarkdown } = useMarkdown();

const post = ref<any>({});
const renderedHtml = ref("");
const isLoading = ref(true);
const error = ref<string | null>(null);
const activeHeading = ref("");
const contentRef = ref<HTMLElement | null>(null);

// Lazy-load all blog markdown files
const markdownModules = import.meta.glob("/src/content/blog/posts/*.md", {
  query: "?raw",
  import: "default",
});

const pageTitle = computed(() =>
  post.value.title ? `${post.value.title} | ${siteConfig.name}` : `Blog | ${siteConfig.name}`
);
const pageDescription = computed(() =>
  post.value.meta_description || post.value.excerpt || "Pokemon TCG community blog."
);

const articlePublished = computed(() => post.value.published_at ?? "");
const articleAuthor = computed(() => post.value.author ?? siteConfig.name);

useHead({
  title: pageTitle,
  meta: [
    { name: "description", content: pageDescription },
    { property: "og:type", content: "article" },
    { property: "og:site_name", content: siteConfig.name },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: pageDescription },
    { property: "og:url", content: computed(() => `${BASE_URL}/blog/${route.params.slug}`) },
    { property: "og:image", content: `${BASE_URL}/og-image.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "article:published_time", content: articlePublished },
    { property: "article:author", content: articleAuthor },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: pageDescription },
    { name: "twitter:image", content: `${BASE_URL}/og-image.png` },
  ],
  link: [{ rel: "canonical", href: computed(() => `${BASE_URL}/blog/${route.params.slug}`) }],
  script: [
    {
      type: "application/ld+json",
      innerHTML: computed(() =>
        JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.value.title ?? "",
          description: post.value.meta_description ?? post.value.excerpt ?? "",
          datePublished: post.value.published_at ?? "",
          dateModified: post.value.updated_at ?? post.value.published_at ?? "",
          author: {
            "@type": "Organization",
            name: siteConfig.name,
            url: BASE_URL,
          },
          publisher: {
            "@type": "Organization",
            name: siteConfig.name,
            url: BASE_URL,
          },
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `${BASE_URL}/blog/${route.params.slug}`,
          },
        })
      ),
    },
  ],
});

// TOC extraction
const processedContent = computed(() => {
  const html = renderedHtml.value;
  if (!html) return { html: "", toc: [] as { id: string; text: string; level: number }[] };

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const headings = doc.querySelectorAll("h2, h3, h4");
  const toc: { id: string; text: string; level: number }[] = [];

  headings.forEach((heading, index) => {
    if (!heading.id) {
      const text = heading.textContent ?? "";
      const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 50);
      heading.setAttribute("id", `heading-${slug}-${index}`);
    }
    toc.push({
      id: heading.id,
      text: heading.textContent ?? "",
      level: parseInt(heading.tagName.substring(1)),
    });
  });

  return { html: doc.body.innerHTML, toc };
});

const processedHtml = computed(() => processedContent.value.html);
const tableOfContents = computed(() => processedContent.value.toc);

function scrollToHeading(id: string) {
  const element = document.getElementById(id);
  if (element) {
    const offset = 100;
    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - offset;
    window.scrollTo({ top: offsetPosition, behavior: "smooth" });
    activeHeading.value = id;
  }
}

function handleScroll() {
  if (!contentRef.value) return;
  const headings = contentRef.value.querySelectorAll("h2[id], h3[id], h4[id]");
  let currentActive = "";
  headings.forEach((heading) => {
    const rect = heading.getBoundingClientRect();
    if (rect.top <= 150) currentActive = heading.id;
  });
  if (currentActive) activeHeading.value = currentActive;
}

// Related posts
const relatedPosts = computed(() =>
  blogPosts
    .filter((p) => p.slug !== route.params.slug)
    .slice(0, 3)
);

async function loadPost(slug: string) {
  isLoading.value = true;
  error.value = null;
  post.value = {};
  renderedHtml.value = "";

  try {
    const postMeta = blogPosts.find((p) => p.slug === slug);
    if (!postMeta) {
      error.value = "Post not found";
      isLoading.value = false;
      return;
    }

    const loaderKey = `/src/content/blog/posts/${slug}.md`;
    const loader = markdownModules[loaderKey];
    if (!loader) {
      error.value = "Post content not found";
      isLoading.value = false;
      return;
    }

    const raw = (await loader()) as string;
    const html = await renderMarkdown(raw);

    if (route.params.slug !== slug) return;

    post.value = postMeta;
    renderedHtml.value = html;
    isLoading.value = false;

    nextTick(() => {
      window.addEventListener("scroll", handleScroll);
      handleScroll();
    });
  } catch (err: any) {
    if (route.params.slug !== slug) return;
    error.value = err.message;
    isLoading.value = false;
  }
}

watch(
  () => route.params.slug,
  (newSlug) => {
    if (newSlug && typeof newSlug === "string") loadPost(newSlug);
  },
  { immediate: true }
);

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<template>
  <div>
    <!-- Loading -->
    <div v-if="isLoading" class="max-w-3xl space-y-4 animate-pulse">
      <Skeleton class="h-6 w-1/3" />
      <Skeleton class="h-10 w-3/4" />
      <Skeleton class="h-4 w-full" />
      <Skeleton class="h-4 w-5/6" />
      <Skeleton class="h-4 w-4/6" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="text-center py-16">
      <p class="text-destructive text-lg">{{ error }}</p>
      <RouterLink to="/blog" class="text-sm text-muted-foreground hover:text-foreground mt-4 inline-block">
        Back to blog
      </RouterLink>
    </div>

    <!-- Content -->
    <div v-else class="lg:flex lg:gap-10">
      <!-- TOC sidebar (desktop) -->
      <aside v-if="tableOfContents.length > 0" class="hidden xl:block xl:w-56 xl:flex-shrink-0 order-last">
        <div class="sticky top-24">
          <nav class="text-sm">
            <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">On this page</p>
            <ul class="space-y-1">
              <li v-for="item in tableOfContents" :key="item.id">
                <a
                  :href="`#${item.id}`"
                  @click.prevent="scrollToHeading(item.id)"
                  class="block py-1 border-l-2 duration-150"
                  :class="[
                    item.level > 3 ? 'pl-6' : 'pl-3',
                    activeHeading === item.id
                      ? 'border-purple-400 text-purple-400'
                      : 'border-border text-muted-foreground hover:text-foreground hover:border-muted-foreground'
                  ]"
                >
                  {{ item.text }}
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      <!-- Main content -->
      <div class="flex-1 max-w-3xl space-y-6">
        <!-- Breadcrumb -->
        <nav class="flex items-center gap-1.5 text-sm">
          <RouterLink to="/" class="text-muted-foreground hover:text-foreground">Home</RouterLink>
          <span class="text-muted-foreground/50">/</span>
          <RouterLink to="/blog" class="text-muted-foreground hover:text-foreground">Blog</RouterLink>
          <span class="text-muted-foreground/50">/</span>
          <span class="text-foreground font-medium truncate max-w-xs">{{ post.title }}</span>
        </nav>

        <!-- Title -->
        <h1 class="text-3xl sm:text-4xl font-bold leading-tight">
          {{ post.title }}
        </h1>

        <!-- Meta -->
        <div class="flex items-center gap-3 text-sm text-muted-foreground">
          <time v-if="post.published_at" :datetime="post.published_at">{{ formatDate(post.published_at) }}</time>
          <span v-if="post.reading_time">{{ post.reading_time }} min read</span>
          <span v-if="post.author">by {{ post.author }}</span>
        </div>

        <!-- Tags -->
        <div v-if="post.tags?.length" class="flex flex-wrap gap-2">
          <Badge
            v-for="tag in post.tags"
            :key="tag"
            variant="outline"
            class="text-xs border-border/50"
          >
            {{ tag }}
          </Badge>
        </div>

        <!-- Hero image -->
        <img
          v-if="post.heroImage"
          :src="post.heroImage"
          :alt="post.title"
          class="w-full rounded-xl border border-border/30"
        />

        <!-- Blog content -->
        <div
          v-html="processedHtml"
          ref="contentRef"
          class="blog-content prose prose-invert prose-sm max-w-none"
        />

        <!-- Related posts -->
        <div v-if="relatedPosts.length > 0" class="pt-8 border-t border-border/30 space-y-4">
          <h3 class="text-lg font-semibold">More from the blog</h3>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <RouterLink
              v-for="rp in relatedPosts"
              :key="rp.slug"
              :to="`/blog/${rp.slug}`"
              class="group bg-card rounded-lg border border-border/50 overflow-hidden hover:border-border transition-colors"
            >
              <img
                v-if="rp.heroImage"
                :src="rp.heroImage"
                :alt="rp.title"
                class="w-full h-24 object-cover"
              />
              <div class="p-4 space-y-1">
              <h4 class="font-medium text-sm group-hover:text-amber-400 transition-colors line-clamp-2">{{ rp.title }}</h4>
              <p class="text-xs text-muted-foreground">{{ rp.reading_time }} min read</p>
              </div>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
/* Blog content typography */
.blog-content h3 {
  font-size: 1.25rem;
  font-weight: 700;
  margin-top: 2rem;
  margin-bottom: 0.75rem;
}
.blog-content h4 {
  font-size: 1.1rem;
  font-weight: 600;
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
}
.blog-content p {
  margin-bottom: 1rem;
  line-height: 1.7;
  color: oklch(0.8 0 0);
}
.blog-content a {
  color: oklch(0.765 0.177 163.223);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.blog-content a:hover {
  color: oklch(0.85 0.177 163.223);
}
.blog-content ul, .blog-content ol {
  margin-bottom: 1rem;
  padding-left: 1.5rem;
}
.blog-content li {
  margin-bottom: 0.25rem;
  line-height: 1.7;
  color: oklch(0.8 0 0);
}
.blog-content blockquote {
  border-left: 3px solid oklch(0.765 0.177 163.223 / 0.5);
  padding-left: 1rem;
  margin: 1.5rem 0;
  color: oklch(0.708 0 0);
  font-style: italic;
}
.blog-content hr {
  border: none;
  border-top: 1px solid oklch(1 0 0 / 0.1);
  margin: 2rem 0;
}
.blog-content strong {
  color: oklch(0.985 0 0);
  font-weight: 600;
}
.blog-content img {
  max-width: 320px;
  width: 100%;
  border-radius: 0.75rem;
  margin: 1rem 0;
  border: 1px solid oklch(1 0 0 / 0.1);
}
</style>
