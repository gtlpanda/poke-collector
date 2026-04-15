import { useHead } from "@unhead/vue/legacy";
import { siteConfig } from "@/lib/siteConfig";

const SITE_NAME = siteConfig.name;
export const BASE_URL = siteConfig.url;
const DEFAULT_IMAGE = `${BASE_URL}${siteConfig.ogImage}`;
const DEFAULT_DESCRIPTION = siteConfig.description;

interface SeoOptions {
  title: string;
  description?: string;
  image?: string;
  url?: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
}

export function useSeo(options: SeoOptions) {
  const description = options.description ?? DEFAULT_DESCRIPTION;
  const image = options.image ?? DEFAULT_IMAGE;
  const url = options.url ?? BASE_URL;

  const meta: Array<{ name?: string; property?: string; content: string }> = [
    { name: "description", content: description },
    { property: "og:type", content: options.type ?? "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: options.title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:locale", content: "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: options.title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
  ];

  if (options.noindex) {
    meta.push({ name: "robots", content: "noindex, follow" });
  }

  useHead({
    title: `${options.title} | ${SITE_NAME}`,
    meta,
    link: [{ rel: "canonical", href: url }],
  });
}
