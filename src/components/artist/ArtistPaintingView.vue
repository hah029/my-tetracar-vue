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
  import { getRevealIndices } from '@/configs/artist/utils';

  const props = withDefaults(
    defineProps<{
      painting: PaintingConfig;
      showProgress?: boolean;
      pixelSize?: number;
      hiddenIndices?: number[]; // <--- НОВЫЙ ПРОП
    }>(),
    {
      showProgress: true,
      pixelSize: 16,
      hiddenIndices: () => [],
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

  const revealIndices = computed(() => getRevealIndices(props.painting));

  function isRevealed(i: number): boolean {
    if (!props.showProgress) return true;
    if (props.hiddenIndices.includes(i)) return false; // <--- Скрываем, пока падает
    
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