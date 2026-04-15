export interface CsvParseResult {
  cardIds: string[];
  errors: string[];
  rowCount: number;
}

export interface SetEntry {
  name: string;
  id: string;
}

const CARD_ID_RE = /^[a-zA-Z0-9._-]+-[a-zA-Z0-9]+$/;

function unquote(field: string): string {
  const trimmed = field.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/""/g, '"');
  }
  return trimmed;
}

// Auto-detect delimiter: if the header has more tabs than commas, use tab
function detectDelimiter(headerLine: string): string {
  const commas = (headerLine.match(/,/g) ?? []).length;
  const tabs = (headerLine.match(/\t/g) ?? []).length;
  return tabs > commas ? "\t" : ",";
}

function splitLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

// Resolve a set name/ID to our internal set ID.
// Handles: direct IDs ("sv9"), exact names ("Ascended Heroes"),
// prefixed names ("Pokemon Ascended Heroes", "Scarlet & Violet - Ascended Heroes")
function resolveSetId(raw: string, sets: SetEntry[]): string | null {
  const lower = raw.toLowerCase().trim();
  if (!lower) return null;

  const setIds = new Set(sets.map((s) => s.id));

  // Direct set ID match
  if (setIds.has(lower)) return lower;

  // Exact name match
  const exact = sets.find((s) => s.name.toLowerCase() === lower);
  if (exact) return exact.id;

  // Strip common prefixes used by PriceCharting, TCGPlayer, etc.
  const stripped = lower
    .replace(/^pokemon\s+/i, "")
    .replace(/^scarlet\s*&\s*violet\s*[-:]\s*/i, "")
    .replace(/^sv\s*[-:]\s*/i, "")
    .trim();

  const afterStrip = sets.find((s) => s.name.toLowerCase() === stripped);
  if (afterStrip) return afterStrip.id;

  // Substring match: check if any known set name appears in the input
  // Sort by name length descending to match longer names first
  const sorted = [...sets].sort((a, b) => b.name.length - a.name.length);
  const sub = sorted.find((s) => lower.includes(s.name.toLowerCase()));
  if (sub) return sub.id;

  return null;
}

// Extract card number from various formats:
// "139/195" → "139", "004" → "4", "#4" → "4", "4" → "4"
function extractNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Strip leading # (some exports prefix numbers with #)
  let cleaned = trimmed.replace(/^#/, "");

  // Handle "139/195" format (TCGPlayer)
  const slashIdx = cleaned.indexOf("/");
  if (slashIdx >= 0) cleaned = cleaned.slice(0, slashIdx);

  // Strip leading zeros but keep at least one digit
  const stripped = cleaned.replace(/^0+(?=\d)/, "");

  // Must be purely numeric
  if (!stripped || !/^\d+$/.test(stripped)) return null;
  return stripped;
}

