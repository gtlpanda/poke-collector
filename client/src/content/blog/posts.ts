/**
 * Blog post manifest.
 * Posts ordered newest-first. Markdown content lives in ./posts/{slug}.md
 *
 * Fields:
 *   slug            — URL-safe identifier, must match markdown filename
 *   title           — Display title
 *   excerpt         — 1-2 sentence hook for cards and meta
 *   meta_description — SEO description (under 160 chars)
 *   published_at    — ISO 8601 timestamp
 *   reading_time    — Integer minutes (word_count / 250)
 *   tags            — Tags for filtering
 *   author          — Author name
 */

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  meta_description: string;
  published_at: string;
  updated_at: string;
  reading_time: number;
  tags: string[];
  author: string;
  heroImage?: string;
}

export const blogPosts: BlogPost[] = [];

export function slugifyTag(tag: string): string {
  return tag.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
