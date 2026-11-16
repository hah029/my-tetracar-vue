<template>
  <div class="artist_painting_view" :style="containerStyle">
    <div
      v-for="(hex, i) in painting.pixels"
      :key="i"
      class="artist_pixel"
      :style="pixelStyle(i, hex)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PaintingConfig } from '@/configs/artist/paintings';
import { useArtistStore } from '@/store/artistStore';
import { hexToArtistColor } from '@/configs/artist/palette';

const props = withDefaults(
  defineProps<{
    painting: PaintingConfig;
    showProgress?: boolean;
    pixelSize?: number;
  }>(),
  {
    showProgress: true,
    pixelSize: 16,
  },
);

const artistStore = useArtistStore();

const containerStyle = computed(() => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${props.painting.width}, ${props.pixelSize}px)`,
  gridTemplateRows: `repeat(${props.painting.height}, ${props.pixelSize}px)`,
  gap: '1px',
  background: 'rgba(0, 0, 0, 0.45)',
  padding: '4px',
  borderRadius: '4px',
}));

/**
 * Порядок раскрытия: bottom-up (снизу вверх), внутри каждого цвета.
 * Первый (самый нижний) пиксель своего цвета получает revealIndex = 0.
 */
const revealIndices = computed(() => {
  const total = props.painting.width * props.painting.height;
  const result: number[] = new Array(total).fill(0);
  const counts: Partial<Record<string, number>> = {};

  for (let row = props.painting.height - 1; row >= 0; row--) {
    for (let col = 0; col < props.painting.width; col++) {
      const i = row * props.painting.width + col;
      const hex = props.painting.pixels[i];
      if (!hex) continue;
      const color = hexToArtistColor(hex);
      if (!color) continue;
      counts[color] = counts[color] ?? 0;
      result[i] = counts[color]!;
      counts[color] = (counts[color] ?? 0) + 1;
    }
  }
  return result;
});

function isRevealed(i: number): boolean {
  if (!props.showProgress) return true;
  const hex = props.painting.pixels[i];
  if (!hex) return false;
  const color = hexToArtistColor(hex);
  if (!color) return false;
  const progress = artistStore.progressForCurrent[color] ?? 0;
  return progress > revealIndices.value[i]!;
}

function pixelStyle(i: number, hex: string) {
  const revealed = isRevealed(i);
  return {
    backgroundColor: revealed ? hex : '#0a0a0a',
    boxShadow: revealed ? `0 0 3px ${hex}80` : 'none',
    transition: 'background-color 150ms ease, box-shadow 150ms ease',
  };
}
</script>

<style scoped>
.artist_painting_view {
  user-select: none;
}
.artist_pixel {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border-radius: 1px;
}
</style>