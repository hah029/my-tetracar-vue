<template>
    <!-- 3d-canvas -->
    <div ref="threeRoot" class="three_js__root"></div>

    <!-- UI -->
    <GameLogo />
    <HUD v-if="showHUD" />
    <GlassTower v-if="showGlass" />
    <GlassFlyLayer v-if="showGlass" />
    <ArtistHud />
    <ArtistCarProgress />

    <component :is="getUIComponent" class="ui_components_root" />
    <RightsPanel />
    <TeamLogo />
    <component :is="DebugPanel" v-if="DebugPanel" />

    <!-- Глобальные оверлеи — доступны из любого состояния -->
    <div class="overlays_root">
        <ShopRoot v-if="gameState.activeOverlay === 'shop'" />
        <SettingsRoot v-if="gameState.activeOverlay === 'settings'" />
        <LeaderBoardsRoot v-if="gameState.activeOverlay === 'leaderBoards'" />
        <DailyGiftRoot v-if="gameState.activeOverlay === 'dailyGift'" />
        <FortuneWheelRoot v-if="gameState.activeOverlay === 'fortuneWheel'" />
        <ObjectivesRoot v-if="gameState.activeOverlay === 'objectives'" />
        <ArtistGalleryRoot v-if="gameState.activeOverlay === 'artistGallery'" />
    </div>

    <!-- Панель с валютами -->
    <CurrencyPanel v-if="currencyPanelVariant" :variant="currencyPanelVariant" />

    <!-- Модалка «картина открыта» и её countdown -->
    <ArtistPaintingReveal />
    <ArtistRevealCountdown />

    <!-- Анимируемый полет спрайтов (валюты и бустеров к currencyPanel)  -->
    <FlyingRewards />

    <!-- Универсальное модальное сообщение -->
    <ModalMessage />

    <div class="blindness_overlay" :style="{ opacity: playerStore.shieldBlindnessTimer > 0 ? 0.35 : 0 }" />
</template>


<script setup lang="ts">
    import { ref, onMounted, onUnmounted, computed, defineAsyncComponent } from "vue";
    // composable
    import { useThree } from "./composables/useThree";
    import { useGame } from "./composables/useGame";
    import { useGameState } from "./store/gameState";
    import { useControls } from "./composables/useControls";
    import { GameLoop } from "./composables/useAnimate";

    // components
    import MainMenu from "./components/MainMenu.vue";
    import LevelSelect from "./components/LevelSelect.vue";
    import Preloader from "./components/Preloader.vue";
    import PauseMenu from "./components/PauseMenu.vue";
    import HUD from "./components/hud/HUD.vue";
    import GameOverMenu from "./components/GameOverMenu.vue";
    import Countdown from "./components/Countdown.vue";
    import GameLogo from "@/components/ui/GameLogo.vue";
    import RightsPanel from "@/components/ui/RightsPanel.vue";
    import TeamLogo from "@/components/ui/TeamLogo.vue";
    import ShopRoot from "./components/shop/ShopRoot.vue";
    import SettingsRoot from "./components/settings/SettingsRoot.vue";
    import LeaderBoardsRoot from "./components/leaderboards/LeaderBoardsRoot.vue";
    import FortuneWheelRoot from "@/components/business/FortuneWheelRoot.vue";
    import DailyGiftRoot from "@/components/business/DailyGiftRoot.vue";
    import ObjectivesRoot from "@/components/business/ObjectivesRoot.vue";
    import ModalMessage from "@/components/ui/ModalMessage.vue";
    import CurrencyPanel from "@/components/ui/CurrencyPanel.vue";
    import FlyingRewards from "@/components/ui/FlyingRewards.vue";

    // managers
    import { CameraSystem } from "@/game/camera/CameraSystem";
    import { SoundManager } from "./game/sound/SoundManager";
    import { GameStates } from "./game/core/GameState";
    import { provide } from 'vue';
    import { usePlayerStore } from "./store/playerStore";

    // механика "Стакан"
    import GlassTower from '@/components/glass/GlassTower.vue';
    import GlassFlyLayer from '@/components/glass/GlassFlyLayer.vue';
    import { useGlassStore } from '@/store/glassStore';

    import ArtistGalleryRoot from '@/components/artist/ArtistGalleryRoot.vue';
    import ArtistHud from '@/components/artist/ArtistHud.vue';
    import ArtistCarProgress from "@/components/artist/ArtistCarProgress.vue";
    import ArtistPaintingReveal from '@/components/artist/ArtistPaintingReveal.vue';
    import ArtistRevealCountdown from '@/components/artist/ArtistRevealCountdown.vue';


    const threeRoot = ref<HTMLDivElement | null>(null);
    const threeInstance = useThree(threeRoot);
    const game = useGame();
    const gameState = useGameState();
    const playerStore = usePlayerStore();
    const controls = useControls(game);

    // Инструменты диагностики не должны попадать в production-версию игры.
    // Vite заменяет DEV на false при production-сборке и исключает этот chunk.
    const DebugPanel = import.meta.env.DEV
        ? defineAsyncComponent(() => import("@/components/hud/panels/DebugPanel.vue"))
        : null;

    // Добавляем controls в объект game для доступа из HUD
    const gameWithControls = {
        ...game,
        controls
    };

    // Предоставляем game для дочерних компонентов
    provide('game', gameWithControls);

    const getUIComponent = computed(() => {
        switch (gameState.currentState) {
            case GameStates.Preloader:
                return Preloader;
            case GameStates.Menu:
                return MainMenu;
            case GameStates.LevelSelect:
                return LevelSelect;
            case GameStates.Pause:
                return PauseMenu;
            case GameStates.Gameover:
                return GameOverMenu;
            case GameStates.Countdown:   // ←
                return Countdown;
        };
    });

    const showHUD = computed(() => {
        switch (gameState.currentState) {
            case GameStates.Play:
            case GameStates.Pause:
            case GameStates.Gameover:
            case GameStates.Countdown:
                return true
            default:
                return false;
        };
    });

    let loop: ReturnType<typeof GameLoop>;
    let soundManager: SoundManager;

    // определяем: показать панель (и в каком варианте) или скрыть
    const currencyPanelVariant = computed<"hud" | "menu" | null>(() => {
        // скрываем на обучающем экране (первый вход)
        if (gameState.isFirstGame) return null;
        
        switch (gameState.currentState) {

            // показываем НЕкликабельную версию (с коэф-том умножения очков)
            case GameStates.Play:
            case GameStates.Countdown:
                return "hud";

            // показываем кликабельную версию (с плюсиком)
            case GameStates.Menu:
            case GameStates.LevelSelect:
                return "menu";

            // не показываем в: Preloader, Pause, Gameover и других любых новых state
            default:
                return null;
        };
    });

    const glassStore = useGlassStore();

    const showGlass = computed(() =>
        glassStore.isActive && (
            gameState.currentState === GameStates.Play ||
            gameState.currentState === GameStates.Pause ||
            gameState.currentState === GameStates.Gameover
        )
    );

    onMounted(async () => {
        const scene = threeInstance.getScene();
        const camera = threeInstance.getCamera();
        const composer = threeInstance.getComposer();

        playerStore.renderInstance = threeInstance;
        // game init
        game.init(scene);

        // camera system init
        CameraSystem.initialize(camera);

        // audio settings
        soundManager = SoundManager.getInstance();
        soundManager.initialize(camera);

        // main loop initialize
        let debugCollider;
        if (import.meta.env.DEV && scene && composer?.renderer) {
            const { DebugColliderVisualizer } = await import("./helpers/debug/DebugColliderVisualizer");
            (window as any).__THREE_DEBUG__ = { scene, renderer: composer.renderer };
            debugCollider = new DebugColliderVisualizer(scene);
        }
        loop = GameLoop(game, composer, debugCollider, threeInstance.setRGBShiftAmount);
        loop.start();

        gameState.setResetCallback(() => {
            game.reset();

            const carMesh = game.car.value.mesh;
            if (carMesh) {
                CameraSystem.reset(carMesh.position.clone());
            };
        });
    });

    onUnmounted(() => {
        loop?.stop();
        game.dispose();
    });
