/* PLIK: AssetLoader.js */

import * as THREE from 'three';
import { LOADING_TEXTS, getAssetUrl } from './Config.js';
import { BOOTSTRAP_ASSET, getPhase1Assets, getPhase2Assets } from './AssetManifest.js';

const CLOUD_SPRITE_URLS = Array.from(
    { length: 10 },
    (_, i) => getAssetUrl(`icons/loading/Cloud${i + 1}.png`)
);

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
            loadingText: document.getElementById('loading-text-bsp'),
            cloudsContainer: document.getElementById('clouds-bsp-container') || document.querySelector('.clouds-bsp-container')
        };

        this.textInterval = null;
        this.clouds = [];
        this.cloudsAnimId = null;
        this.lastCloudFrameTime = 0;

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

    randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    pickRandomCloudUrl(excludeUrl = null) {
        if (CLOUD_SPRITE_URLS.length <= 1) return CLOUD_SPRITE_URLS[0];
        let url = CLOUD_SPRITE_URLS[Math.floor(Math.random() * CLOUD_SPRITE_URLS.length)];
        if (excludeUrl && url === excludeUrl) {
            url = CLOUD_SPRITE_URLS[(CLOUD_SPRITE_URLS.indexOf(url) + 1 + Math.floor(Math.random() * (CLOUD_SPRITE_URLS.length - 1))) % CLOUD_SPRITE_URLS.length];
        }
        return url;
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
    // ANIMACJA LOSOWYCH CHMUREK W FAZIE 3
    // =========================================================================

    randomizeCloud(cloud, isInitialSpawn = false, slotIndex = 0, totalCount = 15) {
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const sizeScale = Math.min(1.05, Math.max(0.6, vh / 520));

        // Zróżnicowane rozmiary chmurek (małe w oddali, średnie, większe bliżej)
        const roll = Math.random();
        let baseWidth;
        if (roll < 0.4) {
            baseWidth = this.randomBetween(55, 95);
        } else if (roll < 0.8) {
            baseWidth = this.randomBetween(100, 155);
        } else {
            baseWidth = this.randomBetween(160, 225);
        }

        cloud.width = Math.round(baseWidth * sizeScale);
        cloud.opacity = Number(this.randomBetween(0.62, 0.96).toFixed(2));
        cloud.speed = this.randomBetween(15, 42) * (0.75 + (baseWidth / 225) * 0.65);

        const prevSrc = cloud.el.dataset.sprite || null;
        const nextSrc = this.pickRandomCloudUrl(prevSrc);
        cloud.el.src = nextSrc;
        cloud.el.dataset.sprite = nextSrc;

        if (isInitialSpawn) {
            // Na starcie chmurki są od razu rozrzucone po całym ekranie (lewa, środek, prawa)
            const bandCount = 5;
            const band = slotIndex % bandCount;
            const bandHeight = 86 / bandCount;
            cloud.topPercent = 3 + band * bandHeight + this.randomBetween(0, bandHeight * 0.85);

            const sliceWidth = (vw + cloud.width * 0.8) / totalCount;
            cloud.x = -cloud.width * 0.4 + slotIndex * sliceWidth + this.randomBetween(-sliceWidth * 0.4, sliceWidth * 0.4);
        } else {
            // Po zniknięciu po prawej stronie wracają z lewej z nowymi losowymi parametrami
            cloud.topPercent = this.randomBetween(3, 88);
            cloud.x = -cloud.width - this.randomBetween(20, 220);
        }

        cloud.el.style.width = `${cloud.width}px`;
        cloud.el.style.top = `${cloud.topPercent.toFixed(2)}%`;
        cloud.el.style.opacity = `${cloud.opacity}`;
        cloud.el.style.transform = `translate3d(${cloud.x.toFixed(1)}px, 0, 0)`;
    }

    startCloudsAnimation() {
        this.stopCloudsAnimation();

        const container = this.ui.cloudsContainer || document.getElementById('clouds-bsp-container') || document.querySelector('.clouds-bsp-container');
        if (!container) return;

        container.innerHTML = '';
        this.clouds = [];

        const totalCount = (window.innerWidth || 1280) < 600 ? 12 : 16;

        // Wymieszana kolejność indeksów, aby rozkład poziomów był naturalnie losowy
        const shuffledSlots = Array.from({ length: totalCount }, (_, i) => i);
        for (let i = shuffledSlots.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledSlots[i], shuffledSlots[j]] = [shuffledSlots[j], shuffledSlots[i]];
        }

        for (let i = 0; i < totalCount; i++) {
            const img = document.createElement('img');
            img.className = 'cloud-bsp';
            img.alt = '';
            img.decoding = 'async';
            container.appendChild(img);

            const cloud = {
                el: img,
                x: 0,
                width: 100,
                topPercent: 10,
                speed: 25,
                opacity: 0.85
            };

            this.randomizeCloud(cloud, true, shuffledSlots[i], totalCount);
            this.clouds.push(cloud);
        }

        this.lastCloudFrameTime = performance.now();

        const tick = (now) => {
            const dt = Math.min(0.1, Math.max(0, (now - this.lastCloudFrameTime) / 1000));
            this.lastCloudFrameTime = now;

            const vw = window.innerWidth || 1280;

            for (let i = 0; i < this.clouds.length; i++) {
                const cloud = this.clouds[i];
                cloud.x += cloud.speed * dt;

                if (cloud.x > vw + 40) {
                    this.randomizeCloud(cloud, false);
                } else {
                    cloud.el.style.transform = `translate3d(${cloud.x.toFixed(1)}px, 0, 0)`;
                }
            }

            this.cloudsAnimId = requestAnimationFrame(tick);
        };

        this.cloudsAnimId = requestAnimationFrame(tick);
    }

    stopCloudsAnimation() {
        if (this.cloudsAnimId) {
            cancelAnimationFrame(this.cloudsAnimId);
            this.cloudsAnimId = null;
        }
        this.clouds = [];
    }

    // =========================================================================
    // FAZA 0: BLANK SCREEN & WERYFIKACJA STARTOWA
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
        this.stopLoadingTextAnimation();
        this.stopCloudsAnimation();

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
        this.startCloudsAnimation();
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
        this.stopCloudsAnimation();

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