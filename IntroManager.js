/* PLIK: IntroManager.js */

import * as THREE from 'three';
import { STARTER_SKINS } from './StarterSkins.js';
import { createBaseCharacter } from './character.js';
import { LegsManager } from './LegsManager.js';
import { BlockManager } from './BlockManager.js';
import { API_BASE_URL, getAssetUrl } from './Config.js';

const AUTH_HTML = `
<style>
    #auth-screen {
        position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
        background: transparent;
        z-index: 99998;
        display: none;
        flex-direction: column; justify-content: space-between;
        font-family: 'Titan One', cursive;
        pointer-events: none;
    }

    .bsp-interactive { pointer-events: auto !important; }

    #bsp-welcome-screen {
        position: absolute; top: 0; left: 0; width: 100%; height: 100%;
        display: flex; flex-direction: column; justify-content: space-between;
        padding: 10px;
        pointer-events: none;
    }

    .bsp-top-header {
        text-align: center; margin-top: 10px;
        text-shadow: 2px 2px 0 #000; color: white; font-size: 24px;
        pointer-events: auto;
    }

    .bsp-right-buttons {
        position: absolute; right: 20px; top: 50%; transform: translateY(-60%);
        display: flex; flex-direction: column; gap: 15px;
        align-items: flex-end;
        z-index: 100;
        pointer-events: none; 
    }

    .bsp-big-btn {
        width: 180px;
        height: 90px;
        border: 3px solid white; 
        border-radius: 15px;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        cursor: pointer; transition: transform 0.1s;
        box-shadow: 0 6px 10px rgba(0,0,0,0.5);
        color: white; text-shadow: 2px 2px 0 #000;
        font-size: 18px;
        text-align: center; line-height: 1.1;
        pointer-events: auto;
    }
    .bsp-big-btn:active { transform: scale(0.95); }

    .btn-new-user { background: linear-gradient(to bottom, #8ede13 0%, #5ba806 100%); }
    .btn-login-big { background: linear-gradient(to bottom, #4facfe 0%, #0072ff 100%); }

    .bsp-bottom-bar {
        display: flex; justify-content: space-between; align-items: flex-end;
        width: 100%; padding-bottom: 10px;
        pointer-events: none;
    }

    .bsp-left-icon {
        width: 80px;
        height: 80px;
        cursor: pointer;
        transition: transform 0.2s;
    }
    .bsp-left-icon:active {
        transform: scale(0.95);
    }
    .bsp-left-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
    }

    .bsp-tip-box {
        background-color: #3498db;
        border: 2px solid white; border-radius: 10px;
        padding: 5px 10px; color: white; font-size: 11px;
        max-width: 250px; position: relative;
        box-shadow: 0 3px 5px rgba(0,0,0,0.3);
        pointer-events: auto;
        margin-right: 10px;
    }
    .bsp-tip-box::after {
        content: ''; position: absolute; bottom: -10px; right: 20px;
        border-width: 10px 10px 0; border-style: solid;
        border-color: white transparent transparent transparent;
    }

    .btn-privacy {
        background: linear-gradient(to bottom, #f39c12, #d35400);
        border: 2px solid white; border-radius: 8px;
        padding: 8px 15px; color: white; font-size: 12px;
        cursor: pointer; box-shadow: 0 3px 0 #a04000;
        pointer-events: auto;
    }

    #bsp-login-modal {
        position: absolute; right: 50px; top: 50%; transform: translateY(-50%);
        width: 320px;
        background: #3498db;
        border: 4px solid white; border-radius: 20px;
        padding: 20px; display: none;
        flex-direction: column; gap: 10px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.6);
        pointer-events: auto;
        z-index: 101;
    }
    
    .bsp-modal-title { font-size: 24px; color: white; text-align: center; text-shadow: 2px 2px 0 #000; margin-bottom: 5px; }
    
    .bsp-input {
        width: 100%; height: 45px;
        border-radius: 10px; border: none;
        padding: 0 15px; font-family: 'Titan One', cursive; font-size: 16px;
        box-shadow: inset 0 3px 5px rgba(0,0,0,0.2);
    }
    
    .bsp-checkbox-row { display: flex; align-items: center; gap: 10px; color: white; text-shadow: 1px 1px 0 #000; font-size: 14px; }
    .bsp-checkbox { width: 20px; height: 20px; cursor: pointer; }

    .bsp-btn-row { display: flex; gap: 10px; margin-top: 10px; }
    .bsp-btn-small {
        flex: 1; height: 45px;
        border: 3px solid white; border-radius: 10px;
        font-size: 18px; color: white; cursor: pointer;
        display: flex; justify-content: center; align-items: center;
        box-shadow: 0 4px 0 rgba(0,0,0,0.3);
    }
    .btn-red { background: #e74c3c; box-shadow: 0 4px 0 #c0392b; }
    .btn-green { background: #2ecc71; box-shadow: 0 4px 0 #27ae60; }
    .btn-red:active, .btn-green:active { transform: translateY(3px); box-shadow: none; }

    .server-pl-icon {
        width: 35px;
        height: 22px;
        background-image: url('https://assets-hcp.netlify.app/icons/ServerPL.png');
        background-size: cover;
        background-position: center;
        border-radius: 3px;
        border: 1px solid rgba(255,255,255,0.5);
    }

    #bsp-register-screen {
        position: absolute; top: 0; left: 0; width: 100%; height: 100%;
        display: none;
        pointer-events: none;
    }

    .bsp-register-panel {
        position: absolute; right: 20px; top: 50%; transform: translateY(-50%);
        width: 300px;
        background: #8ede13;
        border: 4px solid white;
        border-radius: 20px;
        padding: 15px; display: flex; flex-direction: column; gap: 8px;
        pointer-events: auto;
        z-index: 101;
    }

    .bsp-register-header { text-align: center; margin-bottom: 5px; }
    .bsp-register-header img { width: 120px; }

    .bsp-skin-selector {
        position: absolute; left: 40px; top: 50%; transform: translateY(-50%);
        display: flex; flex-direction: column; gap: 15px;
        pointer-events: auto;
    }

    .selector-row { display: flex; align-items: center; gap: 10px; }
    .selector-icon {
        width: 60px; height: 60px;
        background: #34495e; border: 3px solid white; border-radius: 10px;
        display: flex; justify-content: center; align-items: center;
    }
    .selector-icon img { width: 80%; }
    
    .selector-arrow {
        width: 45px; height: 45px;
        background: linear-gradient(to bottom, #fff, #eee);
        border: 3px solid #3498db; border-radius: 10px;
        display: flex; justify-content: center; align-items: center;
        font-size: 28px; color: #3498db; cursor: pointer;
        box-shadow: 0 4px 0 #2980b9;
    }
    .selector-arrow:active { transform: translateY(3px); box-shadow: none; }
    
    @media (max-width: 600px) {
        .bsp-big-btn { width: 150px; height: 80px; font-size: 16px; box-shadow: 0 5px 10px rgba(0,0,0,0.5); }
        .bsp-right-buttons { right: 10px; transform: translateY(-55%); }
        #bsp-login-modal, .bsp-register-panel { width: 90%; right: 5%; }
        .bsp-skin-selector { left: 10px; transform: scale(0.8) translateY(-50%); }
        .bsp-left-icon { width: 50px; height: 50px; }
        .bsp-tip-box { max-width: 180px; font-size: 9px; }
    }
</style>

<div id="auth-screen">
    <div id="bsp-welcome-screen">
        <div class="bsp-top-header bsp-interactive">Witaj na <span style="color:#f1c40f; text-shadow: 2px 2px 0 #000;">HyperCubesPlanet</span></div>
        <div class="bsp-right-buttons">
            <div id="btn-show-register" class="bsp-big-btn btn-new-user">Nowy<br>Użytkownik</div>
            <div id="btn-show-login" class="bsp-big-btn btn-login-big">Zaloguj</div>
        </div>
        <div class="bsp-bottom-bar">
            <div class="bsp-left-icon">
                <img src="https://assets-hcp.netlify.app/icons/DexMcFly.png" alt="DexMcFly" onerror="this.style.display='none'">
            </div>
            <div class="bsp-tip-box text-outline">WSKAZÓWKA: Możesz się zalogować jako użytkownik: BlockStarPlanet, MovieStarPlanet.</div>
            <div class="btn-privacy text-outline">Polityka Prywatności</div>
        </div>
    </div>
    <div id="bsp-login-modal">
        <div class="bsp-modal-title">Zaloguj tutaj</div>
        <form id="login-form" style="display:flex; flex-direction:column; gap:10px;">
            <input id="login-username" class="bsp-input" type="text" placeholder="Nazwa użytkownika" required>
            <input id="login-password" class="bsp-input" type="password" placeholder="Wprowadź hasło" required>
            <div class="bsp-checkbox-row">
                <input type="checkbox" class="bsp-checkbox" id="login-remember">
                <label for="login-remember">Zapisz moje hasło</label>
            </div>
            <div style="display:flex; justify-content:center; align-items:center; gap:8px; margin: 5px 0;">
                <div class="server-pl-icon"></div>
                <span style="font-size:12px; color:white; text-shadow:1px 1px 0 #000;">Polska</span>
            </div>
            <div class="bsp-btn-row">
                <div id="btn-login-cancel" class="bsp-btn-small btn-red">Anuluj</div>
                <button type="submit" class="bsp-btn-small btn-green">Ok</button>
            </div>
            <div style="text-align:center; font-size:12px; color:white; margin-top:5px; cursor:pointer; text-decoration:underline;">Nie pamiętasz hasła?</div>
        </form>
        <div id="auth-message" style="color:yellow; text-align:center; text-shadow:1px 1px 0 #000; font-size:12px; margin-top:5px;"></div>
    </div>
    <div id="bsp-register-screen">
        <div class="bsp-skin-selector">
            <div class="selector-row">
                <div id="skin-prev" class="selector-arrow bsp-interactive">⬅</div>
                <div class="selector-icon"><img src="https://assets-hcp.netlify.app/icons/icon-newhypercube.png" onerror="this.src='https://assets-hcp.netlify.app/icons/icon-build.png'"></div>
                <div id="skin-next" class="selector-arrow bsp-interactive">➡</div>
            </div>
            <div class="selector-row" style="opacity:0.5; filter:grayscale(1);">
                <div class="selector-arrow">⬅</div>
                <div class="selector-icon"><img src="https://assets-hcp.netlify.app/icons/icon-jump.png"></div>
                <div class="selector-arrow">➡</div>
            </div>
        </div>
        <div class="bsp-register-panel">
            <div class="bsp-register-header"><div class="text-outline" style="font-size:22px; color:white;">Nowy</div><img src="https://assets-hcp.netlify.app/icons/favicon.png" style="height:35px; object-fit:contain;"></div>
            <form id="register-form" style="display:flex; flex-direction:column; gap:8px;">
                <input id="register-username" class="bsp-input" type="text" placeholder="Wprowadź nick" required minlength="3" maxlength="15">
                <input id="register-password" class="bsp-input" type="password" placeholder="Wprowadź hasło" required minlength="6">
                <input id="register-password-confirm" class="bsp-input" type="password" placeholder="Powtórz hasło" required>
                <div class="bsp-checkbox-row"><input type="checkbox" class="bsp-checkbox" id="reg-hide-pass"><label for="reg-hide-pass">Ukryć hasło?</label></div>
                <div style="display:flex; justify-content:center; align-items:center; gap:8px;">
                    <div class="server-pl-icon"></div>
                    <span style="font-size:12px; color:white; text-shadow:1px 1px 0 #000;">Polska</span>
                </div>
                <div class="bsp-btn-row"><div id="btn-register-cancel" class="bsp-btn-small btn-red">Anuluj</div><button type="submit" class="bsp-btn-small btn-green">Ok</button></div>
            </form>
            <div style="background:#3498db; color:white; font-size:10px; text-align:center; padding:4px; border-radius:5px; margin-top:2px; border:2px solid white;">Warunki Korzystania</div>
             <div class="btn-privacy text-outline" style="font-size:10px; padding:4px; text-align:center;">Polityka Prywatności</div>
        </div>
    </div>
</div>
`;

