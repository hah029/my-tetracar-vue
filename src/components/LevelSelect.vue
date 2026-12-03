<template>
    <div class="container level_select">
        <div class="mode_tiles_grid">
            <div class="mode_tile mode_tile--classic" @click="startClassic">
                <div class="mode_tile_icon">
                    <img class="mode_tile_icon_image" src="@/assets/images/hud/cube_golden.svg" />
                </div>
                <div class="mode_tile_title">Классика</div>
                <div class="mode_tile_footer">Играть</div>
            </div>

            <div class="mode_tile mode_tile--glass" @click="startGlass">
                <div class="mode_tile_icon">
                    <img class="mode_tile_icon_image" src="@/assets/images/hud/cube_armor.svg" />
                </div>
                <div class="mode_tile_title">Стакан</div>
                <div class="mode_tile_footer">Играть</div>
            </div>

            <div class="mode_tile mode_tile--artist" @click="startArtist">
                <div class="mode_tile_icon">
                    <img class="mode_tile_icon_image" src="@/assets/images/cube_buttons/btn_desktop_daily_bonus.svg" />
                </div>
                <div class="mode_tile_title">Художник</div>
                <div class="mode_tile_footer">Играть</div>
            </div>
        </div>

        <button class="menu_btn btn_correction back_button" @click="goBack">
            Назад
        </button>
    </div>
</template>

<script setup lang="ts">
import { useGameState } from "@/store/gameState";
import { GameStates } from "@/game/core/GameState";
import { SoundManager } from "@/game/sound/SoundManager";
import { useGlassStore } from "@/store/glassStore";
import { useArtistStore } from "@/store/artistStore";

const gameStore = useGameState();
const glassStore = useGlassStore();
const artistStore = useArtistStore();
const soundManager = SoundManager.getInstance();

function startClassic() {
    soundManager.playCue("uiSelect");
    glassStore.deactivate();
    artistStore.deactivate();
    // Как и раньше: LevelSelect → Countdown → (TrainingScreen если первый вход) → Play
    gameStore.confirmLevelSelection();
}

function startGlass() {
    soundManager.playCue("uiSelect");
    artistStore.deactivate();
    glassStore.activate();
    gameStore.confirmLevelSelection();
}

function startArtist() {
    soundManager.playCue("uiSelect");
    glassStore.deactivate();
    // artistStore.activate() НЕ вызываем здесь — только при "Старт" в Галерее.
    gameStore.openArtistGallery();
}

function goBack() {
    soundManager.playCue("uiSelect");
    gameStore.setState(GameStates.Menu, "menu_button");
}
</script>

<style lang="scss" scoped>
@use "@/styles/menu.scss";
@use "@/styles/typography" as *;
@use "@/styles/colors" as *;
@use "@/styles/mixins" as *;

.level_select {
    justify-content: center;
    background-color: rgba(0, 0, 0, 0.72);
    backdrop-filter: blur(2px);
    gap: 3rem;
    padding-bottom: 8vh;
}

.mode_tiles_grid {
    display: flex;
    gap: 1.5rem;
    justify-content: center;
    align-items: stretch;
    flex-wrap: wrap;
    max-width: 1000px;
}

.mode_tile {
    position: relative;
    min-width: 220px;
    max-width: 260px;
    min-height: 320px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 30px 24px 24px;
    box-sizing: border-box;

    background-color: rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(121, 190, 255, 0.55);
    color: #e4e4e4;
    cursor: pointer;
    user-select: none;
    transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);

    &:hover {
        transform: translateY(-0.25rem);
        border-color: rgba(132, 210, 255, 0.85);
        box-shadow: 0 0.5rem 1.8rem rgba(58, 150, 225, 0.16),
                    inset 0 0 2rem rgba(74, 159, 220, 0.08);
    }
}

.mode_tile--classic:hover {
    border-color: rgba(255, 217, 92, 0.9);
    box-shadow: 0 0.5rem 1.8rem rgba(255, 217, 92, 0.18),
                inset 0 0 2rem rgba(255, 217, 92, 0.08);
}

.mode_tile--glass:hover {
    border-color: rgba(121, 190, 255, 0.95);
}

.mode_tile--artist:hover {
    border-color: rgba(94, 255, 177, 0.9);
    box-shadow: 0 0.5rem 1.8rem rgba(94, 255, 177, 0.18),
                inset 0 0 2rem rgba(94, 255, 177, 0.08);
}

.mode_tile_icon {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
}

.mode_tile_icon_image {
    width: 100px;
    height: 100px;
    transition: filter 0.3s ease;
}

.mode_tile--classic .mode_tile_icon_image {
    filter: drop-shadow(0 0 20px rgba(255, 217, 92, 0.55));
}

.mode_tile--glass .mode_tile_icon_image {
    filter: drop-shadow(0 0 20px rgba(121, 190, 255, 0.55));
}

.mode_tile--artist .mode_tile_icon_image {
    filter: drop-shadow(0 0 20px rgba(94, 255, 177, 0.55));
}

.mode_tile_title {
    font-family: 'vla_shu', sans-serif;
    font-size: 22px;
    color: #FDFFE3;
    text-transform: uppercase;
    text-align: center;
    margin: 1rem 0;
    letter-spacing: 0.5px;
}

.mode_tile_footer {
    font-family: 'jost-light', sans-serif;
    font-size: 14px;
    color: rgba(228, 228, 228, 0.55);
    text-transform: uppercase;
    padding-top: 1rem;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    width: 100%;
    text-align: center;
    transition: color 0.2s ease;
}

.mode_tile:hover .mode_tile_footer {
    color: #FDFFE3;
}

.btn_correction {
    font-family: 'vla_shu', sans-serif;
    color: #FDFFE3;
    font-size: 22px;
}

.back_button {
    margin-top: 1rem;
}

@media (max-width: 720px) {
    .mode_tiles_grid {
        gap: 1rem;
    }

    .mode_tile {
        min-width: 180px;
        max-width: 220px;
        min-height: 260px;
        padding: 20px 16px 16px;
    }

    .mode_tile_icon_image {
        width: 72px;
        height: 72px;
    }

    .mode_tile_title {
        font-size: 18px;
    }
}
</style>