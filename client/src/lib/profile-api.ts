import type { CardStatus } from "./collection-api";

export interface PublicProfile {
  username: string;
  createdAt: string;
  isPublic: boolean;
  collection: Record<string, CardStatus>;
  acquisitions: Record<string, string>;
}

export async function fetchProfile(username: string): Promise<PublicProfile> {
  const res = await fetch(`/api/profile/${encodeURIComponent(username)}`);
  if (res.status === 404) throw new Error("User not found");
  if (!res.ok) throw new Error("Failed to load profile");
  return res.json();
}
