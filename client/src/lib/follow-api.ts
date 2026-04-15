const BASE = "/api/follows";

export interface FollowStatus {
  isFollowing: boolean;
  followers: number;
  followingCount: number;
}

export interface FollowUser {
  username: string;
  createdAt: string;
}

function mapStatus(data: any): FollowStatus {
  return {
    isFollowing: data.isFollowing,
    followers: data.followers,
    followingCount: data.followingCount,
  };
}

export async function getFollowStatus(username: string): Promise<FollowStatus> {
  const res = await fetch(`${BASE}/${encodeURIComponent(username)}/status`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch follow status");
  return mapStatus(await res.json());
}

export async function followUser(username: string): Promise<FollowStatus> {
  const res = await fetch(`${BASE}/${encodeURIComponent(username)}`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) {
    let msg = "Failed to follow user";
    try { const data = await res.json(); msg = data.error ?? msg; } catch {}
    throw new Error(msg);
  }
  return mapStatus(await res.json());
}

export async function unfollowUser(username: string): Promise<FollowStatus> {
  const res = await fetch(`${BASE}/${encodeURIComponent(username)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    let msg = "Failed to unfollow user";
    try { const data = await res.json(); msg = data.error ?? msg; } catch {}
    throw new Error(msg);
  }
  return mapStatus(await res.json());
}

export async function getFollowers(username: string): Promise<FollowUser[]> {
  const res = await fetch(`${BASE}/${encodeURIComponent(username)}/followers`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch followers");
  return res.json();
}

export async function getFollowing(username: string): Promise<FollowUser[]> {
  const res = await fetch(`${BASE}/${encodeURIComponent(username)}/following`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch following");
  return res.json();
}
