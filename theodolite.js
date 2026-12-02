/* ==========================================================================
   theodolite.js - Parchment-Seal Theodolite Mechanism & Activation Cycle
   ========================================================================== */
(function (root) {
  'use strict';

  function normalizeAngle(deg) {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    if (a === -180) a = 180;
    return a;
  }

  function clampAngle(deg, minAngle, maxAngle) {
    if (minAngle === -180 && maxAngle === 180) {
      return normalizeAngle(deg);
    }
    return Math.max(minAngle, Math.min(maxAngle, deg));
  }

  class Theodolite {
    constructor(config) {
      this.id = config.id || 'theo-1';
      this.name = config.name || 'Instrument I';
      this.x = config.x;
      this.y = config.y;
      this.minAngle = typeof config.minAngle === 'number' ? config.minAngle : -180;
      this.maxAngle = typeof config.maxAngle === 'number' ? config.maxAngle : 180;
      this.angleDeg = clampAngle(config.initialAngle || 0, this.minAngle, this.maxAngle);
      this.gearRotation = 0;
      this.flashTimer = 0;
      this.rejectTimer = 0;
    }

    setAngle(deg) {
      const next = clampAngle(deg, this.minAngle, this.maxAngle);
      const delta = next - this.angleDeg;
      this.angleDeg = next;
      this.gearRotation += delta * (Math.PI / 180) * 2.5;
      return this.angleDeg;
    }

    rotateBy(deltaDeg) {
      return this.setAngle(this.angleDeg + deltaDeg);
    }

    aimAtPoint(px, py) {
      const rad = Math.atan2(py - this.y, px - this.x);
      let deg = rad * (180 / Math.PI);
      // Keep within min/max nicely if constrained
      if (this.minAngle !== -180 || this.maxAngle !== 180) {
        if (deg < this.minAngle && deg + 360 <= this.maxAngle) deg += 360;
        if (deg > this.maxAngle && deg - 360 >= this.minAngle) deg -= 360;
      }
      return this.setAngle(deg);
    }

    getAngleRad() {
      return this.angleDeg * (Math.PI / 180);
    }

    triggerSuccessVisual() {
      this.flashTimer = 0.55;
      this.gearRotation += Math.PI * 0.75;
    }

    triggerRejectVisual() {
      this.rejectTimer = 0.45;
    }

    update(dt) {
      if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.rejectTimer > 0) this.rejectTimer = Math.max(0, this.rejectTimer - dt);
    }
  }

  class ActivationCycle {
    constructor() {
      this.totalActivations = 0;
      this.justReversed = false;
    }

    reset() {
      this.totalActivations = 0;
      this.justReversed = false;
    }

    /**
     * Records a valid Theodolite activation.
     * Every 3rd activation (3, 6, 9, ...) triggers conveyor reversal.
     * @returns {{ totalActivations: number, cycleDisplay: number, reversed: boolean }}
     */
    registerActivation() {
      this.totalActivations += 1;
      const reversed = (this.totalActivations % 3) === 0;
      this.justReversed = reversed;
      return {
        totalActivations: this.totalActivations,
        cycleDisplay: this.getCycleStep(),
        reversed
      };
    }

    /**
     * Returns 0 at start, then 1, 2, 3 (on reversal), 1, 2, 3...
     */
    getCycleStep() {
      if (this.totalActivations === 0) return 0;
      const mod = this.totalActivations % 3;
      return mod === 0 ? 3 : mod;
    }

    isNextReversal() {
      return (this.totalActivations % 3) === 2;
    }
  }

  const exported = {
    normalizeAngle,
    clampAngle,
    Theodolite,
    ActivationCycle
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.TheodoliteSys = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
