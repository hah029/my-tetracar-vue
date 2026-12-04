<template>
    <div v-if="isVisible && painting" class="reveal_overlay">
        <div class="reveal_content">
            <div class="reveal_title">
                Поздравляем!<br />
                Рисунок «{{ painting.title }}» открыт!
            </div>

            <div class="reveal_painting">
                <ArtistPaintingView
                    :painting="painting"
                    :show-progress="false"
                    :pixel-size="28"
                />
            </div>

            <div v-if="!rewardClaimed" class="reveal_reward_row">
                <div ref="rewardLabelRef" class="reveal_reward_label">
                    {{ rewardLabel }}
                </div>
                <button
                    class="menu_btn reveal_btn reveal_btn--primary"
                    :disabled="claiming"
                    @click="claimReward"
                >
                    {{ claiming ? 'Получаем…' : 'Получить' }}
                </button>
            </div>

            <div v-else class="reveal_actions_row">
                <button class="menu_btn reveal_btn reveal_btn--primary" @click="continueGame">
                    Продолжить с новым рисунком
                </button>
                <button class="menu_btn reveal_btn reveal_btn--secondary" @click="showQuitConfirm = true">
                    В главное меню
                </button>
            </div>
        </div>

        <div v-if="showQuitConfirm" class="reveal_quit_overlay">
            <div class="reveal_quit_content">
                <div class="reveal_quit_title">Вы действительно хотите выйти?</div>
                <div class="reveal_quit_subtitle">
                    Весь прогресс по картинам сохранён — вы сможете продолжить позже.
                </div>
                <div class="reveal_quit_actions">
                    <button class="menu_btn reveal_btn reveal_btn--secondary" @click="showQuitConfirm = false">
                        Остаться
                    </button>
                    <button class="menu_btn reveal_btn reveal_btn--primary" @click="confirmQuit">
                        Завершить
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ArtistPaintingView from './ArtistPaintingView.vue';
import { useArtistStore } from '@/store/artistStore';
import { useGameState } from '@/store/gameState';
import { useGlassStore } from '@/store/glassStore';
import { useFlyingRewardsStore, type FlyingRewardItem } from '@/store/flyingRewardsStore';
import { GameStates } from '@/game/core/GameState';
import { SoundManager } from '@/game/sound/SoundManager';
import type { PaintingConfig } from '@/configs/artist/paintings';
import type { RewardDefinition } from '@/purchase/types';
import { inject } from 'vue';

const artistStore = useArtistStore();
const gameState = useGameState();
const glassStore = useGlassStore();
const flyingStore = useFlyingRewardsStore();

const rewardLabelRef = ref<HTMLElement | null>(null);
const rewardClaimed = ref(false);
const claiming = ref(false);
const showQuitConfirm = ref(false);

const game = inject<{ refreshArtistColors?: () => void } | null>('game', null);

const isVisible = computed(
    () =>
        artistStore.revealState === 'modal' &&
        gameState.currentState === GameStates.Play,
);

watch(
    isVisible,
    (visible) => {
        if (visible) {
            // Каждый раз, когда модалка открывается заново — сбрасываем состояние.
            rewardClaimed.value = false;
            claiming.value = false;
            showQuitConfirm.value = false;
        }
    },
    { immediate: true },
);

const painting = computed<PaintingConfig | null>(() => artistStore.completedForReveal);

const rewardLabel = computed(() => {
    const p = painting.value;
    if (!p || p.reward.length === 0) return '';

    return p.reward
        .map((r) => formatReward(r))
        .filter(Boolean)
        .join(' · ');
});

function formatReward(r: RewardDefinition): string {
    const amount = r.effect?.amount ?? 1;

    if (r.type === 'currency') {
        const cur = r.effect.currency;
        if (cur === 'golden') {
            return `+${amount} ${plural(amount, 'голден', 'голдена', 'голденов')}`;
        }
        if (cur === 'energon') {
            return `+${amount} ${plural(amount, 'энергон', 'энергона', 'энергонов')}`;
        }
    }
    if (r.type === 'ammo') {
        return `+${amount} ${plural(amount, 'патрон', 'патрона', 'патронов')}`;
    }
    if (r.type === 'armor') {
        return `+${amount} ${plural(amount, 'броня', 'брони', 'брони')}`;
    }
    if (r.type === 'fortune_spin') {
        return `+${amount} ${plural(amount, 'крутка', 'крутки', 'круток')}`;
    }
    if (r.type === 'cosmetic') {
        return 'Скин';
    }
    return '';
}

function plural(n: number, one: string, few: string, many: string): string {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last > 1 && last < 5) return few;
    if (last === 1) return one;
    return many;
}

function collectCurrencyRewards(rewards: RewardDefinition[]): FlyingRewardItem[] {
    const items: FlyingRewardItem[] = [];
    for (const r of rewards) {
        if (r.type !== 'currency') continue;
        const cur = r.effect.currency;
        if (cur === 'golden' || cur === 'energon') {
            items.push({ type: cur, amount: r.effect.amount });
        }
    }
    return items;
}

