import type { RewardDefinition } from '@/purchase/types';
import rawData from '@/configs/artist/paintings.json'

export interface PaintingConfig {
  id: string;
  title: string;
  width: number;
  height: number;
  /** Плоский массив hex-ов, row-major (сверху вниз). */
  pixels: string[];
  reward: RewardDefinition[];
}

interface RawPainting {
  id: string;
  title: string;
  width: number;
  height: number;
  pixels: number[];
  reward: RewardDefinition[];
}

interface RawData {
  version: number;
  palette: Record<string, string>;
  paintings: RawPainting[];
}

const data = rawData as RawData;

function codeToHex(code: number): string {
  const hex = data.palette[String(code)];
  if (!hex) {
    console.warn(`[paintings] Unknown palette code: ${code}`);
    return '#000000';
  }
  return hex;
}

export const ARTIST_PAINTINGS: PaintingConfig[] = data.paintings.map((raw) => ({
  id: raw.id,
  title: raw.title,
  width: raw.width,
  height: raw.height,
  pixels: raw.pixels.map(codeToHex),
  reward: raw.reward,
}));