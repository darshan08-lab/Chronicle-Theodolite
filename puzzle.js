/* ==========================================================================
   puzzle.js - Fading Marginalia Ink, Cargo Physics, and Puzzle State Engine
   ========================================================================== */
(function (root) {
  'use strict';

  const GRAVITY = 560;

  class InkZone {
    constructor(config) {
      this.id = config.id || 'ink-1';
      this.name = config.name || 'Marginalia Sigil';
      this.x = config.x;
      this.y = config.y;
      this.w = config.w;
      this.h = config.h;
      this.inkLevel = typeof config.initialInk === 'number' ? config.initialInk : 100;
      this.fadeRate = typeof config.fadeRate === 'number' ? config.fadeRate : 2.2;
      this.restoreCost = config.restoreCost || { ink: 2 };
      this.warningTriggered = false;
      this.restoreFlash = 0;
    }

    update(dt, onWarning) {
      if (this.restoreFlash > 0) {
        this.restoreFlash = Math.max(0, this.restoreFlash - dt);
      }
      if (this.inkLevel > 0 && this.fadeRate > 0) {
        this.inkLevel = Math.max(0, this.inkLevel - this.fadeRate * dt);
        if (!this.warningTriggered && this.inkLevel <= 35) {
          this.warningTriggered = true;
          if (onWarning) onWarning(this);
        }
      }
    }

    isWarning() {
      return this.inkLevel > 0 && this.inkLevel <= 35;
    }

    isCriticallyFaded() {
      return this.inkLevel <= 20;
    }

    isFadedOut() {
      return this.inkLevel <= 0;
    }

    restore(resourceManager) {
      if (!resourceManager.consume(this.restoreCost)) return false;
      this.inkLevel = 100;
      this.warningTriggered = false;
      this.restoreFlash = 0.7;
      return true;
    }
  }

  class CargoItem {
    constructor(config) {
      this.id = config.id || 'cargo-1';
      this.kind = config.kind || 'seal_crate'; // 'seal_crate' | 'material_crate' | 'ink_vial' | 'orb'
      this.x = config.x;
      this.y = config.y;
      this.w = config.w || 28;
      this.h = config.h || 28;
      this.vx = config.vx || 0;
      this.vy = config.vy || 0;
      this.lastMoveDir = config.initialDir || 1;
      this.required = config.required !== false;
      this.grant = config.grant || null; // resources granted when reaching a depot or destination
      this.delivered = false;
      this.lost = false;
      this.onViaduct = false;
      this.onConveyor = false;
      this.rotation = 0;
    }
  }

  class PuzzleWorld {
    constructor(levelDef, deps) {
      this.deps = deps;
      this.level = levelDef;
      this.width = levelDef.worldWidth || 1200;
      this.height = levelDef.worldHeight || 720;
      this.chasmY = levelDef.chasmY || 690;

      const { ResourceManager } = deps.Resources;
      const { Theodolite, ActivationCycle } = deps.TheodoliteSys;
      const { ConveyorSystem } = deps.ConveyorSys;

      this.resources = new ResourceManager(levelDef.resources || {});
      this.theodolites = (levelDef.theodolites || []).map(t => new Theodolite(t));
      this.activeTheodoliteIndex = 0;
      this.activationCycle = new ActivationCycle();
      this.conveyorSystem = new ConveyorSystem(levelDef.conveyors || []);

      this.platforms = (levelDef.platforms || []).map(p => ({ ...p }));
      this.obstacles = (levelDef.obstacles || []).map(o => ({ ...o }));
      this.stoppers = (levelDef.stoppers || []).map(s => ({ ...s }));
      this.sockets = (levelDef.sockets || []).map(s => ({
        hitRadius: 18,
        connected: false,
        ...s
      }));
      this.seals = (levelDef.seals || []).map(s => ({
        hitRadius: 18,
        pulseCount: 0,
        flashTimer: 0,
        cost: { energy: 1 },
        ...s
      }));
      this.viaducts = [];
      this.inkZones = (levelDef.inkZones || []).map(z => new InkZone(z));
      this.cargo = (levelDef.cargo || []).map(c => new CargoItem(c));
      this.destinations = (levelDef.destinations || []).map(d => ({
        deliveredCount: 0,
        ...d
      }));
      this.depots = (levelDef.depots || []).map(d => ({
        collected: false,
        ...d
      }));

      this.particles = [];
      this.elapsedTime = 0;
      this.timeLimitSec = levelDef.timeLimitSec || null;
      this.unnecessaryClicks = 0;
      this.state = 'playing'; // 'playing' | 'won' | 'lost'
      this.failReason = '';
      this.lastSight = null;
      this.events = []; // Transient events for audio/UI feedback
    }

    getActiveTheodolite() {
      return this.theodolites[this.activeTheodoliteIndex] || this.theodolites[0];
    }

    selectTheodolite(index) {
      if (index >= 0 && index < this.theodolites.length) {
        this.activeTheodoliteIndex = index;
        this.updateSightPreview();
      }
    }

    cycleTheodolite(delta) {
      if (this.theodolites.length <= 1) return;
      const n = this.theodolites.length;
      this.activeTheodoliteIndex = ((this.activeTheodoliteIndex + delta) % n + n) % n;
      this.updateSightPreview();
    }

    updateSightPreview() {
      const theo = this.getActiveTheodolite();
      if (!theo) return null;
      this.lastSight = this.deps.LaserSys.evaluateSightRay(theo, this);
      return this.lastSight;
    }

    spawnParticles(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 35 + Math.random() * 110;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 2 + Math.random() * 3,
          color
        });
      }
    }

    /**
     * Player presses ACTIVATE on the currently selected Theodolite.
     * Returns detailed result object.
     */
    activateTheodolite() {
      if (this.state !== 'playing') return { ok: false, reason: 'Level not active.' };
      const theo = this.getActiveTheodolite();
      if (!theo) return { ok: false, reason: 'No theodolite available.' };

      const sight = this.updateSightPreview();
      if (!sight) return { ok: false, reason: 'Sight error.' };

      if (sight.status === 'valid_socket') {
        const socket = sight.target;
        const cost = sight.cost;
        if (!this.resources.consume(cost)) {
          theo.triggerRejectVisual();
          return { ok: false, status: 'insufficient_resources', reason: 'Insufficient resources.' };
        }
        socket.connected = true;
        const { LaserViaduct } = this.deps.LaserSys;
        const viaduct = new LaserViaduct({
          id: `viaduct-${this.viaducts.length + 1}`,
          x1: socket.bridgeStartX !== undefined ? socket.bridgeStartX : theo.x,
          y1: socket.bridgeStartY !== undefined ? socket.bridgeStartY : theo.y,
          x2: socket.x,
          y2: socket.y,
          socketId: socket.id,
          theodoliteId: theo.id
        });
        this.viaducts.push(viaduct);
        theo.triggerSuccessVisual();
        this.spawnParticles(socket.x, socket.y, '#ffd966', 22);

        const cycleInfo = this.activationCycle.registerActivation();
        let reversedCount = 0;
        if (cycleInfo.reversed) {
          reversedCount = this.conveyorSystem.reverseAdjacent(theo.id);
          for (const c of this.conveyorSystem.conveyors) {
            this.spawnParticles(c.x + c.w / 2, c.y, '#ff9c42', 12);
          }
        }

        this.updateSightPreview();
        this._checkObjectives();
        return {
          ok: true,
          action: 'viaduct_built',
          viaduct,
          cycleInfo,
          reversedCount,
          reason: cycleInfo.reversed && reversedCount > 0
            ? 'Laser viaduct constructed! Third activation reversed conveyors!'
            : 'Golden laser viaduct constructed!'
        };
      }

      if (sight.status === 'valid_seal') {
        const seal = sight.target;
        const cost = sight.cost || { energy: 1 };
        if (!this.resources.consume(cost)) {
          theo.triggerRejectVisual();
          return { ok: false, status: 'insufficient_resources', reason: 'Insufficient Parchment Energy.' };
        }
        seal.pulseCount += 1;
        seal.flashTimer = 0.7;
        if (seal.grant) {
          this.resources.add(seal.grant);
        }
        theo.triggerSuccessVisual();
        this.spawnParticles(seal.x, seal.y, '#f5c242', 16);

        const cycleInfo = this.activationCycle.registerActivation();
        let reversedCount = 0;
        if (cycleInfo.reversed) {
          reversedCount = this.conveyorSystem.reverseAdjacent(theo.id);
          for (const c of this.conveyorSystem.conveyors) {
            this.spawnParticles(c.x + c.w / 2, c.y, '#ff9c42', 12);
          }
        }

        this.updateSightPreview();
        this._checkObjectives();
        return {
          ok: true,
          action: 'seal_pulsed',
          seal,
          cycleInfo,
          reversedCount,
          reason: cycleInfo.reversed && reversedCount > 0
            ? 'Chronicle Seal resonated — Conveyors reversed!'
            : 'Chronicle Seal calibrated!'
        };
      }

      // Rejected activation
      this.unnecessaryClicks += 1;
      theo.triggerRejectVisual();
      this.spawnParticles(sight.endX, sight.endY, '#a62b31', 8);
      return {
        ok: false,
        status: sight.status,
        reason: sight.reason
      };
    }

    restoreMostCriticalInk() {
      if (!this.inkZones.length) return { ok: false, reason: 'No fading ink zones in this folio.' };
      const sorted = [...this.inkZones].sort((a, b) => a.inkLevel - b.inkLevel);
      const target = sorted[0];
      if (target.inkLevel > 95) {
        return { ok: false, reason: 'Marginalia ink is already fresh.' };
      }
      if (!target.restore(this.resources)) {
        return { ok: false, reason: 'Not enough Ink Reserves to restore marginalia.' };
      }
      this.spawnParticles(target.x + target.w / 2, target.y + target.h / 2, '#3c7548', 18);
      this.updateSightPreview();
      return { ok: true, zone: target, reason: `${target.name} restored to 100%!` };
    }

    restoreInkZoneAt(worldX, worldY) {
      for (const z of this.inkZones) {
        if (worldX >= z.x && worldX <= z.x + z.w && worldY >= z.y && worldY <= z.y + z.h) {
          if (z.inkLevel > 95) return { ok: false, reason: 'Ink in this zone is already strong.' };
          if (!z.restore(this.resources)) {
            return { ok: false, reason: 'Insufficient Ink Reserves.' };
          }
          this.spawnParticles(z.x + z.w / 2, z.y + z.h / 2, '#3c7548', 18);
          this.updateSightPreview();
          return { ok: true, zone: z, reason: `${z.name} restored!` };
        }
      }
      return null;
    }

    update(dt) {
      if (this.state !== 'playing') return;
      const clampedDt = Math.min(0.05, Math.max(0.001, dt));
      this.elapsedTime += clampedDt;

      // Update timer if timed level
      if (this.timeLimitSec !== null && this.elapsedTime >= this.timeLimitSec) {
        this._triggerLoss('The scribe hourglass ran dry before construction finished.');
        return;
      }

      // Update Theodolites, Viaducts, Seals, Conveyors
      for (const t of this.theodolites) t.update(clampedDt);
      for (const v of this.viaducts) v.update(clampedDt);
      for (const s of this.seals) {
        if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - clampedDt);
      }
      this.conveyorSystem.update(clampedDt);

      // Update Fading Ink Zones
      for (const z of this.inkZones) {
        z.update(clampedDt, () => {
          this.events.push({ type: 'ink_warning', zone: z });
        });
      }

      // Update Cargo Physics
      this._updateCargo(clampedDt);

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 120 * clampedDt;
        p.life -= clampedDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      this.updateSightPreview();
      this._checkObjectives();
    }

    _updateCargo(dt) {
      for (const item of this.cargo) {
        if (item.delivered || item.lost) continue;

        const halfW = item.w / 2;
        const halfH = item.h / 2;

        // Check conveyor support first
        let activeConveyor = null;
        for (const c of this.conveyorSystem.conveyors) {
          if (c.supportsCrate(item)) {
            activeConveyor = c;
            break;
          }
        }

        // Check laser viaduct support
        let activeViaduct = null;
        let viaductSurfaceY = null;
        for (const v of this.viaducts) {
          const sy = v.getSurfaceYAt(item.x);
          if (sy !== null && Math.abs((item.y + halfH) - sy) <= 16) {
            activeViaduct = v;
            viaductSurfaceY = sy;
            break;
          }
        }

        // Check platform support
        let activePlatform = null;
        for (const p of this.platforms) {
          if (
            item.x >= p.x - halfW * 0.4 &&
            item.x <= p.x + p.w + halfW * 0.4 &&
            Math.abs((item.y + halfH) - p.y) <= 12 &&
            item.vy >= -20
          ) {
            activePlatform = p;
            break;
          }
        }

        item.onConveyor = !!activeConveyor;
        item.onViaduct = !!activeViaduct;

        if (activeConveyor) {
          item.y = activeConveyor.y - halfH;
          item.vy = 0;
          item.vx = activeConveyor.direction * activeConveyor.speed;
          item.lastMoveDir = activeConveyor.direction;
        } else if (activeViaduct) {
          item.y = viaductSurfaceY - halfH;
          item.vy = 0;
          const dy = activeViaduct.ry - activeViaduct.ly;
          const dx = Math.max(1, activeViaduct.rx - activeViaduct.lx);
          const slope = dy / dx;
          if (Math.abs(slope) > 0.04) {
            // Sloped viaduct: gravity + gentle beam glide
            const downhillDir = slope > 0 ? 1 : -1;
            const speed = Math.min(145, 72 + Math.abs(slope) * 140);
            item.vx = downhillDir * speed;
            item.lastMoveDir = downhillDir;
          } else {
            // Horizontal viaduct: golden optical stream carries cargo in its entry direction
            const dir = Math.abs(item.vx) > 5 ? Math.sign(item.vx) : item.lastMoveDir;
            item.vx = dir * 82;
            item.lastMoveDir = dir;
          }
        } else if (activePlatform) {
          item.y = activePlatform.y - halfH;
          item.vy = 0;
          if (item.kind === 'orb') {
            // Orbs roll smoothly across stone decks
            item.vx *= Math.pow(0.84, dt);
          } else {
            item.vx *= Math.pow(0.06, dt);
          }
        } else {
          // Falling in air / chasm
          item.vy += GRAVITY * dt;
        }

        // Integrate horizontal movement & resolve stoppers/obstacles
        const nextX = item.x + item.vx * dt;
        let blockedX = false;

        const blockers = [...this.stoppers, ...this.obstacles];
        for (const b of blockers) {
          if (b.destroyed) continue;
          const overlapY = (item.y + halfH - 3) > b.y && (item.y - halfH + 3) < (b.y + b.h);
          if (!overlapY) continue;
          if (nextX + halfW > b.x && nextX - halfW < b.x + b.w) {
            blockedX = true;
            if (item.vx > 0) {
              item.x = b.x - halfW - 0.5;
            } else if (item.vx < 0) {
              item.x = b.x + b.w + halfW + 0.5;
            }
            item.vx = 0;
            break;
          }
        }

        if (!blockedX) {
          item.x = nextX;
        }
        item.y += item.vy * dt;

        if (item.kind === 'orb') {
          item.rotation += (item.vx * dt) / Math.max(8, halfW);
        }

        // Check Resource Depots
        for (const dep of this.depots) {
          if (dep.collected) continue;
          if (this._overlapRect(item, dep)) {
            dep.collected = true;
            if (dep.grant) this.resources.add(dep.grant);
            this.spawnParticles(dep.x + dep.w / 2, dep.y + dep.h / 2, '#ffd966', 18);
            this.events.push({ type: 'resource_collect', depot: dep });
          }
        }

        // Check Destinations
        for (const dest of this.destinations) {
          if (this._overlapRect(item, dest)) {
            item.delivered = true;
            dest.deliveredCount += 1;
            if (item.grant) this.resources.add(item.grant);
            this.spawnParticles(dest.x + dest.w / 2, dest.y + dest.h / 2, '#ffd966', 24);
            this.events.push({ type: 'cargo_delivered', item, destination: dest });
            break;
          }
        }

        // Check Chasm Loss
        if (!item.delivered && item.y > this.chasmY) {
          item.lost = true;
          this.spawnParticles(item.x, this.chasmY - 20, '#a62b31', 16);
          if (item.required) {
            this._triggerLoss('Required cargo fell into the abyss!');
            return;
          }
        }
      }
    }

    _overlapRect(item, rect) {
      return (
        item.x + item.w / 2 >= rect.x &&
        item.x - item.w / 2 <= rect.x + rect.w &&
        item.y + item.h / 2 >= rect.y &&
        item.y - item.h / 2 <= rect.y + rect.h
      );
    }

    getObjectiveProgress() {
      const req = this.level.winCondition || {};
      let done = 0;
      let total = 0;

      if (req.viaducts) {
        total += req.viaducts;
        done += Math.min(req.viaducts, this.viaducts.length);
      }
      if (req.socketIds && req.socketIds.length) {
        total += req.socketIds.length;
        for (const id of req.socketIds) {
          const s = this.sockets.find(x => x.id === id);
          if (s && s.connected) done++;
        }
      }
      if (req.deliveries) {
        const delivered = this.cargo.filter(c => c.delivered).length;
        total += req.deliveries;
        done += Math.min(req.deliveries, delivered);
      }
      if (req.minActivations) {
        total += req.minActivations;
        done += Math.min(req.minActivations, this.activationCycle.totalActivations);
      }

      return { done, total: Math.max(1, total) };
    }

    _checkObjectives() {
      if (this.state !== 'playing') return;
      const req = this.level.winCondition || {};

      if (req.viaducts && this.viaducts.length < req.viaducts) return;
      if (req.socketIds && req.socketIds.length) {
        for (const id of req.socketIds) {
          const s = this.sockets.find(x => x.id === id);
          if (!s || !s.connected) return;
        }
      }
      if (req.deliveries) {
        const delivered = this.cargo.filter(c => c.delivered).length;
        if (delivered < req.deliveries) return;
      }
      if (req.minActivations && this.activationCycle.totalActivations < req.minActivations) {
        return;
      }

      // All objectives achieved!
      this.state = 'won';
      this.events.push({ type: 'level_won' });
    }

    _triggerLoss(reason) {
      if (this.state !== 'playing') return;
      this.state = 'lost';
      this.failReason = reason;
      this.events.push({ type: 'level_lost', reason });
    }

    getAverageInkPct() {
      if (!this.inkZones.length) return 100;
      const sum = this.inkZones.reduce((acc, z) => acc + z.inkLevel, 0);
      return Math.round(sum / this.inkZones.length);
    }

    computeScoreSummary() {
      const constructionPts = this.viaducts.length * 300 + this.cargo.filter(c => c.delivered).length * 250;
      const resourceBonus = this.resources.totalRemaining() * 35;
      const parTime = this.level.parTimeSec || 60;
      const timeBonus = Math.max(0, Math.round((parTime - this.elapsedTime) * 10));
      const inkAvg = this.getAverageInkPct();
      const inkBonus = this.inkZones.length ? Math.round(inkAvg * 4) : 150;
      const penalty = this.unnecessaryClicks * 40;
      const total = Math.max(100, constructionPts + resourceBonus + timeBonus + inkBonus - penalty);

      const attempts = this.activationCycle.totalActivations + this.unnecessaryClicks;
      const accuracy = attempts > 0
        ? Math.round((this.activationCycle.totalActivations / attempts) * 100)
        : 100;

      let stars = 1;
      if (total >= (this.level.star2Score || 750)) stars = 2;
      if (total >= (this.level.star3Score || 1050)) stars = 3;

      return {
        constructionPts,
        resourceBonus,
        timeBonus,
        inkBonus,
        penalty,
        total,
        stars,
        accuracy,
        timeSec: Math.round(this.elapsedTime),
        resourcesRemaining: this.resources.totalRemaining()
      };
    }
  }

  const exported = {
    InkZone,
    CargoItem,
    PuzzleWorld
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.PuzzleSys = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
