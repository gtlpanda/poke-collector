export interface Release {
  name: string;
  setId?: string; // if in our app, links to card grid
  series: "Mega Evolution" | "Scarlet & Violet" | "Sword & Shield" | "Sun & Moon" | "XY";
  date: string; // YYYY-MM-DD
  products?: string[]; // ETB, Booster Bundle, etc.
  logoUrl?: string;
  status: "released" | "upcoming";
}

// Upcoming sets — manually update when The Pokemon Company announces new sets
const UPCOMING: Release[] = [
  {
    name: "Mega Evolution — Raging Skies",
    series: "Mega Evolution",
    date: "2026-06-27",
    products: ["Elite Trainer Box", "Booster Bundle", "Booster Box", "Tech Sticker Collection"],
    status: "upcoming",
  },
  {
    name: "Mega Evolution — Chaos Rising",
    series: "Mega Evolution",
    date: "2026-05-22",
    products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"],
    status: "upcoming",
  },
];

// All released sets we support (matched to app set IDs)
const RELEASED: Release[] = [
  { name: "Perfect Order", setId: "me3", series: "Mega Evolution", date: "2026-03-27", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Ascended Heroes", setId: "me2pt5", series: "Mega Evolution", date: "2026-01-30", status: "released", products: ["Elite Trainer Box", "Tech Sticker Collection"] },
  { name: "Phantasmal Flames", setId: "me2", series: "Mega Evolution", date: "2025-11-14", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Mega Evolution", setId: "me1", series: "Mega Evolution", date: "2025-09-26", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Black Bolt", setId: "zsv10pt5", series: "Scarlet & Violet", date: "2025-07-18", status: "released", products: ["Elite Trainer Box", "Booster Bundle"] },
  { name: "White Flare", setId: "rsv10pt5", series: "Scarlet & Violet", date: "2025-07-18", status: "released", products: ["Elite Trainer Box", "Booster Bundle"] },
  { name: "Destined Rivals", setId: "sv10", series: "Scarlet & Violet", date: "2025-05-30", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Journey Together", setId: "sv9", series: "Scarlet & Violet", date: "2025-03-28", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Prismatic Evolutions", setId: "sv8pt5", series: "Scarlet & Violet", date: "2025-01-17", status: "released", products: ["Elite Trainer Box", "Binder Collection", "Poster Collection"] },
  { name: "Surging Sparks", setId: "sv8", series: "Scarlet & Violet", date: "2024-11-08", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Stellar Crown", setId: "sv7", series: "Scarlet & Violet", date: "2024-09-13", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Shrouded Fable", setId: "sv6pt5", series: "Scarlet & Violet", date: "2024-08-02", status: "released", products: ["Elite Trainer Box"] },
  { name: "Twilight Masquerade", setId: "sv6", series: "Scarlet & Violet", date: "2024-05-24", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Temporal Forces", setId: "sv5", series: "Scarlet & Violet", date: "2024-03-22", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Paldean Fates", setId: "sv4pt5", series: "Scarlet & Violet", date: "2024-01-26", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Paradox Rift", setId: "sv4", series: "Scarlet & Violet", date: "2023-11-03", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "151", setId: "sv3pt5", series: "Scarlet & Violet", date: "2023-09-22", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Binder Collection"] },
  { name: "Obsidian Flames", setId: "sv3", series: "Scarlet & Violet", date: "2023-08-11", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Paldea Evolved", setId: "sv2", series: "Scarlet & Violet", date: "2023-06-09", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Scarlet & Violet", setId: "sv1", series: "Scarlet & Violet", date: "2023-03-31", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  // SWSH era
  { name: "Crown Zenith", setId: "swsh12pt5", series: "Sword & Shield", date: "2023-01-20", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Silver Tempest", setId: "swsh12", series: "Sword & Shield", date: "2022-11-11", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Lost Origin", setId: "swsh11", series: "Sword & Shield", date: "2022-09-09", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Astral Radiance", setId: "swsh10", series: "Sword & Shield", date: "2022-05-27", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Brilliant Stars", setId: "swsh9", series: "Sword & Shield", date: "2022-02-25", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Fusion Strike", setId: "swsh8", series: "Sword & Shield", date: "2021-11-12", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Celebrations", setId: "cel25", series: "Sword & Shield", date: "2021-10-08", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Evolving Skies", setId: "swsh7", series: "Sword & Shield", date: "2021-08-27", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Chilling Reign", setId: "swsh6", series: "Sword & Shield", date: "2021-06-18", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Battle Styles", setId: "swsh5", series: "Sword & Shield", date: "2021-03-19", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Shining Fates", setId: "swsh45", series: "Sword & Shield", date: "2021-02-19", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Vivid Voltage", setId: "swsh4", series: "Sword & Shield", date: "2020-11-13", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Champion's Path", setId: "swsh35", series: "Sword & Shield", date: "2020-09-25", status: "released", products: ["Elite Trainer Box"] },
  { name: "Darkness Ablaze", setId: "swsh3", series: "Sword & Shield", date: "2020-08-14", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Rebel Clash", setId: "swsh2", series: "Sword & Shield", date: "2020-05-01", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  { name: "Sword & Shield", setId: "swsh1", series: "Sword & Shield", date: "2020-02-07", status: "released", products: ["Elite Trainer Box", "Booster Bundle", "Booster Box"] },
  // SM era
  { name: "Cosmic Eclipse", setId: "sm12", series: "Sun & Moon", date: "2019-11-01", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Hidden Fates", setId: "sm115", series: "Sun & Moon", date: "2019-08-23", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Unified Minds", setId: "sm11", series: "Sun & Moon", date: "2019-08-02", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Unbroken Bonds", setId: "sm10", series: "Sun & Moon", date: "2019-05-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Team Up", setId: "sm9", series: "Sun & Moon", date: "2019-02-01", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Lost Thunder", setId: "sm8", series: "Sun & Moon", date: "2018-11-02", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Dragon Majesty", setId: "sm75", series: "Sun & Moon", date: "2018-09-07", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Celestial Storm", setId: "sm7", series: "Sun & Moon", date: "2018-08-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Forbidden Light", setId: "sm6", series: "Sun & Moon", date: "2018-05-04", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Ultra Prism", setId: "sm5", series: "Sun & Moon", date: "2018-02-02", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Crimson Invasion", setId: "sm4", series: "Sun & Moon", date: "2017-11-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Shining Legends", setId: "sm35", series: "Sun & Moon", date: "2017-10-06", status: "released", products: ["Elite Trainer Box", "Premium Collection"] },
  { name: "Burning Shadows", setId: "sm3", series: "Sun & Moon", date: "2017-08-05", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Guardians Rising", setId: "sm2", series: "Sun & Moon", date: "2017-05-05", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Sun & Moon", setId: "sm1", series: "Sun & Moon", date: "2017-02-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  // XY era
  { name: "Evolutions", setId: "xy12", series: "XY", date: "2016-11-02", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Steam Siege", setId: "xy11", series: "XY", date: "2016-08-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Fates Collide", setId: "xy10", series: "XY", date: "2016-05-02", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Generations", setId: "g1", series: "XY", date: "2016-02-22", status: "released", products: ["Elite Trainer Box"] },
  { name: "BREAKpoint", setId: "xy9", series: "XY", date: "2016-02-03", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "BREAKthrough", setId: "xy8", series: "XY", date: "2015-11-04", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Ancient Origins", setId: "xy7", series: "XY", date: "2015-08-12", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Roaring Skies", setId: "xy6", series: "XY", date: "2015-05-06", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
  { name: "Primal Clash", setId: "xy5", series: "XY", date: "2015-02-04", status: "released", products: ["Elite Trainer Box", "Booster Box"] },
];

export function getAllReleases(): Release[] {
  return [...UPCOMING, ...RELEASED].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function timeAgo(dateStr: string): string {
  const days = -daysUntil(dateStr);
  if (days < 0) return "upcoming";
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

export function countdown(dateStr: string): string {
  const days = daysUntil(dateStr);
  if (days <= 0) return "Released!";
  if (days === 1) return "Tomorrow!";
  if (days <= 7) return `${days} days away`;
  if (days <= 30) return `${Math.floor(days / 7)} weeks away`;
  return `${Math.floor(days / 30)} months away`;
}