export class IntroManager {
    constructor(gameCore, uiManager, onLoginSuccess, audioManager) {
        this.core = gameCore;
        this.ui = uiManager;
        this.onLoginSuccess = onLoginSuccess;
        this.audioManager = audioManager;

        this.scene = gameCore.scene;
        this.camera = gameCore.camera;
        this.renderer = gameCore.renderer;

        this.currentSkinIndex = 0;
        this.previewCharacter = null;
        this.introAnimId = null;
        this.isIntroActive = false;
        this.isPrepared = false;
        this.preparePromise = null;

        this.screens = {};

        this.mapGroup = new THREE.Group();

        this.textureLoader = new THREE.TextureLoader();
        this.textureLoader.setCrossOrigin('anonymous');
        this.blockHelper = new BlockManager();
        this.materials = {};
        this.materialPromises = {};
        this.sharedGeometry = new THREE.BoxGeometry(1, 1, 1);

        this.defaultCamPos = new THREE.Vector3(0, 5.0, 10.0);
        this.defaultLookAt = new THREE.Vector3(0, 2.0, 0);
        this.zoomedCamPos = new THREE.Vector3(0, 2.0, 3.5);
        this.zoomedLookAt = new THREE.Vector3(0, 1.5, 0);
        this.targetCamPos = this.defaultCamPos.clone();
        this.currentLookAt = this.defaultLookAt.clone();
        this.targetLookAt = this.defaultLookAt.clone();

        this.skyMesh = null;
        this.serverStarterSkins = null;

        this.injectAuthHTML();
    }

