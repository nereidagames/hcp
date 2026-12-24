import * as THREE from 'three';
import { BuildCameraController } from './BuildCameraController.js';
import { WorldStorage } from './WorldStorage.js';
import { PrefabStorage } from './PrefabStorage.js';
import { API_BASE_URL, STORAGE_KEYS, getAssetUrl } from './Config.js';

const BUILD_UI_HTML = `
    <div class="build-top-left">
        <div id="build-exit-btn-new" class="btn-bsp-back"></div>
        <div class="btn-bsp-green" style="display:none;" id="build-chat-dummy">...</div>
        <div id="build-save-btn-new" class="btn-bsp-green">Zapisz</div>
    </div>

    <div class="build-sidebar-right">
        <div id="build-mode-toggle-new" class="btn-mode-toggle">Tryb: Łatwy</div>
        <div id="build-tools-menu-btn" class="btn-tool-main">
            <div class="icon-finger">👆</div>
        </div>
        <div class="btn-undo-redo" style="margin-top:10px;">↩️</div>
        <div class="btn-undo-redo">↪️</div>
    </div>

    <div id="build-joystick-zone"></div>

    <div id="build-rotate-zone"></div>

    <div class="build-bottom-bar">
        <div id="build-add-btn-new" class="btn-add-block"></div>
        <div id="build-hotbar-container" class="hotbar-container"></div>
    </div>

    <div id="tools-modal">
        <div class="tools-section">
            <div class="tools-section-title">Narzędzia Łatwe</div>
            <div class="tools-grid">
                <div class="tool-icon-btn" id="tool-btn-single" title="Pojedynczy"><img src="https://assets-hcp.netlify.app/icons/tool-hand.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-build.png'" class="tool-icon-img"></div>
                <div class="tool-icon-btn" id="tool-btn-eraser" title="Gumka"><img src="https://assets-hcp.netlify.app/icons/tool-eraser.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-back.png'" class="tool-icon-img"></div>
                <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-bucket.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-shop.png'" class="tool-icon-img"></div>
                <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-swap.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-restart.png'" class="tool-icon-img"></div>
                <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-grid.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-smallworld.png'" class="tool-icon-img"></div>
                <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-trash.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-back.png'" class="tool-icon-img"></div>
            </div>
        </div>
        <div class="tools-section">
            <div class="tools-section-title">Narzędzia Profesjonalne</div>
            <div class="tools-grid">
                 <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-mound.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-newworld.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-pencil.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-build.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-pipette.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-more.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn" id="tool-btn-line" title="Linia"><img src="https://assets-hcp.netlify.app/icons/tool-line.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-jump.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-rotate.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-restart.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn"><img src="https://assets-hcp.netlify.app/icons/tool-box.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-newprefab.png'" class="tool-icon-img"></div>
            </div>
        </div>
        <div class="tools-section">
            <div class="tools-section-title" style="color:#f1c40f;">Narzędzia VIP</div>
            <div class="tools-grid">
                 <div class="tool-icon-btn vip"><img src="https://assets-hcp.netlify.app/icons/tool-tnt.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/alert.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn vip"><img src="https://assets-hcp.netlify.app/icons/tool-fog.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-discover.png'" class="tool-icon-img"></div>
                 <div class="tool-icon-btn vip"><img src="https://assets-hcp.netlify.app/icons/tool-wire.png" onerror="this.onerror=null; this.src='https://assets-hcp.netlify.app/icons/icon-newhypercubepart.png'" class="tool-icon-img"></div>
            </div>
        </div>
    </div>

    <div id="block-selection-panel">
        <div class="friends-tabs">
            <div class="friends-tab active" id="build-tab-blocks">Bloki</div>
            <div class="friends-tab" id="build-tab-addons">Dodatki</div>
        </div>
        <div id="build-block-list"></div>
    </div>
    <div id="prefab-selection-panel"></div>
    <div id="part-selection-panel"></div>
    <div id="add-choice-panel" class="panel-modal"><div class="panel-content"><h2>Dodaj</h2><div class="panel-list"><div id="add-choice-blocks" class="panel-item">Bloki</div><div id="add-choice-prefabs" class="panel-item">Prefabrykaty</div><div id="add-choice-parts" class="panel-item">Części</div></div><button id="add-choice-close" class="panel-close-button">Anuluj</button></div></div>
`;

export class BuildManager {
  constructor(game, loadingManager, blockManager) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.blockManager = blockManager;
    this.isActive = false;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    this.skyMesh = null;
    this.currentSkyId = 200;
    
    this.previewBlock = null;
    this.previewPrefab = null;
    this.previewLineGroup = new THREE.Group();
    this.scene.add(this.previewLineGroup);

    this.currentBuildMode = 'block';
    this.currentTool = 'single';
    this.currentBlockCategory = 'block';
    
    this.isDraggingLine = false;
    this.dragStartPos = null;
    this.lastLineTargetPos = null;

    this.selectedPrefabData = null;
    this.placedBlocks = [];
    this.collidableBuildObjects = [];
    this.platform = null;
    this.platformEdges = null;
    this.platformSize = 64;
    this.cameraController = null;
    
    this.isNexusMode = false;
    this.isLoginMapMode = false;

    this.blockTypes = []; 
    this.selectedBlockType = null;
    
    this.recentBlocks = [];
    
    this.textureLoader = new THREE.TextureLoader(loadingManager);
    this.textureLoader.setCrossOrigin('anonymous');
    this.materials = {};

    this.linePreviewMaterials = {};
    this.blockPreviewMaterials = {};

