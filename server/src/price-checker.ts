import webpush from "web-push";
import { getUntriggeredAlertsWithSubs, markAlertTriggered, deleteStaleSubscription } from "./db.js";
import { getCached, setCache } from "./cache.js";
import { POKEMON_TCG_API } from "./config.js";
import logger from "./logger.js";
import { siteConfig } from "./siteConfig.js";

const SITE_URL = siteConfig.url;
const CHECK_INTERVAL = 15 * 60 * 1000; // 15 minutes

interface CardPrice {
  cardId: string;
  market: number | null;
  name: string;
}

async function fetchSetPrices(setId: string): Promise<Map<string, CardPrice>> {
  const cacheKey = `prices:${setId}`;
  const cached = getCached<Map<string, CardPrice>>(cacheKey);
  if (cached) return cached;

  try {
    const headers: Record<string, string> = {};
    if (process.env.POKEMON_TCG_API_KEY) {
      headers["X-Api-Key"] = process.env.POKEMON_TCG_API_KEY;
    }

    const res = await fetch(
      `${POKEMON_TCG_API}/cards?q=set.id:${setId}&select=id,name,tcgplayer`,
      { headers }
    );

    if (!res.ok) return new Map();

    const json = await res.json();
    const prices = new Map<string, CardPrice>();

    for (const card of json.data ?? []) {
      const p = card.tcgplayer?.prices;
      const priceObj = p?.holofoil ?? p?.reverseHolofoil ?? p?.normal ?? {};
      prices.set(card.id, {
        cardId: card.id,
        market: priceObj.market ?? null,
        name: card.name,
      });
    }

    setCache(cacheKey, prices, 15 * 60 * 1000); // 15 min cache
    return prices;
  } catch (err) {
    logger.error({ err, setId }, "failed to fetch prices for set");
    return new Map();
  }
}

async function checkPrices() {
  try {
    const alerts = await getUntriggeredAlertsWithSubs();
    if (alerts.length === 0) return;

    // Group alerts by set ID for efficient batch fetching
    const bySet = new Map<string, typeof alerts>();
    for (const alert of alerts) {
      const setId = alert.cardId.split("-")[0];
      const group = bySet.get(setId) ?? [];
      group.push(alert);
      bySet.set(setId, group);
    }

    for (const [setId, setAlerts] of bySet) {
      const prices = await fetchSetPrices(setId);

      // Group by alertId to handle multi-device (one alert, multiple subscriptions)
      const byAlert = new Map<number, typeof setAlerts>();
      for (const alert of setAlerts) {
        const group = byAlert.get(alert.alertId) ?? [];
        group.push(alert);
        byAlert.set(alert.alertId, group);
      }

      for (const [alertId, subs] of byAlert) {
        const first = subs[0];
        const cardPrice = prices.get(first.cardId);
        if (!cardPrice?.market) continue;
        if (cardPrice.market > first.targetPrice) continue;

        // Price hit target, send to all subscriptions
        const payload = JSON.stringify({
          title: "Price Alert",
          body: `${cardPrice.name} dropped to $${cardPrice.market.toFixed(2)} (your target: $${first.targetPrice.toFixed(2)})`,
          url: `${SITE_URL}/alerts`,
        });

        let anyDelivered = false;
        for (const sub of subs) {
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
              payload
            );
            anyDelivered = true;
          } catch (err: any) {
            if (err.statusCode === 410 || err.statusCode === 404) {
              await deleteStaleSubscription(sub.endpoint);
            } else {
              logger.error({ statusCode: err.statusCode, message: err.message, endpoint: sub.endpoint }, "push send failed");
            }
          }
        }

        // Only mark triggered if at least one push succeeded
        if (anyDelivered) {
          await markAlertTriggered(alertId);
        }
      }

      // Rate limit: small delay between sets to avoid hammering the API
      await new Promise((r) => setTimeout(r, 500));
    }
  } catch (err) {
    logger.error({ err }, "price check error");
  }
}

export function startPriceChecker() {
  const vapidPublic = process.env.VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = siteConfig.vapidSubject;

  if (!vapidPublic || !vapidPrivate) {
    logger.info("price checker skipped (VAPID keys not configured)");
    return;
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  logger.info({ intervalMinutes: CHECK_INTERVAL / 60000 }, "price checker started");

  // Sequential loop: wait for check to finish before scheduling next
  async function loop() {
    await checkPrices();
    setTimeout(loop, CHECK_INTERVAL);
  }

  // Initial check after 1 minute (let server warm up)
  setTimeout(loop, 60 * 1000);
}
