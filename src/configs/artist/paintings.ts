import type { RewardDefinition } from '@/purchase/types';

export interface PaintingConfig {
  id: string;
  title: string;
  width: number;
  height: number;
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

// Хелпер: заполнить прямоугольник в сетке
const rect = (
  rows: string[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
) => {
  for (let y = y0; y <= y1; y++) {
    if (!rows[y]) continue;
    for (let x = x0; x <= x1; x++) {
      if (x >= 0 && x < rows[y].length) rows[y][x] = color;
    }
  }
};

export const ARTIST_PAINTINGS: PaintingConfig[] = [
  // 1. Сердечко — 7×7, 2 цвета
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

  // 2. Плюс — 8×8, 2 цвета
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

  // 3. Ромб — 9×9, 2 цвета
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
        for (let c = 0; c < 9; c++) line.push(c >= pad && c < pad + width ? B : W);
        rows.push(line);
      }
      return flatten(rows);
    })(),
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 2 } }],
  },

  // 4. Ёлка — 10×10, 3 цвета (green, red, white)
  {
    id: 'painting_04_tree',
    title: 'Ёлка',
    width: 10,
    height: 10,
    pixels: (() => {
      const w = 10,
        h = 10;
      const rows = Array.from({ length: h }, () => Array<string>(w).fill(W));
      for (let r = 0; r < h; r++) {
        const width = Math.min(w, r * 2 + 1);
        const pad = Math.floor((w - width) / 2);
        for (let c = pad; c < pad + width; c++) rows[r][c] = G;
      }
      const balls: [number, number][] = [
        [3, 3], [3, 6],
        [5, 2], [5, 7], [5, 5],
        [7, 1], [7, 4], [7, 8],
      ];
      for (const [r, c] of balls) if (rows[r] && c >= 0 && c < w) rows[r][c] = R;
      return flatten(rows);
    })(),
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 2 } }],
  },

  // 5. Дом — 12×12, 3 цвета (red, black, white)
  {
    id: 'painting_05_house',
    title: 'Дом',
    width: 12,
    height: 12,
    pixels: (() => {
      const w = 12,
        h = 12;
      const rows = Array.from({ length: h }, () => Array<string>(w).fill(W));
      // Крыша: треугольник красный
      for (let r = 0; r < 6; r++) {
        const width = Math.min(w, r * 2 + 2);
        const pad = Math.floor((w - width) / 2);
        for (let c = pad; c < pad + width; c++) rows[r][c] = R;
      }
      // Стены: чёрные
      rect(rows, 1, 6, w - 2, h - 1, K);
      // Окна: белые
      for (const [r, c] of [
        [7, 3], [7, 4], [7, 7], [7, 8],
        [9, 3], [9, 4], [9, 7], [9, 8],
      ] as [number, number][]) {
        if (rows[r]) rows[r][c] = W;
      }
      // Дверь
      rect(rows, 5, 10, 6, h - 1, W);
      return flatten(rows);
    })(),
    reward: [{ type: 'currency', effect: { currency: 'golden', amount: 1000 } }],
  },

  // 6. Кораблик — 14×14, 4 цвета (blue, white, red, orange)
  {
    id: 'painting_06_ship',
    title: 'Кораблик',
    width: 14,
    height: 14,
    pixels: (() => {
      const w = 14,
        h = 14;
      const rows = Array.from({ length: h }, () => Array<string>(w).fill(B));
      // Солнце
      rect(rows, 10, 1, 12, 3, O);
      // Парус: треугольник белый
      for (let r = 3; r < 10; r++) {
        const width = r - 2;
        const pad = 6 - Math.floor(width / 2);
        for (let c = pad; c < pad + width; c++) {
          if (c >= 0 && c < w && rows[r]) rows[r][c] = W;
        }
      }
      // Мачта: флаг
      if (rows[2]) rows[2][6] = R;
      // Корпус
      rect(rows, 3, 10, 10, 11, R);
      return flatten(rows);
    })(),
    reward: [
      { type: 'currency', effect: { currency: 'energon', amount: 3 } },
      { type: 'fortune_spin', effect: { presetId: 'standard', amount: 1 } },
    ],
  },

  // 7. Кот — 16×16, 5 цветов (orange, white, pink, black, green)
  {
    id: 'painting_07_cat',
    title: 'Кот',
    width: 16,
    height: 16,
    pixels: (() => {
      const w = 16,
        h = 16;
      const rows = Array.from({ length: h }, () => Array<string>(w).fill(W));
      // Голова-круг оранжевая
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          const dx = c - 7.5;
          const dy = r - 7.5;
          if (dx * dx + dy * dy < 32) rows[r][c] = O;
        }
      }
      // Уши
      rows[1][3] = O;
      rows[1][12] = O;
      rows[2][3] = O;
      rows[2][4] = O;
      rows[2][11] = O;
      rows[2][12] = O;
      // Морда белая
      for (let r = 8; r < 14; r++) {
        for (let c = 4; c < 12; c++) rows[r][c] = W;
      }
      // Глаза
      rows[8][5] = G;
      rows[8][10] = G;
      rows[8][6] = K;
      rows[8][11] = K;
      // Нос
      rows[10][7] = P;
      rows[10][8] = P;
      return flatten(rows);
    })(),
    reward: [{ type: 'currency', effect: { currency: 'energon', amount: 4 } }],
  },

  // 8. Город — 18×18, 6 цветов (black, white, orange, pink, cyan, blue)
  {
    id: 'painting_08_city',
    title: 'Ночной город',
    width: 18,
    height: 18,
    pixels: (() => {
      const w = 18,
        h = 18;
      const rows = Array.from({ length: h }, () => Array<string>(w).fill(K));
      // Луна
      for (let r = 1; r <= 4; r++) {
        for (let c = 13; c <= 16; c++) {
          const dx = c - 14.5;
          const dy = r - 2.5;
          if (dx * dx + dy * dy < 4) rows[r][c] = W;
        }
      }
      // Звёзды
      const stars: [number, number, string][] = [
        [2, 3, W], [3, 7, P], [1, 10, C],
        [4, 2, C], [5, 11, P], [3, 5, W],
      ];
      for (const [r, c, col] of stars) {
        if (rows[r] && c < w) rows[r][c] = col;
      }
      // Здания
      rect(rows, 1, 9, 5, h - 1, B);
      rect(rows, 7, 8, 10, h - 1, B);
      rect(rows, 12, 10, 16, h - 1, B);
      // Окна оранжевые
      for (let r = 10; r < h; r += 2) {
        rect(rows, 2, r, 4, r, O);
        rect(rows, 8, r, 9, r, O);
        rect(rows, 13, r, 15, r, O);
      }
      return flatten(rows);
    })(),
    reward: [
      { type: 'currency', effect: { currency: 'energon', amount: 5 } },
      { type: 'cosmetic', effect: { skinId: 'basic2' } },
    ],
  },
];