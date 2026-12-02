/* ==========================================================================
   game.js - Main Loop, 2D Illuminated Manuscript Renderer & Pointer Controls
   ========================================================================== */
(function (root) {
  'use strict';

  const WORLD_W = 1200;
  const WORLD_H = 720;

  class ChronicleGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.menuCanvas = document.getElementById('menu-bg-canvas');
      this.menuCtx = this.menuCanvas ? this.menuCanvas.getContext('2d') : null;

      this.audio = root.Chronicle.Audio;
      this.settings = root.Chronicle.Save.load().settings;
      this.audio.applySettings(this.settings);

      this.ui = new root.Chronicle.UI(this);
      this.ui.refreshMenuStats();
      this.ui.syncSettingsUI();

      this.world = null;
      this.currentLevelId = 1;
      this.paused = false;
      this.inGame = false;

      // Camera / Viewport Transform
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.baseScale = 1;
      this.baseOffsetX = 0;
      this.baseOffsetY = 0;

      // Pointer state for touch & mouse aiming / pan / pinch
      this.pointers = new Map();
      this.dragMode = null; // 'aim' | 'pan' | 'pinch'
      this.pinchStartDist = 0;
      this.pinchStartZoom = 1;
      this.lastPanPoint = null;
      this.lastAimAngle = 0;

      // Procedural parchment texture cache
      this.parchmentPattern = null;
      this.animTime = 0;
      this.lastFrameTime = performance.now();

      this._bindViewportAndInput();
      this._startLoop();
    }

    applySettings(next) {
      this.settings = next;
      this.audio.applySettings(next);
    }

    startLevel(levelId) {
      const levels = root.Chronicle.Levels;
      const lvl = levels.find(l => l.id === levelId) || levels[0];
      this.currentLevelId = lvl.id;
      root.Chronicle.Save.setLastPlayedLevel(lvl.id);

      this.world = new root.Chronicle.PuzzleSys.PuzzleWorld(lvl, {
        Resources: root.Chronicle.Resources,
        TheodoliteSys: root.Chronicle.TheodoliteSys,
        LaserSys: root.Chronicle.LaserSys,
        ConveyorSys: root.Chronicle.ConveyorSys
      });
      this.world.updateSightPreview();

      this.paused = false;
      this.inGame = true;
      this.ui.hideAllOverlays();
      this.ui.showScreen('game');
      this.resetViewport();
      this.ui.updateHUD(this.world);
      this.ui.showToast(`Folio ${lvl.roman}: ${lvl.title}`, 'info');
    }

    restartCurrentLevel() {
      this.startLevel(this.currentLevelId);
    }

    startNextLevel() {
      const nextId = Math.min(root.Chronicle.Levels.length, this.currentLevelId + 1);
      this.startLevel(nextId);
    }

    togglePause(forceState) {
      if (!this.inGame || !this.world || this.world.state !== 'playing') return;
      this.paused = typeof forceState === 'boolean' ? forceState : !this.paused;
      if (this.paused) {
        this.ui.showOverlay('pause', this.world.level);
      } else {
        this.ui.hideAllOverlays();
      }
    }

    exitToMenu(targetScreen = 'menu') {
      this.inGame = false;
      this.paused = false;
      this.ui.hideAllOverlays();
      this.ui.showScreen(targetScreen);
    }

    nudgeAim(deltaDeg) {
      if (!this.world || this.paused || this.world.state !== 'playing') return;
      const theo = this.world.getActiveTheodolite();
      if (!theo) return;
      theo.rotateBy(deltaDeg);
      this.world.updateSightPreview();
      this.audio.playGearTick();
      this.ui.updateHUD(this.world);
    }

    handleActivate() {
      if (!this.world || this.paused || this.world.state !== 'playing') return;
      this.audio.init();
      const res = this.world.activateTheodolite();
      if (res.ok) {
        if (res.action === 'viaduct_built') {
          this.audio.playLaserConstruct();
        } else {
          this.audio.playTheodoliteActivate();
        }
        if (res.reversedCount > 0) {
          setTimeout(() => this.audio.playConveyorReverse(), 130);
          this.ui.showToast(res.reason, 'success');
        } else {
          this.ui.showToast(res.reason, 'success');
        }
      } else {
        this.audio.playReject();
        this.ui.showToast(res.reason, 'error');
      }
      this.ui.updateHUD(this.world);
    }

    handleRestoreInk() {
      if (!this.world || this.paused || this.world.state !== 'playing') return;
      this.audio.init();
      const res = this.world.restoreMostCriticalInk();
      if (res.ok) {
        this.audio.playInkRestore();
        this.ui.showToast(res.reason, 'success');
      } else {
        this.audio.playReject();
        this.ui.showToast(res.reason, 'error');
      }
      this.ui.updateHUD(this.world);
    }

    adjustZoom(factor) {
      this.zoom = Math.max(0.8, Math.min(2.4, this.zoom * factor));
      this._clampPan();
    }

    resetViewport() {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    }

    _clampPan() {
      const maxPanX = 360 * this.zoom;
      const maxPanY = 220 * this.zoom;
      this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
      this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));
    }

    _screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const scale = this.baseScale * this.zoom;
      const wx = (sx - this.baseOffsetX - this.panX) / scale;
      const wy = (sy - this.baseOffsetY - this.panY) / scale;
      return { x: wx, y: wy, sx, sy };
    }

    _bindViewportAndInput() {
      const resize = () => {
        if (this.canvas) {
          const rect = this.canvas.parentElement.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
          this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
          this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const scaleX = rect.width / WORLD_W;
          const scaleY = rect.height / WORLD_H;
          this.baseScale = Math.min(scaleX, scaleY);
          this.baseOffsetX = (rect.width - WORLD_W * this.baseScale) / 2;
          this.baseOffsetY = (rect.height - WORLD_H * this.baseScale) / 2;
        }
        if (this.menuCanvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          this.menuCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
          this.menuCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
          this.menuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      };

      window.addEventListener('resize', resize);
      setTimeout(resize, 20);

      // Keyboard shortcuts for desktop convenience (optional; touch never needs keyboard)
      window.addEventListener('keydown', e => {
        if (!this.inGame) return;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') this.nudgeAim(-1);
        else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') this.nudgeAim(1);
        else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.handleActivate();
        } else if (e.key === 'Escape') {
          this.togglePause();
        }
      });

      if (!this.canvas) return;

      // Wheel zoom on desktop
      this.canvas.addEventListener('wheel', e => {
        if (!this.inGame) return;
        e.preventDefault();
        this.adjustZoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
      }, { passive: false });

      this.canvas.addEventListener('pointerdown', e => {
        if (!this.inGame || !this.world || this.paused) return;
        this.audio.init();
        this.canvas.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.pointers.size === 2) {
          const pts = Array.from(this.pointers.values());
          this.dragMode = 'pinch';
          this.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this.pinchStartZoom = this.zoom;
          this.lastPanPoint = {
            x: (pts[0].x + pts[1].x) / 2,
            y: (pts[0].y + pts[1].y) / 2
          };
          return;
        }

        const wpt = this._screenToWorld(e.clientX, e.clientY);

        // Check tap on another Theodolite to select it
        for (let i = 0; i < this.world.theodolites.length; i++) {
          const t = this.world.theodolites[i];
          if (Math.hypot(wpt.x - t.x, wpt.y - t.y) <= 38 && i !== this.world.activeTheodoliteIndex) {
            this.world.selectTheodolite(i);
            this.audio.playGearTick();
            this.ui.showToast(`Selected ${t.name}`, 'info');
            this.ui.updateHUD(this.world);
            return;
          }
        }

        // Check tap directly on a fading Ink Zone (when below 75%) to restore it!
        for (const z of this.world.inkZones) {
          if (z.inkLevel < 75 && wpt.x >= z.x && wpt.x <= z.x + z.w && wpt.y >= z.y && wpt.y <= z.y + z.h) {
            const res = this.world.restoreInkZoneAt(wpt.x, wpt.y);
            if (res) {
              if (res.ok) {
                this.audio.playInkRestore();
                this.ui.showToast(res.reason, 'success');
              } else {
                this.audio.playReject();
                this.ui.showToast(res.reason, 'error');
              }
              this.ui.updateHUD(this.world);
              return;
            }
          }
        }

        // Aim active theodolite if near instrument or at default zoom; pan if zoomed in and dragging empty area
        const theo = this.world.getActiveTheodolite();
        const distToTheo = theo ? Math.hypot(wpt.x - theo.x, wpt.y - theo.y) : 9999;
        if (this.zoom > 1.05 && distToTheo > 170) {
          this.dragMode = 'pan';
          this.lastPanPoint = { x: e.clientX, y: e.clientY };
        } else {
          this.dragMode = 'aim';
          if (theo) {
            theo.aimAtPoint(wpt.x, wpt.y);
            this.lastAimAngle = theo.angleDeg;
            this.world.updateSightPreview();
            this.ui.updateHUD(this.world);
          }
        }
      });

      this.canvas.addEventListener('pointermove', e => {
        if (!this.inGame || !this.world || this.paused) return;
        if (!this.pointers.has(e.pointerId)) return;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.dragMode === 'pinch' && this.pointers.size >= 2) {
          const pts = Array.from(this.pointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (this.pinchStartDist > 10) {
            this.zoom = Math.max(0.8, Math.min(2.4, this.pinchStartZoom * (dist / this.pinchStartDist)));
          }
          const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
          if (this.lastPanPoint) {
            this.panX += mid.x - this.lastPanPoint.x;
            this.panY += mid.y - this.lastPanPoint.y;
            this._clampPan();
          }
          this.lastPanPoint = mid;
          return;
        }

        if (this.dragMode === 'pan' && this.lastPanPoint) {
          this.panX += e.clientX - this.lastPanPoint.x;
          this.panY += e.clientY - this.lastPanPoint.y;
          this._clampPan();
          this.lastPanPoint = { x: e.clientX, y: e.clientY };
          return;
        }

        if (this.dragMode === 'aim') {
          const wpt = this._screenToWorld(e.clientX, e.clientY);
          const theo = this.world.getActiveTheodolite();
          if (theo) {
            theo.aimAtPoint(wpt.x, wpt.y);
            if (Math.abs(theo.angleDeg - this.lastAimAngle) >= 2.5) {
              this.lastAimAngle = theo.angleDeg;
              this.audio.playGearTick();
            }
            this.world.updateSightPreview();
            this.ui.updateHUD(this.world);
          }
        }
      });

      const endPointer = e => {
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2 && this.dragMode === 'pinch') {
          this.dragMode = null;
          this.lastPanPoint = null;
        } else if (this.pointers.size === 0) {
          this.dragMode = null;
        }
      };

      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', endPointer);
    }

    _startLoop() {
      const frame = now => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
        this.lastFrameTime = now;
        this.animTime += dt;

        if (this.inGame && this.world) {
          if (!this.paused && this.world.state === 'playing') {
            this.world.update(dt);
            this._processWorldEvents();
            this.ui.updateHUD(this.world);
          }
          this._renderGame();
        } else {
          this._renderMenuBg();
        }

        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    _processWorldEvents() {
      while (this.world.events.length > 0) {
        const ev = this.world.events.shift();
        if (ev.type === 'ink_warning') {
          this.audio.playInkWarning();
          this.ui.showToast(`Warning: ${ev.zone.name} ink is fading!`, 'error');
        } else if (ev.type === 'resource_collect') {
          this.audio.playResourceCollect();
          this.ui.showToast('Depot supplies salvaged!', 'success');
        } else if (ev.type === 'cargo_delivered') {
          this.audio.playResourceCollect();
          this.ui.showToast('Cargo delivered to Sanctuary!', 'success');
        } else if (ev.type === 'level_won') {
          this.audio.playVictory();
          const summary = this.world.computeScoreSummary();
          root.Chronicle.Save.recordLevelCompletion(
            this.world.level.id,
            summary.total,
            summary.stars,
            summary.timeSec,
            root.Chronicle.Levels.length
          );
          this.ui.showOverlay('win', {
            levelId: this.world.level.id,
            roman: this.world.level.roman,
            summary
          });
        } else if (ev.type === 'level_lost') {
          this.audio.playFail();
          this.ui.showOverlay('lose', { reason: ev.reason });
        }
      }
    }

    /* ======================================================================
       RENDERING: ANIMATED MENU BACKGROUND
       ====================================================================== */
    _renderMenuBg() {
      const ctx = this.menuCtx;
      if (!ctx) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Aged parchment vignette backdrop
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, '#51341f');
      grad.addColorStop(0.6, '#2f1c10');
      grad.addColorStop(1, '#150c06');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Slowly rotating astrolabe & brass gear rings behind menu card
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.strokeStyle = 'rgba(201, 151, 44, 0.2)';
      ctx.lineWidth = 2;

      const r1 = Math.min(w, h) * 0.36;
      const r2 = Math.min(w, h) * 0.44;
      ctx.save();
      ctx.rotate(this.animTime * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r1, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r1 - 8), Math.sin(a) * (r1 - 8));
        ctx.lineTo(Math.cos(a) * (r1 + 8), Math.sin(a) * (r1 + 8));
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(-this.animTime * 0.05);
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    /* ======================================================================
       RENDERING: 2D ILLUMINATED MANUSCRIPT WORLD
       ====================================================================== */
    _renderGame() {
      const ctx = this.ctx;
      const world = this.world;
      if (!ctx || !world) return;

      const rect = this.canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Outer dark wood table border
      ctx.fillStyle = '#24140a';
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.translate(this.baseOffsetX + this.panX, this.baseOffsetY + this.panY);
      const scale = this.baseScale * this.zoom;
      ctx.scale(scale, scale);

      this._drawManuscriptBackdrop(ctx, world);
      this._drawInkZones(ctx, world);
      this._drawChasm(ctx, world);
      this._drawPlatforms(ctx, world);
      this._drawObstaclesAndStoppers(ctx, world);
      this._drawConveyors(ctx, world);
      this._drawDestinationsAndDepots(ctx, world);
      this._drawViaducts(ctx, world);
      this._drawSocketsAndSeals(ctx, world);
      this._drawCargo(ctx, world);
      this._drawSightPreview(ctx, world);
      this._drawTheodolites(ctx, world);
      this._drawParticles(ctx, world);
      this._drawMarginaliaFrame(ctx, world);

      ctx.restore();
    }

    _drawManuscriptBackdrop(ctx, world) {
      const w = WORLD_W;
      const h = WORLD_H;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#f2e3be');
      bg.addColorStop(0.55, '#e2c993');
      bg.addColorStop(1, '#c39f64');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Faint ruled drafting grid lines (medieval architectural vellum lines)
      ctx.strokeStyle = 'rgba(114, 82, 54, 0.11)';
      ctx.lineWidth = 1;
      for (let x = 60; x < w; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, h - 24);
        ctx.stroke();
      }
      for (let y = 60; y < h; y += 60) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }

      // Faint decorative compass rose in upper sky
      ctx.save();
      ctx.translate(w * 0.5, 130);
      ctx.strokeStyle = 'rgba(122, 31, 36, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawChasm(ctx, world) {
      const grad = ctx.createLinearGradient(0, 560, 0, WORLD_H);
      grad.addColorStop(0, 'rgba(44, 26, 14, 0)');
      grad.addColorStop(0.55, 'rgba(34, 18, 9, 0.65)');
      grad.addColorStop(1, 'rgba(18, 9, 4, 0.94)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 560, WORLD_W, WORLD_H - 560);
    }

    _drawInkZones(ctx, world) {
      for (const z of world.inkZones) {
        const pct = z.inkLevel / 100;
        const fadedOut = z.isFadedOut();
        const warn = z.isWarning();

        ctx.save();
        ctx.fillStyle = fadedOut
          ? 'rgba(122, 31, 36, 0.14)'
          : warn
            ? `rgba(180, 90, 20, ${0.12 + Math.sin(this.animTime * 6) * 0.05})`
            : `rgba(44, 26, 14, ${0.06 + pct * 0.08})`;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        ctx.strokeStyle = fadedOut
          ? 'rgba(166, 43, 49, 0.7)'
          : warn
            ? 'rgba(201, 122, 22, 0.85)'
            : `rgba(44, 26, 14, ${0.25 + pct * 0.6})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(z.x, z.y, z.w, z.h);
        ctx.setLineDash([]);

        // Marginalia rune label
        ctx.font = 'bold 12px Georgia, serif';
        ctx.fillStyle = fadedOut ? '#7a1f24' : '#3a2212';
        ctx.textAlign = 'center';
        const statusTxt = fadedOut ? 'INK FADED (TAP TO RESTORE)' : `${z.name}: ${Math.round(z.inkLevel)}%`;
        ctx.fillText(statusTxt, z.x + z.w / 2, z.y - 6);
        ctx.restore();
      }
    }

    _drawPlatforms(ctx, world) {
      for (const p of world.platforms) {
        ctx.save();
        // Stone masonry body
        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        grad.addColorStop(0, '#9b8667');
        grad.addColorStop(0.2, '#7d684c');
        grad.addColorStop(1, '#4b3b27');
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Masonry block lines
        ctx.strokeStyle = 'rgba(34, 20, 10, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        for (let row = p.y + 24; row < p.y + p.h - 10; row += 24) {
          ctx.beginPath();
          ctx.moveTo(p.x, row);
          ctx.lineTo(p.x + p.w, row);
          ctx.stroke();
        }

        // Top stone coping ledge
        ctx.fillStyle = '#baa37d';
        ctx.fillRect(p.x - 3, p.y, p.w + 6, 10);
        ctx.strokeStyle = '#3c2918';
        ctx.strokeRect(p.x - 3, p.y, p.w + 6, 10);

        if (p.label) {
          ctx.font = 'italic 12px Georgia, serif';
          ctx.fillStyle = 'rgba(244, 232, 201, 0.85)';
          ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x + p.w / 2, p.y + 30);
        }
        ctx.restore();
      }
    }

    _drawObstaclesAndStoppers(ctx, world) {
      for (const obs of world.obstacles) {
        ctx.save();
        ctx.fillStyle = '#4e3c2b';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#24140a';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        // Cross-hatching stone monolith
        ctx.strokeStyle = 'rgba(244, 232, 201, 0.16)';
        ctx.beginPath();
        ctx.moveTo(obs.x + 4, obs.y + 4);
        ctx.lineTo(obs.x + obs.w - 4, obs.y + obs.h - 4);
        ctx.moveTo(obs.x + obs.w - 4, obs.y + 4);
        ctx.lineTo(obs.x + 4, obs.y + obs.h - 4);
        ctx.stroke();
        ctx.restore();
      }

      for (const st of world.stoppers) {
        ctx.save();
        ctx.fillStyle = '#685239';
        ctx.fillRect(st.x, st.y, st.w, st.h);
        ctx.strokeStyle = '#2c1a0e';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(st.x, st.y, st.w, st.h);
        ctx.restore();
      }
    }

    _drawConveyors(ctx, world) {
      for (const c of world.conveyorSystem.conveyors) {
        ctx.save();
        // Track bed
        ctx.fillStyle = c.reverseFlash > 0 ? '#a62b31' : '#5b3c1b';
        ctx.fillRect(c.x, c.y - 4, c.w, c.h);
        ctx.strokeStyle = '#2c1a0e';
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x, c.y - 4, c.w, c.h);

        // Moving brass chevrons showing exact direction
        ctx.save();
        ctx.beginPath();
        ctx.rect(c.x + 2, c.y - 3, c.w - 4, c.h - 2);
        ctx.clip();
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 2.2;
        const step = 24;
        for (let x = c.x - step + c.beltOffset; x < c.x + c.w + step; x += step) {
          const midY = c.y + c.h / 2 - 4;
          ctx.beginPath();
          if (c.direction === 1) {
            ctx.moveTo(x - 5, midY - 4);
            ctx.lineTo(x + 3, midY);
            ctx.lineTo(x - 5, midY + 4);
          } else {
            ctx.moveTo(x + 5, midY - 4);
            ctx.lineTo(x - 3, midY);
            ctx.lineTo(x + 5, midY + 4);
          }
          ctx.stroke();
        }
        ctx.restore();

        // End gear wheels
        this._drawGear(ctx, c.x + 8, c.y + 5, 9, 6, c.gearPhase, '#b9832e');
        this._drawGear(ctx, c.x + c.w - 8, c.y + 5, 9, 6, c.gearPhase, '#b9832e');
        ctx.restore();
      }
    }

    _drawDestinationsAndDepots(ctx, world) {
      for (const dep of world.depots) {
        if (dep.collected) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(201, 151, 44, 0.25)';
        ctx.fillRect(dep.x, dep.y, dep.w, dep.h);
        ctx.strokeStyle = '#c9972c';
        ctx.lineWidth = 2;
        ctx.strokeRect(dep.x, dep.y, dep.w, dep.h);
        ctx.font = 'bold 11px Georgia, serif';
        ctx.fillStyle = '#4f331d';
        ctx.textAlign = 'center';
        ctx.fillText('DEPOT', dep.x + dep.w / 2, dep.y - 5);
        ctx.fillText('✦', dep.x + dep.w / 2, dep.y + dep.h / 2 + 4);
        ctx.restore();
      }

      for (const d of world.destinations) {
        ctx.save();
        // Medieval sanctuary archway
        const cx = d.x + d.w / 2;
        ctx.fillStyle = '#3c7548';
        ctx.beginPath();
        ctx.roundRect(d.x, d.y + 12, d.w, d.h - 12, 4);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, d.y + 16, d.w * 0.42, Math.PI, 0);
        ctx.fill();

        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(d.x, d.y + 12, d.w, d.h - 12);

        ctx.font = 'bold 11px Georgia, serif';
        ctx.fillStyle = '#fff3d1';
        ctx.textAlign = 'center';
        ctx.fillText(d.label || 'SANCTUARY', cx, d.y + d.h * 0.62);
        ctx.restore();
      }
    }

    _drawViaducts(ctx, world) {
      for (const v of world.viaducts) {
        const curX = v.x1 + (v.x2 - v.x1) * v.buildAnim;
        const curY = v.y1 + (v.y2 - v.y1) * v.buildAnim;
        ctx.save();
        // Outer golden aura
        ctx.strokeStyle = 'rgba(255, 217, 102, 0.38)';
        ctx.lineWidth = 16;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(v.x1, v.y1);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        // Main luminous bridge beam
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(v.x1, v.y1);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        // Ornamental underside truss line
        ctx.strokeStyle = '#b9832e';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(v.x1, v.y1 + 7);
        ctx.lineTo(curX, curY + 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    _drawSocketsAndSeals(ctx, world) {
      // Bridge Sockets
      for (const s of world.sockets) {
        const inkZone = root.Chronicle.LaserSys.findInkZoneForTarget(s, world.inkZones);
        const hiddenHint = inkZone && inkZone.isCriticallyFaded();
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
        ctx.fillStyle = s.connected ? '#3c7548' : (hiddenHint ? '#6f5a44' : '#c9972c');
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = s.connected ? '#ffd966' : '#2c1a0e';
        ctx.stroke();

        if (!s.connected && !hiddenHint) {
          const pulse = 15 + Math.sin(this.animTime * 4) * 3;
          ctx.beginPath();
          ctx.arc(s.x, s.y, pulse, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 217, 102, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Chronicle Seals (for gear cycle calibration)
      for (const seal of world.seals) {
        const inkZone = root.Chronicle.LaserSys.findInkZoneForTarget(seal, world.inkZones);
        const hiddenHint = inkZone && inkZone.isCriticallyFaded();
        ctx.save();
        ctx.translate(seal.x, seal.y);
        ctx.rotate(this.animTime * 0.6);
        ctx.fillStyle = seal.flashTimer > 0 ? '#ffd966' : (hiddenHint ? '#7d684c' : '#8f2429');
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 16 : 10;
          const a = (Math.PI * 2 * i) / 8;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawCargo(ctx, world) {
      for (const c of world.cargo) {
        if (c.delivered || c.lost) continue;
        ctx.save();
        ctx.translate(c.x, c.y);
        if (c.kind === 'orb') {
          ctx.rotate(c.rotation);
          const grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, c.w / 2);
          grad.addColorStop(0, '#fff5ba');
          grad.addColorStop(0.6, '#d99e26');
          grad.addColorStop(1, '#7a520c');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, c.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#2c1a0e';
          ctx.lineWidth = 2;
          ctx.stroke();
          // Meridian cross
          ctx.beginPath();
          ctx.moveTo(-c.w / 2 + 3, 0);
          ctx.lineTo(c.w / 2 - 3, 0);
          ctx.stroke();
        } else {
          const hw = c.w / 2;
          const hh = c.h / 2;
          ctx.fillStyle = c.kind === 'ink_vial' ? '#2c5234' : c.kind === 'material_crate' ? '#7b5835' : '#9c6e26';
          ctx.fillRect(-hw, -hh, c.w, c.h);
          ctx.strokeStyle = '#2c1a0e';
          ctx.lineWidth = 2;
          ctx.strokeRect(-hw, -hh, c.w, c.h);
          // Brass corner bands
          ctx.strokeStyle = '#ffd966';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-hw + 3, -hh + 3, c.w - 6, c.h - 6);
        }
        ctx.restore();
      }
    }

    _drawSightPreview(ctx, world) {
      const theo = world.getActiveTheodolite();
      const sight = world.lastSight;
      if (!theo || !sight) return;

      const showHints = this.settings.showHints !== false;
      ctx.save();

      // Sight color by alignment status
      let color = 'rgba(255, 224, 120, 0.55)';
      if (sight.status === 'valid_socket') color = 'rgba(72, 214, 118, 0.9)';
      else if (sight.status === 'valid_seal') color = 'rgba(255, 200, 50, 0.9)';
      else if (sight.status === 'blocked' || sight.status === 'ink_faded' || sight.status === 'insufficient_resources') {
        color = 'rgba(205, 55, 62, 0.8)';
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = (sight.status === 'valid_socket' || sight.status === 'valid_seal') ? 3 : 2;
      if (showHints) ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(theo.x, theo.y);
      ctx.lineTo(sight.endX, sight.endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reticle at hit point
      if (sight.status !== 'miss') {
        ctx.beginPath();
        ctx.arc(sight.endX, sight.endY, 10, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTheodolites(ctx, world) {
      for (let i = 0; i < world.theodolites.length; i++) {
        const t = world.theodolites[i];
        const isActive = i === world.activeTheodoliteIndex;
        ctx.save();
        ctx.translate(t.x, t.y);

        // Active halo
        if (isActive) {
          ctx.beginPath();
          ctx.arc(0, 0, 30, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 217, 102, 0.55)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Flash rings on activation/reject
        if (t.flashTimer > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, 34 + (0.55 - t.flashTimer) * 40, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 217, 102, ${t.flashTimer})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        if (t.rejectTimer > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, 34, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(180, 40, 45, ${t.rejectTimer * 2})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Brass pedestal tripod
        ctx.strokeStyle = '#5e3f10';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-14, 18);
        ctx.moveTo(0, 0);
        ctx.lineTo(14, 18);
        ctx.stroke();

        // Protractor arc
        ctx.beginPath();
        ctx.arc(0, 0, 22, t.minAngle * (Math.PI / 180), t.maxAngle * (Math.PI / 180));
        ctx.strokeStyle = 'rgba(153, 108, 35, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Mechanical brass gear
        this._drawGear(ctx, 0, 0, 14, 8, t.gearRotation, isActive ? '#d9a438' : '#9d7632');

        // Rotating transit scope barrel
        ctx.save();
        ctx.rotate(t.getAngleRad());
        ctx.fillStyle = '#b9832e';
        ctx.strokeStyle = '#2c1a0e';
        ctx.lineWidth = 2;
        ctx.fillRect(-14, -5, 36, 10);
        ctx.strokeRect(-14, -5, 36, 10);

        // Glowing golden objective lens
        ctx.fillStyle = '#ffd966';
        ctx.fillRect(19, -4, 5, 8);
        ctx.restore();

        // Center pivot jewel
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#7a1f24';
        ctx.fill();
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawGear(ctx, x, y, radius, teeth, angle, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#2c1a0e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const total = teeth * 2;
      for (let i = 0; i < total; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.72;
        const a = (Math.PI * 2 * i) / total;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawParticles(ctx, world) {
      for (const p of world.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawMarginaliaFrame(ctx, world) {
      ctx.save();
      ctx.strokeStyle = '#7a5223';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, WORLD_W - 16, WORLD_H - 16);
      ctx.strokeStyle = '#c9972c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 14, WORLD_W - 28, WORLD_H - 28);

      // Folio stamp in top-left margin
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = '#7a1f24';
      ctx.textAlign = 'left';
      ctx.fillText(`FOLIO ${world.level.roman} • ${world.level.title.toUpperCase()}`, 26, 36);
      ctx.restore();
    }
  }

  // Bootstrap when DOM is ready in browser
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
      root.Chronicle.GameInstance = new ChronicleGame();
    });
  }

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.GameClass = ChronicleGame;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChronicleGame;
  }
})(typeof window !== 'undefined' ? window : globalThis);
