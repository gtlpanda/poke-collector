import type { PokemonCard } from "./types";

const BASE = "/api";

export async function fetchCards(setId: string): Promise<PokemonCard[]> {
  const res = await fetch(`${BASE}/cards?setId=${encodeURIComponent(setId)}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error(`Failed to fetch cards: ${res.status}`);
  return res.json();
}

export interface CardCommunityStats {
  owned: number;
  wishlisted: number;
}

export async function fetchCardStats(cardId: string): Promise<CardCommunityStats> {
  const res = await fetch(`${BASE}/cards/${encodeURIComponent(cardId)}/stats`);
  if (!res.ok) throw new Error("Failed to fetch card stats");
  return res.json();
}
