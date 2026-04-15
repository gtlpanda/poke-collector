import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import logger from "./logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_DIR = process.env.IMAGE_DIR ?? path.resolve(__dirname, "../../images");

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

function sanitize(s: string): string {
  return s.replace(/[^a-zA-Z0-9._-]/g, "");
}

function localPath(setId: string, cardNumber: string, size: "sm" | "lg"): string {
  return path.join(IMAGE_DIR, setId, `${cardNumber}-${size}.webp`);
}

export function localUrl(setId: string, cardNumber: string, size: "sm" | "lg"): string {
  return `/images/${sanitize(setId)}/${sanitize(cardNumber)}-${size}.webp`;
}

export function hasLocalImages(setId: string, cardNumber: string): boolean {
  const safeSetId = sanitize(setId);
  const safeNumber = sanitize(cardNumber);
  return (
    existsSync(localPath(safeSetId, safeNumber, "sm")) &&
    existsSync(localPath(safeSetId, safeNumber, "lg"))
  );
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function downloadAndConvert(
  sourceUrl: string,
  destPath: string
): Promise<boolean> {
  try {
    const res = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return false;

    const buffer = Buffer.from(await res.arrayBuffer());
    await ensureDir(path.dirname(destPath));
    await sharp(buffer).webp({ quality: 85 }).toFile(destPath);
    return true;
  } catch (err: any) {
    // Only log non-timeout errors verbosely
    if (err?.name === "TimeoutError" || err?.cause?.code === "ETIMEDOUT") {
      logger.warn({ sourceUrl }, "image download timed out");
    } else {
      logger.error({ err, sourceUrl }, "failed to convert image");
    }
    return false;
  }
}

export async function ensureCardImages(
  setId: string,
  cardNumber: string,
  smallUrl: string,
  largeUrl: string
): Promise<{ small: string; large: string }> {
  const safeSetId = sanitize(setId);
  const safeNumber = sanitize(cardNumber);

  const smPath = localPath(safeSetId, safeNumber, "sm");
  const lgPath = localPath(safeSetId, safeNumber, "lg");

  const [smExists, lgExists] = await Promise.all([
    fileExists(smPath),
    fileExists(lgPath),
  ]);

  let smOk = smExists;
  let lgOk = lgExists;

  if (!smExists && smallUrl) smOk = await downloadAndConvert(smallUrl, smPath);
  if (!lgExists && largeUrl) lgOk = await downloadAndConvert(largeUrl, lgPath);

  return {
    small: smOk ? localUrl(safeSetId, safeNumber, "sm") : smallUrl,
    large: lgOk ? localUrl(safeSetId, safeNumber, "lg") : largeUrl,
  };
}

export { IMAGE_DIR };
