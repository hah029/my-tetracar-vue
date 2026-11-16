export type ArtistColorId =
  | 'red' | 'green' | 'blue' | 'white' | 'pink'
  | 'orange' | 'black' | 'cyan';

export interface ArtistColorDef {
  hex: string;
  name: string;
}

export const ARTIST_PALETTE: Record<ArtistColorId, ArtistColorDef> = {
  red:    { hex: '#ff2727', name: 'красный' },
  green:  { hex: '#55d700', name: 'зелёный' },
  blue:   { hex: '#3c4cff', name: 'синий' },
  white:  { hex: '#e4e4e4', name: 'белый' },
  pink:   { hex: '#e958ff', name: 'розовый' },
  orange: { hex: '#ffa845', name: 'оранжевый' },
  black:  { hex: '#222222', name: 'чёрный' },
  cyan:   { hex: '#3cebff', name: 'голубой' },
};

export const BASE_ARTIST_COLORS: ArtistColorId[] = [
  'red', 'green', 'blue', 'white', 'pink',
];

export const EXTENDED_ARTIST_COLORS: ArtistColorId[] = [
  'orange', 'black', 'cyan',
];

/** Найти цвет по hex (регистронезависимо). */
export function hexToArtistColor(hex: string): ArtistColorId | null {
  const normalized = hex.toLowerCase();
  for (const [id, def] of Object.entries(ARTIST_PALETTE)) {
    if (def.hex.toLowerCase() === normalized) return id as ArtistColorId;
  }
  return null;
}