    injectAuthHTML() {
        const authLayer = document.getElementById('auth-layer');
        if (authLayer && authLayer.innerHTML.trim() === '') {
            authLayer.innerHTML = AUTH_HTML;
        } else if (!authLayer) {
            const newAuthLayer = document.createElement('div');
            newAuthLayer.id = 'auth-layer';
            newAuthLayer.style.display = 'block';
            newAuthLayer.style.position = 'relative';
            newAuthLayer.style.zIndex = '99998';
            document.body.appendChild(newAuthLayer);
            newAuthLayer.innerHTML = AUTH_HTML;
        }
    }

    refreshElements() {
        this.screens = {
            main: document.getElementById('auth-screen'),
            welcome: document.getElementById('bsp-welcome-screen'),
            login: document.getElementById('bsp-login-modal'),
            register: document.getElementById('bsp-register-screen')
        };
    }

    async fetchJsonWithTimeout(url, timeoutMs = 15000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    /**
     * FAZA 3: Pełne asynchroniczne przygotowanie sceny 3D pod ekranem ładowania BSP:
     * 1. Pobiera /api/login-map i /api/starter-skins równolegle.
     * 2. Ładuje tekstury z CDN (z cache HTTP) i buduje InstancedMesh dla podłogi i otoczenia.
     * 3. Wczytuje panoramę nieba, model nóg (Legs_bee_wings.glb) oraz klocki startera.
     * 4. Kompiluje shadery i renderuje pierwszą klatkę, aby uniknąć przycięcia.
     */
    async prepare({ onProgress = null, onReady = null } = {}) {
        if (this.isPrepared) {
            if (onProgress) onProgress(100);
            if (onReady) onReady();
            return;
        }
        if (this.preparePromise) {
            return this.preparePromise;
        }

        const report = (percent, text = null) => {
            if (typeof onProgress === 'function') {
                onProgress(percent, text);
            }
        };

        this.preparePromise = (async () => {
            // 1. Światło i baza sceny
            report(10);
            this.resetCameraDefaults();
            this.setupLightingAndContainers();

            // 2. Równoległe pobranie mapy logowania i skórek startowych z API
            report(25);
            const [loginMapBlocks, starterSkinsData] = await Promise.all([
                this.fetchJsonWithTimeout(`${API_BASE_URL}/api/login-map`),
                this.fetchJsonWithTimeout(`${API_BASE_URL}/api/starter-skins`)
            ]);

            if (Array.isArray(starterSkinsData) && starterSkinsData.length > 0) {
                this.serverStarterSkins = starterSkinsData.map((s) => ({
                    name: s.name,
                    blocks: s.blocks_data
                }));
            }

            // 3. Panorama nieba (wczytana z cache HTTP)
            report(45);
            await this.setupSkyAsync();

            // 4. Budowanie InstancedMesh mapy logowania oraz czekanie na tekstury
            report(65);
            await this.buildLoginMapAsync(loginMapBlocks);

            // 5. Wczytanie modelu nóg i nałożenie pierwszego starter skina
            report(80);
            await this.setupCharacterAsync();
            await this.updateSkinPreviewAsync();

            // Ustawienie kamery na docelowe kadrowanie (bez skoku w pierwszej klatce)
            this.camera.position.copy(this.defaultCamPos);
            this.currentLookAt.copy(this.defaultLookAt);
            this.targetCamPos.copy(this.defaultCamPos);
            this.targetLookAt.copy(this.defaultLookAt);
            this.camera.lookAt(this.currentLookAt);

            // 6. Kompilacja shaderów i wyrenderowanie pierwszej klatki
            report(95);
            if (typeof this.renderer.compile === 'function') {
                this.renderer.compile(this.scene, this.camera);
            }
            this.core.render(this.scene);

            this.isPrepared = true;
            report(100);
            if (typeof onReady === 'function') {
                onReady();
            }
        })();

        try {
            await this.preparePromise;
        } finally {
            this.preparePromise = null;
        }
    }

    /**
     * Odsłania UI logowania/rejestracji i uruchamia pętlę animacji obracającej się postaci.
     * Wywoływane tuż przed zgaszeniem ekranu ładowania BSP (brak migania czarnego tła).
     */
    reveal() {
        this.isIntroActive = true;

        const authScreen = document.getElementById('auth-screen');
        if (authScreen) authScreen.style.display = 'flex';

        this.refreshElements();
        this.setupEvents();
        this.showScreen('welcome');

        if (this.audioManager) {
            this.audioManager.playLoginMusic();
        }

        if (!this.introAnimId) {
            this.animate();
        }
    }

    /**
     * Zachowana metoda start() – działa zarówno jako samodzielny fallback,
     * jak i po wywołaniu prepare().
     */
    async start(options = {}) {
        const { onProgress = null, onReady = null, autoReveal = true } = options;
        if (!this.isPrepared) {
            await this.prepare({ onProgress, onReady });
        } else if (typeof onReady === 'function') {
            onReady();
        }
        if (autoReveal) {
            this.reveal();
        }
    }

    resetCameraDefaults() {
        this.defaultCamPos.set(0, 5.0, 10.0);
        this.defaultLookAt.set(0, 2.0, 0);
        this.zoomedCamPos.set(0, 2.0, 3.5);
        this.zoomedLookAt.set(0, 1.5, 0);
        this.targetCamPos.copy(this.defaultCamPos);
        this.currentLookAt.copy(this.defaultLookAt);
        this.targetLookAt.copy(this.defaultLookAt);
    }

    setupLightingAndContainers() {
        if (this.mapGroup.parent) this.scene.remove(this.mapGroup);
        if (this.previewCharacter) {
            this.scene.remove(this.previewCharacter);
            this.previewCharacter = null;
        }
        if (this.skyMesh) {
            this.scene.remove(this.skyMesh);
        }

        this.scene.add(this.mapGroup);

        let amb = this.scene.children.find((c) => c instanceof THREE.AmbientLight);
        if (!amb) {
            amb = new THREE.AmbientLight(0xffffff, 0.7);
            this.scene.add(amb);
        }

        let dir = this.scene.children.find((c) => c instanceof THREE.DirectionalLight);
        if (!dir) {
            dir = new THREE.DirectionalLight(0xffffff, 0.8);
            dir.position.set(10, 20, 10);
            this.scene.add(dir);
        }
    }

    loadTextureRawAsync(url) {
        const resolvedUrl = getAssetUrl(url);
        return new Promise((resolve) => {
            this.textureLoader.load(
                resolvedUrl,
                (texture) => resolve(texture),
                undefined,
                () => resolve(null)
            );
        });
    }

    getMaterial(texturePath) {
        const texUrl = getAssetUrl(texturePath);
        if (!this.materials[texUrl]) {
            const tex = this.textureLoader.load(texUrl);
            tex.magFilter = THREE.NearestFilter;
            tex.minFilter = THREE.NearestFilter;
            this.materials[texUrl] = new THREE.MeshBasicMaterial({ map: tex });
        }
        return this.materials[texUrl];
    }

    getMaterialAsync(texturePath) {
        const texUrl = getAssetUrl(texturePath);
        if (this.materials[texUrl]) {
            return Promise.resolve(this.materials[texUrl]);
        }
        if (this.materialPromises[texUrl]) {
            return this.materialPromises[texUrl];
        }

        this.materialPromises[texUrl] = new Promise((resolve) => {
            this.textureLoader.load(
                texUrl,
                (tex) => {
                    tex.magFilter = THREE.NearestFilter;
                    tex.minFilter = THREE.NearestFilter;
                    const mat = new THREE.MeshBasicMaterial({ map: tex });
                    this.materials[texUrl] = mat;
                    delete this.materialPromises[texUrl];
                    resolve(mat);
                },
                undefined,
                () => {
                    const fallbackMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
                    this.materials[texUrl] = fallbackMat;
                    delete this.materialPromises[texUrl];
                    resolve(fallbackMat);
                }
            );
        });

        return this.materialPromises[texUrl];
    }

    async setupSkyAsync() {
        if (this.skyMesh) {
            this.scene.remove(this.skyMesh);
            if (this.skyMesh.geometry) this.skyMesh.geometry.dispose();
            if (this.skyMesh.material) {
                if (Array.isArray(this.skyMesh.material)) {
                    this.skyMesh.material.forEach((m) => {
                        if (m.map) m.map.dispose();
                        m.dispose();
                    });
                } else {
                    if (this.skyMesh.material.map) this.skyMesh.material.map.dispose();
                    this.skyMesh.material.dispose();
                }
            }
            this.skyMesh = null;
        }

        const geometry = new THREE.SphereGeometry(500, 60, 40);
        const texture = await this.loadTextureRawAsync('textures/sky/clouds.png');
        const material = new THREE.MeshBasicMaterial({
            map: texture || undefined,
            color: texture ? 0xffffff : 0x87CEEB,
            side: THREE.BackSide
        });
        this.skyMesh = new THREE.Mesh(geometry, material);
        this.scene.add(this.skyMesh);
    }

    clearMapGroup() {
        while (this.mapGroup.children.length > 0) {
            const child = this.mapGroup.children[0];
            if (child.isInstancedMesh && typeof child.dispose === 'function') {
                child.dispose();
            }
            if (child.geometry && child.geometry !== this.sharedGeometry) {
                child.geometry.dispose();
            }
            this.mapGroup.remove(child);
        }
    }

    async buildLoginMapAsync(blocksData) {
        this.clearMapGroup();

        if (!Array.isArray(blocksData) || blocksData.length === 0) {
            await this.createDefaultFloorAsync();
            return;
        }

        const blocksByTexture = {};
        let highestYAtCenter = -100;

        blocksData.forEach((block) => {
            if (block.id !== undefined && !block.texturePath) {
                block.texturePath = this.blockHelper.getTextureById(block.id);
            }
            if (!block.texturePath) return;

            const texUrl = getAssetUrl(block.texturePath);
            if (!blocksByTexture[texUrl]) {
                blocksByTexture[texUrl] = [];
            }
            blocksByTexture[texUrl].push(block);

            if (Math.abs(block.x) < 0.6 && Math.abs(block.z) < 0.6) {
                if (block.y > highestYAtCenter) {
                    highestYAtCenter = block.y;
                }
            }
        });

        const textureEntries = Object.entries(blocksByTexture);
        if (textureEntries.length === 0) {
            await this.createDefaultFloorAsync();
            return;
        }

        // Preload wszystkich tekstur mapy równolegle przed budową InstancedMesh
        await Promise.all(textureEntries.map(([textureUrl]) => this.getMaterialAsync(textureUrl)));

        const dummy = new THREE.Object3D();

        for (const [textureUrl, blocks] of textureEntries) {
            const material = this.getMaterial(textureUrl);
            const instancedMesh = new THREE.InstancedMesh(this.sharedGeometry, material, blocks.length);
            instancedMesh.castShadow = false;
            instancedMesh.receiveShadow = false;

            blocks.forEach((block, index) => {
                dummy.position.set(block.x, block.y, block.z);
                dummy.updateMatrix();
                instancedMesh.setMatrixAt(index, dummy.matrix);
            });

            instancedMesh.instanceMatrix.needsUpdate = true;
            this.mapGroup.add(instancedMesh);
        }

        this.spawnY = highestYAtCenter > -100 ? highestYAtCenter + 0.875 : 0.875;
        if (highestYAtCenter > -100) {
            this.defaultLookAt.y = this.spawnY + 0.6;
            this.zoomedLookAt.y = this.spawnY + 0.5;
            this.defaultCamPos.y = this.spawnY + 2.0;
            this.zoomedCamPos.y = this.spawnY + 0.8;
            this.targetCamPos.copy(this.defaultCamPos);
            this.targetLookAt.copy(this.defaultLookAt);
        }
    }

    async createDefaultFloorAsync() {
        const mat = await this.getMaterialAsync('textures/trawa.png');
        const size = 10;
        const instancedMesh = new THREE.InstancedMesh(this.sharedGeometry, mat, size * size);
        const dummy = new THREE.Object3D();

        let i = 0;
        for (let x = -size / 2; x < size / 2; x++) {
            for (let z = -size / 2; z < size / 2; z++) {
                dummy.position.set(x, 0, z);
                dummy.updateMatrix();
                instancedMesh.setMatrixAt(i++, dummy.matrix);
            }
        }
        instancedMesh.instanceMatrix.needsUpdate = true;
        this.mapGroup.add(instancedMesh);
        this.spawnY = 0.875;
    }

    async setupCharacterAsync() {
        if (this.previewCharacter) {
            this.scene.remove(this.previewCharacter);
        }

        this.previewCharacter = new THREE.Group();
        this.previewCharacter.position.y = this.spawnY !== undefined ? this.spawnY : 0.875;
        this.scene.add(this.previewCharacter);

        try {
            const modelScene = await LegsManager.preloadModel('legs_bee_wings');
            LegsManager.attachLegs(this.previewCharacter, modelScene, {
                legsId: 'legs_bee_wings',
                bootColor: '#2c3e50',
                isBuilder: false
            });
        } catch (e) {
            createBaseCharacter(this.previewCharacter, '#2c3e50', false, 'legs_bee_wings');
        }
    }

    zoomIn() {
        this.targetCamPos.copy(this.zoomedCamPos);
        this.targetLookAt.copy(this.zoomedLookAt);
    }

    zoomOut() {
        this.targetCamPos.copy(this.defaultCamPos);
        this.targetLookAt.copy(this.defaultLookAt);
    }

    setupEvents() {
        const btnShowLogin = document.getElementById('btn-show-login');
        const btnShowRegister = document.getElementById('btn-show-register');

        if (btnShowLogin) {
            btnShowLogin.onclick = () => {
                this.showScreen('login');
                this.zoomOut();
            };
        }

        if (btnShowRegister) {
            btnShowRegister.onclick = () => {
                this.showScreen('register');
                this.zoomIn();
            };
        }

        const btnLoginCancel = document.getElementById('btn-login-cancel');
        if (btnLoginCancel) {
            btnLoginCancel.onclick = () => {
                this.showScreen('welcome');
                this.zoomOut();
            };
        }

        const formLogin = document.getElementById('login-form');
        if (formLogin) {
            formLogin.onsubmit = (e) => {
                e.preventDefault();
                this.handleLogin();
            };
        }

        const btnRegCancel = document.getElementById('btn-register-cancel');
        if (btnRegCancel) {
            btnRegCancel.onclick = () => {
                this.showScreen('welcome');
                this.zoomOut();
            };
        }

        const formReg = document.getElementById('register-form');
        const arrowLeft = document.getElementById('skin-prev');
        const arrowRight = document.getElementById('skin-next');

        if (arrowLeft) arrowLeft.onclick = () => this.cycleSkin(-1);
        if (arrowRight) arrowRight.onclick = () => this.cycleSkin(1);

        if (formReg) {
            formReg.onsubmit = (e) => {
                e.preventDefault();
                this.handleRegister();
            };
        }
    }

    showScreen(screenName) {
        if (this.screens.welcome) this.screens.welcome.style.display = 'none';
        if (this.screens.login) this.screens.login.style.display = 'none';
        if (this.screens.register) this.screens.register.style.display = 'none';

        if (screenName === 'welcome' && this.screens.welcome) this.screens.welcome.style.display = 'flex';
        if (screenName === 'login' && this.screens.login) this.screens.login.style.display = 'flex';
        if (screenName === 'register' && this.screens.register) this.screens.register.style.display = 'block';
    }

    cycleSkin(dir) {
        const skinsList = this.serverStarterSkins || STARTER_SKINS;

        this.currentSkinIndex += dir;
        if (this.currentSkinIndex < 0) this.currentSkinIndex = skinsList.length - 1;
        if (this.currentSkinIndex >= skinsList.length) this.currentSkinIndex = 0;
        this.updateSkinPreview();
    }

    clearCurrentSkinGroup() {
        if (!this.previewCharacter) return;
        const oldSkinGroup = this.previewCharacter.getObjectByName('intro_skin_group');
        if (oldSkinGroup) {
            while (oldSkinGroup.children.length > 0) {
                const c = oldSkinGroup.children[0];
                if (c.geometry && c.geometry !== this.sharedGeometry) c.geometry.dispose();
                oldSkinGroup.remove(c);
            }
            this.previewCharacter.remove(oldSkinGroup);
        }
    }

    getCurrentSkinData() {
        const skinsList = this.serverStarterSkins || STARTER_SKINS;
        return skinsList[this.currentSkinIndex];
    }

    async updateSkinPreviewAsync() {
        if (!this.previewCharacter) return;
        this.clearCurrentSkinGroup();

        const skinData = this.getCurrentSkinData();
        if (!skinData || !Array.isArray(skinData.blocks)) return;

        const uniqueTexUrls = new Set();
        skinData.blocks.forEach((b) => {
            const texPath = b.texturePath || (b.id !== undefined ? this.blockHelper.getTextureById(b.id) : null);
            if (texPath) uniqueTexUrls.add(getAssetUrl(texPath));
        });

        await Promise.all([...uniqueTexUrls].map((texUrl) => this.getMaterialAsync(texUrl)));

        const skinGroup = new THREE.Group();
        skinGroup.name = 'intro_skin_group';
        skinGroup.scale.setScalar(0.125);
        skinGroup.position.y = 0.225;

        skinData.blocks.forEach((b) => {
            const texPath = b.texturePath || (b.id !== undefined ? this.blockHelper.getTextureById(b.id) : null);
            if (!texPath) return;

            const mat = this.getMaterial(texPath);
            const mesh = new THREE.Mesh(this.sharedGeometry, mat);
            mesh.position.set(b.x, b.y, b.z);
            skinGroup.add(mesh);
        });

        this.previewCharacter.add(skinGroup);
    }

    updateSkinPreview() {
        if (!this.previewCharacter) return;
        this.clearCurrentSkinGroup();

        const skinData = this.getCurrentSkinData();
        if (!skinData || !Array.isArray(skinData.blocks)) return;

        const skinGroup = new THREE.Group();
        skinGroup.name = 'intro_skin_group';
        skinGroup.scale.setScalar(0.125);
        skinGroup.position.y = 0.225;

        skinData.blocks.forEach((b) => {
            const texPath = b.texturePath || (b.id !== undefined ? this.blockHelper.getTextureById(b.id) : null);
            if (!texPath) return;

            const mat = this.getMaterial(texPath);
            const mesh = new THREE.Mesh(this.sharedGeometry, mat);
            mesh.position.set(b.x, b.y, b.z);
            skinGroup.add(mesh);
        });

        this.previewCharacter.add(skinGroup);
    }

    animate() {
        if (!this.isIntroActive) return;

        this.introAnimId = requestAnimationFrame(() => this.animate());

        if (this.previewCharacter) {
            this.previewCharacter.rotation.y += 0.005;
        }

        const speed = 0.05;
        this.camera.position.lerp(this.targetCamPos, speed);
        this.currentLookAt.lerp(this.targetLookAt, speed);
        this.camera.lookAt(this.currentLookAt);

        this.core.render(this.scene);
    }

    async handleLogin() {
        const usernameInput = document.getElementById('login-username');
        const passwordInput = document.getElementById('login-password');
        const msg = document.getElementById('auth-message');

        const username = usernameInput.value;
        const password = passwordInput.value;

        if (!username || !password) return;

        try {
            const res = await fetch(`${API_BASE_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();
            if (res.ok) {
                this.dispose();
                this.onLoginSuccess(data.user, data.token, data.thumbnail);
            } else {
                if (msg) msg.textContent = data.message || 'Błąd logowania';
            }
        } catch (e) {
            if (msg) msg.textContent = 'Błąd połączenia';
        }
    }

    async handleRegister() {
        const uInput = document.getElementById('register-username');
        const pInput = document.getElementById('register-password');
        const pcInput = document.getElementById('register-password-confirm');

        if (pInput.value !== pcInput.value) {
            alert('Hasła nie są takie same!');
            return;
        }

        const skinsList = this.serverStarterSkins || STARTER_SKINS;
        const selectedSkinData = skinsList[this.currentSkinIndex];

        try {
            const res = await fetch(`${API_BASE_URL}/api/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: uInput.value,
                    password: pInput.value,
                    starterSkin: selectedSkinData
                })
            });