    this.sharedBoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    
    this.touchStartPosition = { x: 0, y: 0 };
    this.longPressTimer = null;
    this.isLongPress = false;

    this.cachedThumbnailRenderer = null;

    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onContextMenu = this.onContextMenu.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);

    this.buildUIRendered = false;
    this.renderBuildUI();
  }

  onContextMenu(event) { event.preventDefault(); }

  preloadTextures() {
    const allBlocks = this.blockManager.getAllBlockDefinitions();
    allBlocks.forEach(blockType => {
      if (!blockType.texturePath) return;
      const texUrl = getAssetUrl(blockType.texturePath);
      if (!this.materials[texUrl]) {
        const texture = this.textureLoader.load(texUrl);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestMipmapNearestFilter;
        texture.anisotropy = 2;
        this.materials[texUrl] = new THREE.MeshBasicMaterial({ map: texture });
      }
    });
  }

  getLinePreviewMaterial(texturePath) {
    const texUrl = getAssetUrl(texturePath);
    if (!this.linePreviewMaterials[texUrl]) {
      const baseMat = this.materials[texUrl];
      const mat = baseMat ? baseMat.clone() : new THREE.MeshBasicMaterial();
      mat.transparent = true;
      mat.opacity = 0.4;
      this.linePreviewMaterials[texUrl] = mat;
    }
    return this.linePreviewMaterials[texUrl];
  }

  getBlockPreviewMaterial(texturePath) {
    const texUrl = getAssetUrl(texturePath);
    if (!this.blockPreviewMaterials[texUrl]) {
      const baseMat = this.materials[texUrl];
      const mat = baseMat ? baseMat.clone() : new THREE.MeshBasicMaterial();
      mat.transparent = true;
      mat.opacity = 0.5;
      this.blockPreviewMaterials[texUrl] = mat;
    }
    return this.blockPreviewMaterials[texUrl];
  }

  renderBuildUI() {
    const buildContainer = document.getElementById('build-ui-container');
    if (!buildContainer || this.buildUIRendered) return;

    buildContainer.innerHTML = BUILD_UI_HTML;
    buildContainer.style.display = 'none';
    this.buildUIRendered = true;
  }

  setSky(skyId) {
    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      if (this.skyMesh.geometry) this.skyMesh.geometry.dispose();
      if (this.skyMesh.material) {
        if (Array.isArray(this.skyMesh.material)) {
          this.skyMesh.material.forEach(m => {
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

    if (skyId === 200) {
      const geometry = new THREE.SphereGeometry(500, 60, 40);
      const texture = this.textureLoader.load(getAssetUrl('textures/sky/clouds.png'));
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.BackSide
      });
      this.skyMesh = new THREE.Mesh(geometry, material);
      this.scene.add(this.skyMesh);
      this.currentSkyId = 200;
    }
  }

  async enterBuildMode(size = 64, isNexusMode = false, isLoginMapMode = false) {
    this.platformSize = size;
    this.isNexusMode = isNexusMode;
    this.isLoginMapMode = isLoginMapMode;
    
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x87CEEB, 40, 160);
    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    this.scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(50, 80, 50);
    directionalLight.castShadow = false; 
    this.scene.add(directionalLight);
    
    this.setSky(200);
    
    this.blockTypes = this.blockManager.getOwnedBlockTypes();
    if (this.blockTypes.length > 0) {
        this.selectedBlockType = this.blockTypes[0];
    }

    this.preloadTextures();

    this.createBuildPlatform();
    this.createPreviewBlock();
    this.previewPrefab = new THREE.Group();
    this.scene.add(this.previewPrefab);

    this.currentBuildMode = 'block';
    this.currentTool = 'single';

    document.getElementById('build-ui-container').style.display = 'block';
    
    const buildElements = [
        '.build-top-left', 
        '.build-sidebar-right', 
        '.build-bottom-bar',
        '#build-rotate-zone'
    ];
    buildElements.forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.style.display = 'flex';
    });

    const topBar = document.querySelector('.top-bar');
    if (topBar) topBar.style.display = 'flex';
    
    const rightUi = document.querySelector('.right-ui');
    if (rightUi) rightUi.style.display = 'none';

    const saveBtn = document.getElementById('build-save-btn-new');
    if (saveBtn) {
        if (isNexusMode) saveBtn.textContent = "Zapisz Nexus";
        else if (isLoginMapMode) saveBtn.textContent = "Zapisz Login";
        else saveBtn.textContent = "Zapisz";
    }

    if (this.selectedBlockType) {
        this.selectBlockType(this.selectedBlockType);
    }
    this.updateHotbarUI(); 
    
    if (this.cameraController) {
        this.cameraController.destroy();
        this.cameraController = null;
    }
    this.cameraController = new BuildCameraController(this.game.camera, this.game.renderer.domElement);

    const isTouchDevice = Boolean(
        this.game.isMobile || 
        ('ontouchstart' in window) || 
        (navigator.maxTouchPoints > 0) || 
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    );

    const buildJoy = document.getElementById('build-joystick-zone');
    const bottomBar = document.querySelector('.build-bottom-bar');

    if (isTouchDevice) {
        if (buildJoy) {
            buildJoy.style.display = 'block';
            buildJoy.innerHTML = '';
        }
        if (bottomBar) {
            bottomBar.classList.add('mobile-shifted');
        }
        this.cameraController.setIsMobile(true, true);
    } else {
        if (buildJoy) {
            buildJoy.style.display = 'none';
            buildJoy.innerHTML = '';
        }
        if (bottomBar) {
            bottomBar.classList.remove('mobile-shifted');
        }
        this.cameraController.setIsMobile(false, false);
    }

    this.setupBuildEventListeners();

    if (this.isNexusMode) { await this.loadExistingMap('/api/nexus'); } 
    else if (this.isLoginMapMode) { await this.loadExistingMap('/api/login-map'); }
    
    this.isActive = true;
  }

  addToHotbar(blockType) {
      const idx = this.recentBlocks.findIndex(b => b.name === blockType.name);
      if (idx !== -1) {
          this.recentBlocks.splice(idx, 1);
      }
      this.recentBlocks.unshift(blockType);
      if (this.recentBlocks.length > 8) this.recentBlocks.pop();
      
      this.updateHotbarUI();
  }

  updateHotbarUI() {
      const container = document.getElementById('build-hotbar-container');
      if (!container) return;
      container.innerHTML = '';
      
      this.recentBlocks.forEach(blockType => {
          const slot = document.createElement('div');
          slot.className = 'hotbar-slot';
          slot.style.backgroundImage = `url(${getAssetUrl(blockType.texturePath)})`;
          
          if (this.selectedBlockType && this.selectedBlockType.name === blockType.name && this.currentBuildMode === 'block') {
              slot.classList.add('active');
          }

          slot.onclick = () => {
              this.selectBlockType(blockType); 
          };
          
          container.appendChild(slot);
      });
  }

  populateBlockSelectionPanel() {
      const list = document.getElementById('build-block-list');
      if (!list) return;
      list.innerHTML = '';
      const filteredBlocks = this.blockManager.getOwnedByCategory(this.currentBlockCategory);
      if (filteredBlocks.length === 0) { list.innerHTML = '<div style="color:white; padding:10px;">Brak elementów.</div>'; return; }
      filteredBlocks.forEach(blockType => {
          const blockItem = document.createElement('div');
          blockItem.className = 'block-item';
          blockItem.style.backgroundImage = `url(${getAssetUrl(blockType.texturePath)})`;
          blockItem.style.backgroundSize = 'cover';
          if (this.currentBlockCategory === 'addon') blockItem.title = blockType.name;
          blockItem.onclick = () => {
              this.selectBlockType(blockType);
              this.addToHotbar(blockType);
              document.getElementById('block-selection-panel').style.display = 'none';
          };
          list.appendChild(blockItem);
      });
  }

  setupBuildEventListeners() {
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('touchstart', this.onTouchStart, { passive: false });
    window.addEventListener('touchend', this.onTouchEnd);
    window.addEventListener('touchmove', this.onTouchMove);

    document.getElementById('build-exit-btn-new').onclick = () => this.game.stateManager.switchToMainMenu();
    document.getElementById('build-mode-toggle-new').onclick = () => this.toggleCameraMode();

    document.getElementById('build-tools-menu-btn').onclick = () => {
        document.getElementById('tools-modal').style.display = 'flex';
    };
    
    document.getElementById('tools-modal').onclick = (e) => {
        if(e.target.id === 'tools-modal') e.target.style.display = 'none';
    };

    const bindTool = (id, toolName, mode = 'block') => {
        const btn = document.getElementById(id);
        if(btn) btn.onclick = () => {
             this.currentTool = toolName;
             this.currentBuildMode = mode; 
             
             if(mode === 'remove') {
                 if(this.previewBlock) this.previewBlock.visible = false;
                 if(this.previewPrefab) this.previewPrefab.visible = false;
                 this.game.ui.showMessage("Tryb usuwania (Gumka)", "info");
                 document.querySelectorAll('.hotbar-slot').forEach(s => s.classList.remove('active'));
             } else {
                 if(this.selectedBlockType && this.previewBlock) {
                     this.previewBlock.visible = true;
                     this.updateHotbarUI(); 
                 }
                 this.game.ui.showMessage("Narzędzie: " + (toolName === 'single' ? 'Pojedynczy' : 'Linia'), "info");
             }
             document.getElementById('tools-modal').style.display = 'none';
        };
    };

    bindTool('tool-btn-single', 'single', 'block');
    bindTool('tool-btn-line', 'line', 'block');
    bindTool('tool-btn-eraser', 'single', 'remove');

    document.getElementById('build-add-btn-new').onclick = () => {
        document.getElementById('block-selection-panel').style.display = 'none';
        document.getElementById('prefab-selection-panel').style.display = 'none';
        
        document.getElementById('add-choice-panel').style.display = 'flex';
        document.getElementById('add-choice-parts').style.display = 'none';
        document.getElementById('add-choice-prefabs').style.display = 'block';
    };

    document.getElementById('build-save-btn-new').onclick = () => {
        if (this.isNexusMode) this.saveNexus();
        else if (this.isLoginMapMode) this.saveLoginMap();
        else this.saveWorld();
    };

    document.getElementById('add-choice-blocks').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('prefab-selection-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'flex';
        document.getElementById('build-tab-blocks').click();
    };
    document.getElementById('add-choice-prefabs').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'none';
        this.showPrefabSelectionPanel();
    };
    document.getElementById('add-choice-close').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'none';
        document.getElementById('prefab-selection-panel').style.display = 'none';
    };

    const tabBlocks = document.getElementById('build-tab-blocks');
    const tabAddons = document.getElementById('build-tab-addons');
    if (tabBlocks && tabAddons) {
        tabBlocks.onclick = () => { tabBlocks.classList.add('active'); tabAddons.classList.remove('active'); this.currentBlockCategory = 'block'; this.populateBlockSelectionPanel(); };
        tabAddons.onclick = () => { tabAddons.classList.add('active'); tabBlocks.classList.remove('active'); this.currentBlockCategory = 'addon'; this.populateBlockSelectionPanel(); };
    }
  }
  
  async showPrefabSelectionPanel() { 
      const panel = document.getElementById('prefab-selection-panel'); 
      panel.innerHTML = '<p style="color:white">Ładowanie...</p>'; 
      panel.style.display = 'flex';
      const prefabList = await PrefabStorage.getSavedPrefabsList();
      panel.innerHTML = '';
      if(prefabList.length === 0){ 
          panel.innerHTML = '<div class="panel-item text-outline">Brak prefabrykatów</div>'; 
      } else { 
          prefabList.forEach(item => { 
              const div = document.createElement('div'); 
              div.className = 'panel-item text-outline prefab-item'; 
              div.textContent = item.name; 
              div.onclick = async () => { 
                  await this.selectPrefab(item.id); 
                  panel.style.display = 'none'; 
              }; 
              panel.appendChild(div); 
          }); 
      } 
  }

  getPointsOnLine(start, end) { 
      const points = []; 
      const dist = start.distanceTo(end); 
      const steps = Math.ceil(dist); 
      for(let i = 0; i <= steps; i++){ 
          const t = steps === 0 ? 0 : i / steps; 
          const point = new THREE.Vector3().lerpVectors(start, end, t); 
          point.floor().addScalar(0.5); 
          const exists = points.some(p => p.equals(point)); 
          if(!exists) points.push(point); 
      } 
      return points; 
  }

  updateLinePreview(targetPos) { 
      if(!this.isDraggingLine || !this.dragStartPos || !this.selectedBlockType) return;
      if (this.lastLineTargetPos && this.lastLineTargetPos.equals(targetPos)) { return; }
      this.lastLineTargetPos = targetPos.clone();

      const points = this.getPointsOnLine(this.dragStartPos, targetPos); 
      const geo = this.sharedBoxGeometry; 
      const mat = this.getLinePreviewMaterial(this.selectedBlockType.texturePath); 

      while (this.previewLineGroup.children.length > points.length) {
          this.previewLineGroup.remove(this.previewLineGroup.children[this.previewLineGroup.children.length - 1]);
      }

      while (this.previewLineGroup.children.length < points.length) {
          const mesh = new THREE.Mesh(geo, mat);
          this.previewLineGroup.add(mesh);
      }

      for (let i = 0; i < points.length; i++) {
          const mesh = this.previewLineGroup.children[i];
          mesh.position.copy(points[i]);
          if (mesh.material !== mat) {
              mesh.material = mat;
          }
      } 
  }

  placeLine() { 
      this.previewLineGroup.children.forEach(ghost => { 
          const geo = this.sharedBoxGeometry; 
          const mat = this.materials[getAssetUrl(this.selectedBlockType.texturePath)]; 
          const b = new THREE.Mesh(geo, mat); 
          b.userData.name = this.selectedBlockType.name; 
          b.userData.texturePath = this.selectedBlockType.texturePath; 
          b.position.copy(ghost.position); 
          b.castShadow = false; 
          b.receiveShadow = false; 
          this.scene.add(b); 
          this.placedBlocks.push(b); 
          this.collidableBuildObjects.push(b); 
      }); 

      while(this.previewLineGroup.children.length > 0){ 
          this.previewLineGroup.remove(this.previewLineGroup.children[0]); 
      } 
      this.updateSaveButton(); 
      this.lastLineTargetPos = null;
  }

  async loadExistingMap(endpoint) { 
      try { 
          const response = await fetch(`${API_BASE_URL}${endpoint}`); 
          if(response.ok){ 
              const blocksData = await response.json(); 
              if(Array.isArray(blocksData)){ 
                  const batchSize = 200; 
                  for(let i = 0; i < blocksData.length; i += batchSize){ 
                      const batch = blocksData.slice(i, i + batchSize); 
                      batch.forEach(blockData => { 
                          let texPath = blockData.texturePath;
                          if (blockData.id !== undefined && !texPath) {
                              texPath = this.blockManager.getTextureById(blockData.id);
                          }
                          if (!texPath) return;

                          const texUrl = getAssetUrl(texPath);
                          const geometry = this.sharedBoxGeometry; 
                          let material = this.materials[texUrl]; 
                          if(!material){ 
                              const texture = this.textureLoader.load(texUrl); 
                              texture.magFilter = THREE.NearestFilter; 
                              texture.minFilter = THREE.NearestMipmapNearestFilter; 
                              texture.anisotropy = 2; 
                              material = new THREE.MeshBasicMaterial({map: texture}); 
                              this.materials[texUrl] = material; 
                          } 
                          const mesh = new THREE.Mesh(geometry, material); 
                          mesh.position.set(blockData.x, blockData.y, blockData.z); 
                          
                          mesh.userData.texturePath = texPath;
                          if (blockData.id) {
                              const def = this.blockManager.getBlockById(blockData.id);
                              if(def) mesh.userData.name = def.name;
                          }

                          mesh.castShadow = false; 
                          mesh.receiveShadow = false; 
                          this.scene.add(mesh); 
                          this.placedBlocks.push(mesh); 
                          this.collidableBuildObjects.push(mesh); 
                      }); 
                      if(i % 500 === 0) await new Promise(r => setTimeout(r, 0)); 
                  } 
                  this.updateSaveButton(); 
              } 
          } 
      } catch(e) { console.warn("Błąd pobierania mapy:", e); } 
  }

  createBuildPlatform() { 
      const geometry = new THREE.BoxGeometry(this.platformSize, 1, this.platformSize); 
      const material = new THREE.MeshBasicMaterial({ color: 0x559022 }); 
      this.platform = new THREE.Mesh(geometry, material); 
      this.platform.position.y = -0.5; 
      this.platform.receiveShadow = false; 
      this.scene.add(this.platform); 
      this.collidableBuildObjects.push(this.platform); 
      const edges = new THREE.EdgesGeometry(geometry); 
      this.platformEdges = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x8A2BE2, linewidth: 4 })); 
      this.platformEdges.position.y = -0.5; 
      this.scene.add(this.platformEdges); 
  }

  createPreviewBlock() { 
      if(!this.selectedBlockType) return; 
      const previewGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01); 
      const previewMat = this.getBlockPreviewMaterial(this.selectedBlockType.texturePath); 
      this.previewBlock = new THREE.Mesh(previewGeo, previewMat); 
      this.previewBlock.visible = false; 
      this.scene.add(this.previewBlock); 
  }
  
  selectBlockType(blockType) { 
      this.currentBuildMode = 'block'; 
      this.selectedBlockType = blockType; 
      
      if(this.previewBlock){ 
          this.previewBlock.material = this.getBlockPreviewMaterial(blockType.texturePath);
      } 
      
      if(this.previewPrefab) this.previewPrefab.visible = false; 
      if(this.previewBlock) this.previewBlock.visible = true; 
      
      this.updateHotbarUI(); 
  }
  
  async selectPrefab(prefabId) { 
      this.currentBuildMode = 'prefab'; 
      this.selectedPrefabData = await PrefabStorage.loadPrefab(prefabId);
      if(!this.selectedPrefabData) return; 
      
      if(this.previewPrefab) {
          while(this.previewPrefab.children.length){ this.previewPrefab.remove(this.previewPrefab.children[0]); } 
          this.selectedPrefabData.forEach(blockData => { 
              const geo = this.sharedBoxGeometry; 
              const mat = this.getBlockPreviewMaterial(blockData.texturePath); 
              const block = new THREE.Mesh(geo, mat); 
              block.position.set(blockData.x, blockData.y, blockData.z); 
              this.previewPrefab.add(block); 
          }); 
          this.previewPrefab.visible = true; 
      } 
      
      if(this.previewBlock) this.previewBlock.visible = false; 
  }
  
  toggleCameraMode() { 
      if (!this.cameraController) return;
      const button = document.getElementById('build-mode-toggle-new'); 
      if(this.cameraController.mode === 'orbital'){ 
          this.cameraController.setMode('free'); 
          button.textContent = 'Tryb: Zaawansowany'; 
      } else { 
          this.cameraController.setMode('orbital'); 
          button.textContent = 'Tryb: Łatwy'; 
      } 
  }
  
  removeBuildEventListeners() { 
      window.removeEventListener('mousemove', this.onMouseMove); 
      window.removeEventListener('mousedown', this.onMouseDown); 
      window.removeEventListener('mouseup', this.onMouseUp); 
      window.removeEventListener('contextmenu', this.onContextMenu); 
      window.removeEventListener('touchstart', this.onTouchStart); 
      window.removeEventListener('touchend', this.onTouchEnd); 
      window.removeEventListener('touchmove', this.onTouchMove); 
      
      const exitBtn = document.getElementById('build-exit-btn-new');
      if (exitBtn) exitBtn.onclick = null;
      const toggleBtn = document.getElementById('build-mode-toggle-new');
      if (toggleBtn) toggleBtn.onclick = null;
      const addBtn = document.getElementById('build-add-btn-new');
      if (addBtn) addBtn.onclick = null;
      const saveBtn = document.getElementById('build-save-btn-new');
      if (saveBtn) saveBtn.onclick = null;
      const addBlocks = document.getElementById('add-choice-blocks');
      if (addBlocks) addBlocks.onclick = null;
      const addPrefabs = document.getElementById('add-choice-prefabs');
      if (addPrefabs) addPrefabs.onclick = null;
      const addClose = document.getElementById('add-choice-close');
      if (addClose) addClose.onclick = null;

      if (this.cameraController) {
          this.cameraController.destroy();
          this.cameraController = null;
      }
  }
  
  onMouseMove(e) { 
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1; 
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1; 
  }
  
  isEventOnUI(event) { 
      const target = event.target; 
      if (target.closest('#build-rotate-zone')) return true; 
      
      return (
          target.closest('.build-ui-button') || 
          target.closest('.panel-list') || 
          target.closest('.build-sidebar-right') || 
          target.closest('.build-top-left') || 
          target.closest('.build-bottom-bar') || 
          target.closest('#tools-modal') || 
          target.closest('#block-selection-panel') || 
          target.closest('#prefab-selection-panel') || 
          target.closest('#part-selection-panel') || 
          target.closest('#add-choice-panel') || 
          target.closest('#build-joystick-zone') ||
          target.closest('#joystick-zone')
      ); 
  }
  
  onMouseDown(e) { 
      if(!this.isActive || this.game.isMobile || this.isEventOnUI(e)) return; 
      
      if(e.button === 0){ 
          if (this.currentBuildMode === 'remove') {
              this.removeBlock();
          } else if(this.currentBuildMode === 'block' && this.previewBlock && this.previewBlock.visible){ 
              if(this.currentTool === 'line'){ 
                  this.isDraggingLine = true; 
                  this.dragStartPos = this.previewBlock.position.clone(); 
                  this.previewBlock.visible = false; 
              } else { 
                  this.placeBlock(); 
              } 
          } else if(this.currentBuildMode === 'prefab' && this.previewPrefab && this.previewPrefab.visible){ 
              this.placePrefab(); 
          } 
      } else if(e.button === 2){ 
          this.removeBlock(); 
      } 
  }
  
  onMouseUp(e) { 
      if(this.isDraggingLine){ 
          this.isDraggingLine = false; 
          this.placeLine(); 
          if(this.previewBlock) this.previewBlock.visible = true; 
      } 
  }
  
  onTouchStart(event) { 
      if(!this.isActive || !this.game.isMobile) return; 
      if(this.isEventOnUI(event)) return; 
      const touch = event.touches[0]; 
      if(event.touches.length > 1) return; 
      event.preventDefault(); 
      this.isLongPress = false; 
      this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1; 
      this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1; 
      this.touchStartPosition.x = touch.clientX; 
      this.touchStartPosition.y = touch.clientY; 
      this.updateRaycast(); 
      if(this.currentTool === 'line' && this.previewBlock && this.previewBlock.visible){ 
          this.isDraggingLine = true; 
          this.dragStartPos = this.previewBlock.position.clone(); 
          this.previewBlock.visible = false; 
          this.isLongPress = false; 
      } else { 
          this.isLongPress = false; 
          clearTimeout(this.longPressTimer); 
          this.longPressTimer = setTimeout(() => { 
              this.isLongPress = true; 
              this.removeBlock(); 
          }, 500); 
      } 
  }
  
  onTouchMove(event) { 
      if(!this.isActive || !this.game.isMobile) return; 
      const touch = event.touches[0]; 
      if(this.isDraggingLine){ 
          this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1; 
          this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1; 
      } else { 
          const deltaX = touch.clientX - this.touchStartPosition.x; 
          const deltaY = touch.clientY - this.touchStartPosition.y; 
          if(Math.sqrt(deltaX * deltaX + deltaY * deltaY) > 10) clearTimeout(this.longPressTimer); 
      } 
  }
  
  onTouchEnd(event) { 
      if(!this.isActive || !this.game.isMobile) return; 
      if(this.isEventOnUI(event)) return; 
      clearTimeout(this.longPressTimer); 
      if(this.isDraggingLine){ 
          this.isDraggingLine = false; 
          this.placeLine(); 
          if(this.previewBlock) this.previewBlock.visible = true; 
      } else if(!this.isLongPress){ 
          if(this.currentBuildMode === 'remove') this.removeBlock(); 
          else if(this.currentBuildMode === 'block' && this.previewBlock && this.previewBlock.visible && this.currentTool === 'single') this.placeBlock(); 
          else if(this.currentBuildMode === 'prefab' && this.previewPrefab && this.previewPrefab.visible) this.placePrefab(); 
      } 
  }
  
  updateRaycast() { 
      this.raycaster.setFromCamera(this.mouse, this.game.camera); 
      const intersects = this.raycaster.intersectObjects(this.collidableBuildObjects); 
      
      if(intersects.length > 0){ 
          const intersect = intersects[0]; 
          const normal = intersect.face.normal.clone(); 
          const snappedPosition = new THREE.Vector3().copy(intersect.point).add(normal.multiplyScalar(0.5)).floor().addScalar(0.5); 
          const limit = this.platformSize / 2; 
          
          if(Math.abs(snappedPosition.x) < limit && Math.abs(snappedPosition.z) < limit && snappedPosition.y >= 0){ 
              if(this.previewBlock) this.previewBlock.position.copy(snappedPosition); 
              if(this.previewPrefab) this.previewPrefab.position.copy(snappedPosition);

              if (this.currentBuildMode === 'remove') {
                  if(this.previewBlock) this.previewBlock.visible = false;
                  if(this.previewPrefab) this.previewPrefab.visible = false;
              } else if (this.currentBuildMode === 'block') {
                  if(this.previewBlock) this.previewBlock.visible = true;
              } else if (this.currentBuildMode === 'prefab') {
                  if(this.previewPrefab) this.previewPrefab.visible = true;
              }
          } else { 
              if(this.previewBlock) this.previewBlock.visible = false; 
              if(this.previewPrefab) this.previewPrefab.visible = false;
          } 
      } else { 
          if(this.previewBlock) this.previewBlock.visible = false; 
          if(this.previewPrefab) this.previewPrefab.visible = false;
      } 
  }

  update(deltaTime) { 
      if(!this.isActive) return; 
      if (this.cameraController) {
          this.cameraController.update(deltaTime); 
      }
      this.updateRaycast();
      if(this.isDraggingLine && this.previewBlock && this.previewBlock.visible){ 
          this.updateLinePreview(this.previewBlock.position); 
      } 
  }

  placeBlock() { 
      if(!this.selectedBlockType || !this.previewBlock) return; 
      const g = this.sharedBoxGeometry; 
      const m = this.materials[getAssetUrl(this.selectedBlockType.texturePath)]; 
      const b = new THREE.Mesh(g, m); 
      b.userData.name = this.selectedBlockType.name; 
      b.userData.texturePath = this.selectedBlockType.texturePath; 
      b.position.copy(this.previewBlock.position); 
      b.castShadow = false; 
      b.receiveShadow = false; 
      this.scene.add(b); 
      this.placedBlocks.push(b); 
      this.collidableBuildObjects.push(b); 
      this.updateSaveButton(); 
  }

  placePrefab() { 
      if(!this.selectedPrefabData || !this.previewPrefab) return; 
      const l = this.platformSize / 2; 
      this.selectedPrefabData.forEach(d => { 
          const p = new THREE.Vector3(d.x, d.y, d.z).add(this.previewPrefab.position); 
          if(Math.abs(p.x) < l && Math.abs(p.z) < l && p.y >= 0){ 
              const g = this.sharedBoxGeometry; 
              const m = this.materials[getAssetUrl(d.texturePath)]; 
              const b = new THREE.Mesh(g, m); 
              b.userData.texturePath = d.texturePath; 
              b.position.copy(p); 
              b.castShadow = false; 
              b.receiveShadow = false; 
              this.scene.add(b); 
              this.placedBlocks.push(b); 
              this.collidableBuildObjects.push(b); 
          } 
      }); 
      this.updateSaveButton(); 
  }

  removeBlock() { 
      this.raycaster.setFromCamera(this.mouse, this.game.camera); 
      const i = this.raycaster.intersectObjects(this.placedBlocks); 
      if(i.length > 0){ 
          const o = i[0].object; 
          this.scene.remove(o); 
          this.placedBlocks = this.placedBlocks.filter(b => b !== o); 
          this.collidableBuildObjects = this.collidableBuildObjects.filter(b => b !== o); 
          this.updateSaveButton(); 
      } 
  }

  updateSaveButton() { 
      const b = document.getElementById('build-save-btn-new'); 
      if (!b) return;
      if(this.placedBlocks.length > 0){ 
          b.style.opacity = '1'; 
          b.style.cursor = 'pointer'; 
      } else { 
          if((this.isNexusMode || this.isLoginMapMode) && this.placedBlocks.length === 0){ 
              b.style.opacity = '1'; 
              b.style.cursor = 'pointer'; 
          } else { 
              b.style.opacity = '0.5'; 
              b.style.cursor = 'not-allowed'; 
          } 
      } 
  }

  getThumbnailRenderer(width, height) {
      if (!this.cachedThumbnailRenderer) {
          this.cachedThumbnailRenderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
      }
      this.cachedThumbnailRenderer.setSize(width, height);
      this.cachedThumbnailRenderer.setClearColor(0x87CEEB);
      return this.cachedThumbnailRenderer;
  }

  generateThumbnail() { 
      const width = 200; 
      const height = 150; 
      const thumbnailRenderer = this.getThumbnailRenderer(width, height); 
      const thumbnailScene = new THREE.Scene(); 
      const ambLight = new THREE.AmbientLight(0xffffff, 0.8); 
      thumbnailScene.add(ambLight); 
      const dirLight = new THREE.DirectionalLight(0xffffff, 0.5); 
      dirLight.position.set(50, 50, 50); 
      thumbnailScene.add(dirLight); 
      const floorGeo = new THREE.BoxGeometry(this.platformSize, 1, this.platformSize); 
      const floorMat = new THREE.MeshLambertMaterial({ color: 0x559022 }); 
      const floor = new THREE.Mesh(floorGeo, floorMat); 
      floor.position.y = -0.5; 
      thumbnailScene.add(floor); 
      if(this.placedBlocks.length > 0){ 
          this.placedBlocks.forEach(block => { 
              const clone = block.clone(); 
              thumbnailScene.add(clone); 
          }); 
      } 
      const thumbnailCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000); 
      const distance = this.platformSize * 1.5; 
      thumbnailCamera.position.set(distance, distance * 0.8, distance); 
      thumbnailCamera.lookAt(0, 0, 0); 
      thumbnailRenderer.render(thumbnailScene, thumbnailCamera); 
      const dataURL = thumbnailRenderer.domElement.toDataURL('image/jpeg', 0.8); 
      
      floorGeo.dispose();
      floorMat.dispose();
      while(thumbnailScene.children.length > 0){
          thumbnailScene.remove(thumbnailScene.children[0]);
      }
      
      return dataURL; 
  }
  
  getBlocksDataForSave() {
      return this.placedBlocks.map(block => {
          const tex = block.userData.texturePath;
          const name = block.userData.name;
          const id = this.blockManager.getIdByTexture(tex, name);
          
          return {
              x: Math.round(block.position.x), 
              y: Math.round(block.position.y),
              z: Math.round(block.position.z),
              id: id
          };
      });
  }

  async saveNexus() { 
      const token = localStorage.getItem(STORAGE_KEYS.JWT_TOKEN); 
      if(!token){ alert("Błąd autoryzacji!"); return; } 
      
      const blocksData = this.getBlocksDataForSave();

      const saveBtn = document.getElementById('build-save-btn-new'); 
      saveBtn.textContent = "Zapisywanie..."; 
      saveBtn.style.cursor = 'wait'; 
      try{ 
          const response = await fetch(`${API_BASE_URL}/api/nexus`,{ 
              method: 'POST', 
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, 
              body: JSON.stringify({ blocks: blocksData }) 
          }); 
          const result = await response.json(); 
          if(response.ok){ 
              alert("Nexus zaktualizowany!"); 
              this.game.stateManager.switchToMainMenu(); 
          } else { 
              alert(`Błąd: ${result.message}`); 
          } 
      } catch(e){ 
          alert("Błąd sieci."); 
          console.error(e); 
      } finally{ 
          saveBtn.textContent = "Zapisz Nexus"; 
          saveBtn.style.cursor = 'pointer'; 
      } 
  }

  async saveLoginMap() { 
      const token = localStorage.getItem(STORAGE_KEYS.JWT_TOKEN); 
      if(!token){ alert("Błąd autoryzacji!"); return; } 
      
      const blocksData = this.getBlocksDataForSave();

      const saveBtn = document.getElementById('build-save-btn-new'); 
      saveBtn.textContent = "Zapisywanie..."; 
      saveBtn.style.cursor = 'wait'; 
      try{ 
          const response = await fetch(`${API_BASE_URL}/api/login-map`,{ 
              method: 'POST', 
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, 
              body: JSON.stringify({ blocks: blocksData }) 
          }); 
          const result = await response.json(); 
          if(response.ok){ 
              alert("Mapa logowania zaktualizowana!"); 
              this.game.stateManager.switchToMainMenu(); 
          } else { 
              alert(`Błąd: ${result.message}`); 
          } 
      } catch(e){ 
          alert("Błąd sieci."); 
          console.error(e); 
      } finally{ 
          saveBtn.textContent = "Zapisz Login Map"; 
          saveBtn.style.cursor = 'pointer'; 
      } 
  }

  async saveWorld() {
    if (this.placedBlocks.length === 0) return;
    const starts = this.placedBlocks.filter(b => b.userData.name === 'Parkour Start');
    const metas = this.placedBlocks.filter(b => b.userData.name === 'Parkour Meta');
    if (starts.length > 1) { alert("Błąd: Świat może mieć tylko JEDEN punkt startowy Parkouru!"); return; }
    let worldType = 'creative'; 
    let spawnPoint = null;
    if (starts.length === 1 && metas.length >= 1) { 
        worldType = 'parkour'; 
        spawnPoint = { x: starts[0].position.x, y: starts[0].position.y + 1.5, z: starts[0].position.z }; 
    } else if (starts.length === 1 || metas.length >= 1) { 
        if(!confirm("Masz Start lub Metę, ale nie kompletny tor. Świat zostanie zapisany jako zwykły (Creative). Kontynuować?")) return; 
    }
    
    const worldName = await this.game.ui.askForInput("Nazwa Świata:", "Mój Nowy Świat");
    
    if (worldName) {
      const thumbnail = this.generateThumbnail();
      const blocksData = this.getBlocksDataForSave();

      const worldData = { size: this.platformSize, thumbnail: thumbnail, type: worldType, spawnPoint: spawnPoint, blocks: blocksData };
      const success = await WorldStorage.saveWorld(worldName, worldData);
      if (success) { 
          alert(`Świat "${worldName}" (${worldType}) został pomyślnie zapisany!`); 
          this.game.stateManager.switchToMainMenu(); 
      }
    }
  }

  exitBuildMode() {
    this.isActive = false;
    this.isNexusMode = false;
    this.isLoginMapMode = false;
    this.isDraggingLine = false;
    this.dragStartPos = null;
    this.lastLineTargetPos = null;
    
    this.removeBuildEventListeners();
    
    this.collidableBuildObjects = [];
    this.placedBlocks = [];
    
    if (this.platform) {
        if (this.platform.geometry) this.platform.geometry.dispose();
        if (this.platform.material) this.platform.material.dispose();
        this.platform = null;
    }

    if (this.platformEdges) {
        if (this.platformEdges.geometry) this.platformEdges.geometry.dispose();
        if (this.platformEdges.material) this.platformEdges.material.dispose();
        this.platformEdges = null;
    }

    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      if (this.skyMesh.geometry) this.skyMesh.geometry.dispose();
      if (this.skyMesh.material) {
        if (Array.isArray(this.skyMesh.material)) {
          this.skyMesh.material.forEach(m => {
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

    while(this.previewLineGroup.children.length > 0){
        this.previewLineGroup.remove(this.previewLineGroup.children[0]);
    }
    
    if (this.previewBlock) {
        if (this.previewBlock.geometry) this.previewBlock.geometry.dispose();
        this.scene.remove(this.previewBlock);
        this.previewBlock = null;
    }

    if (this.previewPrefab) {
        while(this.previewPrefab.children.length > 0){
            this.previewPrefab.remove(this.previewPrefab.children[0]);
        }
        this.scene.remove(this.previewPrefab);
        this.previewPrefab = null;
    }

    Object.values(this.linePreviewMaterials).forEach(m => m.dispose());
    this.linePreviewMaterials = {};
    Object.values(this.blockPreviewMaterials).forEach(m => m.dispose());
    this.blockPreviewMaterials = {};
    
    this.scene.traverse((obj) => {
        if (obj.isMesh && obj.geometry !== this.sharedBoxGeometry) {
            obj.geometry.dispose();
        }
    });

    while(this.scene.children.length > 0){ this.scene.remove(this.scene.children[0]); }
    this.scene.add(this.previewLineGroup);

    document.getElementById('build-ui-container').style.display = 'none';

    const rightUi = document.querySelector('.right-ui');
    if (rightUi) rightUi.style.display = 'flex';
    
    const buildElements = ['.build-top-left', '.build-sidebar-right', '.build-bottom-bar', '#build-rotate-zone'];
    buildElements.forEach(selector => { const el = document.querySelector(selector); if(el) el.style.display='none'; });

    const buildJoy = document.getElementById('build-joystick-zone');
    if (buildJoy) {
        buildJoy.style.display = 'none';
        buildJoy.innerHTML = '';
    }

    const bottomBar = document.querySelector('.build-bottom-bar');
    if (bottomBar) {
        bottomBar.classList.remove('mobile-shifted');
    }
  }
}