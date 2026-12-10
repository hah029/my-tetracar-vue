<template>
  <div v-if="visible" class="artist_hud">
    <div class="artist_hud_header">
      <div class="artist_hud_title">Художник</div>
      <div class="artist_hud_percent">{{ artistStore.completionPercent }}%</div>
    </div>

    <!-- Оборачиваем в relative-контейнер для позиционирования падающих кубиков -->
    <div class="artist_hud_painting_wrap">
      <div class="artist_hud_painting_relative">
        <ArtistPaintingView
          v-if="artistStore.currentPainting"
          :painting="artistStore.currentPainting"
          :show-progress="true"
          :pixel-size="miniPixelSize"
          :hidden-indices="hiddenIndices"
        />
        <!-- Слой с падающими пикселями -->
        <div class="falling_layer">
          <div
            v-for="p in fallingPixels"
            :key="p.id"
            class="falling_pixel"
            :style="getFallingStyle(p)"
            @animationend="removeFallingPixel(p)"
          ></div>
        </div>
      </div>
    </div>

    <div class="artist_hud_colors">
      <div
        v-for="color in artistStore.currentPalette"
        :key="color"
        class="artist_hud_color"
        :class="{ 'artist_hud_color--done': isColorDone(color) }"
      >
        <span
          class="artist_hud_color_swatch"
          :style="{ background: ARTIST_PALETTE[color].hex }"
        />
        <span class="artist_hud_color_count">
          {{ progressFor(color) }}/{{ requiredFor(color) }}
        </span>
      </div>
    </div>
  </div>
</template>


<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import ArtistPaintingView from './ArtistPaintingView.vue';
  import { useArtistStore } from '@/store/artistStore';
  import {
    ARTIST_PALETTE,
    hexToArtistColor,
    type ArtistColorId,
  } from '@/configs/artist/palette';
  import { useGameState } from '@/store/gameState';
  import { GameStates } from '@/game/core/GameState';
  import { getRevealIndices } from '@/configs/artist/utils';

  const artistStore = useArtistStore();
  const gameState = useGameState();

  const visible = computed(() => {
    return (
      artistStore.isActive &&
      (gameState.currentState === GameStates.Play ||
        gameState.currentState === GameStates.Countdown ||
        gameState.currentState === GameStates.Pause)
    );
  });

  const miniPixelSize = computed(() => {
    const p = artistStore.currentPainting;
    if (!p) return 4;
    const maxDim = Math.max(p.width, p.height);
    return Math.max(2, Math.floor(60 / maxDim));
  });

  // --- Логика анимации ---
  const hiddenIndices = ref<number[]>([]);
  const fallingPixels = ref<Array<{ id: number; index: number; color: string; col: number; row: number }>>([]);

  const revealIndices = computed(() => {
    const p = artistStore.currentPainting;
    return p ? getRevealIndices(p) : [];
  });

  // Следим за изменением прогресса
  watch(() => artistStore.progressForCurrent, (newProg, oldProg) => {
    const painting = artistStore.currentPainting;
    if (!painting) return;

    const pWidth = painting.width;
    const indices = revealIndices.value;

    for (const [colorKey, newCount] of Object.entries(newProg)) {
      const color = colorKey as ArtistColorId;
      const oldCount = oldProg?.[color] ?? 0;
      if (newCount <= oldCount) continue;

      // Ищем, какие именно пиксели этого цвета только что открылись
      for (let i = 0; i < painting.pixels.length; i++) {
        const hex = painting.pixels[i];
        const c = hexToArtistColor(hex);
        if (c !== color) continue;

        const rIdx = indices[i];
        if (rIdx !== undefined && rIdx >= oldCount && rIdx < newCount) {
          const row = Math.floor(i / pWidth);
          const col = i % pWidth;

          // Скрываем реальный пиксель в сетке
          if (!hiddenIndices.value.includes(i)) {
            hiddenIndices.value = [...hiddenIndices.value, i];
          }

          // Добавляем падающий
          fallingPixels.value.push({
            id: Date.now() + Math.random(),
            index: i,
            color: hex,
            col,
            row,
          });
        }
      }
    }
  }, { deep: true });

  // Очищаем всё при смене картины
  watch(() => artistStore.currentPainting?.id, () => {
    hiddenIndices.value = [];
    fallingPixels.value = [];
  });

  function getFallingStyle(p: { color: string; col: number; row: number }) {
    const size = miniPixelSize.value;
    // 4px — это padding внутри ArtistPaintingView, 1px — gap
    return {
      left: `${4 + p.col * (size + 1)}px`,
      top: `${4 + p.row * (size + 1)}px`,
      width: `${size}px`,
      height: `${size}px`,
      backgroundColor: p.color,
    };
  }

  function removeFallingPixel(p: { id: number; index: number }) {
    fallingPixels.value = fallingPixels.value.filter((x) => x.id !== p.id);
    // Возвращаем пиксель в сетку
    hiddenIndices.value = hiddenIndices.value.filter((idx) => idx !== p.index);
  }

  // --- Вспомогательные функции для цветов ---
  function progressFor(color: ArtistColorId): number {
    return artistStore.progressForCurrent[color] ?? 0;
  }

  function requiredFor(color: ArtistColorId): number {
    return artistStore.requiredCounts[color] ?? 0;
  }

  function isColorDone(color: ArtistColorId): boolean {
    return progressFor(color) >= requiredFor(color);
  }
</script>


<style scoped lang="scss">
.artist_hud {
  position: fixed;
  top: 90px;
  right: 20px;
  z-index: 250;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(114, 179, 238, 0.4);
  border-radius: 6px;
  pointer-events: none;
  user-select: none;
  min-width: 120px;
}

.artist_hud_header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.artist_hud_title {
  font-family: 'jost-light', sans-serif;
  font-size: 11px;
  text-transform: uppercase;
  color: rgba(228, 228, 228, 0.65);
  letter-spacing: 0.5px;
}

.artist_hud_percent {
  font-family: 'vla_shu', sans-serif;
  font-size: 16px;
  color: #ffd95c;
}

.artist_hud_painting_wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2px 0;
}

.artist_hud_colors {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.artist_hud_color {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 3px;
  font-family: 'jost-light', sans-serif;
  font-size: 11px;
  color: rgba(228, 228, 228, 0.75);
}

.artist_hud_color--done {
  background: rgba(94, 255, 177, 0.12);
  color: #5effb1;
}

.artist_hud_color_swatch {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
  box-shadow: 0 0 4px currentColor;
}

.artist_hud_color_count {
  font-variant-numeric: tabular-nums;
}

.artist_hud_painting_relative {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.falling_layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.falling_pixel {
  position: absolute;
  border-radius: 1px;
  opacity: 0;
  animation: fall_anim 0.8s cubic-bezier(0.33, 1, 0.68, 1) forwards;
  will-change: transform, opacity;
}

@keyframes fall_anim {
  0% {
    transform: translateY(-100px);
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>