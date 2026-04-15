import { Router } from "express";
import type { PokemonCard } from "../types.js";
import { getCached, setCache } from "../cache.js";
import { ensureCardImages, hasLocalImages, localUrl } from "../images.js";
import { getCardCommunityStats } from "../db.js";
import { POKEMON_TCG_API } from "../config.js";
import logger from "../logger.js";

const router = Router();

const CARD_ID_RE = /^[a-zA-Z0-9._-]+-[a-zA-Z0-9]+$/;

// GET /api/cards/:cardId/stats -- community stats for a card
router.get("/:cardId/stats", async (req, res) => {
  const { cardId } = req.params;
  if (!CARD_ID_RE.test(cardId)) {
    res.status(400).json({ error: "Invalid card ID" });
    return;
  }
  try {
    const stats = await getCardCommunityStats(cardId);
    res.json(stats);
  } catch (err) {
    logger.error({ err, cardId }, "failed to fetch card stats");
    res.status(500).json({ error: "Failed to fetch card stats" });
  }
});

const RARITY_FILTER = [
  // SV + ME era
  'rarity:"Illustration Rare"',
  'rarity:"Special Illustration Rare"',
  'rarity:"Special Art Rare"',
  'rarity:"Hyper Rare"',
  'rarity:"Mega Hyper Rare"',
  'rarity:"Ultra Rare"',
  'rarity:"Double Rare"',
  'rarity:"ACE SPEC Rare"',
  'rarity:"Shiny Rare"',
  'rarity:"Shiny Ultra Rare"',
  'rarity:"Black White Rare"',
  // SWSH era
  'rarity:"Rare Ultra"',
  'rarity:"Rare Secret"',
  'rarity:"Rare Rainbow"',
  'rarity:"Rare Holo V"',
  'rarity:"Rare Holo VSTAR"',
  'rarity:"Rare Holo VMAX"',
  'rarity:"Radiant Rare"',
  'rarity:"Amazing Rare"',
  // SM era
  'rarity:"Rare Holo GX"',
  'rarity:"Rare Prism Star"',
  'rarity:"Rare Shining"',
  // XY era
  'rarity:"Rare Holo EX"',
  'rarity:"Rare BREAK"',
  // Promos
  'rarity:"Promo"',
].join(" OR ");

router.get("/", async (req, res) => {
  const setId = req.query.setId as string | undefined;

  if (!setId || !/^[a-zA-Z0-9.]+$/.test(setId)) {
    res.status(400).json({ error: "Invalid or missing setId" });
    return;
  }

  const cacheKey = `cards:${setId}`;
  const cached = getCached<PokemonCard[]>(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  const query = `set.id:${setId} (${RARITY_FILTER})`;
  const url = `${POKEMON_TCG_API}/cards?q=${encodeURIComponent(query)}&orderBy=number&pageSize=250`;

  const headers: Record<string, string> = {};
  if (process.env.POKEMON_TCG_API_KEY) {
    headers["X-Api-Key"] = process.env.POKEMON_TCG_API_KEY;
  }

  try {
    const response = await fetch(url, { headers });

    if (!response.ok) {
      const text = await response.text();
      logger.error({ status: response.status, body: text, setId }, "Pokemon TCG API error");
      res.status(502).json({ error: "Failed to fetch cards from upstream API" });
      return;
    }

    const json = await response.json();

    // Fetch additional pages if the set has more than 250 cards matching our filter (e.g. promo sets)
    let allRawCards = json.data ?? [];
    const totalCount = json.totalCount ?? allRawCards.length;
    let page = 2;
    while (allRawCards.length < totalCount) {
      const nextUrl = `${POKEMON_TCG_API}/cards?q=${encodeURIComponent(query)}&orderBy=number&pageSize=250&page=${page}`;
      const nextRes = await fetch(nextUrl, { headers });
      if (!nextRes.ok) break;
      const nextJson = await nextRes.json();
      allRawCards = allRawCards.concat(nextJson.data ?? []);
      page++;
    }

    // Map cards immediately — use local images if already downloaded, remote URLs otherwise
    const cards: PokemonCard[] = allRawCards.map((card: any) => {
      const remoteSmall = card.images?.small ?? "";
      const remoteLarge = card.images?.large ?? "";
      const cardSetId = card.set?.id ?? setId;
      const hasLocal = hasLocalImages(cardSetId, card.number);

      // Extract TCGplayer price data
      const tcgRaw = card.tcgplayer;
      const tcgPrices = tcgRaw?.prices?.holofoil ?? tcgRaw?.prices?.reverseHolofoil ?? tcgRaw?.prices?.normal ?? null;

      return {
        id: card.id,
        name: card.name,
        number: card.number,
        rarity: card.rarity,
        imageSmall: hasLocal ? localUrl(cardSetId, card.number, "sm") : remoteSmall,
        imageLarge: hasLocal ? localUrl(cardSetId, card.number, "lg") : remoteLarge,
        setId: cardSetId,
        setName: card.set?.name ?? "",
        artist: card.artist,
        types: card.types,
        supertype: card.supertype,
        hp: card.hp,
        tcgplayer: tcgPrices ? {
          url: tcgRaw?.url,
          updatedAt: tcgRaw?.updatedAt,
          prices: {
            low: tcgPrices.low ?? null,
            mid: tcgPrices.mid ?? null,
            high: tcgPrices.high ?? null,
            market: tcgPrices.market ?? null,
            directLow: tcgPrices.directLow ?? null,
          },
        } : undefined,
      };
    });

    setCache(cacheKey, cards);
    res.json(cards);

    // Download and convert images in the background (don't block the response)
    const toDownload = allRawCards.filter(
      (card: any) => !hasLocalImages(card.set?.id ?? setId, card.number)
    );
    if (toDownload.length > 0) {
      Promise.all(
        toDownload.map((card: any) =>
          ensureCardImages(
            card.set?.id ?? setId,
            card.number,
            card.images?.small ?? "",
            card.images?.large ?? ""
          )
        )
      ).then(() => {
        // Update cache with local URLs after download completes
        const updated: PokemonCard[] = cards.map((c) => ({
          ...c,
          imageSmall: localUrl(c.setId, c.number, "sm"),
          imageLarge: localUrl(c.setId, c.number, "lg"),
        }));
        setCache(cacheKey, updated);
      }).catch((err) => {
        logger.error({ err, setId }, "background image download failed");
      });
    }
  } catch (err) {
    logger.error({ err, setId }, "failed to fetch cards");
    res.status(502).json({ error: "Failed to fetch cards" });
  }
});

export default router;