</script>


<style lang='scss'>
    @use "@/styles/menu.scss" as *;

    @font-face {
        font-family: 'vla_shu';
        src: url('./assets/fonts/VlaShu.ttf')
    }

    @font-face {
        font-family: 'jost-light';
        src: url('./assets/fonts/Jost-Light.ttf')
    }

    @font-face {
        font-family: 'jost-regular';
        src: url('./assets/fonts/Jost-Regular.ttf')
    }

    html,
    body,
    #app {
        margin: 0;
        width: 100dvw;
        height: 100dvh;
        min-width: 320px;
        overflow: hidden;
        background: #222222;
        font-size: 16px;
        // font-size: clamp(12px, 0.72vw, 15px);
        // font-size: 0.833vw;
        
        // /* 16px на телефонах */
        // @media (max-width: 768px) {
        //     font-size: 1rem; 
        // }
    }

    html {
        position: fixed;
        inset: 0;
    }

    body {
        position: fixed;
        inset: 0;
        display: block;
    }

    #app {
        position: fixed;
        inset: 0;
        max-width: none;
        padding: 0;
        text-align: initial;
    }

    img {
        pointer-events: none;
    }

    button,
    input,
    label,
    span {
        user-select: none;
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
    }

    .three_js__root,
    .ui_components_root {
        position: absolute;
        inset: 0;
        width: 100dvw;
        height: 100dvh;
        overflow: hidden;
    }

    .three_js__root {
        z-index: z("canvas");

        canvas {
            display: block;
            width: 100% !important;
            height: 100% !important;
        }
    }

    .ui_components_root {
        z-index: z("ui_component");
    }

    .menu_layout {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;

        gap: -10rem;

        width: 100%;
        max-width: 900px;
        padding: 2rem;
    }

    .background {
        /* position: absolute; */
        /* left: 0; */
        /* width: 100%; */
        /* height: 200%; */
        background: linear-gradient(to bottom,
                #000000 0%,
                /* Черный цвет вверху */
                #000000bb 100%,
                /* Черный цвет до середины */
                rgba(204, 183, 183, 0) 100%
                /* Прозрачность внизу */
            );
    }

    .blindness_overlay {
        position: fixed;
        inset: 0;
        z-index: 9998;
        pointer-events: none;
        background: #ffffff;
        transition: opacity 220ms ease-out;
    }

    .overlays_root {
        position: absolute;
        inset: 0;
        z-index: z("overlays");
        pointer-events: none;  // чтобы не блокировать клики вне оверлеев
    }

    .overlays_root > * {
        pointer-events: auto;  // но сами оверлеи кликаются
    }
</style>
