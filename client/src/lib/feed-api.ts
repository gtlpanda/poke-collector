const BASE = "/api/feed";

export interface PullEvent {
  id: number;
  username: string;
  cardId: string;
  createdAt: string;
}

export async function getFeed(
  filter: "all" | "following" = "all",
  limit = 20,
  offset = 0,
): Promise<PullEvent[]> {
  const params = new URLSearchParams({
    filter,
    limit: String(limit),
    offset: String(offset),
  });
  const res = await fetch(`${BASE}?${params}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch feed");
  return res.json();
}
