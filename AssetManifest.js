/* PLIK: AssetManifest.js */

export const BOOTSTRAP_ASSET = 'icons/pregame-background.png';

export const ASSET_MANIFEST = {
    // =========================================================================
    // FAZA 1: PRELOADER (Skrypty + Ikony)
    // =========================================================================
    scripts: [
        'AssetLoader.js',
        'AssetManifest.js',
        'AudioManager.js',
        'AuthManager.js',
        'BlockManager.js',
        'BuildCameraController.js',
        'BuildManager.js',
        'character.js',
        'CoinManager.js',
        'Config.js',
        'controls.js',
        'DiggingManager.js',
        'DiscoverManager.js',
        'FriendsManager.js',
        'GameStateManager.js',
        'HighScoresManager.js',
        'HyperCubePartBuilderManager.js',
        'HyperCubePartStorage.js',
        'IntroManager.js',
        'LegsManager.js',
        'MailManager.js',
        'main.js',
        'ModalPreview.js',
        'multiplayer.js',
        'NavigationManager.js',
        'NewsManager.js',
        'ParkourManager.js',
        'PrefabBuilderManager.js',
        'PrefabStorage.js',
        'ProfileManager.js',
        'scene.js',
        'ShopManager.js',
        'SkinBuilderManager.js',
        'SkinDetailsManager.js',
        'SkinStorage.js',
        'StarterSkins.js',
        'ui.js',
        'VipManager.js',
        'WallManager.js',
        'WorldStorage.js'
    ],

    // Główne ikony i zasoby UI (wymagane przez HUD, ekran ładowania, intro, nawigację)
    icons: [
        // Tła i systemowe
        'icons/game-background.png',
        'icons/favicon.png',
        'icons/cursor.png',
        'icons/icon-bar.png',
        'icons/icon-192.png',
        'icons/icon-512.png',

        // Ekran ładowania BSP (Faza 3)
        'icons/loading/Cloud1.png',
        'icons/loading/Cloud2.png',
        'icons/loading/Cloud3.png',
        'icons/loading/Cloud4.png',
        'icons/loading/Cloud5.png',
        'icons/loading/Cloud6.png',
        'icons/loading/Cloud7.png',
        'icons/loading/Cloud8.png',
        'icons/loading/Cloud9.png',
        'icons/loading/Cloud10.png',
        'icons/loading/bar-empty.png',
        'icons/loading/bar-filled.png',

        // Górny pasek, HUD, czat, mobilne sterowanie
        'icons/icon-vip1.png',
        'icons/icon-vip2.png',
        'icons/logo-poczta.png',
        'icons/icon-friends.png',
        'icons/saysomething.png',
        'icons/send.png',
        'icons/cancel.png',
        'icons/icon-play.png',
        'icons/icon-build.png',
        'icons/icon-shop.png',
        'icons/icon-discover.png',
        'icons/icon-more.png',
        'icons/icon-level.png',
        'icons/icon-coin.png',
        'icons/icon-diamond.png',
        'icons/wheelbutton.png',
        'icons/icon-jump.png',
        'icons/icon-jump2.png',
        'icons/icon-joystick.png',
        'icons/icon-back.png',

        // Nawigacja, kreator, odkryj
        'icons/NavigationButton.png',
        'icons/NavigationButtonGreen.png',
        'icons/icon-newhypercube.png',
        'icons/icon-newhypercubepart.png',
        'icons/icon-newworld.png',
        'icons/icon-newprefab.png',
        'icons/icon-smallworld.png',
        'icons/icon-mediumworld.png',
        'icons/icon-bigworld.png',
        'icons/icon-home.png',
        'icons/icon-restart.png',
        'icons/icon-chat.png',
        'icons/icon-like.png',
        'icons/alert.png',

        // Odznaki VIP
        'icons/normal-vip-badge.png',
        'icons/super-vip-badge.png',
        'icons/elite-vip-badge.png',
        'icons/star-vip-badge.png',

        // Intro, profil, przyjaciele, ściana, aktualności
        'icons/ServerPL.png',
        'icons/DexMcFly.png',
        'icons/sciana.png',
        'icons/usmiech.png',
        'icons/kopanie.png',
        'icons/icon-parkour.png',
        'icons/szukaj.png',
        'icons/wtymswiecie.png',
        'icons/grazinnymi.png'
    ],

    // Ikony, które w kodzie mają fallback `onerror` lub mogą być opcjonalne/w trakcie dodawania.
    // Usuń stąd te, których nie ma w folderze /icons, albo przenieś do tablicy `icons` powyżej.
    optionalIcons: [
        // Fallbacki / profil / parkour / szczegóły skina
        'icons/avatar_placeholder.png',
        'icons/vip_badge.png',
        'icons/icon-add-friend.png',
        'icons/icon-check.png',
        'icons/icon-next.png',
        'icons/icon-share.png',

        // Nawigacja "Więcej" (NavigationManager.js)
        'icons/misje.png',
        'icons/nagrody.png',
        'icons/highscores.png',
        'icons/tworzenie.png',
        'icons/bezpieczenstwo.png',
        'icons/opcje.png',
        'icons/wyloguj.png',

        // Sklep (ShopManager.js)
        'icons/Blocks.png',
        'icons/Weapons.png',
        'icons/Legs.png',
        'icons/vip.png',
        'icons/Pets.png',
        'icons/WorldSpecials.png',
        'icons/Skydomes.png',
        'icons/Backgrounds.png',
        'icons/Music.png',

        // Kopanie (DiggingManager.js)
        'icons/health.png',
        'icons/crystal.png',
        'icons/dynamite.png',

        // Narzędzia kreatora (BuildManager.js)
        'icons/tool-hand.png',
        'icons/tool-eraser.png',
        'icons/tool-bucket.png',
        'icons/tool-swap.png',
        'icons/tool-grid.png',
        'icons/tool-trash.png',
        'icons/tool-mound.png',
        'icons/tool-pencil.png',
        'icons/tool-pipette.png',
        'icons/tool-line.png',
        'icons/tool-rotate.png',
        'icons/tool-box.png',
        'icons/tool-tnt.png',
        'icons/tool-fog.png',
        'icons/tool-wire.png'
    ],

    // =========================================================================
    // FAZA 2: LOADER / STUDIO SCREEN (Dźwięki, Tekstury bloków, Panoramy, Modele 3D)
    // =========================================================================
    sounds: [
        'sounds/loginscreen.mp3',
        'sounds/nexus.mp3'
    ],

    textures: [
        'textures/ziemia.png',
        'textures/trawa.png',
        'textures/drewno.png',
        'textures/piasek.png',
        'textures/beton.png',
        'textures/gladki.png',
        'textures/karton.png',
        'textures/dzins.png',
        'textures/kamien.png',
        'textures/drewnianapodloga.png',
        'textures/bruk.png',
        'textures/cegla.png',
        'textures/otoczak.png',
        'textures/metalowasiatka.png',
        'textures/metalowaplyta.png',
        'textures/granit.png',
        'textures/cukierek.png',
        'textures/ptok.png'
    ],

    skies: [
        'textures/sky/clouds.png'
    ],

    models: [
        'models/legs/Legs_bee_wings.glb'
    ]
};

/**
 * Zwraca listę plików do pobrania w Fazie 1 (Preloader).
 * @param {boolean} includeOptional - czy dołączyć ikony opcjonalne (z fallbackami onerror)
 */
export function getPhase1Assets(includeOptional = false) {
    return [
        ...ASSET_MANIFEST.scripts,
        ...ASSET_MANIFEST.icons,
        ...(includeOptional ? ASSET_MANIFEST.optionalIcons : [])
    ];
}

/**
 * Zwraca listę plików do pobrania w Fazie 2 (Studio Screen / Loader).
 */
export function getPhase2Assets() {
    return [
        ...ASSET_MANIFEST.sounds,
        ...ASSET_MANIFEST.textures,
        ...ASSET_MANIFEST.skies,
        ...ASSET_MANIFEST.models
    ];
}