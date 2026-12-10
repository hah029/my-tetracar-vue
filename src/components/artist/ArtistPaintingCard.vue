<template>
  <div class="artist_card" :class="`artist_card_${status}`">
    <div class="artist_card_preview">
      <ArtistPaintingView
        v-if="status === 'current' || status === 'completed'"
        :painting="painting"
        :show-progress="status === 'current'"
        :pixel-size="previewSize"
      />
      <div v-else class="artist_card_silhouette" :style="silhouetteStyle">
        <span class="artist_card_question">?</span>
      </div>
    </div>

    <div class="artist_card_meta">
      <div class="artist_card_title">{{ getPaintingTitle(painting) }}</div>
      <div class="artist_card_size">{{ painting.width }}×{{ painting.height }}</div>

      <div v-if="status === 'current'" class="artist_card_status artist_card_status_current">
        {{ artistStore.completionPercent }}%
      </div>
      <div v-else-if="status === 'completed'" class="artist_card_status artist_card_status_completed">
        Открыта
      </div>
      <div v-else-if="status === 'soon'" class="artist_card_status artist_card_status_soon">
        Скоро
      </div>
      <div v-else class="artist_card_status artist_card_status_locked">
        Закрыта
      </div>
    </div>

    <div class="artist_card_reward">
      <span v-for="(r, i) in painting.reward" :key="i">{{ formatReward(r) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ArtistPaintingView from './ArtistPaintingView.vue';
import type { PaintingConfig } from '@/configs/artist/paintings';
import { ARTIST_PAINTINGS, getPaintingTitle } from '@/configs/artist/paintings';
import { useArtistStore } from '@/store/artistStore';
import type { RewardDefinition } from '@/purchase/types';

const props = defineProps<{ painting: PaintingConfig }>();
const artistStore = useArtistStore();

type CardStatus = 'completed' | 'current' | 'next' | 'locked' | 'soon';

const status = computed<CardStatus>(() => {
  const idx = ARTIST_PAINTINGS.findIndex((p) => p.id === props.painting.id);
  if (artistStore.state.collection.includes(props.painting.id)) return 'completed';
  if (idx === artistStore.state.currentPaintingIndex) return 'current';
  if (props.painting.pixels.length === 0) return 'soon';
  if (idx === artistStore.state.currentPaintingIndex + 1) return 'next';
  return 'locked';
});

const previewSize = computed(() => {
  const maxDim = Math.max(props.painting.width, props.painting.height);
  return Math.max(6, Math.floor(160 / maxDim));
});

const silhouetteStyle = computed(() => ({
  width: `${previewSize.value * props.painting.width}px`,
  height: `${previewSize.value * props.painting.height}px`,
}));

function formatReward(r: RewardDefinition): string {
  if (r.type === 'currency') {
    const sym = r.effect.currency === 'golden' ? 'G' : 'E';
    return `+${r.effect.amount}${sym}`;
  }
  if (r.type === 'fortune_spin') return 'Крутка';
  if (r.type === 'cosmetic') return 'Скин';
  if (r.type === 'ammo') return `+${r.effect.amount} патр.`;
  if (r.type === 'armor') return `+${r.effect.amount} брони`;
  return '?';
}
</script>

<style scoped lang="scss">
.artist_card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  border: 1px solid rgba(114, 179, 238, 0.25);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.35);
  min-width: 200px;
  transition: border-color 200ms ease;
}

.artist_card_current {
  border-color: rgba(255, 217, 92, 0.75);
  box-shadow: 0 0 20px rgba(255, 217, 92, 0.2);
}

.artist_card_completed {
  border-color: rgba(94, 255, 177, 0.55);
}

.artist_card_preview {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 170px;
  min-width: 170px;
  margin-bottom: 12px;
}

.artist_card_silhouette {
  display: flex;
  justify-content: center;
  align-items: center;
  background: #050505;
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 4px;
}

.artist_card_question {
  font-family: 'vla_shu', sans-serif;
  font-size: 48px;
  color: rgba(255, 255, 255, 0.2);
}

.artist_card_meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.artist_card_title {
  font-family: 'vla_shu', sans-serif;
  font-size: 16px;
  color: #e4e4e4;
  text-align: center;
}

.artist_card_size {
  font-family: 'jost-light', sans-serif;
  font-size: 12px;
  color: rgba(228, 228, 228, 0.55);
}

.artist_card_status {
  font-family: 'jost-light', sans-serif;
  font-size: 13px;
  text-transform: uppercase;
}

.artist_card_status_current { color: #ffd95c; }
.artist_card_status_completed { color: #5effb1; }
.artist_card_status_soon { color: rgba(228, 228, 228, 0.5); }
.artist_card_status_locked { color: rgba(228, 228, 228, 0.35); }

.artist_card_reward {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  font-family: 'jost-light', sans-serif;
  font-size: 12px;
  color: rgba(255, 217, 92, 0.75);
  margin-top: auto;
}
</style>