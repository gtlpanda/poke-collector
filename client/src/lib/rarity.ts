/** Shared rarity display utilities */

const RARITY_LABELS: Record<string, string> = {
  // SV + ME era
  "Illustration Rare": "IR",
  "Special Illustration Rare": "SIR",
  "Special Art Rare": "SAR",
  "Hyper Rare": "HR",
  "Mega Hyper Rare": "MHR",
  "Ultra Rare": "UR",
  "Double Rare": "RR",
  "ACE SPEC Rare": "ACE",
  "Shiny Rare": "Shiny",
  "Shiny Ultra Rare": "Shiny UR",
  "Black White Rare": "BWR",
  // SWSH era
  "Rare Ultra": "Ultra",
  "Rare Secret": "Secret",
  "Rare Rainbow": "Rainbow",
  "Rare Holo V": "V",
  "Rare Holo VSTAR": "VSTAR",
  "Rare Holo VMAX": "VMAX",
  "Radiant Rare": "Radiant",
  "Amazing Rare": "Amazing",
  // SM era
  "Rare Holo GX": "GX",
  "Rare Prism Star": "Prism",
  "Rare Shining": "Shining",
  // XY era
  "Rare Holo EX": "EX",
  "Rare BREAK": "BREAK",
  // Promos
  "Promo": "Promo",
};

/** Returns a Tailwind text color class for inline rarity text (e.g. feed items). */
export function rarityTextColor(rarity: string): string {
  if (rarity === "Illustration Rare") return "text-emerald-400";
  if (rarity.includes("Illustration")) return "text-amber-400";
  if (rarity.includes("Art")) return "text-purple-400";
  if (rarity.includes("Hyper")) return "text-sky-400";
  if (rarity.includes("ACE SPEC")) return "text-rose-400";
  if (rarity.includes("Shiny")) return "text-sky-400";
  if (rarity.includes("Black White")) return "text-foreground";
  if (rarity.includes("Rainbow") || rarity.includes("Secret")) return "text-sky-400";
  if (rarity === "Ultra Rare" || rarity === "Double Rare") return "text-purple-400";
  if (rarity.includes("Ultra") || rarity.includes("GX") || rarity.includes("EX")) return "text-purple-400";
  if (rarity.includes("VSTAR") || rarity.includes("VMAX") || rarity.includes("V")) return "text-amber-400";
  if (rarity.includes("Radiant") || rarity.includes("Amazing")) return "text-emerald-400";
  if (rarity.includes("Prism")) return "text-amber-400";
  if (rarity.includes("Shining")) return "text-emerald-400";
  if (rarity.includes("BREAK")) return "text-sky-400";
  if (rarity === "Promo") return "text-rose-400";
  return "text-muted-foreground";
}

/** Returns badge classes (bg/text/border) for rarity badges. */
export function rarityBadgeColor(rarity: string): string {
  if (rarity === "Illustration Rare") return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  if (rarity.includes("Illustration")) return "bg-amber-500/20 text-amber-400 border-amber-500/30";
  if (rarity.includes("Art")) return "bg-purple-500/20 text-purple-400 border-purple-500/30";
  if (rarity.includes("Hyper")) return "bg-sky-500/20 text-sky-400 border-sky-500/30";
  if (rarity.includes("ACE SPEC")) return "bg-rose-500/20 text-rose-400 border-rose-500/30";
  if (rarity.includes("Shiny")) return "bg-sky-500/20 text-sky-400 border-sky-500/30";
  if (rarity.includes("Black White")) return "bg-foreground/10 text-foreground border-foreground/20";
  if (rarity === "Ultra Rare" || rarity === "Double Rare") return "bg-purple-500/20 text-purple-400 border-purple-500/30";
  if (rarity.includes("Rainbow")) return "bg-sky-500/20 text-sky-400 border-sky-500/30";
  if (rarity.includes("Secret")) return "bg-amber-500/20 text-amber-400 border-amber-500/30";
  if (rarity.includes("Ultra")) return "bg-purple-500/20 text-purple-400 border-purple-500/30";
  if (rarity.includes("GX") || rarity.includes("EX")) return "bg-purple-500/20 text-purple-400 border-purple-500/30";
  if (rarity.includes("VSTAR") || rarity.includes("VMAX") || rarity.includes("V")) return "bg-amber-500/20 text-amber-400 border-amber-500/30";
  if (rarity.includes("Radiant") || rarity.includes("Amazing")) return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  if (rarity.includes("Prism")) return "bg-amber-500/20 text-amber-400 border-amber-500/30";
  if (rarity.includes("Shining")) return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  if (rarity.includes("BREAK")) return "bg-sky-500/20 text-sky-400 border-sky-500/30";
  if (rarity === "Promo") return "bg-rose-500/20 text-rose-400 border-rose-500/30";
  return "";
}

/** Returns short abbreviation for a rarity name. */
export function rarityLabel(rarity: string): string {
  return RARITY_LABELS[rarity] ?? rarity;
}
