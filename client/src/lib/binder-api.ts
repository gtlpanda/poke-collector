export interface Binder {
  id: number;
  userId: number;
  slug: string;
  name: string;
  description?: string;
  isPublic: boolean;
  createdAt: string;
}

export interface BinderWithCards extends Binder {
  username?: string;
  cards: { cardId: string; position: number }[];
}

const BASE = "/api/binders";

export async function createBinder(name: string, description?: string): Promise<Binder> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ name, description }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to create binder");
  }
  return res.json();
}

export async function fetchMyBinders(): Promise<Binder[]> {
  const res = await fetch(`${BASE}/mine`, { credentials: "include" });
  if (res.status === 401) return [];
  if (!res.ok) throw new Error("Failed to fetch binders");
  return res.json();
}

export async function fetchUserBinders(username: string): Promise<Binder[]> {
  const res = await fetch(`${BASE}/user/${encodeURIComponent(username)}`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchBinder(username: string, slug: string): Promise<BinderWithCards> {
  const res = await fetch(`${BASE}/user/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error("Binder not found");
  return res.json();
}

export async function updateBinderCards(
  binderId: number,
  cards: { cardId: string; position: number }[]
): Promise<void> {
  const res = await fetch(`${BASE}/${binderId}/cards`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ cards }),
  });
  if (!res.ok) throw new Error("Failed to update binder");
}

export async function deleteBinder(binderId: number): Promise<void> {
  const res = await fetch(`${BASE}/${binderId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to delete binder");
}
