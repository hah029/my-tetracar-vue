<template>
    <div class="container container_blur">
        <div class="container" :class="setContainerClass()">
            <!-- PAUSE MENU -->
            <div v-if="gameStore.activeOverlay !== 'settings'" :key="'pause'" class="container">
                <!-- HEADER с анимацией -->
                <Transition name="header_footer_block_anim">
                    <div v-if="isHeaderShown" class="header_block">
                        <div class="header_text header_correction">{{ dynamicTitleName }}</div>
                        <div class="header_image">
                            <img class='image' src="@/assets/images/title_line_image.svg" />
                        </div>
                    </div>
                </Transition>

                <div v-if="artistStore.isActive" class="pause_artist_progress">
                    <div class="pause_artist_title">
                        {{ artistStore.currentPainting?.title ?? "Картина" }}
                    </div>
                    <ArtistPaintingView
                        v-if="artistStore.currentPainting"
                        :painting="artistStore.currentPainting"
                        :show-progress="true"
                        :pixel-size="16"
                    />
                    <div class="pause_artist_metrics">
                        <span class="pause_artist_percent">
                            {{ artistStore.completionPercent }}%
                        </span>
                        <div class="pause_artist_colors">
                            <span
                                v-for="color in artistStore.currentPalette"
                                :key="color"
                                class="pause_artist_color"
                                :style="{ '--swatch': ARTIST_PALETTE[color].hex }"
                            >
                                {{ artistStore.progressForCurrent[color] ?? 0 }}/{{
                                    artistStore.requiredCounts[color] ?? 0
                                }}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Кнопки меню "Пауза" -->
                <TransitionGroup v-if="gameStore.activeOverlay !== 'quitConfirm'" name="buttons_group_showing" tag="div"
                    class="buttons_group group_correction">
                    <button v-for="(btn, index) in menuButtonsPause" v-if="isButtonsShown" :key="btn.id"
                        class="menu_btn btn_correction" :style="{ animationDelay: `${index * 0.06}s` }"
                        @click="btn.action">
                        {{ btn.text }}
                    </button>
                </TransitionGroup>

                <!-- Кнопки диалогового окна "Завершить игру?" -->
                <TransitionGroup v-if="gameStore.activeOverlay === 'quitConfirm'" name="buttons_group_showing" tag="div"
                    class="buttons_group group_correction">
                    <span v-if="isWarningShown" class="warning">{{ foo.makeText('quitConfirm.warning', 'empty')
                        }}</span>
                    <button v-for="(btn, index) in menuButtonsQuitConfirm" v-if="isConfirmButtonsShown" :key="btn.id"
                        class="menu_btn btn_correction" :style="{ animationDelay: `${index * 0.06}s` }"
                        @click="btn.action">
                        {{ btn.text }}
                    </button>
                </TransitionGroup>
            </div>
        </div>
    </div>
</template>


<script setup lang="ts">
import { onMounted, watch, computed, ref } from "vue";
import { useGameState } from "@/store/gameState";
import { useDevice } from '@/composables/useDevice';
import { GameStates } from "@/game/core/GameState";
import { createNewText } from '@/helpers/functions';
import { useProgressStore } from "@/store/progressStore";
import { SoundManager } from "@/game/sound/SoundManager";
import { useArtistStore } from "@/store/artistStore";
import { ARTIST_PALETTE } from "@/configs/artist/palette";
import ArtistPaintingView from "@/components/artist/ArtistPaintingView.vue";

const gameStore = useGameState();
const foo = createNewText();

const isHeaderShown = ref(false);
const isButtonsShown = ref(false);
const isSettingsPreparing = ref(false);
const isConfirmButtonsShown = ref(false);
const isWarningShown = ref(false);
const progressStore = useProgressStore();
const { deviceType } = useDevice();
const soundManager = SoundManager.getInstance();
const artistStore = useArtistStore();

// кнопки меню "Пауза"
const menuButtonsPause = computed(() => [
    { id: 1, text: foo.makeText("pauseMenu.menuList.resume"), action: resumeGame },
    { id: 2, text: foo.makeText("pauseMenu.menuList.settings"), action: goToSettings },
    { id: 3, text: foo.makeText("pauseMenu.menuList.menu"), action: showQuitConfirmMenu },
]);

// кнопки диалогового окна "Завершить игру?"
const menuButtonsQuitConfirm = computed(() => [
    { id: 1, text: foo.makeText("quitConfirm.menuList.stay"), action: hideQuitConfirmMenu },
    { id: 2, text: foo.makeText("quitConfirm.menuList.quit"), action: goToMainMenu },
]);

// генерируем фразу для титула
const dynamicTitleName = computed(() => {
    if (gameStore.activeOverlay == 'quitConfirm') {
        return foo.makeText("quitConfirm.title", 'empty');
    } else {
        return foo.makeText("pauseMenu.title", 'empty');
    };
});

// показываем (анимацией) титул и все кнопки меню
function showHideAllPauseElements(type_, isQuitGame = false) {
    isHeaderShown.value = type_;
    isSettingsPreparing.value = false;

    if (isQuitGame) {
        isWarningShown.value = false;
        setTimeout(() => {
            isConfirmButtonsShown.value = false;
        }, 100);
    };

    setTimeout(() => {
        isButtonsShown.value = type_;
    }, 100);
    console.log('pause finished');
};

