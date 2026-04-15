const BASE = "/api/matches";

export interface WishlistMatch {
  username: string;
  cardId: string;
}

export interface MatchesResponse {
  canSell: WishlistMatch[];
  canBuy: WishlistMatch[];
}

export interface MatchCounts {
  canSell: number;
  canBuy: number;
}

export async function getMatches(): Promise<MatchesResponse> {
  const res = await fetch(BASE, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch matches");
  return res.json();
}

export async function getMatchCount(): Promise<MatchCounts> {
  const res = await fetch(`${BASE}/count`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch match count");
  return res.json();
}
