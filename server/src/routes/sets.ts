import { Router } from "express";
import type { SetInfo } from "../types.js";
import { getCached, setCache } from "../cache.js";
import { POKEMON_TCG_API } from "../config.js";
import logger from "../logger.js";

const router = Router();

router.get("/", async (_req, res) => {
  const cacheKey = "sets:all";
  const cached = getCached<SetInfo[]>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  const headers: Record<string, string> = {};
  if (process.env.POKEMON_TCG_API_KEY) {
    headers["X-Api-Key"] = process.env.POKEMON_TCG_API_KEY;
  }

  try {
    const response = await fetch(
      `${POKEMON_TCG_API}/sets?orderBy=-releaseDate&pageSize=250`,
      { headers }
    );

    if (!response.ok) {
      res.status(502).json({ error: "Failed to fetch sets from upstream API" });
      return;
    }

    const json = await response.json();
    const sets: SetInfo[] = (json.data ?? []).map((set: any) => ({
      id: set.id,
      name: set.name,
      series: set.series,
      releaseDate: set.releaseDate,
      total: set.total,
      images: {
        symbol: set.images?.symbol ?? "",
        logo: set.images?.logo ?? "",
      },
    }));

    setCache(cacheKey, sets);
    res.json(sets);
  } catch (err) {
    logger.error({ err }, "failed to fetch sets");
    res.status(502).json({ error: "Failed to fetch sets" });
  }
});

export default router;
