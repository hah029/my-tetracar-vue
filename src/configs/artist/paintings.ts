import type { RewardDefinition } from '@/purchase/types';

export interface PaintingConfig {
  id: string;
  title: string;
  width: number;
  height: number;
  /** Плоский массив hex-ов, row-major (сверху вниз). Пустой массив = «Скоро». */
  pixels: string[];
  reward: RewardDefinition[];
}

// Сокращения для читаемости картинок
const R = '#ff2727';
const G = '#55d700';
const B = '#3c4cff';
const W = '#e4e4e4';
const P = '#e958ff';
const O = '#ffa845';
const K = '#222222';
const C = '#3cebff';

const row = (...colors: string[]): string[] => colors;
const flatten = (rows: string[][]): string[] => rows.flat();

export const ARTIST_PAINTINGS: PaintingConfig[] = [
  // 1. Сердечко — 7×7, красный + белый
  {
    id: 'painting_01_heart',
    title: 'Сердечко',
    width: 7,
    height: 7,
    pixels: flatten([
      row(R, R, W, W, W, R, R),
      row(R, R, R, R, R, R, R),
      row(R, R, R, R, R, R, R),
      row(R, R, R, R, R, R, R),
      row(W, R, R, R, R, R, W),
      row(W, W, R, R, R, W, W),
      row(W, W, W, R, W, W, W),
    ]),
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 1 } }],
  },

  // 2. Плюс — 8×8, зелёный + белый
  {
    id: 'painting_02_plus',
    title: 'Плюс',
    width: 8,
    height: 8,
    pixels: flatten([
      row(W, W, W, G, G, W, W, W),
      row(W, W, W, G, G, W, W, W),
      row(W, W, W, G, G, W, W, W),
      row(G, G, G, G, G, G, G, G),
      row(G, G, G, G, G, G, G, G),
      row(W, W, W, G, G, W, W, W),
      row(W, W, W, G, G, W, W, W),
      row(W, W, W, G, G, W, W, W),
    ]),
    reward: [{ type: 'currency', effect: { currency: 'golden', amount: 500 } }],
  },

  // 3. Ромб — 9×9, синий + белый (генерируется в цикле)
  {
    id: 'painting_03_diamond',
    title: 'Ромб',
    width: 9,
    height: 9,
    pixels: (() => {
      const rows: string[][] = [];
      for (let r = 0; r < 9; r++) {
        const distFromCenter = Math.abs(r - 4);
        const width = 9 - distFromCenter * 2;
        const pad = (9 - width) / 2;
        const line: string[] = [];
        for (let c = 0; c < 9; c++) {
          line.push(c >= pad && c < pad + width ? B : W);
        }
        rows.push(line);
      }
      return flatten(rows);
    })(),
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 2 } }],
  },

  // === «Скоро» — реальных пикселей нет, но награда видна ===
  { id: 'painting_04', title: 'Картина 4', width: 10, height: 10, pixels: [],
    reward: [{ type: 'currency', effect: { currency: 'golden', amount: 1000 } }] },
  { id: 'painting_05', title: 'Картина 5', width: 10, height: 10, pixels: [],
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 3 } }] },
  { id: 'painting_06', title: 'Картина 6', width: 12, height: 12, pixels: [],
    reward: [{ type: 'fortune_spin', effect: { presetId: 'standard', amount: 1 } }] },
  { id: 'painting_07', title: 'Картина 7', width: 12, height: 12, pixels: [],
    reward: [{ type: 'cosmetic', effect: { skinId: 'basic1' } }] },
  { id: 'painting_08', title: 'Картина 8', width: 14, height: 14, pixels: [],
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 5 } }] },
];