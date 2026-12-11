import type { RewardDefinition } from '@/purchase/types';
import rawData from '@/configs/artist/paintings.json';
import i18next from 'i18next';

export interface PaintingConfig {
  id: string;
  /** Объект с локализованными названиями: { ru: "Сердечко", en: "Heart" } */
  title: Record<string, string>;
  width: number;
  height: number;
  group: string;
  difficulty: number;
  pixels: string[];
  reward: RewardDefinition[];
}

interface RawPainting {
  id: string;
  title: Record<string, string>;
  width: number;
  height: number;
  group: string;
  difficulty: number;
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
  group: raw.group ?? '',
  difficulty: raw.difficulty ?? null,
  pixels: raw.pixels.map(codeToHex),
  reward: raw.reward,
}));

/**
 * Возвращает локализованное название картины.
 * Приоритет: текущий язык интерфейса -> английский -> русский -> первый доступный.
 */
export function getPaintingTitle(painting: PaintingConfig): string {
  const lang = i18next.resolvedLanguage || i18next.language || 'ru';
  return (
    painting.title[lang] ||
    painting.title['en'] ||
    painting.title['ru'] ||
    Object.values(painting.title)[0] ||
    'Unknown'
  );
}