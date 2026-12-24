import * as THREE from 'three';

export class VirtualJoystick {
  constructor(zoneElement, options = {}) {
    this.zone = zoneElement;
    this.maxRadius = options.maxRadius || 80;
    this.deadzone = options.deadzone || 0.05;
    this.onMove = options.onMove || null;
    this.onEnd = options.onEnd || null;
    this.fixed = options.fixed || false;

    this.activeTouchId = null;
    this.originX = 0;
    this.originY = 0;

    const oldBase = this.zone.querySelector('.custom-joystick-base');
    if (oldBase) oldBase.remove();

    this.base = document.createElement('div');
    this.base.className = 'custom-joystick-base';

    this.thumb = document.createElement('div');
    this.thumb.className = 'custom-joystick-thumb';

    this.base.appendChild(this.thumb);
    this.zone.appendChild(this.base);

    if (this.fixed) {
      this.base.style.display = 'block';
    } else {
      this.base.style.display = 'none';
    }

    this.handleTouchStart = this.onTouchStart.bind(this);
    this.handleTouchMove = this.onTouchMove.bind(this);
    this.handleTouchEnd = this.onTouchEnd.bind(this);

    this.zone.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    window.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    window.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    window.addEventListener('touchcancel', this.handleTouchEnd, { passive: false });
  }

  onTouchStart(e) {
    if (this.activeTouchId !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    if (touch.target.closest('#chat-form') || touch.target.closest('.chat-container')) return;

    if (this.fixed) {
      const rect = this.base.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dist = Math.hypot(touch.clientX - centerX, touch.clientY - centerY);

      if (dist > (rect.width / 2 + 30)) return;

      this.activeTouchId = touch.identifier;
      this.originX = centerX;
      this.originY = centerY;

      this.updateMovement(touch.clientX, touch.clientY);
      if (e.cancelable) e.preventDefault();
      return;
    }

    this.activeTouchId = touch.identifier;
    this.originX = touch.clientX;
    this.originY = touch.clientY;

    this.base.style.left = `${this.originX}px`;
    this.base.style.top = `${this.originY}px`;
    this.base.style.display = 'block';
    this.thumb.style.transform = 'translate(-50%, -50%) translate(0px, 0px)';

    if (this.onMove) {
      this.onMove({ x: 0, y: 0 });
    }

    if (e.cancelable) e.preventDefault();
  }

  updateMovement(clientX, clientY) {
    const deltaX = clientX - this.originX;
    const deltaY = clientY - this.originY;
    const distance = Math.hypot(deltaX, deltaY);

    let visualClampedX = deltaX;
    let visualClampedY = deltaY;

    if (distance > this.maxRadius && distance > 0) {
      visualClampedX = (deltaX / distance) * this.maxRadius;
      visualClampedY = (deltaY / distance) * this.maxRadius;
    }

    this.thumb.style.transform = `translate(-50%, -50%) translate(${visualClampedX}px, ${visualClampedY}px)`;

    if (this.onMove) {
      const normalizedDist = Math.min(1.0, distance / this.maxRadius);

      if (normalizedDist <= this.deadzone) {
        this.onMove({ x: 0, y: 0 });
      } else {
        const speedFactor = (normalizedDist - this.deadzone) / (1.0 - this.deadzone);
        const dirX = deltaX / (distance || 1);
        const dirY = deltaY / (distance || 1);

        this.onMove({
          x: dirX * speedFactor,
          y: -dirY * speedFactor
        });
      }
    }
  }

  onTouchMove(e) {
    if (this.activeTouchId === null) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === this.activeTouchId) {
        this.updateMovement(touch.clientX, touch.clientY);
        if (e.cancelable) e.preventDefault();
        break;
      }
    }
  }

  onTouchEnd(e) {
    if (this.activeTouchId === null) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === this.activeTouchId) {
        this.activeTouchId = null;
        if (!this.fixed) {
          this.base.style.display = 'none';
        }
        this.thumb.style.transform = 'translate(-50%, -50%) translate(0px, 0px)';

        if (this.onEnd) {
          this.onEnd();
        }
        break;
      }
    }
  }

  destroy() {
    this.zone.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchmove', this.handleTouchMove);
    window.removeEventListener('touchend', this.handleTouchEnd);
    window.removeEventListener('touchcancel', this.handleTouchEnd);
    if (this.base && this.base.parentNode) {
      this.base.parentNode.removeChild(this.base);
    }
    this.activeTouchId = null;
  }
}