            const data = await res.json();
            if (res.ok) {
                alert('Konto utworzone! Możesz się zalogować.');
                this.showScreen('login');
                this.zoomOut();
            } else {
                alert('Błąd: ' + data.message);
            }
        } catch (e) {
            alert('Błąd sieci: ' + e.message);
        }
    }

    dispose() {
        this.isIntroActive = false;
        this.isPrepared = false;
        if (this.introAnimId) {
            cancelAnimationFrame(this.introAnimId);
            this.introAnimId = null;
        }

        const authScreen = document.getElementById('auth-screen');
        if (authScreen) {
            authScreen.style.display = 'none';
        }

        if (this.previewCharacter) {
            this.previewCharacter.traverse((c) => {
                if (c.isMesh) {
                    if (c.geometry && c.geometry !== this.sharedGeometry) c.geometry.dispose();
                    if (c.material && !Object.values(this.materials).includes(c.material)) {
                        if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
                        else c.material.dispose();
                    }
                }
            });
            this.scene.remove(this.previewCharacter);
            this.previewCharacter = null;
        }

        if (this.skyMesh) {
            this.scene.remove(this.skyMesh);
            if (this.skyMesh.geometry) this.skyMesh.geometry.dispose();
            if (this.skyMesh.material) {
                if (Array.isArray(this.skyMesh.material)) {
                    this.skyMesh.material.forEach((m) => {
                        if (m.map) m.map.dispose();
                        m.dispose();
                    });
                } else {
                    if (this.skyMesh.material.map) this.skyMesh.material.map.dispose();
                    this.skyMesh.material.dispose();
                }
            }
            this.skyMesh = null;
        }

        if (this.mapGroup) {
            this.scene.remove(this.mapGroup);
            this.clearMapGroup();
        }

        Object.values(this.materials).forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
        });
        this.materials = {};
        this.materialPromises = {};

        const ids = ['btn-show-login', 'btn-show-register', 'btn-login-cancel', 'btn-register-cancel', 'skin-prev', 'skin-next'];
        ids.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.onclick = null;
        });

        if (this.audioManager) {
            this.audioManager.stopLoginMusic();
        }
    }
}