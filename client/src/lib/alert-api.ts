const BASE = "/api/alerts";

export interface PriceAlert {
  id: number;
  userId: number;
  cardId: string;
  targetPrice: number;
  createdAt: string;
  triggeredAt: string | null;
}

export async function createAlert(cardId: string, targetPrice: number): Promise<PriceAlert> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ cardId, targetPrice }),
  });
  if (!res.ok) {
    let msg = "Failed to create alert";
    try { const data = await res.json(); msg = data.error ?? msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export async function getAlerts(): Promise<PriceAlert[]> {
  const res = await fetch(BASE, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch alerts");
  return res.json();
}

export async function getAlertForCard(cardId: string): Promise<PriceAlert | null> {
  const res = await fetch(`${BASE}/${encodeURIComponent(cardId)}`, {
    credentials: "include",
  });
  if (!res.ok) return null;
  return res.json();
}

export async function deleteAlert(cardId: string): Promise<void> {
  const res = await fetch(`${BASE}/${encodeURIComponent(cardId)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    let msg = "Failed to delete alert";
    try { const data = await res.json(); msg = data.error ?? msg; } catch {}
    throw new Error(msg);
  }
}
