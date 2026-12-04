<template>
    <div v-if="isVisible" class="reveal_countdown_overlay">
        <Transition name="reveal_countdown_fade" mode="out-in">
            <div
                :key="count"
                class="reveal_countdown_text"
                :class="{ 'reveal_countdown_text--go': count === 0 }"
            >
                {{ display }}
            </div>
        </Transition>
    </div>
</template>

<script setup lang="ts">
    import { computed, onUnmounted, ref, watch } from 'vue';
    import { useArtistStore } from '@/store/artistStore';
    import { useGameState } from '@/store/gameState';
    import { GameStates } from '@/game/core/GameState';
    import { SoundManager } from '@/game/sound/SoundManager';

    const artistStore = useArtistStore();
    const gameState = useGameState();

    const count = ref(3);
    let timer: ReturnType<typeof setTimeout> | null = null;

    const isVisible = computed(
        () =>
            artistStore.revealState === 'countdown' &&
            gameState.currentState === GameStates.Play,
    );

    const display = computed(() =>
        count.value === 0 ? 'Погнали!' : String(count.value),
    );

    function clearTimer() {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
    }

    function tick() {
        clearTimer();

        if (count.value === 0) {
            SoundManager.getInstance().playCueOneShot('countdownGo');
            timer = setTimeout(() => {
                artistStore.finishRevealCountdown();
                timer = null;
            }, 650);
            return;
        }

        const cue =
            count.value === 3
                ? 'countdownThree'
                : count.value === 2
                ? 'countdownTwo'
                : 'countdownOne';
        SoundManager.getInstance().playCueOneShot(cue);

        timer = setTimeout(() => {
            count.value--;
            tick();
        }, 650);
    }

    watch(
        isVisible,
        (visible) => {
            if (visible) {
                count.value = 3;
                tick();
            } else {
                clearTimer();
            }
        },
        { immediate: true },
    );

    onUnmounted(() => {
        clearTimer();
    });
</script>

<style scoped lang="scss">
.reveal_countdown_overlay {
    position: fixed;
    inset: 0;
    z-index: 9000;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}

.reveal_countdown_text {
    font-family: 'vla_shu', sans-serif;
    font-size: clamp(5rem, 15vmin, 12rem);
    color: #fdffe3;
    font-weight: bold;
    filter: drop-shadow(0 0 1rem rgba(255, 246, 25, 0.4));
    text-align: center;
    line-height: 1;
}

.reveal_countdown_text--go {
    font-size: clamp(3rem, 10vmin, 8rem);
}

.reveal_countdown_fade-enter-active {
    transition: all 0.25s ease-out;
    transition-delay: 0.1s;
}

.reveal_countdown_fade-leave-active {
    transition: all 0.2s ease-out;
}

.reveal_countdown_fade-enter-from {
    opacity: 0;
    transform: scale(0.7);
}

.reveal_countdown_fade-leave-to {
    opacity: 0;
    transform: scale(2);
}
</style>