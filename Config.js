/* PLIK: Config.js */

// Adres Twojego serwera na Render.com
export const API_BASE_URL = 'https://hypercubes-nexus-server.onrender.com';

// Zewnętrzny serwer z assetami (icons, models, sounds, textures)
export const ASSETS_BASE_URL = 'https://assets-hcp.netlify.app';

/**
 * Zamienia ścieżkę względną (icons/, models/, sounds/, textures/) na pełny URL CDN.
 * Skrypty oraz adresy http(s)://, data:, blob: pozostają bez zmian.
 */
export function getAssetUrl(path) {
    if (!path || typeof path !== 'string') return path;
    if (/^(https?:|data:|blob:)/i.test(path)) {
        return path;
    }
    const cleanPath = path.replace(/^\/+/, '');
    if (/^(icons|models|sounds|textures)\//i.test(cleanPath)) {
        return `${ASSETS_BASE_URL}/${cleanPath}`;
    }
    return path;
}

export const STORAGE_KEYS = {
    PLAYER_NAME: 'bsp_clone_player_name',
    JWT_TOKEN: 'bsp_clone_jwt_token',
    USER_ID: 'bsp_clone_user_id',
    FPS_ENABLED: 'bsp_clone_fps_enabled',
    MUSIC_VOLUME: 'bsp_clone_music_volume' // Klucz zapisu głośności (0-100)
};

export const LOADING_TEXTS = [
    "Dziurkowanie Kawałków Sera...",
    "Wprowadzanie Przycisku Skoku...",
    "Pompowanie Panoram Nieba...",
    "Jazda w Kierunku Zachodu Słońca...",
    "Wypełnianie Pustych Klocków...",
    "Robienie Cubo-Domowej Pracy...",
    "Wczytywanie - Proszę czekać..."
];