export class PlayerController {
  constructor(player, collidableObjects, collisionMap, options = {}) {
    this.player = player;
    this.collidableObjects = collidableObjects; 
    this.collisionMap = collisionMap;           
    
    this.moveSpeed = options.moveSpeed || 8;
    this.jumpForce = options.jumpForce || 18;
    this.gravity = options.gravity || 50;
    this.groundRestingY = options.groundRestingY !== undefined ? options.groundRestingY : 0.1;
    this.defaultGroundRestingY = this.groundRestingY;

    this.maxStepHeight = options.maxStepHeight || 1.05; 
    this.playerDimensions = options.playerDimensions || new THREE.Vector3(0.75, 0.75, 0.75);

    this.velocity = new THREE.Vector3();
    this.isOnGround = true;
    this.moveDirection = new THREE.Vector3();
    this.forwardVector = new THREE.Vector3();
    this.rightVector = new THREE.Vector3();
    this.cameraAxis = new THREE.Vector3(0, 1, 0);
    
    this.maxJumps = 2;
    this.jumpsRemaining = this.maxJumps;
    
    this.keys = {};
    this.isMobile = false;
    this.canJump = true;
    this.joystickDirection = new THREE.Vector2();
    this.joystick = null;

    this.enabled = true; 
    this.mode = 'explore';

    this.playerBox = new THREE.Box3();
    this.objectBox = new THREE.Box3();
    
    this.candidateBoxes = [];
    this.boxPool = Array.from({ length: 64 }, () => new THREE.Box3());
    this.boxPoolIndex = 0;
    this.boxUnitSize = new THREE.Vector3(1, 1, 1);

    this.tempMatrix = new THREE.Matrix4();
    this.tempPosition = new THREE.Vector3();
    this.tempBox = new THREE.Box3();

    this.stepVisualOffset = 0;
    
    this.setupInput();
  }

