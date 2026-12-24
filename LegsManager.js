/* PLIK: LegsManager.js */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getAssetUrl } from './Config.js';

const LEGS_MODELS = {
    legs_bee_wings: {
        name: 'Bee wings',
        path: 'models/legs/Legs_bee_wings.glb',
        targetHeight: 1.55,
        offsetZ: -0.15,
        builderOffsetZ: -2.5
    }
};

class LegsManagerClass {
    constructor() {
        this.loader = new GLTFLoader();
        this.loader.setCrossOrigin('anonymous');
        this.modelCache = new Map();
        this.pendingLoads = new Map();
        this.defaultLegsId = 'legs_bee_wings';
    }

    getConfig(legsId = this.defaultLegsId) {
        return LEGS_MODELS[legsId] || LEGS_MODELS[this.defaultLegsId];
    }

    async preloadDefaultModel() {
        return this.preloadModel(this.defaultLegsId);
    }

    async preloadModel(legsId = this.defaultLegsId) {
        const config = this.getConfig(legsId);
        return this.getModel(config.path);
    }

    async getModel(path) {
        const resolvedPath = getAssetUrl(path);

        if (this.modelCache.has(resolvedPath)) {
            return this.modelCache.get(resolvedPath);
        }

        if (this.pendingLoads.has(resolvedPath)) {
            return this.pendingLoads.get(resolvedPath);
        }

        const loadPromise = new Promise((resolve, reject) => {
            this.loader.load(
                resolvedPath,
                (gltf) => {
                    this.modelCache.set(resolvedPath, gltf.scene);
                    this.pendingLoads.delete(resolvedPath);
                    resolve(gltf.scene);
                },
                undefined,
                (error) => {
                    this.pendingLoads.delete(resolvedPath);
                    console.error(`Błąd wczytywania modelu nóg (${resolvedPath}):`, error);
                    reject(error);
                }
            );
        });

        this.pendingLoads.set(resolvedPath, loadPromise);
        return loadPromise;
    }

    createStaticLegsGroup(sourceScene, bootColor) {
        const root = new THREE.Group();
        root.name = 'character_legs_root';

        sourceScene.updateMatrixWorld(true);

        sourceScene.traverse((child) => {
            if (child.isMesh) {
                const geo = child.geometry.clone();
                const mat = child.material.clone();
                mat.castShadow = false;
                mat.receiveShadow = false;

                const matName = (mat.name || '').toLowerCase();
                if (matName.includes('color_') || matName.includes('tint') || matName.includes('boot')) {
                    mat.color.set(bootColor);
                }

                const staticMesh = new THREE.Mesh(geo, mat);
                child.updateWorldMatrix(true, false);
                staticMesh.applyMatrix4(child.matrixWorld);

                root.add(staticMesh);
            }
        });

        return root;
    }

    attachLegs(parentContainer, modelScene, options = {}) {
        const oldLegs = parentContainer.getObjectByName('character_legs_root');
        if (oldLegs) {
            parentContainer.remove(oldLegs);
            oldLegs.traverse((c) => {
                if (c.isMesh) {
                    if (c.geometry) c.geometry.dispose();
                    if (c.material) {
                        if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
                        else c.material.dispose();
                    }
                }
            });
        }

        const legsId = options.legsId || this.defaultLegsId;
        const config = this.getConfig(legsId);
        const bootColor = options.bootColor !== undefined ? options.bootColor : '#2c3e50';
        const isBuilder = options.isBuilder === true;

        const legsRoot = this.createStaticLegsGroup(modelScene, bootColor);
        legsRoot.userData.legsId = legsId;

        let box = new THREE.Box3().setFromObject(legsRoot);
        let size = box.getSize(new THREE.Vector3());

        if (size.z > size.y * 1.3) {
            legsRoot.rotation.x = -Math.PI / 2;
            legsRoot.updateMatrixWorld(true);
            box = new THREE.Box3().setFromObject(legsRoot);
            size = box.getSize(new THREE.Vector3());
        }

        let bootsZ = 0;
        let wingsZ = 0;
        let foundBoots = false;
        let foundWings = false;

        legsRoot.traverse((child) => {
            if (child.isMesh) {
                const cBox = new THREE.Box3().setFromObject(child);
                const cCenter = cBox.getCenter(new THREE.Vector3());
                const matName = (child.material.name || '').toLowerCase();
                if (matName.includes('color_') || matName.includes('boot')) {
                    bootsZ = cCenter.z;
                    foundBoots = true;
                } else {
                    wingsZ = cCenter.z;
                    foundWings = true;
                }
            }
        });

        if (foundBoots && foundWings && wingsZ < bootsZ) {
            legsRoot.rotation.y += Math.PI;
            legsRoot.updateMatrixWorld(true);
        }

        box = new THREE.Box3().setFromObject(legsRoot);
        size = box.getSize(new THREE.Vector3());

        const baseHeight = options.targetHeight || config.targetHeight || 1.55;
        const targetHeight = isBuilder ? (baseHeight * 8) : baseHeight;
        const currentHeight = Math.max(size.y, 0.001);
        const scaleFactor = targetHeight / currentHeight;

        legsRoot.scale.setScalar(scaleFactor);
        legsRoot.updateMatrixWorld(true);

        box = new THREE.Box3().setFromObject(legsRoot);
        const center = box.getCenter(new THREE.Vector3());

        if (isBuilder) {
            const bOffsetZ = config.builderOffsetZ !== undefined ? config.builderOffsetZ : -2.5;
            legsRoot.position.x = -center.x;
            legsRoot.position.z = -center.z + bOffsetZ;
            legsRoot.position.y = -box.min.y - 4.8;
        } else {
            const gOffsetZ = config.offsetZ !== undefined ? config.offsetZ : -0.15;
            legsRoot.position.x = -center.x;
            legsRoot.position.z = -center.z + gOffsetZ;
            legsRoot.position.y = -box.min.y - 0.375;
        }

        parentContainer.add(legsRoot);
        return legsRoot;
    }
}

export const LegsManager = new LegsManagerClass();