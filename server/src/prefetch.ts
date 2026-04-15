import { getCached, setCache } from "./cache.js";
import { ensureCardImages, hasLocalImages, localUrl } from "./images.js";
import type { PokemonCard } from "./types.js";
import { POKEMON_TCG_API } from "./config.js";
import logger from "./logger.js";

const SETS = [
  "me3", "me2pt5", "me2", "me1",
  "zsv10pt5", "rsv10pt5",
  "sv10", "sv9", "sv8pt5", "sv8", "sv7", "sv6pt5", "sv6", "sv5", "sv4pt5",
  "sv4", "sv3pt5", "sv3", "sv2", "sv1",
  // SWSH era
  "swsh12pt5", "swsh12", "swsh11", "swsh10", "swsh9", "swsh8",
  "cel25", "swsh7", "swsh6", "swsh5", "swsh45", "swsh4", "swsh35",
  "swsh3", "swsh2", "swsh1",
  // SM era
  "sm12", "sm115", "sm11", "sm10", "sm9", "sm8", "sm75",
  "sm7", "sm6", "sm5", "sm4", "sm35", "sm3", "sm2", "sm1",
  // XY era
  "xy12", "xy11", "xy10", "g1", "xy9", "xy8", "xy7", "xy6", "xy5",
  // Promos
  "svp", "swshp", "smp", "xyp",
];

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

export async function prefetchAllSets() {
  logger.info("prefetching card images for all sets");

  const headers: Record<string, string> = {};
  if (process.env.POKEMON_TCG_API_KEY) {
    headers["X-Api-Key"] = process.env.POKEMON_TCG_API_KEY;
  }

  for (const setId of SETS) {
    const cacheKey = `cards:${setId}`;
    if (getCached<PokemonCard[]>(cacheKey)) {
      logger.debug({ setId }, "prefetch: cached, skipping");
      continue;
    }

    try {
      const query = `set.id:${setId} (${RARITY_FILTER})`;
      const url = `${POKEMON_TCG_API}/cards?q=${encodeURIComponent(query)}&orderBy=number&pageSize=250`;
      const response = await fetch(url, { headers });

      if (!response.ok) {
        logger.error({ setId, status: response.status }, "prefetch: API error");
        continue;
      }

      const json = await response.json();
      const rawCards = json.data ?? [];

      // Download images for cards that don't have local copies
      let downloaded = 0;
      for (const card of rawCards) {
        const cardSetId = card.set?.id ?? setId;
        if (!hasLocalImages(cardSetId, card.number)) {
          await ensureCardImages(
            cardSetId,
            card.number,
            card.images?.small ?? "",
            card.images?.large ?? ""
          );
          downloaded++;
          // Small delay between cards to avoid overwhelming the image CDN
          if (downloaded % 5 === 0) await new Promise((r) => setTimeout(r, 500));
        }
      }

      // Build cards with local URLs + price data and cache
      const cards: PokemonCard[] = rawCards.map((card: any) => {
        const cardSetId = card.set?.id ?? setId;
        const tcgRaw = card.tcgplayer;
        const tcgPrices = tcgRaw?.prices?.holofoil ?? tcgRaw?.prices?.reverseHolofoil ?? tcgRaw?.prices?.normal ?? null;

        return {
          id: card.id,
          name: card.name,
          number: card.number,
          rarity: card.rarity,
          imageSmall: localUrl(cardSetId, card.number, "sm"),
          imageLarge: localUrl(cardSetId, card.number, "lg"),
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
      logger.info({ setId, cards: rawCards.length, downloaded }, "prefetch: set complete");
    } catch (err) {
      logger.error({ err, setId }, "prefetch: set failed");
    }
  }

  logger.info("prefetch complete");
}
