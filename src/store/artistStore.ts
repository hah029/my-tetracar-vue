import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { useProgressStore } from '@/store/progressStore';

import {
  ARTIST_PAINTINGS,
  type PaintingConfig,
} from '@/configs/artist/paintings';
import {
  hexToArtistColor,
  type ArtistColorId,
} from '@/configs/artist/palette';
import { Platform } from '@/sdk/Platform';
import { RewardProcessor } from '@/purchase/RewardProcessor';

const STORAGE_KEY = 'artistV1';

interface ArtistState {
  version: 1;
  currentPaintingIndex: number;
  progress: Partial<Record<ArtistColorId, number>>;
  collection: string[];
}

const defaultState = (): ArtistState => ({
  version: 1,
  currentPaintingIndex: 0,
  progress: {},
  collection: [],
});

export const useArtistStore = defineStore('artist', () => {
  const state = ref<ArtistState>(defaultState());
  type ArtistRevealState = 'none' | 'modal' | 'countdown';

  const isReady = ref(false);
  const isCompleting = ref(false);
  const isActive = ref(false);

  const revealState = ref<ArtistRevealState>('none');
  const completedForReveal = ref<PaintingConfig | null>(null);

  const currentPainting = computed<PaintingConfig | null>(() => {
    return ARTIST_PAINTINGS[state.value.currentPaintingIndex] ?? null;
  });

  /** Какие цвета использует текущая картина. */
  const currentPalette = computed<ArtistColorId[]>(() => {
    const painting = currentPainting.value;
    if (!painting) return [];
    const set = new Set<ArtistColorId>();
    for (const hex of painting.pixels) {
      const color = hexToArtistColor(hex);
      if (color) set.add(color);
    }
    return Array.from(set);
  });

  /** Сколько пикселей каждого цвета требует текущая картина. */
  const requiredCounts = computed<Partial<Record<ArtistColorId, number>>>(() => {
    const painting = currentPainting.value;
    if (!painting) return {};
    const counts: Partial<Record<ArtistColorId, number>> = {};
    for (const hex of painting.pixels) {
      const color = hexToArtistColor(hex);
      if (!color) continue;
      counts[color] = (counts[color] ?? 0) + 1;
    }
    return counts;
  });

  const progressForCurrent = computed(() => state.value.progress);

  const completionPercent = computed(() => {
    const painting = currentPainting.value;
    if (!painting || painting.pixels.length === 0) return 0;
    let collected = 0;
    for (const color of currentPalette.value) {
      const required = requiredCounts.value[color] ?? 0;
      const have = Math.min(progressForCurrent.value[color] ?? 0, required);
      collected += have;
    }
    return Math.floor((collected / painting.pixels.length) * 100);
  });

  const isPaintingAvailable = computed(
    () => state.value.currentPaintingIndex < ARTIST_PAINTINGS.length,
  );

  function activate() {
    isActive.value = true;
  }

  function deactivate() {
    isActive.value = false;
  }

  function getPendingColors(): ArtistColorId[] {
    const result: ArtistColorId[] = [];
    for (const c of currentPalette.value) {
        const req = requiredCounts.value[c] ?? 0;
        const have = progressForCurrent.value[c] ?? 0;
        if (have < req) result.push(c);
    }
    // Если всё собрано, но completePainting ещё не отработал — вернём текущую палитру
    return result.length > 0 ? result : currentPalette.value;
  }

  /** Вызывается при поимке кубика в режиме «Художник». */
  function addPixel(color: ArtistColorId) {
    const painting = currentPainting.value;
    if (!painting) return;

    const required = requiredCounts.value[color] ?? 0;
    if (required === 0) return; // картина не использует этот цвет

    const have = progressForCurrent.value[color] ?? 0;
    if (have >= required) return; // цвет уже полностью собран

    state.value.progress = {
      ...state.value.progress,
      [color]: have + 1,
    };

    // Проверяем, не завершена ли картина
    if (isPaintingComplete()) {
      void completePainting();
    } else {
      void persist();
    }
  }

  function isPaintingComplete(): boolean {
    for (const color of currentPalette.value) {
      const required = requiredCounts.value[color] ?? 0;
      const have = progressForCurrent.value[color] ?? 0;
      if (have < required) return false;
    }
    return true;
  }

  async function completePainting() {
    if (isCompleting.value) return;
    const painting = currentPainting.value;
    if (!painting) return;
    isCompleting.value = true;

    // Не начисляем и не сдвигаем индекс — только открываем модалку.
    // Начисление и сдвиг произойдут в claimCompletedPainting()
    // по клику «Получить».
    completedForReveal.value = painting;
    revealState.value = 'modal';

    isCompleting.value = false;
  }

  async function claimCompletedPainting(): Promise<PaintingConfig | null> {
    const painting = completedForReveal.value;
    if (!painting) return null;
    if (isCompleting.value) return null;
    isCompleting.value = true;

    try {
      await RewardProcessor.applyAll(painting.reward);
      await useProgressStore().saveProgress();
    } catch (err) {
      console.error('[ArtistStore] claim reward failed:', err);
      isCompleting.value = false;
      return null;
    }

    state.value.collection = [...state.value.collection, painting.id];
    state.value.currentPaintingIndex += 1;
    state.value.progress = {};
    await persist();

    isCompleting.value = false;
    return painting;
  }

  function startRevealCountdown() {
    if (revealState.value === 'modal') {
      revealState.value = 'countdown';
    }
  }

  function finishRevealCountdown() {
    revealState.value = 'none';
    completedForReveal.value = null;
  }

  function cancelReveal() {
    revealState.value = 'none';
    completedForReveal.value = null;
  }

  function resetRevealState() {
    revealState.value = 'none';
    completedForReveal.value = null;
  }

  async function persist() {
    try {
      const platform = Platform.getInstance();
      await platform.setPlayerDataByKey(
        STORAGE_KEY,
        JSON.stringify(state.value),
      );
    } catch (err) {
      console.error('[ArtistStore] persist failed:', err);
    }
  }

  async function restore() {
    try {
      const platform = Platform.getInstance();
      const raw = await platform.getPlayerDataByKey(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(String(raw));
        if (parsed?.version === 1) {
          state.value = {
            version: 1,
            currentPaintingIndex: Math.min(
              ARTIST_PAINTINGS.length - 1,
              Math.max(0, Number(parsed.currentPaintingIndex) || 0),
            ),
            progress: parsed.progress ?? {},
            collection: Array.isArray(parsed.collection)
              ? parsed.collection.filter(
                  (x: unknown): x is string => typeof x === 'string',
                )
              : [],
          };
        }
      }
    } catch (err) {
      console.error('[ArtistStore] restore failed:', err);
    } finally {
      isReady.value = true;
    }
  }

  // ===== DEV =====
  /** Дев-функция: добавляет пиксель без проверки завершения. */
  function addPixelDev(color: ArtistColorId) {
    addPixel(color);
  }

  function resetForDev() {
    state.value = defaultState();
    void persist();
  }

  return {
    isReady,
    isCompleting,
    state,
    currentPainting,
    currentPalette,
    requiredCounts,
    progressForCurrent,
    completionPercent,
    isActive,
    activate,
    deactivate,
    getPendingColors,
    isPaintingAvailable,
    addPixel,
    restore,
    persist,
    completedForReveal,
    claimCompletedPainting,
    startRevealCountdown,
    finishRevealCountdown,
    cancelReveal,
    resetRevealState,

    // dev
    addPixelDev,
    resetForDev,
    revealState,
  };
});