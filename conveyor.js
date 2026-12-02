/* ==========================================================================
   conveyor.js - Medieval Mechanical Conveyors & Third-Activation Reversal
   ========================================================================== */
(function (root) {
  'use strict';

  class Conveyor {
    constructor(config) {
      this.id = config.id || 'conv-1';
      this.x = config.x;
      this.y = config.y; // Top deck surface Y
      this.w = config.w;
      this.h = config.h || 18;
      this.direction = config.direction === -1 ? -1 : 1; // 1 = right/forward, -1 = left/reverse
      this.initialDirection = this.direction;
      this.speed = config.speed || 76;
      this.adjacentTo = config.adjacentTo || 'all'; // 'all' or array of theodolite IDs
      this.beltOffset = 0;
      this.reverseFlash = 0;
      this.gearPhase = 0;
    }

    isAdjacentTo(theodoliteId) {
      if (this.adjacentTo === 'all') return true;
      if (Array.isArray(this.adjacentTo)) {
        return this.adjacentTo.includes(theodoliteId);
      }
      return this.adjacentTo === theodoliteId;
    }

    reverse() {
      this.direction *= -1;
      this.reverseFlash = 0.8;
      return this.direction;
    }

    update(dt) {
      this.beltOffset = (this.beltOffset + this.direction * this.speed * dt) % 24;
      if (this.beltOffset < 0) this.beltOffset += 24;
      this.gearPhase += this.direction * dt * 4.2;
      if (this.reverseFlash > 0) {
        this.reverseFlash = Math.max(0, this.reverseFlash - dt);
      }
    }

    /**
     * Checks whether a crate's bottom-center sits on this conveyor.
     */
    supportsCrate(crate) {
      const cx = crate.x;
      const bottom = crate.y + crate.h / 2;
      return (
        cx >= this.x - crate.w * 0.35 &&
        cx <= this.x + this.w + crate.w * 0.35 &&
        Math.abs(bottom - this.y) <= 10
      );
    }
  }

  class ConveyorSystem {
    constructor(conveyorConfigs = []) {
      this.conveyors = conveyorConfigs.map(c => new Conveyor(c));
    }

    update(dt) {
      for (const c of this.conveyors) {
        c.update(dt);
      }
    }

    /**
     * Reverses all adjacent conveyors (called on every 3rd theodolite activation).
     */
    reverseAdjacent(theodoliteId) {
      let reversedCount = 0;
      for (const c of this.conveyors) {
        if (c.isAdjacentTo(theodoliteId)) {
          c.reverse();
          reversedCount++;
        }
      }
      return reversedCount;
    }

    /**
     * Returns summary direction string for HUD.
     */
    getDominantDirectionLabel() {
      if (this.conveyors.length === 0) return 'NONE';
      const first = this.conveyors[0].direction;
      const allSame = this.conveyors.every(c => c.direction === first);
      if (allSame) {
        return first === 1 ? 'FORWARD ▶' : '◀ REVERSED';
      }
      const fwd = this.conveyors.filter(c => c.direction === 1).length;
      const rev = this.conveyors.length - fwd;
      return `${fwd}▶ / ${rev}◀`;
    }
  }

  const exported = {
    Conveyor,
    ConveyorSystem
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.ConveyorSys = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
