import type { PaintingConfig } from '@/configs/artist/paintings';
import { hexToArtistColor } from '@/configs/artist/palette';

/**
 * Возвращает массив, где для каждого пикселя указан его порядковый номер
 * появления (снизу вверх, сгруппировано по цветам).
 */
export function getRevealIndices(painting: PaintingConfig): number[] {
  const total = painting.width * painting.height;
  const result: number[] = new Array(total).fill(0);
  const counts: Partial<Record<string, number>> = {};

  for (let row = painting.height - 1; row >= 0; row--) {
    for (let col = 0; col < painting.width; col++) {
      const i = row * painting.width + col;
      const hex = painting.pixels[i];
      if (!hex) continue;
      const color = hexToArtistColor(hex);
      if (!color) continue;
      counts[color] = counts[color] ?? 0;
      result[i] = counts[color]!;
      counts[color] = (counts[color] ?? 0) + 1;
    }
  }
  return result;
}