<template>
    <div
        v-if="isVisible"
        class="artist_car_progress"
        :style="positionStyle"
    >
        <div class="artist_car_progress_bar">
            <div
                class="artist_car_progress_fill"
                :style="{ width: `${percent}%` }"
            />
        </div>
        <div class="artist_car_progress_label">{{ percent }}%</div>
    </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref } from "vue";
import * as THREE from "three";
import { useArtistStore } from "@/store/artistStore";
import { useGameState } from "@/store/gameState";
import { GameStates } from "@/game/core/GameState";
import { CameraSystem } from "@/game/camera/CameraSystem";

const artistStore = useArtistStore();
const gameState = useGameState();
const game = inject<any>("game");

const isVisible = computed(
    () =>
        artistStore.isActive &&
        (gameState.currentState === GameStates.Play ||
            gameState.currentState === GameStates.Countdown),
);

const percent = computed(() => artistStore.completionPercent);

const screenX = ref(window.innerWidth / 2);
const screenY = ref(window.innerHeight / 2);

const positionStyle = computed(() => ({
    left: `${screenX.value}px`,
    top: `${screenY.value}px`,
    transform: "translate(-50%, -50%)",
}));

let rafId: number | null = null;
const worldPos = new THREE.Vector3();
const projected = new THREE.Vector3();

// функия пересчета отображаемых над машинкой процентов прогресса картины
function tick() {
    rafId = requestAnimationFrame(tick);

    if (!isVisible.value) return;

    const carMesh = game?.car?.value?.mesh;
    const camera = CameraSystem.getCamera();
    if (!carMesh || !camera) return;

    // Поднимаем точку над крышей машины — виджет «парит» над ней:
    // - если надо передвинуть его «под машину» — просто worldPos.y -= ... вместо +=;
    // - если надо «выше/ниже» — сдвигаем worldPos.y += 3.0 на другое значение (например, 5.0)
    worldPos.copy(carMesh.position);
    worldPos.y += 5.0;

    projected.copy(worldPos).project(camera);

    // Защита от «за камерой» — если Z > 1, не двигаем.
    if (projected.z > 1) return;

    screenX.value = (projected.x * 0.5 + 0.5) * window.innerWidth;
    screenY.value = (-projected.y * 0.5 + 0.5) * window.innerHeight;
}

onMounted(() => {
    tick();
});

onUnmounted(() => {
    if (rafId !== null) cancelAnimationFrame(rafId);
});
</script>

<style scoped lang="scss">
.artist_car_progress {
    position: fixed;
    z-index: 200;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    user-select: none;
    will-change: left, top;
}

.artist_car_progress_bar {
    width: 84px;
    height: 6px;
    background: rgba(0, 0, 0, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.4);
    border-radius: 3px;
    overflow: hidden;
    box-shadow: 0 0 8px rgba(0, 0, 0, 0.35);
}

.artist_car_progress_fill {
    height: 100%;
    background: linear-gradient(90deg, #5effb1, #ffd95c);
    transition: width 200ms ease;
}

.artist_car_progress_label {
    font-family: "vla_shu", sans-serif;
    font-size: 13px;
    color: #fdffe3;
    text-shadow: 0 0 4px rgba(0, 0, 0, 0.85);
    font-variant-numeric: tabular-nums;
    line-height: 1;
}
</style>