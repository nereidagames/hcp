import * as THREE from 'three';
import { BuildCameraController } from './BuildCameraController.js';
import { SkinStorage } from './SkinStorage.js';
import { HyperCubePartStorage } from './HyperCubePartStorage.js';
import { createBaseCharacter } from './character.js';
import { API_BASE_URL, STORAGE_KEYS, getAssetUrl } from './Config.js';

export class SkinBuilderManager {
  constructor(game, loadingManager, blockManager) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.blockManager = blockManager;
    this.isActive = false;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    this.previewBlock = null;
    this.previewPart = null;
    this.currentBuildMode = 'block';
    this.selectedPartData = null;
    this.placedBlocks = [];
    this.collidableBuildObjects = [];
    this.platform = null;
    this.platformEdges = null;
    this.platformGrid = null;
    this.platformSize = 16; 
    this.cameraController = null;
    
    this.baseCharacterVisuals = null;

    this.blockTypes = [];
    this.selectedBlockType = null;
    this.recentBlocks = []; 
    
    this.isStarterMode = false;

    this.textureLoader = new THREE.TextureLoader(loadingManager);
    this.textureLoader.setCrossOrigin('anonymous');
    this.materials = {};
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
        this.materials[texUrl] = new THREE.MeshBasicMaterial({ map: texture });
      }
    });
  }

  enterBuildMode(isStarterMode = false) {
    this.isActive = true;
    this.isStarterMode = isStarterMode;
    
    this.blockTypes = this.blockManager.getOwnedBlockTypes();
    if (this.blockTypes.length > 0) {
        this.selectedBlockType = this.blockTypes[0];
    }
    this.currentBuildMode = 'block';

    this.preloadTextures();

    this.scene.background = new THREE.Color(0x2c3e50);
    this.scene.fog = new THREE.Fog(0x2c3e50, 30, 100);
    
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    this.scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(10, 20, 15);
    this.scene.add(directionalLight);
    
    this.createBuildPlatform();
    
    this.baseCharacterVisuals = new THREE.Group();
    createBaseCharacter(this.baseCharacterVisuals, 0x2c3e50, true);
    this.scene.add(this.baseCharacterVisuals);

    this.createPreviewBlock();
    this.previewPart = new THREE.Group();
    this.scene.add(this.previewPart);
    
    document.getElementById('build-ui-container').style.display = 'block';
    
    const buildElements = ['.build-top-left', '.build-sidebar-right', '.build-bottom-bar', '#build-rotate-zone'];
    buildElements.forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.style.display = 'flex';
    });

    const rightUi = document.querySelector('.right-ui');
    if (rightUi) rightUi.style.display = 'none';

    const saveBtn = document.getElementById('build-save-btn-new');
    if (saveBtn) {
        saveBtn.textContent = this.isStarterMode ? "Zapisz Starter" : "Zapisz Skin";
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

    if (this.game.isMobile) {
        const mobileControls = document.getElementById('mobile-game-controls');
        const jumpBtn = document.getElementById('jump-button');
        const joy = document.getElementById('joystick-zone');
        const bottomBar = document.querySelector('.build-bottom-bar');

        if (mobileControls) mobileControls.style.display = 'block';
        if (jumpBtn) jumpBtn.style.display = 'none';
        
        if (joy) { 
            joy.className = '';
            joy.innerHTML = ''; 
            joy.style.display = 'none'; 
        }

        if (bottomBar) {
            bottomBar.classList.remove('mobile-shifted');
        }
    }

    this.cameraController.setIsMobile(this.game.isMobile, false);
    this.cameraController.distance = 30;

    this.setupBuildEventListeners();
  }

  addToHotbar(blockType) {
      const idx = this.recentBlocks.findIndex(b => b.name === blockType.name);
      if (idx !== -1) this.recentBlocks.splice(idx, 1);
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
          slot.onclick = () => { this.selectBlockType(blockType); };
          container.appendChild(slot);
      });
  }

  populateBlockSelectionPanel() {
      const list = document.getElementById('build-block-list');
      if (!list) return;
      list.innerHTML = '';
      this.blockTypes.forEach(blockType => {
          const blockItem = document.createElement('div');
          blockItem.className = 'block-item';
          blockItem.style.backgroundImage = `url(${getAssetUrl(blockType.texturePath)})`;
          blockItem.style.backgroundSize = 'cover';
          blockItem.onclick = () => {
              this.selectBlockType(blockType);
              this.addToHotbar(blockType);
              document.getElementById('block-selection-panel').style.display = 'none';
          };
          list.appendChild(blockItem);
      });
  }

  createBuildPlatform() {
    const geometry = new THREE.BoxGeometry(this.platformSize, 1, this.platformSize);
    const material = new THREE.MeshLambertMaterial({ color: 0xbdc3c7, transparent: true, opacity: 0.2 });
    this.platform = new THREE.Mesh(geometry, material);
    this.platform.position.y = -0.5; 
    this.scene.add(this.platform);
    this.collidableBuildObjects.push(this.platform);
    
    this.platformGrid = new THREE.GridHelper(this.platformSize, this.platformSize);
    this.platformGrid.position.y = 0.01;
    this.scene.add(this.platformGrid);
    
    const edges = new THREE.EdgesGeometry(geometry);
    this.platformEdges = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x8A2BE2, linewidth: 2 }));
    this.platformEdges.position.y = -0.5;
    this.scene.add(this.platformEdges);
  }

  createPreviewBlock() {
    if (!this.selectedBlockType) return;
    const previewGeo = this.sharedBoxGeometry;
    const previewMat = this.materials[getAssetUrl(this.selectedBlockType.texturePath)].clone();
    previewMat.transparent = true;
    previewMat.opacity = 0.6;
    this.previewBlock = new THREE.Mesh(previewGeo, previewMat);
    this.previewBlock.visible = false;
    this.scene.add(this.previewBlock);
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
    document.getElementById('build-save-btn-new').onclick = () => this.saveSkin();

    document.getElementById('build-add-btn-new').onclick = () => {
        document.getElementById('block-selection-panel').style.display = 'none';
        document.getElementById('part-selection-panel').style.display = 'none';
        document.getElementById('add-choice-panel').style.display = 'flex';
        document.getElementById('add-choice-prefabs').style.display = 'none';
        document.getElementById('add-choice-parts').style.display = 'block';
    };

    document.getElementById('add-choice-blocks').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('part-selection-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'flex';
        this.populateBlockSelectionPanel();
        document.getElementById('build-tab-blocks').click();
    };
    
    document.getElementById('add-choice-parts').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'none';
        this.showPartSelectionPanel();
    };
    
    document.getElementById('add-choice-close').onclick = () => {
        document.getElementById('add-choice-panel').style.display = 'none';
        document.getElementById('block-selection-panel').style.display = 'none';
        document.getElementById('part-selection-panel').style.display = 'none';
    };
  }

  async showPartSelectionPanel() {
      const panel = document.getElementById('part-selection-panel');
      panel.innerHTML = '<p class="text-outline">Ładowanie...</p>';
      panel.style.display = 'flex';
      const partsList = await HyperCubePartStorage.getSavedPartsList();
      panel.innerHTML = '';
      if (partsList.length === 0) {
          panel.innerHTML = '<div class="panel-item text-outline">Brak części</div>';
      } else {
          partsList.forEach(item => {
              const div = document.createElement('div');
              div.className = 'panel-item part-item';
              div.textContent = item.name; 
              div.onclick = async () => {
                  await this.selectPart(item.id);
                  panel.style.display = 'none';
              };
              panel.appendChild(div);
          });
      }
  }
  
  selectBlockType(blockType) {
      this.currentBuildMode = 'block';
      this.selectedBlockType = blockType;
      if (this.previewBlock) {
        if (this.previewBlock.material) this.previewBlock.material.dispose();
        const nextMat = this.materials[getAssetUrl(blockType.texturePath)].clone();
        nextMat.transparent = true;
        nextMat.opacity = 0.6;
        this.previewBlock.material = nextMat;
      }
      if (this.previewPart) this.previewPart.visible = false;
      if (this.previewBlock) this.previewBlock.visible = true;
      this.updateHotbarUI();
  }

  async selectPart(partId) {
      this.currentBuildMode = 'part';
      this.selectedPartData = await HyperCubePartStorage.loadPart(partId);
      if (!this.selectedPartData) return;
      while(this.previewPart.children.length) { 
          const child = this.previewPart.children[0];
          if (child.material) child.material.dispose();
          this.previewPart.remove(child); 
      }
      this.selectedPartData.forEach(blockData => {
          const geo = this.sharedBoxGeometry;
          const texUrl = getAssetUrl(blockData.texturePath);
          const baseMat = this.materials[texUrl];
          const mat = baseMat ? baseMat.clone() : new THREE.MeshBasicMaterial();
          mat.transparent = true;
          mat.opacity = 0.5;
          const block = new THREE.Mesh(geo, mat);
          block.position.set(blockData.x, blockData.y, blockData.z);
          this.previewPart.add(block);
      });
      if (this.previewBlock) this.previewBlock.visible = false;
      if (this.previewPart) this.previewPart.visible = true;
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

    document.getElementById('build-exit-btn-new').onclick = null;
    document.getElementById('build-mode-toggle-new').onclick = null;
    document.getElementById('build-add-btn-new').onclick = null;
    document.getElementById('build-save-btn-new').onclick = null;
    document.getElementById('add-choice-blocks').onclick = null;
    document.getElementById('add-choice-parts').onclick = null;
    document.getElementById('add-choice-close').onclick = null;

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
      return (target.closest('.build-ui-button') || target.closest('.panel-list') || target.closest('.build-sidebar-right') || target.closest('.build-top-left') || target.closest('.build-bottom-bar') || target.closest('#tools-modal') || target.closest('#block-selection-panel') || target.closest('#part-selection-panel') || target.closest('#add-choice-panel') || target.closest('#joystick-zone'));
  }

  onMouseDown(event) {
    if (!this.isActive || this.game.isMobile || this.isEventOnUI(event)) return;
    if (event.button === 0) {
        if (this.currentBuildMode === 'block' && this.previewBlock.visible) {
            this.placeBlock();
        } else if (this.currentBuildMode === 'part' && this.previewPart.visible) {
            this.placePart();
        }
    } else if (event.button === 2) {
        this.removeBlock();
    }
  }
  
  onMouseUp() {}

  placeBlock() {
    if (!this.selectedBlockType) return;
    const blockGeo = this.sharedBoxGeometry;
    const blockMat = this.materials[getAssetUrl(this.selectedBlockType.texturePath)];
    const newBlock = new THREE.Mesh(blockGeo, blockMat);
    newBlock.userData.texturePath = this.selectedBlockType.texturePath;
    newBlock.position.copy(this.previewBlock.position);
    this.scene.add(newBlock);
    this.placedBlocks.push(newBlock);
    this.collidableBuildObjects.push(newBlock);
    this.updateSaveButton();
  }
  
  placePart() {
    if (!this.selectedPartData) return;
    this.selectedPartData.forEach(blockData => {
        const finalPosition = new THREE.Vector3(blockData.x, blockData.y, blockData.z).add(this.previewPart.position);
        const buildAreaLimit = this.platformSize / 2;
        const buildHeightLimit = 20;
        if (Math.abs(finalPosition.x) < buildAreaLimit && Math.abs(finalPosition.z) < buildAreaLimit && finalPosition.y >= 0 && finalPosition.y < buildHeightLimit) {
            const blockGeo = this.sharedBoxGeometry;
            const blockMat = this.materials[getAssetUrl(blockData.texturePath)];
            const newBlock = new THREE.Mesh(blockGeo, blockMat);
            newBlock.userData.texturePath = blockData.texturePath;
            newBlock.position.copy(finalPosition);
            this.scene.add(newBlock);
            this.placedBlocks.push(newBlock);
            this.collidableBuildObjects.push(newBlock);
        }
    });
    this.updateSaveButton();
  }
  
  removeBlock() {
    this.raycaster.setFromCamera(this.mouse, this.game.camera);
    const intersects = this.raycaster.intersectObjects(this.placedBlocks);
    if (intersects.length > 0) {
      const blockToRemove = intersects[0].object;
      this.scene.remove(blockToRemove);
      this.placedBlocks = this.placedBlocks.filter(b => b !== blockToRemove);
      this.collidableBuildObjects = this.collidableBuildObjects.filter(b => b !== blockToRemove);
      this.updateSaveButton();
    }
  }
  
  updateSaveButton() {
    const button = document.getElementById('build-save-btn-new');
    if (!button) return;
    if (this.placedBlocks.length > 0) {
      button.style.opacity = '1';
      button.style.cursor = 'pointer';
    } else {
      button.style.opacity = '0.5';
      button.style.cursor = 'not-allowed';
    }
  }

  getThumbnailRenderer(width, height) {
      if (!this.cachedThumbnailRenderer) {
          this.cachedThumbnailRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      }
      this.cachedThumbnailRenderer.setSize(width, height);
      return this.cachedThumbnailRenderer;
  }

  generateThumbnail() {
    const width = 150;
    const height = 150;
    const thumbnailRenderer = this.getThumbnailRenderer(width, height);
    const thumbnailScene = new THREE.Scene();
    const ambLight = new THREE.AmbientLight(0xffffff, 1.0);
    thumbnailScene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(5, 10, 7);
    thumbnailScene.add(dirLight);
    
    const box = new THREE.Box3();
    const thumbLegs = new THREE.Group();
    createBaseCharacter(thumbLegs, 0x2c3e50, true);
    thumbnailScene.add(thumbLegs);
    box.expandByObject(thumbLegs);
    
    if (this.placedBlocks.length > 0) {
        this.placedBlocks.forEach(block => {
            const clone = block.clone();
            thumbnailScene.add(clone);
            box.expandByObject(clone);
        });
    }
    
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    
    const thumbnailCamera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    const distance = maxDim * 2.0; 
    thumbnailCamera.position.set(center.x + distance * 0.8, center.y + distance * 0.2, center.z + distance);
    thumbnailCamera.lookAt(center);
    
    thumbnailRenderer.render(thumbnailScene, thumbnailCamera);
    const dataURL = thumbnailRenderer.domElement.toDataURL('image/png');
    
    thumbLegs.traverse(c => {
        if (c.isMesh && c.geometry && c.geometry !== this.sharedBoxGeometry) c.geometry.dispose();
    });
    
    while(thumbnailScene.children.length > 0){
        thumbnailScene.remove(thumbnailScene.children[0]);
    }
    
    return dataURL;
  }

  async saveSkin() {
    if (this.placedBlocks.length === 0) return;
    
    const title = this.isStarterMode ? "Nazwa startera:" : "Nazwa skina:";
    const skinName = await this.game.ui.askForInput(title, "Mój Skin");
    
    if (!skinName) return;

    const blocksData = this.placedBlocks.map(block => ({
        x: block.position.x,
        y: block.position.y,
        z: block.position.z,
        texturePath: block.userData.texturePath
    }));
    
    const thumbnail = this.generateThumbnail();
    const token = localStorage.getItem(STORAGE_KEYS.JWT_TOKEN);

    if (this.isStarterMode) {
        try {
            const res = await fetch(`${API_BASE_URL}/api/starter-skins`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ name: skinName, blocks: blocksData, thumbnail })
            });
            if (res.ok) { 
                alert("Starter Skin zapisany!"); 
                this.game.stateManager.switchToMainMenu(); 
            } else { 
                const d = await res.json(); 
                alert("Błąd: " + d.message); 
            }
        } catch(e) { 
            alert("Błąd sieci"); 
        }
    } else {
        const success = await SkinStorage.saveSkin(skinName, blocksData, thumbnail);
        if (success) {
            alert(`Skin "${skinName}" został pomyślnie zapisany!`);
            this.game.stateManager.switchToMainMenu();
        }
    }
  }

  exitBuildMode() {
    this.isActive = false;
    this.isStarterMode = false;
    this.removeBuildEventListeners();
    this.collidableBuildObjects = [];
    this.placedBlocks = [];
    
    if (this.platform) {
        if (this.platform.geometry) this.platform.geometry.dispose();
        if (this.platform.material) this.platform.material.dispose();
        this.platform = null;
    }

    if (this.platformGrid) {
        if (this.platformGrid.geometry) this.platformGrid.geometry.dispose();
        if (this.platformGrid.material) this.platformGrid.material.dispose();
        this.platformGrid = null;
    }

    if (this.platformEdges) {
        if (this.platformEdges.geometry) this.platformEdges.geometry.dispose();
        if (this.platformEdges.material) this.platformEdges.material.dispose();
        this.platformEdges = null;
    }

    if (this.baseCharacterVisuals) {
        this.baseCharacterVisuals.traverse(c => {
            if (c.isMesh && c.geometry && c.geometry !== this.sharedBoxGeometry) {
                c.geometry.dispose();
            }
        });
        this.scene.remove(this.baseCharacterVisuals);
        this.baseCharacterVisuals = null;
    }
    
    if (this.previewBlock) {
        if (this.previewBlock.geometry && this.previewBlock.geometry !== this.sharedBoxGeometry) {
            this.previewBlock.geometry.dispose();
        }
        if (this.previewBlock.material) this.previewBlock.material.dispose();
        this.scene.remove(this.previewBlock);
        this.previewBlock = null;
    }
    if (this.previewPart) {
        while(this.previewPart.children.length > 0) {
            const child = this.previewPart.children[0];
            if (child.material) child.material.dispose();
            this.previewPart.remove(child);
        }
        this.scene.remove(this.previewPart);
        this.previewPart = null;
    }

    while(this.scene.children.length > 0){ this.scene.remove(this.scene.children[0]); }

    document.getElementById('build-ui-container').style.display = 'none';
    
    const rightUi = document.querySelector('.right-ui');
    if (rightUi) rightUi.style.display = 'flex';
    const buildElements = ['.build-top-left', '.build-sidebar-right', '.build-bottom-bar', '#build-rotate-zone'];
    buildElements.forEach(selector => { const el = document.querySelector(selector); if(el) el.style.display='none'; });

    if (this.game.isMobile) {
        const jumpBtn = document.getElementById('jump-button');
        if (jumpBtn) jumpBtn.style.display = 'block';

        const joystickZone = document.getElementById('joystick-zone');
        if (joystickZone) {
            joystickZone.className = '';
            joystickZone.style.display = 'none';
            joystickZone.innerHTML = '';
        }

        const bottomBar = document.querySelector('.build-bottom-bar');
        if (bottomBar) {
            bottomBar.classList.remove('mobile-shifted');
        }
    }
  }
  
  update(deltaTime) {
    if (!this.isActive) return;
    if (this.cameraController) {
        this.cameraController.update(deltaTime);
    }
    this.raycaster.setFromCamera(this.mouse, this.game.camera);
    const intersects = this.raycaster.intersectObjects(this.collidableBuildObjects);
    
    if (intersects.length > 0) {
      const intersect = intersects[0];
      const normal = intersect.face.normal.clone();
      const snappedPosition = new THREE.Vector3().copy(intersect.point)
        .add(normal.multiplyScalar(0.5)).floor().addScalar(0.5);
      
      const buildAreaLimit = this.platformSize / 2;
      const buildHeightLimit = 20;
      let isVisible = false;
      
      if (Math.abs(snappedPosition.x) < buildAreaLimit && Math.abs(snappedPosition.z) < buildAreaLimit && snappedPosition.y >= 0 && snappedPosition.y < buildHeightLimit) {
          isVisible = true;
          if (this.currentBuildMode === 'block' && this.previewBlock) this.previewBlock.position.copy(snappedPosition); 
          else if (this.currentBuildMode === 'part' && this.previewPart) this.previewPart.position.copy(snappedPosition);
      }
      
      if (this.previewBlock) this.previewBlock.visible = isVisible && this.currentBuildMode === 'block';
      if (this.previewPart) this.previewPart.visible = isVisible && this.currentBuildMode === 'part';
    } else {
      if (this.previewBlock) this.previewBlock.visible = false;
      if (this.previewPart) this.previewPart.visible = false;
    }
  }

  onTouchStart(event) {
    if (!this.isActive || !this.game.isMobile || this.isEventOnUI(event)) return;
    event.preventDefault();
    this.isLongPress = false;
    const touch = event.touches[0];
    this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
    this.touchStartPosition = { x: touch.clientX, y: touch.clientY };
    clearTimeout(this.longPressTimer);
    this.longPressTimer = setTimeout(() => { 
        this.isLongPress = true; 
        this.removeBlock(); 
    }, 500);
  }

  onTouchEnd(event) {
    if (!this.isActive || !this.game.isMobile || this.isEventOnUI(event)) return;
    clearTimeout(this.longPressTimer);
    if (!this.isLongPress) {
        if (this.currentBuildMode === 'block' && this.previewBlock && this.previewBlock.visible) { 
            this.placeBlock(); 
        } else if (this.currentBuildMode === 'part' && this.previewPart && this.previewPart.visible) { 
            this.placePart(); 
        }
    }
  }

  onTouchMove(event) {
    if (!this.isActive || !this.game.isMobile) return;
    const touch = event.touches[0];
    const deltaX = touch.clientX - this.touchStartPosition.x;
    const deltaY = touch.clientY - this.touchStartPosition.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > 10) { 
        clearTimeout(this.longPressTimer); 
    }
    this.mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
  }
}