/* PLIK: AssetLoader.js */

import * as THREE from 'three';
import { LOADING_TEXTS, getAssetUrl } from './Config.js';
import { BOOTSTRAP_ASSET, getPhase1Assets, getPhase2Assets } from './AssetManifest.js';

export class AssetLoader {
    constructor(blockManager, onLoadComplete = null) {
        this.blockManager = blockManager;
        this.onLoadComplete = onLoadComplete;

        // Zachowane dla kompatybilności ze SceneManager, BuildManager itd.
        this.loadingManager = new THREE.LoadingManager();
        this.textureLoader = new THREE.TextureLoader(this.loadingManager);
        this.textureLoader.setCrossOrigin('anonymous');

        this.ui = {
            error: document.getElementById('pregame-error'),
            pregameScreen: document.getElementById('pregame-screen'),
            pregameBar: document.getElementById('preloader-progress-bar'),
            studioScreen: document.getElementById('studio-screen'),
            studioBar: document.getElementById('progress-bar-fill-studio'),
            loadingScreen: document.getElementById('loading-screen'),
            loadingBar: document.getElementById('progress-bar-fill-bsp'),
            loadingText: document.getElementById('loading-text-bsp')
        };

        this.textInterval = null;
        this.isPhase3Complete = false;
        this.defaultRetries = 2; // 1 pierwsza próba + 2 ponowienia = max 3 podejścia
        this.retryDelayMs = 200;
        this.concurrency = 6; // Równoległe pobieranie plików do cache HTTP
    }