async function claimReward() {
    if (claiming.value) return;
    claiming.value = true;
    SoundManager.getInstance().playCue('uiSelect');

    const p = painting.value;
    if (!p) {
        rewardClaimed.value = true;
        claiming.value = false;
        return;
    }

    const items = collectCurrencyRewards(p.reward);
    const uniqueTypes = new Set(items.map((i) => i.type));

    // 1) СНАЧАЛА launch — pendingCount++,
    //    чтобы useAnimatedNumber в CurrencyPanel зафиксировал heldValue.
    if (items.length > 0 && rewardLabelRef.value) {
        const rect = rewardLabelRef.value.getBoundingClientRect();
        flyingStore.launch({
            from: {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
            },
            items,
        });
    }

    // 2) ПОТОМ начисление + сдвиг прогресса
    await artistStore.claimCompletedPainting();

    // 3) Ждём прилёта спрайтов
    if (items.length === 0) {
        rewardClaimed.value = true;
        claiming.value = false;
        return;
    }

    let landed = 0;
    const unsub = flyingStore.onLanded((type) => {
        if (!uniqueTypes.has(type)) return;
        landed++;
        if (landed >= uniqueTypes.size) {
            unsub();
            rewardClaimed.value = true;
            claiming.value = false;
        }
    });

    setTimeout(() => {
        if (!rewardClaimed.value) {
            unsub();
            rewardClaimed.value = true;
            claiming.value = false;
        }
    }, 5000);
}

function continueGame() {
    SoundManager.getInstance().playCue('uiSelect');

    // 1) Сначала — заменить все старые кубики на цвета новой палитры.
    game?.refreshArtistColors?.();

    // 2) Потом — запустить countdown.
    artistStore.startRevealCountdown();
}

function confirmQuit() {
    SoundManager.getInstance().playCue('uiSelect');
    showQuitConfirm.value = false;

    artistStore.cancelReveal();
    glassStore.deactivate();

    // Play → Menu напрямую не разрешён в FSM — идём через Pause.
    // Vue батчит реактивность, поэтому PauseMenu не успеет мигнуть.
    gameState.setState(GameStates.Pause, 'quit_confirmed');
    gameState.setState(GameStates.Menu, 'quit_confirmed');
}
</script>

<style scoped lang="scss">
.reveal_overlay {
    position: fixed;
    inset: 0;
    z-index: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(0, 0, 0, 0.78);
    backdrop-filter: blur(3px);
    pointer-events: auto;
}

.reveal_content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    padding: 24px 32px;
    max-width: min(92vw, 640px);
    max-height: 92vh;
    overflow-y: auto;
}

.reveal_title {
    font-family: 'vla_shu', sans-serif;
    font-size: clamp(18px, 2.4vmin, 26px);
    color: #ffd95c;
    text-align: center;
    line-height: 1.3;
    text-shadow: 0 0 18px rgba(255, 217, 92, 0.4);
}

.reveal_painting {
    display: flex;
    justify-content: center;
    padding: 12px;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 217, 92, 0.35);
    border-radius: 8px;
    box-shadow: 0 0 30px rgba(255, 217, 92, 0.15);
}

.reveal_reward_row {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
}

.reveal_reward_label {
    font-family: 'vla_shu', sans-serif;
    font-size: clamp(16px, 2vmin, 22px);
    color: #fdffe3;
    text-align: center;
}

.reveal_actions_row {
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: center;
}

.reveal_btn {
    font-family: 'vla_shu', sans-serif;
    font-size: clamp(16px, 2vmin, 20px);
    padding: 8px 22px;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: filter 0.15s ease;
    text-transform: uppercase;

    &:hover:not(:disabled) {
        filter: drop-shadow(0 0 12px currentColor);
    }

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }
}

.reveal_btn--primary {
    color: #5effb1;
}

.reveal_btn--secondary {
    color: #e4e4e4;
}

.reveal_quit_overlay {
    position: fixed;
    inset: 0;
    z-index: 510;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.65);
}

.reveal_quit_content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 24px 32px;
    max-width: min(92vw, 480px);
    background: rgba(0, 0, 0, 0.75);
    border: 1px solid rgba(255, 217, 92, 0.35);
    border-radius: 8px;
}

.reveal_quit_title {
    font-family: 'vla_shu', sans-serif;
    font-size: 20px;
    color: #ffd95c;
    text-align: center;
}

.reveal_quit_subtitle {
    font-family: 'jost-light', sans-serif;
    font-size: 14px;
    color: rgba(228, 228, 228, 0.75);
    text-align: center;
    line-height: 1.4;
}

.reveal_quit_actions {
    display: flex;
    gap: 20px;
    margin-top: 6px;
}
</style>