  getPooledBox() {
    if (this.boxPoolIndex >= this.boxPool.length) {
      this.boxPool.push(new THREE.Box3());
    }
    return this.boxPool[this.boxPoolIndex++];
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'digging') {
      this.velocity.y = 0;
      this.isOnGround = true;
      this.groundRestingY = -200;
      this.playerDimensions.set(0.48, 0.75, 0.48);
    } else {
      this.groundRestingY = this.defaultGroundRestingY;
      this.playerDimensions.set(0.75, 0.75, 0.75);
    }
  }

  setIsMobile(isMobile) {
    this.isMobile = isMobile;
    const mobileControls = document.getElementById('mobile-game-controls');
    const joystickZone = document.getElementById('joystick-zone');
    const jumpButton = document.getElementById('jump-button');

    if (mobileControls) mobileControls.style.display = isMobile ? 'block' : 'none';
    if (joystickZone) joystickZone.style.display = isMobile ? 'block' : 'none';
    if (jumpButton) jumpButton.style.display = isMobile ? 'block' : 'none';

    this.setupInput();
  }

  isTyping() {
      const active = document.activeElement;
      return active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
  }

  setupInput() {
    this.cleanupInput();
    
    this.handleKeyDown = (e) => {
      if (!this.enabled || this.isTyping()) return;
      this.keys[e.code] = true;
      
      if (e.code === 'Space' && this.canJump && this.mode === 'explore') { 
        this.jump(); 
        this.canJump = false; 
      }
    };
    
    this.handleKeyUp = (e) => {
      this.keys[e.code] = false;
      if (e.code === 'Space') { this.canJump = true; }
    };
    
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    
    if (this.isMobile) { this.setupMobileControls(); }
  }
  
  cleanupInput() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    
    const jumpButton = document.getElementById('jump-button');
    if (jumpButton && this.handleMobileJumpStart) {
        jumpButton.removeEventListener('touchstart', this.handleMobileJumpStart);
        jumpButton.removeEventListener('touchend', this.handleMobileJumpEnd);
        jumpButton.removeEventListener('touchcancel', this.handleMobileJumpEnd);
        if (this.handleMouseJumpStart) {
            jumpButton.removeEventListener('mousedown', this.handleMouseJumpStart);
            jumpButton.removeEventListener('mouseup', this.handleMouseJumpEnd);
            jumpButton.removeEventListener('mouseleave', this.handleMouseJumpEnd);
        }
        jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump.png')";
    }
    if (this.joystick) { 
        this.joystick.destroy(); 
        this.joystick = null; 
    }
  }
  
  jump() {
    if (this.jumpsRemaining > 0) {
        this.velocity.y = this.jumpForce;
        this.jumpsRemaining--;
        this.isOnGround = false;
    }
  }

  reset() {
      if (this.stepVisualOffset !== 0) {
          this.player.position.y -= this.stepVisualOffset;
          this.stepVisualOffset = 0;
      }
      this.keys = {};
      this.velocity.set(0, 0, 0);
      this.joystickDirection.set(0, 0);
      this.enabled = true;
      this.jumpsRemaining = this.maxJumps;
      this.isOnGround = true;
      this.mode = 'explore';
      this.candidateBoxes.length = 0;
      this.boxPoolIndex = 0;
      
      const jumpButton = document.getElementById('jump-button');
      if (jumpButton) {
          jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump.png')";
      }

      if (this.joystick) {
          this.joystickDirection.set(0, 0);
      }
  }
  
  update(deltaTime, cameraRotation) {
    if (this.stepVisualOffset !== 0) {
        this.player.position.y -= this.stepVisualOffset;
    }

    if (!this.enabled) {
        this.velocity.x = 0;
        this.velocity.z = 0;
        this.stepVisualOffset = 0;
        return;
    }

    const timeStep = Math.min(deltaTime, 0.05);

    if (this.mode === 'explore' && !this.isOnGround) {
      this.velocity.y -= this.gravity * timeStep;
    }

    const moveDirection = this.moveDirection;
    moveDirection.set(0, 0, 0);
    const isTyping = this.isTyping();
    let inputMagnitude = 0;
    let backwardRatio = 0;

    this.forwardVector.set(0, 0, -1).applyAxisAngle(this.cameraAxis, cameraRotation);
    this.rightVector.set(1, 0, 0).applyAxisAngle(this.cameraAxis, cameraRotation);

    if (!this.isMobile && !isTyping) {
        if (this.keys['KeyW']) moveDirection.add(this.forwardVector);
        if (this.keys['KeyS']) moveDirection.sub(this.forwardVector);
        if (this.keys['KeyA']) moveDirection.sub(this.rightVector);
        if (this.keys['KeyD']) moveDirection.add(this.rightVector);

        if (moveDirection.lengthSq() > 0.001) {
            moveDirection.normalize();
            inputMagnitude = 1.0;
            const dotForward = moveDirection.dot(this.forwardVector);
            if (dotForward < -0.01) {
                backwardRatio = Math.min(1.0, -dotForward);
            }
        }
    } else if (this.isMobile) {
        const joyLen = this.joystickDirection.length();
        if (joyLen > 0.001) {
            moveDirection.set(this.joystickDirection.x / joyLen, 0, -this.joystickDirection.y / joyLen);
            moveDirection.applyAxisAngle(this.cameraAxis, cameraRotation);
            inputMagnitude = Math.min(1.0, joyLen);

            const dotForward = moveDirection.dot(this.forwardVector);
            if (dotForward < -0.01) {
                backwardRatio = Math.min(1.0, -dotForward);
            }
        }
    }

    if (inputMagnitude > 0.01) {
      const targetAngle = Math.atan2(moveDirection.x, moveDirection.z);
      let angleDiff = targetAngle - this.player.rotation.y;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      this.player.rotation.y += angleDiff * Math.min(1.0, 16.0 * timeStep);
    }

    const speedMultiplier = 1.0 - (0.25 * backwardRatio);
    const effectiveSpeed = this.moveSpeed * speedMultiplier * inputMagnitude;

    const targetVX = moveDirection.x * effectiveSpeed;
    const targetVZ = moveDirection.z * effectiveSpeed;

    if (this.isOnGround) {
        const groundFriction = inputMagnitude > 0.01 ? (24.0 * timeStep) : (18.0 * timeStep);
        this.velocity.x += (targetVX - this.velocity.x) * Math.min(1.0, groundFriction);
        this.velocity.z += (targetVZ - this.velocity.z) * Math.min(1.0, groundFriction);
    } else {
        const airControlFactor = inputMagnitude > 0.01 ? (18.0 * timeStep) : (2.0 * timeStep);
        this.velocity.x += (targetVX - this.velocity.x) * Math.min(1.0, airControlFactor);
        this.velocity.z += (targetVZ - this.velocity.z) * Math.min(1.0, airControlFactor);
    }

    this.applyMovementAndCollisions(timeStep);

    if (this.stepVisualOffset !== 0) {
        const decay = Math.exp(-18 * timeStep);
        this.stepVisualOffset *= decay;
        
        if (Math.abs(this.stepVisualOffset) < 0.005) {
            this.stepVisualOffset = 0;
        } else {
            this.player.position.y += this.stepVisualOffset;
        }
    }
  }

  getInstanceBoundingBox(mesh, instanceId) {
    mesh.getMatrixAt(instanceId, this.tempMatrix);
    this.tempPosition.setFromMatrixPosition(this.tempMatrix);
    
    return this.tempBox.setFromCenterAndSize(
      this.tempPosition,
      this.boxUnitSize
    );
  }

  applyMovementAndCollisions(deltaTime) {
    const halfHeight = this.playerDimensions.y / 2;
    const halfWidth = this.playerDimensions.x / 2;
    const halfDepth = this.playerDimensions.z / 2;
    const epsilon = 0.001;

    this.candidateBoxes.length = 0;
    this.boxPoolIndex = 0;
    
    for (let i = 0; i < this.collidableObjects.length; i++) {
      const obj = this.collidableObjects[i];
      if (obj.isInstancedMesh) continue;
      
      const box = this.getPooledBox();
      box.setFromObject(obj);
      this.candidateBoxes.push(box);
    }

    if (this.collisionMap && this.collisionMap.size > 0) {
        const playerX = Math.round(this.player.position.x);
        const playerY = Math.round(this.player.position.y);
        const playerZ = Math.round(this.player.position.z);
        
        const rangeH = 1;
        const rangeV_Down = 2;
        const rangeV_Up = 2;
        
        for (let x = playerX - rangeH; x <= playerX + rangeH; x++) {
            for (let z = playerZ - rangeH; z <= playerZ + rangeH; z++) {
                for (let y = playerY - rangeV_Down; y <= playerY + rangeV_Up; y++) {
                    const block = this.collisionMap.get(((x + 512) << 20) | ((z + 512) << 10) | (y + 100)) || 
                                  this.collisionMap.get(`${x},${y},${z}`);
                    if (block) {
                        if (typeof block === 'object' && block.boundingBox) {
                            this.candidateBoxes.push(block.boundingBox);
                        } else {
                            const box = this.getPooledBox();
                            box.min.set(x - 0.5, y - 0.5, z - 0.5);
                            box.max.set(x + 0.5, y + 0.5, z + 0.5);
                            this.candidateBoxes.push(box);
                        }
                    }
                }
            }
        }
    }

    let landedOnBlock = false;
    const numCandidates = this.candidateBoxes.length;

    const verticalMovement = this.velocity.y * deltaTime;
    this.player.position.y += verticalMovement;
    this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);

    for (let i = 0; i < numCandidates; i++) {
        const box = this.candidateBoxes[i];

        if (this.playerBox.intersectsBox(box)) {
            if (verticalMovement < 0) { 
                this.player.position.y = box.max.y + halfHeight;
                this.velocity.y = 0;
                this.isOnGround = true;
                this.jumpsRemaining = this.maxJumps;
                this.canJump = true;
                landedOnBlock = true;
            } else if (verticalMovement > 0) { 
                this.player.position.y = box.min.y - halfHeight - epsilon;
                this.velocity.y = 0;
            }
        }
    }
    
    this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);

    const horizontalMovementX = this.velocity.x * deltaTime;
    if (Math.abs(horizontalMovementX) > 0.00001) {
        this.player.position.x += horizontalMovementX;
        this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);

        let collidedX = false;
        let maxStepNeeded = 0;
        let canStepUp = this.isOnGround && this.velocity.y <= 0.05;
        const feetY = this.player.position.y - halfHeight;

        for (let i = 0; i < numCandidates; i++) {
            const box = this.candidateBoxes[i];
            if (box.max.y <= feetY + epsilon || box.min.y >= this.playerBox.max.y - epsilon) continue;

            if (this.playerBox.intersectsBox(box)) {
                collidedX = true;
                const step = box.max.y - feetY;
                if (step > maxStepNeeded) {
                    maxStepNeeded = step;
                }
            }
        }

        if (collidedX) {
            let stepped = false;

            if (canStepUp && maxStepNeeded > 0.01 && maxStepNeeded <= this.maxStepHeight) {
                const targetY = feetY + maxStepNeeded + halfHeight + epsilon;
                this.tempPosition.set(this.player.position.x, targetY, this.player.position.z);
                this.tempBox.setFromCenterAndSize(this.tempPosition, this.playerDimensions);

                let blockedAbove = false;
                for (let i = 0; i < numCandidates; i++) {
                    if (this.tempBox.intersectsBox(this.candidateBoxes[i])) {
                        blockedAbove = true;
                        break;
                    }
                }

                if (!blockedAbove) {
                    const stepDiff = targetY - this.player.position.y;
                    this.player.position.y = targetY;
                    this.playerBox.copy(this.tempBox);
                    stepped = true;
                    this.stepVisualOffset -= stepDiff;
                }
            }

            if (!stepped) {
                for (let i = 0; i < numCandidates; i++) {
                    const box = this.candidateBoxes[i];
                    if (box.max.y <= feetY + epsilon || box.min.y >= this.playerBox.max.y - epsilon) continue;

                    if (this.playerBox.intersectsBox(box)) {
                        if (horizontalMovementX > 0) {
                            this.player.position.x = box.min.x - halfWidth - epsilon;
                        } else if (horizontalMovementX < 0) {
                            this.player.position.x = box.max.x + halfWidth + epsilon;
                        }
                        this.velocity.x = 0;
                        this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);
                        break;
                    }
                }
            }
        }
    }

    const horizontalMovementZ = this.velocity.z * deltaTime;
    if (Math.abs(horizontalMovementZ) > 0.00001) {
        this.player.position.z += horizontalMovementZ;
        this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);

        let collidedZ = false;
        let maxStepNeeded = 0;
        let canStepUp = this.isOnGround && this.velocity.y <= 0.05;
        const feetY = this.player.position.y - halfHeight;

        for (let i = 0; i < numCandidates; i++) {
            const box = this.candidateBoxes[i];
            if (box.max.y <= feetY + epsilon || box.min.y >= this.playerBox.max.y - epsilon) continue;

            if (this.playerBox.intersectsBox(box)) {
                collidedZ = true;
                const step = box.max.y - feetY;
                if (step > maxStepNeeded) {
                    maxStepNeeded = step;
                }
            }
        }

        if (collidedZ) {
            let stepped = false;

            if (canStepUp && maxStepNeeded > 0.01 && maxStepNeeded <= this.maxStepHeight) {
                const targetY = feetY + maxStepNeeded + halfHeight + epsilon;
                this.tempPosition.set(this.player.position.x, targetY, this.player.position.z);
                this.tempBox.setFromCenterAndSize(this.tempPosition, this.playerDimensions);

                let blockedAbove = false;
                for (let i = 0; i < numCandidates; i++) {
                    if (this.tempBox.intersectsBox(this.candidateBoxes[i])) {
                        blockedAbove = true;
                        break;
                    }
                }

                if (!blockedAbove) {
                    const stepDiff = targetY - this.player.position.y;
                    this.player.position.y = targetY;
                    this.playerBox.copy(this.tempBox);
                    stepped = true;
                    this.stepVisualOffset -= stepDiff;
                }
            }

            if (!stepped) {
                for (let i = 0; i < numCandidates; i++) {
                    const box = this.candidateBoxes[i];
                    if (box.max.y <= feetY + epsilon || box.min.y >= this.playerBox.max.y - epsilon) continue;

                    if (this.playerBox.intersectsBox(box)) {
                        if (horizontalMovementZ > 0) {
                            this.player.position.z = box.min.z - halfDepth - epsilon;
                        } else if (horizontalMovementZ < 0) {
                            this.player.position.z = box.max.z + halfDepth + epsilon;
                        }
                        this.velocity.z = 0;
                        this.playerBox.setFromCenterAndSize(this.player.position, this.playerDimensions);
                        break;
                    }
                }
            }
        }
    }

    if (this.player.position.y <= this.groundRestingY + halfHeight) {
        if (!landedOnBlock) {
            this.player.position.y = this.groundRestingY + halfHeight;
            if (!this.isOnGround) {
                this.velocity.y = 0;
                this.isOnGround = true;
                this.jumpsRemaining = this.maxJumps;
                this.canJump = true;
            }
        }
    } else {
        if (!landedOnBlock) {
            this.isOnGround = false;
        }
    }
  }
  
  destroy() { 
      if (this.stepVisualOffset !== 0) {
          this.player.position.y -= this.stepVisualOffset;
          this.stepVisualOffset = 0;
      }
      this.cleanupInput(); 
  }

  setupMobileControls() {
    const jumpButton = document.getElementById('jump-button');
    if (jumpButton) {
        this.handleMobileJumpStart = (e) => {
            e.preventDefault();
            jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump2.png')";
            
            if (this.enabled && this.canJump && this.mode === 'explore') { 
                this.jump();
                this.canJump = false;
            }
        };

        this.handleMobileJumpEnd = (e) => {
            e.preventDefault();
            jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump.png')";
            this.canJump = true;
        };

        jumpButton.addEventListener('touchstart', this.handleMobileJumpStart, { passive: false });
        jumpButton.addEventListener('touchend', this.handleMobileJumpEnd, { passive: false });
        jumpButton.addEventListener('touchcancel', this.handleMobileJumpEnd, { passive: false });

        this.handleMouseJumpStart = () => {
            jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump2.png')";
        };
        this.handleMouseJumpEnd = () => {
            jumpButton.style.backgroundImage = "url('https://assets-hcp.netlify.app/icons/icon-jump.png')";
        };

        jumpButton.addEventListener('mousedown', this.handleMouseJumpStart);
        jumpButton.addEventListener('mouseup', this.handleMouseJumpEnd);
        jumpButton.addEventListener('mouseleave', this.handleMouseJumpEnd);
    }

    const joystickZone = document.getElementById('joystick-zone');
    if (joystickZone) {
        if (this.joystick) {
            this.joystick.destroy();
            this.joystick = null;
        }

        this.joystick = new VirtualJoystick(joystickZone, {
            maxRadius: 76,
            deadzone: 0.15,
            fixed: false,
            onMove: (vector) => {
                if (this.enabled) {
                    this.joystickDirection.set(vector.x, vector.y);
                }
            },
            onEnd: () => {
                this.joystickDirection.set(0, 0);
            }
        });
    }
  }
}

