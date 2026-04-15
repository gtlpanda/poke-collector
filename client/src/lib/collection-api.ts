export type CardStatus = "owned" | "wishlist";

const BASE = "/api/collection";

export async function fetchCollectionStatuses(
  setId: string
): Promise<Record<string, CardStatus>> {
  const res = await fetch(`${BASE}/${encodeURIComponent(setId)}`, {
    credentials: "include",
  });
  if (res.status === 401) return {};
  if (!res.ok) throw new Error("Failed to fetch collection");
  return res.json();
}

// Fetch statuses across all sets (for binder picker)
export async function getAllUserCardStatuses(): Promise<Record<string, CardStatus>> {
  const SETS = [
    "me3", "me2pt5", "me2", "me1", "zsv10pt5", "rsv10pt5",
    "sv10", "sv9", "sv8pt5", "sv8", "sv7", "sv6pt5", "sv6", "sv5", "sv4pt5",
    "sv4", "sv3pt5", "sv3", "sv2", "sv1",
    "swsh12pt5", "swsh12", "swsh11", "swsh10", "swsh9", "swsh8",
    "cel25", "swsh7", "swsh6", "swsh5", "swsh45", "swsh4", "swsh35",
    "swsh3", "swsh2", "swsh1",
    "sm12", "sm115", "sm11", "sm10", "sm9", "sm8", "sm75",
    "sm7", "sm6", "sm5", "sm4", "sm35", "sm3", "sm2", "sm1",
    "xy12", "xy11", "xy10", "g1", "xy9", "xy8", "xy7", "xy6", "xy5",
    "svp", "swshp", "smp", "xyp",
  ];
  const all: Record<string, CardStatus> = {};
  const results = await Promise.allSettled(SETS.map((s) => fetchCollectionStatuses(s)));
  for (const result of results) {
    if (result.status === "fulfilled") Object.assign(all, result.value);
  }
  return all;
}

export async function setCardStatus(
  cardId: string,
  status: CardStatus
): Promise<void> {
  const res = await fetch(`${BASE}/${encodeURIComponent(cardId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update card status");
}

export interface BulkImportResult {
  added: string[];
  upgraded: string[];
  skipped: string[];
  invalid: string[];
}

export async function bulkImportCards(
  cardIds: string[]
): Promise<BulkImportResult> {
  const res = await fetch(`${BASE}/bulk-import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ cardIds }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Import failed");
  }
  return res.json().catch(() => {
    throw new Error("Invalid response from server");
  });
}

export type AcquisitionType = "pulled" | "bought";

export async function bulkRemoveCards(
  cardIds: string[]
): Promise<{ removed: number }> {
  const res = await fetch(`${BASE}/bulk-remove`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ cardIds }),
  });
  if (!res.ok) throw new Error("Failed to remove cards");
  return res.json();
}

export async function bulkSetAcquisition(
  cardIds: string[],
  acquisition: AcquisitionType | null
): Promise<{ updated: number }> {
  const res = await fetch(`${BASE}/bulk-acquisition`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ cardIds, acquisition }),
  });
  if (!res.ok) throw new Error("Failed to update acquisition");
  return res.json();
}

export async function removeCardStatus(cardId: string): Promise<void> {
  const res = await fetch(`${BASE}/${encodeURIComponent(cardId)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to remove card status");
}
