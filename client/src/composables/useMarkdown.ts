import { marked } from "marked";

marked.setOptions({
  gfm: true,
  breaks: false,
});

export function useMarkdown() {
  async function renderMarkdown(raw: string): Promise<string> {
    return marked.parse(raw) as string;
  }

  return { renderMarkdown };
}