    // =========================================================================
    // NARZĘDZIA POMOCNICZE
    // =========================================================================

    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    /**
     * Pobiera zasób do pamięci podręcznej przeglądarki (cache HTTP) z ponawianiem prób.
     * Czyta cały bufor odpowiedzi (arrayBuffer), aby plik na pewno został w pełni pobrany.
     */
    async fetchWithRetry(url, maxRetries = this.defaultRetries, retryDelay = this.retryDelayMs) {
        let lastError = null;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const response = await fetch(url, { cache: 'default' });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status} dla ${url}`);
                }
                await response.arrayBuffer();
                return true;
            } catch (error) {
                lastError = error;
                if (attempt < maxRetries) {
                    await this.delay(retryDelay);
                }
            }
        }

        console.warn(`[AssetLoader] Nie udało się pobrać (${maxRetries + 1} prób): ${url}`, lastError);
        return false;
    }

    /**
     * Pobiera listę plików z ograniczoną współbieżnością i raportuje postęp po każdym pliku.
     */
    async downloadBatch(urls, onProgress = null, maxRetries = this.defaultRetries) {
        const total = urls.length;
        if (total === 0) {
            if (onProgress) onProgress(100, 0, 0, null);
            return { total: 0, succeeded: 0, failed: [] };
        }

        let completed = 0;
        let succeeded = 0;
        const failed = [];
        let cursor = 0;

        const worker = async () => {
            while (cursor < total) {
                const index = cursor++;
                const url = urls[index];

                const ok = await this.fetchWithRetry(url, maxRetries);
                completed++;

                if (ok) {
                    succeeded++;
                } else {
                    failed.push(url);
                }

                if (onProgress) {
                    const percent = (completed / total) * 100;
                    onProgress(percent, completed, total, url);
                }
            }
        };

        const workerCount = Math.min(this.concurrency, total);
        const workers = [];
        for (let i = 0; i < workerCount; i++) {
            workers.push(worker());
        }

        await Promise.all(workers);
        return { total, succeeded, failed };
    }

    /**
     * Płynnie ukrywa ekran przez opacity (zgodnie z transition w style.css) i ustawia display: none.
     */
    fadeOutElement(el, durationMs = 500) {
        return new Promise((resolve) => {
            if (!el) {
                resolve();
                return;
            }
            el.style.opacity = '0';
            setTimeout(() => {
                el.style.display = 'none';
                resolve();
            }, durationMs);
        });
    }

    /**
     * Pokazuje ekran z opacity: 1.
     */
    showElement(el, displayMode = 'flex') {
        if (!el) return;
        el.style.opacity = '1';
        el.style.display = displayMode;
    }

    // =========================================================================
    // FAZA 0: BLANK SCREEN & WERYFIKJA STARTOWA
    // =========================================================================

    async verifyBootstrap(url = BOOTSTRAP_ASSET) {
        const ok = await this.fetchWithRetry(url, 1, 200);
        if (!ok) {
            this.showFatalError();
            return false;
        }
        return true;
    }

    showFatalError(message = null) {
        if (this.ui.pregameScreen) this.ui.pregameScreen.style.display = 'none';
        if (this.ui.studioScreen) this.ui.studioScreen.style.display = 'none';
        if (this.ui.loadingScreen) this.ui.loadingScreen.style.display = 'none';

        if (this.ui.error) {
            if (message) this.ui.error.textContent = message;
            this.ui.error.style.display = 'block';
        }
    }

    // =========================================================================
    // FAZA 1: PRELOADER (Skrypty lokalne + Ikony z CDN)
    // =========================================================================

    async runPhase1(includeOptionalIcons = false) {
        this.showElement(this.ui.pregameScreen, 'block');
        if (this.ui.pregameBar) {
            this.ui.pregameBar.style.width = '0%';
        }

        const assets = getPhase1Assets(includeOptionalIcons);
        const result = await this.downloadBatch(assets, (percent) => {
            if (this.ui.pregameBar) {
                this.ui.pregameBar.style.width = `${percent.toFixed(1)}%`;
            }
        });

        // Krótka pauza, aby pasek zdążył pokazać 100%
        if (this.ui.pregameBar) {
            this.ui.pregameBar.style.width = '100%';
        }
        await this.delay(150);
        await this.fadeOutElement(this.ui.pregameScreen, 400);

        return result;
    }

    // =========================================================================
    // FAZA 2: LOADER / STUDIO SCREEN (Dźwięki, Tekstury, Panoramy, Modele z CDN)
    // =========================================================================

    async runPhase2() {
        this.showElement(this.ui.studioScreen, 'flex');
        if (this.ui.studioBar) {
            this.ui.studioBar.style.width = '0%';
        }

        const assets = getPhase2Assets();
        // Dołączamy ewentualne tekstury i modele z BlockManager przez getAssetUrl (bez duplikatów)
        if (this.blockManager && typeof this.blockManager.getAllBlockDefinitions === 'function') {
            const unique = new Set(assets);
            this.blockManager.getAllBlockDefinitions().forEach((block) => {
                if (block.texturePath && !block.isLegs) {
                    unique.add(getAssetUrl(block.texturePath));
                }
                if (block.modelPath) {
                    unique.add(getAssetUrl(block.modelPath));
                }
            });
            assets.length = 0;
            assets.push(...unique);
        }

        const result = await this.downloadBatch(
            assets,
            (percent) => {
                if (this.ui.studioBar) {
                    this.ui.studioBar.style.width = `${percent.toFixed(1)}%`;
                }
            },
            this.defaultRetries
        );

        if (this.ui.studioBar) {
            this.ui.studioBar.style.width = '100%';
        }
        await this.delay(150);
        await this.fadeOutElement(this.ui.studioScreen, 500);

        return result;
    }

    // =========================================================================
    // FAZA 3: GŁÓWNY LOADING SCREEN BSP (Przygotowanie sceny 3D)
    // =========================================================================

    startPhase3() {
        this.isPhase3Complete = false;
        this.showElement(this.ui.loadingScreen, 'flex');
        this.setPhase3Progress(0);
        this.startLoadingTextAnimation();
    }

    setPhase3Progress(percent, statusText = null) {
        const clamped = Math.max(0, Math.min(100, percent));
        if (this.ui.loadingBar) {
            this.ui.loadingBar.style.width = `${clamped}%`;
        }
        if (statusText && this.ui.loadingText) {
            this.ui.loadingText.textContent = statusText;
        }
    }

    startLoadingTextAnimation() {
        this.stopLoadingTextAnimation();
        if (!this.ui.loadingText || !Array.isArray(LOADING_TEXTS) || LOADING_TEXTS.length === 0) {
            return;
        }

        this.ui.loadingText.textContent = LOADING_TEXTS[Math.floor(Math.random() * LOADING_TEXTS.length)];
        this.textInterval = setInterval(() => {
            const randomIndex = Math.floor(Math.random() * LOADING_TEXTS.length);
            this.ui.loadingText.textContent = LOADING_TEXTS[randomIndex];
        }, 2000);
    }

    stopLoadingTextAnimation() {
        if (this.textInterval) {
            clearInterval(this.textInterval);
            this.textInterval = null;
        }
    }

    async finishPhase3(waitMs = 300) {
        if (this.isPhase3Complete) return;
        this.isPhase3Complete = true;

        this.stopLoadingTextAnimation();
        this.setPhase3Progress(100, 'Gotowe!');

        if (waitMs > 0) {
            await this.delay(waitMs);
        }

        await this.fadeOutElement(this.ui.loadingScreen, 500);

        if (typeof this.onLoadComplete === 'function') {
            this.onLoadComplete();
        }
    }

    // =========================================================================
    // GETTERY DLA RESZTY GRY
    // =========================================================================

    getTextureLoader() {
        return this.textureLoader;
    }

    getLoadingManager() {
        return this.loadingManager;
    }
}