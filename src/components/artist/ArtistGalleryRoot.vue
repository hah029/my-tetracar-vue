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
                    {{ getPaintingTitle(artistStore.currentPainting) }}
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

        <div class="artist_gallery_carousel">
            <button
                v-if="showArrows"
                class="artist_gallery_arrow artist_gallery_arrow--left"
                :disabled="!canScrollLeft"
                aria-label="Назад"
                @click="scrollPrev"
            >
                <img src="@/assets/images/arrow_big.svg" alt="" />
            </button>

            <div
                ref="trackRef"
                class="artist_gallery_track"
                :class="{ 'artist_gallery_track--carousel': showArrows }"
                @scroll.passive="updateScrollState"
            >
                <div
                    v-for="p in ARTIST_PAINTINGS"
                    :key="p.id"
                    class="artist_gallery_item"
                >
                    <ArtistPaintingCard :painting="p" />
                </div>
            </div>

            <button
                v-if="showArrows"
                class="artist_gallery_arrow artist_gallery_arrow--right"
                :disabled="!canScrollRight"
                aria-label="Вперёд"
                @click="scrollNext"
            >
                <img src="@/assets/images/arrow_big.svg" alt="" />
            </button>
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
import { computed, onMounted, onUnmounted, ref } from 'vue';
import ArtistPaintingView from './ArtistPaintingView.vue';
import ArtistPaintingCard from './ArtistPaintingCard.vue';
import { ARTIST_PAINTINGS, getPaintingTitle } from '@/configs/artist/paintings';
import {
    ARTIST_PALETTE,
    BASE_ARTIST_COLORS,
    type ArtistColorId,
} from '@/configs/artist/palette';
import { useArtistStore } from '@/store/artistStore';
import { useGameState } from '@/store/gameState';
import { useGlassStore } from '@/store/glassStore';
import { useModalMessageStore } from '@/store/modalMessageStore';
import { SoundManager } from '@/game/sound/SoundManager';

const artistStore = useArtistStore();
const gameState = useGameState();
const glassStore = useGlassStore();
const modal = useModalMessageStore();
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

    gameState.closeOverlay();
    gameState.confirmLevelSelection();
}

// ===== Карусель картин =====
const trackRef = ref<HTMLDivElement | null>(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

const showArrows = computed(() => ARTIST_PAINTINGS.length > 7);

const SCROLL_RATIO = 0.8;

function scrollPrev() {
    const el = trackRef.value;
    if (!el) return;
    el.scrollBy({ left: -el.clientWidth * SCROLL_RATIO, behavior: 'smooth' });
}

function scrollNext() {
    const el = trackRef.value;
    if (!el) return;
    el.scrollBy({ left: el.clientWidth * SCROLL_RATIO, behavior: 'smooth' });
}

function updateScrollState() {
    const el = trackRef.value;
    if (!el) return;
    canScrollLeft.value = el.scrollLeft > 4;
    canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
}

onMounted(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
});

onUnmounted(() => {
    window.removeEventListener('resize', updateScrollState);
});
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

// ===== Карусель =====
.artist_gallery_carousel {
    display: flex;
    align-items: center;
    gap: 12px;
    width: min(90vw, 1200px);
    margin-top: 8px;
}

.artist_gallery_track {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    justify-content: center;
    padding: 8px;
    box-sizing: border-box;
    min-width: 0;
}

.artist_gallery_track--carousel {
    flex-wrap: nowrap;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    -ms-overflow-style: none;
    justify-content: flex-start;

    &::-webkit-scrollbar {
        display: none;
    }
}

.artist_gallery_item {
    flex: 0 0 auto;
    scroll-snap-align: start;
}

.artist_gallery_arrow {
    flex: 0 0 auto;
    width: 40px;
    height: 80px;
    padding: 0;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: transform 0.2s ease, opacity 0.2s ease;
    user-select: none;

    img {
        display: block;
        width: 100%;
        height: 100%;
        filter: invert(70%) sepia(10%) saturate(2612%) hue-rotate(180deg)
            brightness(100%) contrast(103%);
    }

    &:hover:not(:disabled) {
        transform: scale(1.1);
    }

    &:disabled {
        opacity: 0.25;
        cursor: default;
    }
}

.artist_gallery_arrow--right img {
    transform: rotate(180deg);
}

// ===== DEV =====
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

// ===== Кнопки внизу =====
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