// Extract card number embedded in a product name like "Charizard #4" or "Charizard ex #273"
function extractNumberFromName(name: string): string | null {
  const match = name.match(/#(\d+)/);
  if (match) return match[1].replace(/^0+(?=\d)/, "");
  return null;
}

type ColumnMode =
  | { type: "cardId"; col: number }
  | { type: "setPlusNumber"; setCol: number; numCol: number }
  | { type: "setPlusNameWithNumber"; setCol: number; nameCol: number }
  | null;

function detectColumns(headers: string[]): ColumnMode {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9#]/g, ""));

  // Priority 1: direct card ID column
  const idIdx = normalized.findIndex((h) =>
    h === "cardid" || h === "id"
  );
  if (idIdx >= 0) return { type: "cardId", col: idIdx };

  // Priority 2: set + number columns
  // Handles: set/set_name/Set Name/console-name + number/Number/card_number/#
  const setIdx = normalized.findIndex((h) =>
    h === "setid" || h === "set" || h === "setname"
    || h === "consolename"  // PriceCharting
  );
  const numIdx = normalized.findIndex((h) =>
    h === "number" || h === "num" || h === "cardnumber" || h === "#"
  );

  if (setIdx >= 0 && numIdx >= 0) return { type: "setPlusNumber", setCol: setIdx, numCol: numIdx };

  // Priority 3: set + name-with-embedded-number (PriceCharting: console-name + product-name with #N)
  const nameIdx = normalized.findIndex((h) =>
    h === "productname" || h === "name" || h === "cardname" || h === "title"
  );

  if (setIdx >= 0 && nameIdx >= 0) return { type: "setPlusNameWithNumber", setCol: setIdx, nameCol: nameIdx };

  // Priority 4: TCGPlayer format where Set Name wasn't caught above
  // Try Product Line awareness: if we see "Product Name" + "Set Name" + "Number"
  const tcgSetIdx = normalized.findIndex((h) => h === "setname");
  const tcgNumIdx = normalized.findIndex((h) => h === "number");
  if (tcgSetIdx >= 0 && tcgNumIdx >= 0) return { type: "setPlusNumber", setCol: tcgSetIdx, numCol: tcgNumIdx };

  return null;
}

export function parseCsvToCardIds(raw: string, sets: SetEntry[]): CsvParseResult {
  // Strip BOM
  const text = raw.replace(/^\uFEFF/, "");

  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { cardIds: [], errors: ["File is empty"], rowCount: 0 };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headerFields = splitLine(lines[0], delimiter);
  const mode = detectColumns(headerFields);

  // If no headers detected, try treating entire file as a list of card IDs
  if (!mode) {
    const seen = new Set<string>();
    const cardIds: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const id = unquote(splitLine(lines[i], delimiter)[0]);
      if (!id) continue;
      if (CARD_ID_RE.test(id)) {
        if (!seen.has(id)) {
          seen.add(id);
          cardIds.push(id);
        }
      } else {
        errors.push(`Row ${i + 1}: unrecognized card ID "${id}"`);
      }
    }

    if (cardIds.length > 0) {
      return { cardIds, errors, rowCount: lines.length };
    }

    return {
      cardIds: [],
      errors: ["Could not detect columns. Expected: card_id, or set + number, or console-name + product-name (PriceCharting), or Set Name + Number (TCGPlayer)."],
      rowCount: 0,
    };
  }

  const seen = new Set<string>();
  const cardIds: string[] = [];
  const errors: string[] = [];
  const dataLines = lines.slice(1); // skip header
  const skippedSets = new Set<string>(); // track unrecognized sets to avoid duplicate errors

  for (let i = 0; i < dataLines.length; i++) {
    const rowNum = i + 2; // 1-indexed, after header
    const fields = splitLine(dataLines[i], delimiter);

    if (mode.type === "cardId") {
      const id = unquote(fields[mode.col] ?? "");
      if (!id) continue;
      if (CARD_ID_RE.test(id)) {
        if (!seen.has(id)) {
          seen.add(id);
          cardIds.push(id);
        }
      } else {
        errors.push(`Row ${rowNum}: invalid card ID "${id}"`);
      }
    } else if (mode.type === "setPlusNumber") {
      const rawSet = unquote(fields[mode.setCol] ?? "");
      const rawNum = unquote(fields[mode.numCol] ?? "");
      if (!rawSet || !rawNum) {
        errors.push(`Row ${rowNum}: missing set or number`);
        continue;
      }
      const setId = resolveSetId(rawSet, sets);
      if (!setId) {
        skippedSets.add(rawSet);
        continue;
      }
      const num = extractNumber(rawNum);
      if (!num) {
        errors.push(`Row ${rowNum}: invalid number "${rawNum}"`);
        continue;
      }
      const cardId = `${setId}-${num}`;
      if (CARD_ID_RE.test(cardId)) {
        if (!seen.has(cardId)) {
          seen.add(cardId);
          cardIds.push(cardId);
        }
      } else {
        errors.push(`Row ${rowNum}: invalid card ID "${cardId}"`);
      }
    } else if (mode.type === "setPlusNameWithNumber") {
      const rawSet = unquote(fields[mode.setCol] ?? "");
      const rawName = unquote(fields[mode.nameCol] ?? "");
      if (!rawSet || !rawName) {
        errors.push(`Row ${rowNum}: missing set or name`);
        continue;
      }
      const setId = resolveSetId(rawSet, sets);
      if (!setId) {
        skippedSets.add(rawSet);
        continue;
      }
      const num = extractNumberFromName(rawName);
      if (!num) {
        errors.push(`Row ${rowNum}: no card number found in "${rawName}" (expected #N)`);
        continue;
      }
      const cardId = `${setId}-${num}`;
      if (CARD_ID_RE.test(cardId)) {
        if (!seen.has(cardId)) {
          seen.add(cardId);
          cardIds.push(cardId);
        }
      } else {
        errors.push(`Row ${rowNum}: invalid card ID "${cardId}"`);
      }
    }
  }

  if (skippedSets.size > 0) {
    const names = [...skippedSets].join(", ");
    errors.unshift(`Skipped ${skippedSets.size} unrecognized set${skippedSets.size === 1 ? "" : "s"}: ${names}`);
  }

  return { cardIds, errors, rowCount: dataLines.length };
}