export class ThirdPersonCameraController {
    constructor(camera, target, domElement, collidableObjects, options = {}) {
        this.camera = camera;
        this.target = target;
        this.domElement = domElement;
        
        this.collidableObjects = collidableObjects || [];
        this.raycaster = new THREE.Raycaster();

        this.distance = options.distance || 5;
        this.height = options.height || 0.6;
        this.rotationSpeed = options.rotationSpeed || 0.005;
        this.rotation = 0;
        this.isDragging = false;
        this.mousePosition = { x: 0, y: 0 };
        this.enabled = true;
        this.pitch = 0.45;
        this.minPitch = -Math.PI / 2 + 0.001;
        this.maxPitch = Math.PI / 2 - 0.001;
        this.floorY = options.floorY || 0;
        this.isMobile = false;
        this.cameraTouchId = null;
        this.targetPosition = new THREE.Vector3();
        this.offset = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.cameraPosition = new THREE.Vector3();
        this.activeCollidables = [];
        this.setupControls();
    }

    setIsMobile(isMobile) {
        this.isMobile = isMobile;
        this.cleanupControls();
        this.setupControls();
    }

    reset() {
        this.enabled = true;
        this.isDragging = false;
        this.cameraTouchId = null;
        this.rotation = 0;
        this.pitch = 0.45;
        this.update(); 
    }

