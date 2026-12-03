<template>
    <div class="container artist_gallery">
        <div class="header_block">
            <div class="header_text">Галерея</div>
            <div class="header_image">
                <img class="image" src="@/assets/images/title_line_image.svg" />
            </div>
      </div>

      <div v-if="artistStore.currentPainting" class="artist_gallery_current">
          <div class="artist_gallery_current_info">
            <div class="artist_gallery_current_label">Сейчас открываем</div>
            <div class="artist_gallery_current_title">
              {{ artistStore.currentPainting.title }}
            </div>
            <div class="artist_gallery_current_progress">
              {{ artistStore.completionPercent }}%
            </div>
          </div>
          <div class="artist_gallery_current_painting">
            <ArtistPaintingView
              :painting="artistStore.currentPainting"
              :show-progress="true"
              :pixel-size="26"
            />
          </div>
      </div>
      <div v-else class="artist_gallery_all_done">
        Все картины открыты! Скоро появятся новые.
      </div>

      <div class="artist_gallery_grid">
        <ArtistPaintingCard
          v-for="p in ARTIST_PAINTINGS"
          :key="p.id"
          :painting="p"
        />
      </div>

      <!-- DEV-панель -->
      <div v-if="isDev" class="artist_gallery_dev">
        <span class="artist_gallery_dev_label">DEV:</span>
        <button
          v-for="color in devColors"
          :key="color"
          class="artist_gallery_dev_btn"
          :style="{ borderColor: ARTIST_PALETTE[color].hex }"
          @click="devAdd(color)"
        >
          +1 {{ ARTIST_PALETTE[color].name }}
        </button>
        <button class="artist_gallery_dev_btn" @click="artistStore.resetForDev()">
          Reset
        </button>
      </div>

    <div class="gallery_actions">
        <button class="menu_btn btn_correction back_button" @click="closeGallery">
            Назад
        </button>
        <button class="menu_btn btn_correction start_button" @click="startArtistGame">
            Старт
        </button>
    </div>
  </div>
</template>


<script setup lang="ts">
  import { computed } from 'vue';
  import ArtistPaintingView from './ArtistPaintingView.vue';
  import ArtistPaintingCard from './ArtistPaintingCard.vue';
  import { ARTIST_PAINTINGS } from '@/configs/artist/paintings';
  import {
    ARTIST_PALETTE,
    BASE_ARTIST_COLORS,
    type ArtistColorId,
  } from '@/configs/artist/palette';
  import { useArtistStore } from '@/store/artistStore';
  import { useGameState } from '@/store/gameState';
  import { SoundManager } from '@/game/sound/SoundManager';
  import { useGlassStore } from '@/store/glassStore';
  import { useModalMessageStore } from '@/store/modalMessageStore';

  const glassStore = useGlassStore();
  const modal = useModalMessageStore();
  const artistStore = useArtistStore();
  const gameState = useGameState();
  const isDev = import.meta.env.DEV;

  const devColors = computed<ArtistColorId[]>(() =>
    artistStore.currentPalette.length > 0
      ? artistStore.currentPalette
      : BASE_ARTIST_COLORS,
  );

  function devAdd(color: ArtistColorId) {
    artistStore.addPixelDev(color);
  }

  function closeGallery() {
    SoundManager.getInstance().playCue('uiSelect');
    gameState.closeOverlay();
  }

  function startArtistGame() {
      SoundManager.getInstance().playCue('uiSelect');

      const painting = artistStore.currentPainting;
      if (!painting || painting.pixels.length === 0) {
          SoundManager.getInstance().playCue('actionRejected');
          modal.show('Скоро появятся новые картины — загляни позже.');
          return;
      }

      glassStore.deactivate();
      artistStore.activate();

      // Закрываем overlay (возвращаемся в LevelSelect),
      // затем переводим LevelSelect → Countdown → Play.
      gameState.closeOverlay();
      gameState.confirmLevelSelection();
  }
</script>


<style scoped lang="scss">
  .artist_gallery {
    padding-top: 8vh;
    justify-content: flex-start;
    background-color: rgba(0, 0, 0, 0.75);
    backdrop-filter: blur(2px);
    overflow: hidden;
  }

  .artist_gallery .header_block {
    margin-bottom: 16px;
  }

  .artist_gallery_current {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-bottom: 24px;
    padding: 16px 24px;
    background: rgba(255, 217, 92, 0.08);
    border: 1px solid rgba(255, 217, 92, 0.35);
    border-radius: 8px;
  }

  .artist_gallery_current_info {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .artist_gallery_current_label {
    font-family: 'jost-light', sans-serif;
    font-size: 12px;
    color: rgba(255, 217, 92, 0.7);
    text-transform: uppercase;
  }

  .artist_gallery_current_title {
    font-family: 'vla_shu', sans-serif;
    font-size: 22px;
    color: #ffd95c;
  }

  .artist_gallery_current_progress {
    font-family: 'vla_shu', sans-serif;
    font-size: 28px;
    color: #e4e4e4;
  }

  .artist_gallery_all_done {
    font-family: 'vla_shu', sans-serif;
    font-size: 18px;
    color: #5effb1;
    margin: 24px 0;
    text-align: center;
  }

  .artist_gallery_grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 16px;
    width: min(90vw, 1200px);
    max-height: 50vh;
    overflow-y: auto;
    padding: 8px;
    box-sizing: border-box;
  }

  .artist_gallery_dev {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 16px;
    padding: 8px 12px;
    border: 1px dashed rgba(255, 110, 110, 0.65);
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.5);
  }

  .artist_gallery_dev_label {
    font-family: 'jost-light', sans-serif;
    font-size: 11px;
    color: #ff6e6e;
    text-transform: uppercase;
  }

  .artist_gallery_dev_btn {
    font-family: 'jost-light', sans-serif;
    font-size: 11px;
    padding: 4px 8px;
    background: transparent;
    color: #e4e4e4;
    border: 1px solid rgba(255, 255, 255, 0.25);
    border-radius: 3px;
    cursor: pointer;

    &:hover {
      background: rgba(255, 255, 255, 0.1);
    }
  }

  .gallery_actions {
    position: absolute;
    bottom: 5vh;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 2.5rem;
    align-items: center;
}

.btn_correction {
    font-family: 'vla_shu', sans-serif;
    color: #e4e4e4;
    font-size: 22px;
}

.start_button {
    color: #5effb1;
}
</style>