// продолжаем игру
function resumeGame() {
    soundManager.playCue("uiSelect");
    showHideAllPauseElements(false);
    setTimeout(() => {
        gameStore.setState(GameStates.Play, "resume_button");
    }, 400);
};

// показываем диалоговое окно с подтверждением выхода из игры
function showQuitConfirmMenu() {
    soundManager.playCue("uiSelect");
    isButtonsShown.value = false;
    setTimeout(() => {
        gameStore.activeOverlay = 'quitConfirm';
    }, 400);
    setTimeout(() => {
        isWarningShown.value = true;
    }, 450);
    setTimeout(() => {
        isConfirmButtonsShown.value = true;
    }, 500);
};

// скрываем диалоговое окно с подтверждением выхода из игры
function hideQuitConfirmMenu() {
    soundManager.playCue("uiSelect");
    isWarningShown.value = false;
    setTimeout(() => {
        isConfirmButtonsShown.value = false;
    }, 100);
    setTimeout(() => {
        gameStore.activeOverlay = null;
    }, 500);
};

// переходим в главное меню
function goToMainMenu() {
    soundManager.playCue("uiSelect");
    showHideAllPauseElements(false, true);
    setTimeout(() => {
        // возвращаем назад старое значение рекорда, если игрок не доиграл до конца (заблаговременно вышел)
        progressStore.restoreProgress();
        gameStore.setState(GameStates.Menu, "quit_confirmed");
    }, 400);
    setTimeout(() => {
        gameStore.activeOverlay = null;
    }, 500);
};

// переходим в настройки
function goToSettings() {
    soundManager.playCue("uiSelect");
    isButtonsShown.value = false;
    isSettingsPreparing.value = true;
    setTimeout(() => {
        gameStore.openSettings();
    }, 400);
};

// перемещаем весь контейнер вверх/вниз (для мобильной версии)
function setContainerClass() {
    if (!isSettingsPreparing.value) {
        // 1. вхожу в паузу 
        // 2. или выхожу из настроек
        return 'container_correction_pause';
    } else {
        // готовлюсь ко входу в настройки
        if (deviceType.value == 'mobile') {
            return 'container_correction_menu';
        } else {
            return 'container_correction_pause';
        };
    };
};

// следим за стостоянием оверлея
watch(
    () => gameStore.activeOverlay,
    (newState) => {
        if (newState === null) {
            showHideAllPauseElements(true, true);
        };
    },
);

onMounted(() => {
    showHideAllPauseElements(true);
});
</script>


<style scoped lang="scss">
@use "@/styles/menu.scss";
@use "@/styles/animations.scss";
@use "@/styles/typography" as *;
@use "@/styles/colors" as *;

.container_blur {
    background-color: rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(2px);
    z-index: 13;
}

.warning {
    @include text-info-size-m;
    color: $color-pink;
    text-transform: uppercase;
    text-align: center;
    margin-bottom: 3vh;
    width: 74.53vh;

    @media (min-width: $breakpoint-mobile) and (orientation: landscape) and (hover: none) and (pointer: coarse) {
        margin-bottom: 3vh;
        width: 74.53vh;
    }

    // позже расчитать:
    // @media (min-width: $breakpoint-tablet) and (orientation: landscape) and (hover: none) and (pointer: coarse) { 
    //     gap: 5.56vw; 
    // }  
    @media (min-width: $breakpoint-laptop) and (orientation: landscape) {
        margin-bottom: 2.222vw;
        width: 25.139vw;
    }

    @media (min-width: $breakpoint-desktop) and (orientation: landscape) {
        margin-bottom: 1.823vw;
        width: 20.833vw;
    }
}

.group_correction {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    gap: 5.128vh;

    @media (min-width: $breakpoint-mobile) and (orientation: landscape) and (hover: none) and (pointer: coarse) {
        gap: 5.128vh;
    }

    // позже расчитать:
    // @media (min-width: $breakpoint-tablet) and (orientation: landscape) and (hover: none) and (pointer: coarse) { 
    //     gap: 5.56vw; 
    // }  
    @media (min-width: $breakpoint-laptop) and (orientation: landscape) {
        gap: 1.25vw;
    }

    @media (min-width: $breakpoint-desktop) and (orientation: landscape) {
        gap: 1.302vw;
    }
}

.header_correction {
    @include text-button-size-xl;
}

.btn_correction {
    @include text-button-size-s;
    color: $color-yellow-super-light;
}

.pause_artist_progress {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    margin-bottom: 24px;
    padding: 14px 18px;
    background: rgba(0, 0, 0, 0.42);
    border: 1px solid rgba(255, 217, 92, 0.35);
    border-radius: 8px;
}

.pause_artist_title {
    font-family: "vla_shu", sans-serif;
    font-size: 16px;
    color: #ffd95c;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.pause_artist_metrics {
    display: flex;
    align-items: center;
    gap: 16px;
}

.pause_artist_percent {
    font-family: "vla_shu", sans-serif;
    font-size: 20px;
    color: #fdffe3;
}

.pause_artist_colors {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
}

.pause_artist_color {
    font-family: "jost-light", sans-serif;
    font-size: 12px;
    color: #e4e4e4;
    white-space: nowrap;

    &::before {
        content: "";
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--swatch);
        margin-right: 4px;
        vertical-align: middle;
        box-shadow: 0 0 4px var(--swatch);
    }
}
</style>