    setupControls() {
        this.handleMouseDown = (e) => {
            if (!this.enabled || e.target.closest('.ui-element') || e.target.closest('.panel-modal') || e.target.closest('#bsp-victory-screen') || e.target.closest('#digging-ui-container')) return;
            this.isDragging = true;
            this.mousePosition = { x: e.clientX, y: e.clientY };
        };

        this.handleMouseMove = (e) => {
            if (!this.enabled || !this.isDragging) return;
            const clientX = e.clientX;
            const clientY = e.clientY;
            const deltaX = clientX - this.mousePosition.x;
            const deltaY = clientY - this.mousePosition.y;
            const sensitivity = this.rotationSpeed;
            this.rotation -= deltaX * sensitivity;
            this.pitch += deltaY * sensitivity;
            this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.pitch));
            this.mousePosition = { x: clientX, y: clientY };
        };

        this.handleMouseUp = () => {
            this.isDragging = false;
        };

        this.handleTouchStart = (e) => {
            if (!this.enabled) return;
            for (const touch of e.changedTouches) {
                if (this.cameraTouchId === null && !touch.target.closest('#joystick-zone') && !touch.target.closest('#jump-button') && !touch.target.closest('.ui-element') && !touch.target.closest('#bsp-victory-screen') && !touch.target.closest('#digging-ui-container')) {
                    this.cameraTouchId = touch.identifier;
                    this.isDragging = true;
                    this.mousePosition = { x: touch.clientX, y: touch.clientY };
                    break;
                }
            }
        };

        this.handleTouchMove = (e) => {
            if (!this.enabled || !this.isDragging) return;
            for (const touch of e.changedTouches) {
                if (touch.identifier === this.cameraTouchId) {
                    const clientX = touch.clientX;
                    const clientY = touch.clientY;
                    const deltaX = clientX - this.mousePosition.x;
                    const deltaY = clientY - this.mousePosition.y;
                    const sensitivity = this.rotationSpeed * 2.5;
                    this.rotation -= deltaX * sensitivity;
                    this.pitch += deltaY * sensitivity;
                    this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.pitch));
                    this.mousePosition = { x: clientX, y: clientY };
                    break;
                }
            }
        };

        this.handleTouchEnd = (e) => {
            for (const touch of e.changedTouches) {
                if (touch.identifier === this.cameraTouchId) {
                    this.cameraTouchId = null;
                    this.isDragging = false;
                    break;
                }
            }
        };

        this.domElement.addEventListener('mousedown', this.handleMouseDown);
        document.addEventListener('mousemove', this.handleMouseMove);
        document.addEventListener('mouseup', this.handleMouseUp);
        this.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: true });
        document.addEventListener('touchmove', this.handleTouchMove, { passive: true });
        document.addEventListener('touchend', this.handleTouchEnd, { passive: true });
    }

    cleanupControls() {
        this.domElement.removeEventListener('mousedown', this.handleMouseDown);
        document.removeEventListener('mousemove', this.handleMouseMove);
        document.removeEventListener('mouseup', this.handleMouseUp);
        this.domElement.removeEventListener('touchstart', this.handleTouchStart);
        document.removeEventListener('touchmove', this.handleTouchMove);
        document.removeEventListener('touchend', this.handleTouchEnd);
    }

    update() {
        if (!this.enabled || !this.target) return 0;
        
        let currentDistance = this.distance;
        const targetHeight = this.height; 
        
        const targetPosition = this.targetPosition.set(
            this.target.position.x, 
            this.target.position.y + targetHeight, 
            this.target.position.z
        );
        
        const horizontalDistance = currentDistance * Math.cos(this.pitch);
        const verticalDistance = currentDistance * Math.sin(this.pitch);
        
        const offset = this.offset.set(
            Math.sin(this.rotation) * horizontalDistance, 
            verticalDistance, 
            Math.cos(this.rotation) * horizontalDistance
        );
        
        const idealCameraPosition = this.cameraPosition.copy(targetPosition).add(offset);

        const direction = this.direction.subVectors(idealCameraPosition, targetPosition).normalize();
        this.raycaster.set(targetPosition, direction);
        this.raycaster.far = currentDistance;
        
        this.activeCollidables.length = 0;
        const cutoff = currentDistance + 2.0;
        for (let i = 0; i < this.collidableObjects.length; i++) {
            const obj = this.collidableObjects[i];
            if (obj.position && obj.position.distanceTo(targetPosition) <= cutoff + 10.0) {
                this.activeCollidables.push(obj);
            } else if (!obj.position) {
                this.activeCollidables.push(obj);
            }
        }
        
        const testList = this.activeCollidables.length > 0 ? this.activeCollidables : this.collidableObjects;
        const intersects = this.raycaster.intersectObjects(testList, false);
        
        if (intersects.length > 0) {
            currentDistance = Math.max(0.5, intersects[0].distance - 0.2);
            
            const newH = currentDistance * Math.cos(this.pitch);
            const newV = currentDistance * Math.sin(this.pitch);
            
            offset.set(
                Math.sin(this.rotation) * newH,
                newV,
                Math.cos(this.rotation) * newH
            );
        }

        const cameraFloorClearance = 0.5;
        const finalCameraPos = this.cameraPosition.copy(targetPosition).add(offset);
        
        if (finalCameraPos.y < this.floorY + cameraFloorClearance) {
            const newVerticalDistance = this.floorY + cameraFloorClearance - targetPosition.y;
            if (Math.abs(Math.sin(this.pitch)) > 0.1) {
                 const distForFloor = newVerticalDistance / Math.sin(this.pitch);
                 const hForFloor = distForFloor * Math.cos(this.pitch);
                 
                 offset.set(
                    Math.sin(this.rotation) * hForFloor,
                    newVerticalDistance,
                    Math.cos(this.rotation) * hForFloor
                 );
            }
        }
        
        this.camera.position.copy(targetPosition).add(offset);
        this.camera.lookAt(targetPosition);
        
        return this.rotation;
    }

    destroy() {
        this.cleanupControls();
    }
}