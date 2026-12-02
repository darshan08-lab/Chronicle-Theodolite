/* ==========================================================================
   ui.js - Menus, HUD, Overlays, Settings & Responsive Controls Binding
   ========================================================================== */
(function (root) {
  'use strict';

  class UIController {
    constructor(app) {
      this.app = app;
      this.returnScreenFromSettings = 'menu';
      this.toastTimer = null;
      this.landscapeDismissed = false;
      this.cacheElements();
      this.bindEvents();
    }

    cacheElements() {
      const $ = id => document.getElementById(id);
      this.screens = {
        menu: $('screen-menu'),
        levels: $('screen-levels'),
        howto: $('screen-howto'),
        settings: $('screen-settings'),
        credits: $('screen-credits'),
        game: $('screen-game')
      };

      this.transition = $('page-transition');
      this.btnContinue = $('btn-continue-journey');
      this.menuProgressSummary = $('menu-progress-summary');
      this.levelGrid = $('level-grid');
      this.levelsTotalStars = $('levels-total-stars');

      // Settings
      this.optSfxVol = $('opt-sfx-vol');
      this.valSfxVol = $('val-sfx-vol');
      this.optMusicVol = $('opt-music-vol');
      this.valMusicVol = $('val-music-vol');
      this.optMute = $('opt-mute');
      this.optHints = $('opt-hints');
      this.optLandscapeTip = $('opt-landscape-tip');
      this.btnResetSave = $('btn-reset-save');
      this.resetConfirmMsg = $('reset-confirm-msg');

      // HUD Top
      this.hudLevelNum = $('hud-level-num');
      this.hudLevelName = $('hud-level-name');
      this.hudActWidget = $('hud-activation-widget');
      this.hudActCount = $('hud-act-count');
      this.hudActPips = $('hud-act-pips');
      this.hudNextActBanner = $('hud-next-act-banner');
      this.hudConvDir = $('hud-conv-dir');
      this.hudInkPill = $('hud-ink-pill');
      this.hudInkBar = $('hud-ink-bar');
      this.hudInkPct = $('hud-ink-pct');
      this.hudTimerPill = $('hud-timer-pill');
      this.hudTimerVal = $('hud-timer-val');

      this.resEls = {
        seals: $('res-seals'),
        energy: $('res-energy'),
        brass: $('res-brass'),
        material: $('res-material'),
        ink: $('res-ink')
      };

      this.hudObjective = $('hud-objective');
      this.hudProgress = $('hud-progress');
      this.landscapeTip = $('landscape-tip-banner');

      // HUD Bottom
      this.theoSwitcher = $('theodolite-switcher');
      this.hudTheoName = $('hud-theo-name');
      this.hudAimAngle = $('hud-aim-angle');
      this.hudTargetStatus = $('hud-target-status');
      this.btnRestoreInk = $('btn-restore-ink');
      this.btnActivate = $('btn-activate-theo');
      this.btnActivateCost = $('btn-activate-cost');
      this.gameToast = $('game-toast');

      // Overlays
      this.overlayPause = $('overlay-pause');
      this.pauseSubtitle = $('pause-level-subtitle');
      this.overlayWin = $('overlay-win');
      this.winTitle = $('win-title');
      this.winStars = $('win-stars');
      this.winBreakdown = $('win-breakdown');
      this.btnNextLevel = $('btn-next-level');
      this.overlayLose = $('overlay-lose');
      this.loseReason = $('lose-reason');
    }

    bindEvents() {
      const click = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };

      // Menu buttons
      click('btn-start-journey', () => {
        this.app.audio.init();
        this.app.audio.startAmbience();
        this.app.startLevel(1);
      });

      click('btn-continue-journey', () => {
        this.app.audio.init();
        this.app.audio.startAmbience();
        const save = root.Chronicle.Save.load();
        const target = Math.min(save.lastPlayedLevel || save.unlockedLevel || 1, root.Chronicle.Levels.length);
        this.app.startLevel(target);
      });

      click('btn-level-select', () => {
        this.app.audio.init();
        this.renderLevelSelect();
        this.showScreen('levels');
      });

      click('btn-how-to-play', () => {
        this.app.audio.init();
        this.showScreen('howto');
      });

      click('btn-settings', () => {
        this.app.audio.init();
        this.returnScreenFromSettings = 'menu';
        this.syncSettingsUI();
        this.showScreen('settings');
      });

      click('btn-credits', () => {
        this.app.audio.init();
        this.showScreen('credits');
      });

      document.querySelectorAll('.btn-back').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.id === 'btn-settings-back' ? this.returnScreenFromSettings : (btn.dataset.nav || 'menu');
          this.showScreen(target);
          if (target === 'game') {
            this.app.paused = true;
            this.showOverlay('pause');
          }
        });
      });

      // Settings controls
      const updateAudioSettings = () => {
        const sfxVolume = Number(this.optSfxVol.value) / 100;
        const musicVolume = Number(this.optMusicVol.value) / 100;
        const muted = this.optMute.checked;
        this.valSfxVol.textContent = `${this.optSfxVol.value}%`;
        this.valMusicVol.textContent = `${this.optMusicVol.value}%`;
        const next = root.Chronicle.Save.updateSettings({
          sfxVolume,
          musicVolume,
          muted,
          showHints: this.optHints.checked,
          showLandscapeTip: this.optLandscapeTip.checked
        });
        this.app.applySettings(next);
      };

      this.optSfxVol.addEventListener('input', updateAudioSettings);
      this.optMusicVol.addEventListener('input', updateAudioSettings);
      this.optMute.addEventListener('change', updateAudioSettings);
      this.optHints.addEventListener('change', updateAudioSettings);
      this.optLandscapeTip.addEventListener('change', updateAudioSettings);

      let resetArmed = false;
      this.btnResetSave.addEventListener('click', () => {
        if (!resetArmed) {
          resetArmed = true;
          this.resetConfirmMsg.textContent = 'Tap again to confirm erasing all saved folios.';
          setTimeout(() => {
            resetArmed = false;
            this.resetConfirmMsg.textContent = '';
          }, 4000);
          return;
        }
        resetArmed = false;
        root.Chronicle.Save.resetAll();
        this.resetConfirmMsg.textContent = 'Codex progress erased.';
        this.refreshMenuStats();
        this.syncSettingsUI();
      });

      // Gameplay HUD buttons
      click('btn-pause', () => this.app.togglePause(true));
      click('btn-resume', () => this.app.togglePause(false));
      click('btn-pause-restart', () => {
        this.hideAllOverlays();
        this.app.restartCurrentLevel();
      });
      click('btn-pause-settings', () => {
        this.hideAllOverlays();
        this.returnScreenFromSettings = 'game';
        this.syncSettingsUI();
        this.showScreen('settings');
      });
      click('btn-pause-levels', () => {
        this.hideAllOverlays();
        this.app.exitToMenu('levels');
      });
      click('btn-pause-menu', () => {
        this.hideAllOverlays();
        this.app.exitToMenu('menu');
      });

      click('btn-next-level', () => {
        this.hideAllOverlays();
        this.app.startNextLevel();
      });
      click('btn-win-replay', () => {
        this.hideAllOverlays();
        this.app.restartCurrentLevel();
      });
      click('btn-win-levels', () => {
        this.hideAllOverlays();
        this.app.exitToMenu('levels');
      });

      click('btn-lose-retry', () => {
        this.hideAllOverlays();
        this.app.restartCurrentLevel();
      });
      click('btn-lose-levels', () => {
        this.hideAllOverlays();
        this.app.exitToMenu('levels');
      });
      click('btn-lose-menu', () => {
        this.hideAllOverlays();
        this.app.exitToMenu('menu');
      });

      // Aim & Action Controls
      click('btn-prev-theo', () => {
        this.app.world && this.app.world.cycleTheodolite(-1);
        this.app.audio.playGearTick();
      });
      click('btn-next-theo', () => {
        this.app.world && this.app.world.cycleTheodolite(1);
        this.app.audio.playGearTick();
      });

      this._bindRepeatButton('btn-aim-ccw-big', () => this.app.nudgeAim(-5));
      this._bindRepeatButton('btn-aim-ccw', () => this.app.nudgeAim(-0.5));
      this._bindRepeatButton('btn-aim-cw', () => this.app.nudgeAim(0.5));
      this._bindRepeatButton('btn-aim-cw-big', () => this.app.nudgeAim(5));

      click('btn-activate-theo', () => this.app.handleActivate());
      click('btn-restore-ink', () => this.app.handleRestoreInk());
      click('btn-restart-quick', () => this.app.restartCurrentLevel());

      click('btn-zoom-in', () => this.app.adjustZoom(1.18));
      click('btn-zoom-out', () => this.app.adjustZoom(1 / 1.18));
      click('btn-zoom-reset', () => this.app.resetViewport());

      click('btn-dismiss-landscape', () => {
        this.landscapeDismissed = true;
        this.landscapeTip.style.display = 'none';
      });
    }

    _bindRepeatButton(id, action) {
      const btn = document.getElementById(id);
      if (!btn) return;
      let holdTimer = null;
      let repeatTimer = null;
      const clear = () => {
        if (holdTimer) clearTimeout(holdTimer);
        if (repeatTimer) clearInterval(repeatTimer);
        holdTimer = null;
        repeatTimer = null;
      };
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        action();
        holdTimer = setTimeout(() => {
          repeatTimer = setInterval(action, 75);
        }, 320);
      });
      btn.addEventListener('pointerup', clear);
      btn.addEventListener('pointercancel', clear);
      btn.addEventListener('pointerleave', clear);
    }

    showScreen(name) {
      if (this.app.audio) this.app.audio.playPageTurn();
      if (this.transition) {
        this.transition.classList.add('active');
        setTimeout(() => this.transition.classList.remove('active'), 210);
      }
      Object.entries(this.screens).forEach(([k, el]) => {
        if (!el) return;
        el.classList.toggle('active', k === name);
      });
      if (name === 'menu') this.refreshMenuStats();
      if (name === 'levels') this.renderLevelSelect();
    }

    refreshMenuStats() {
      const save = root.Chronicle.Save.load();
      const total = root.Chronicle.Levels.length;
      const doneCount = Object.keys(save.completedLevels || {}).length;
      this.menuProgressSummary.textContent = `Progress: ${doneCount} / ${total} Folios Completed`;
      this.btnContinue.disabled = doneCount === 0 && (save.unlockedLevel || 1) <= 1;
    }

    syncSettingsUI() {
      const { settings } = root.Chronicle.Save.load();
      const sfx = Math.round((settings.sfxVolume ?? 0.75) * 100);
      const mus = Math.round((settings.musicVolume ?? 0.40) * 100);
      this.optSfxVol.value = sfx;
      this.valSfxVol.textContent = `${sfx}%`;
      this.optMusicVol.value = mus;
      this.valMusicVol.textContent = `${mus}%`;
      this.optMute.checked = !!settings.muted;
      this.optHints.checked = settings.showHints !== false;
      this.optLandscapeTip.checked = settings.showLandscapeTip !== false;
    }

    renderLevelSelect() {
      const save = root.Chronicle.Save.load();
      const levels = root.Chronicle.Levels;
      let totalStars = 0;

      this.levelGrid.innerHTML = '';
      for (const lvl of levels) {
        const record = save.completedLevels[lvl.id];
        const unlocked = lvl.id <= (save.unlockedLevel || 1);
        const stars = record ? record.stars : 0;
        totalStars += stars;

        const tile = document.createElement('button');
        tile.className = `level-tile${record ? ' completed' : ''}${unlocked ? '' : ' locked'}`;
        tile.disabled = !unlocked;
        tile.setAttribute('role', 'listitem');

        const starsStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        tile.innerHTML = `
          <div>
            <div class="level-tile-num">FOLIO ${lvl.roman}</div>
            <div class="level-tile-title">${lvl.title}</div>
          </div>
          <div class="level-tile-meta">
            <span class="stars-str">${unlocked ? starsStr : '🔒 Locked'}</span>
            <span>${record ? record.bestScore + ' pts' : (unlocked ? 'Ready' : '')}</span>
          </div>
        `;
        if (unlocked) {
          tile.addEventListener('click', () => {
            this.app.audio.init();
            this.app.audio.startAmbience();
            this.app.startLevel(lvl.id);
          });
        }
        this.levelGrid.appendChild(tile);
      }

      this.levelsTotalStars.textContent = `★ ${totalStars} / ${levels.length * 3}`;
    }

    updateHUD(world) {
      if (!world) return;
      const lvl = world.level;
      this.hudLevelNum.textContent = `FOLIO ${lvl.roman}`;
      this.hudLevelName.textContent = lvl.title;
      this.hudObjective.textContent = lvl.objective;

      const prog = world.getObjectiveProgress();
      this.hudProgress.textContent = `${prog.done} / ${prog.total}`;

      // Resources
      for (const [key, el] of Object.entries(this.resEls)) {
        if (el) el.textContent = world.resources.current[key];
      }

      // Activation Cycle Widget
      const step = world.activationCycle.getCycleStep();
      const nextRev = world.activationCycle.isNextReversal();
      this.hudActCount.textContent = `${step} / 3`;
      this.hudActWidget.classList.toggle('imminent', nextRev && world.conveyorSystem.conveyors.length > 0);

      const pips = this.hudActPips.querySelectorAll('.pip');
      pips.forEach((p, idx) => p.classList.toggle('filled', idx < step));

      const dirLabel = world.conveyorSystem.getDominantDirectionLabel();
      this.hudConvDir.textContent = dirLabel;
      if (world.conveyorSystem.conveyors.length === 0) {
        this.hudNextActBanner.innerHTML = 'NO CONVEYORS';
      } else if (nextRev) {
        this.hudNextActBanner.innerHTML = 'NEXT ACTIVATION: <b>CONVEYOR REVERSAL</b>';
      } else {
        this.hudNextActBanner.innerHTML = `CONVEYORS: <span>${dirLabel}</span>`;
      }

      // Ink Durability
      if (world.inkZones.length > 0) {
        this.hudInkPill.style.display = 'flex';
        this.btnRestoreInk.style.display = 'inline-flex';
        const minInk = Math.round(Math.min(...world.inkZones.map(z => z.inkLevel)));
        this.hudInkBar.style.width = `${minInk}%`;
        this.hudInkPct.textContent = `${minInk}%`;
        this.hudInkBar.className = 'ink-bar-fill' + (minInk <= 20 ? ' crit' : minInk <= 40 ? ' warn' : '');
      } else {
        this.hudInkPill.style.display = 'none';
        this.btnRestoreInk.style.display = 'none';
      }

      // Timer
      if (world.timeLimitSec !== null) {
        this.hudTimerPill.style.display = 'flex';
        const rem = Math.max(0, Math.ceil(world.timeLimitSec - world.elapsedTime));
        const m = String(Math.floor(rem / 60)).padStart(2, '0');
        const s = String(rem % 60).padStart(2, '0');
        this.hudTimerVal.textContent = `${m}:${s}`;
      } else {
        this.hudTimerPill.style.display = 'none';
      }

      // Theodolite Switcher & Aim Readout
      const theo = world.getActiveTheodolite();
      if (world.theodolites.length > 1) {
        this.theoSwitcher.style.display = 'flex';
        this.hudTheoName.textContent = theo.name;
      } else {
        this.theoSwitcher.style.display = 'none';
      }

      if (theo) {
        this.hudAimAngle.textContent = `${theo.angleDeg.toFixed(1)}°`;
      }

      // Sight status
      const sight = world.lastSight;
      if (sight) {
        this.btnActivate.classList.toggle('ready', sight.status === 'valid_socket' || sight.status === 'valid_seal');
        if (sight.status === 'valid_socket') {
          this.hudTargetStatus.className = 'aim-status valid';
          this.hudTargetStatus.textContent = 'Viaduct Ready';
          this.btnActivateCost.textContent = world.resources.formatCost(sight.cost);
        } else if (sight.status === 'valid_seal') {
          this.hudTargetStatus.className = 'aim-status seal';
          this.hudTargetStatus.textContent = 'Seal Aligned';
          this.btnActivateCost.textContent = world.resources.formatCost(sight.cost);
        } else if (sight.status === 'blocked') {
          this.hudTargetStatus.className = 'aim-status blocked';
          this.hudTargetStatus.textContent = 'Obstructed';
          this.btnActivateCost.textContent = 'Blocked';
        } else if (sight.status === 'ink_faded') {
          this.hudTargetStatus.className = 'aim-status blocked';
          this.hudTargetStatus.textContent = 'Ink Faded!';
          this.btnActivateCost.textContent = 'Restore Ink';
        } else if (sight.status === 'insufficient_resources') {
          this.hudTargetStatus.className = 'aim-status blocked';
          this.hudTargetStatus.textContent = 'Low Resources';
          this.btnActivateCost.textContent = world.resources.formatCost(sight.cost);
        } else if (sight.status === 'already_built') {
          this.hudTargetStatus.className = 'aim-status neutral';
          this.hudTargetStatus.textContent = 'Connected';
          this.btnActivateCost.textContent = 'Built';
        } else {
          this.hudTargetStatus.className = 'aim-status neutral';
          this.hudTargetStatus.textContent = 'Searching…';
          this.btnActivateCost.textContent = 'Sight Beam';
        }
      }

      // Optional landscape tip for complex levels on narrow portrait screens
      const showTipSetting = this.app.settings.showLandscapeTip !== false;
      const isPortraitNarrow = window.innerWidth < 680 && window.innerHeight > window.innerWidth;
      if (showTipSetting && !this.landscapeDismissed && isPortraitNarrow && lvl.id >= 8) {
        this.landscapeTip.style.display = 'flex';
      } else {
        this.landscapeTip.style.display = 'none';
      }
    }

    showToast(msg, variant = 'info') {
      if (!this.gameToast) return;
      this.gameToast.textContent = msg;
      this.gameToast.className = `game-toast visible ${variant}`;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.gameToast.classList.remove('visible');
      }, 2500);
    }

    showOverlay(kind, payload = {}) {
      this.hideAllOverlays();
      if (kind === 'pause') {
        this.pauseSubtitle.textContent = `Folio ${payload.roman || ''} — ${payload.title || ''}`;
        this.overlayPause.style.display = 'flex';
      } else if (kind === 'win') {
        const s = payload.summary;
        this.winTitle.textContent = `Folio ${payload.roman} Complete`;
        this.winStars.textContent = '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars);
        this.winBreakdown.innerHTML = `
          <div class="score-line"><span>Construction &amp; Delivery</span><span>+${s.constructionPts}</span></div>
          <div class="score-line"><span>Resource Efficiency (${s.resourcesRemaining} left)</span><span>+${s.resourceBonus}</span></div>
          <div class="score-line"><span>Speed Bonus (${s.timeSec}s)</span><span>+${s.timeBonus}</span></div>
          <div class="score-line"><span>Marginalia Preservation</span><span>+${s.inkBonus}</span></div>
          <div class="score-line"><span>Sighting Accuracy</span><span>${s.accuracy}%</span></div>
          ${s.penalty > 0 ? `<div class="score-line"><span>Misfire Penalty</span><span>-${s.penalty}</span></div>` : ''}
          <div class="score-line total"><span>FINAL SCORE</span><span>${s.total}</span></div>
        `;
        const hasNext = payload.levelId < root.Chronicle.Levels.length;
        this.btnNextLevel.style.display = hasNext ? 'inline-flex' : 'none';
        this.overlayWin.style.display = 'flex';
      } else if (kind === 'lose') {
        this.loseReason.textContent = payload.reason || 'Survey halted.';
        this.overlayLose.style.display = 'flex';
      }
    }

    hideAllOverlays() {
      this.overlayPause.style.display = 'none';
      this.overlayWin.style.display = 'none';
      this.overlayLose.style.display = 'none';
    }
  }

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.UI = UIController;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIController;
  }
})(typeof window !== 'undefined' ? window : globalThis);
