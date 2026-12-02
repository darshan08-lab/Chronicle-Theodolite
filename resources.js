/* ==========================================================================
   resources.js - Resource Management System
   Manages Golden Seals, Parchment Energy, Brass Components,
   Construction Material, and Ink Reserves.
   ========================================================================== */
(function (root) {
  'use strict';

  const RESOURCE_KEYS = ['seals', 'energy', 'brass', 'material', 'ink'];
  const RESOURCE_LABELS = {
    seals: 'Golden Seals',
    energy: 'Parchment Energy',
    brass: 'Brass Components',
    material: 'Construction Material',
    ink: 'Ink Reserves'
  };

  class ResourceManager {
    constructor(initial = {}) {
      this.initial = this._normalize(initial);
      this.current = { ...this.initial };
      this.spentCount = 0;
    }

    _normalize(obj) {
      const out = {};
      for (const k of RESOURCE_KEYS) {
        out[k] = Math.max(0, Math.floor(obj[k] || 0));
      }
      return out;
    }

    reset(initial) {
      if (initial) {
        this.initial = this._normalize(initial);
      }
      this.current = { ...this.initial };
      this.spentCount = 0;
    }

    canAfford(cost = {}) {
      for (const k of RESOURCE_KEYS) {
        const needed = cost[k] || 0;
        if (this.current[k] < needed) return false;
      }
      return true;
    }

    getMissing(cost = {}) {
      const missing = [];
      for (const k of RESOURCE_KEYS) {
        const needed = cost[k] || 0;
        if (this.current[k] < needed) {
          missing.push({
            key: k,
            label: RESOURCE_LABELS[k],
            have: this.current[k],
            need: needed
          });
        }
      }
      return missing;
    }

    consume(cost = {}) {
      if (!this.canAfford(cost)) return false;
      for (const k of RESOURCE_KEYS) {
        const needed = cost[k] || 0;
        this.current[k] -= needed;
        this.spentCount += needed;
      }
      return true;
    }

    add(grant = {}) {
      for (const k of RESOURCE_KEYS) {
        const amt = grant[k] || 0;
        if (amt > 0) {
          this.current[k] += amt;
        }
      }
    }

    totalRemaining() {
      let sum = 0;
      for (const k of RESOURCE_KEYS) {
        sum += this.current[k];
      }
      return sum;
    }

    formatCost(cost = {}) {
      const short = {
        seals: 'Seal',
        energy: 'Energy',
        brass: 'Brass',
        material: 'Mat',
        ink: 'Ink'
      };
      const parts = [];
      for (const k of RESOURCE_KEYS) {
        if (cost[k] && cost[k] > 0) {
          parts.push(`${cost[k]} ${short[k]}`);
        }
      }
      return parts.length ? parts.join(', ') : 'Free';
    }
  }

  const exported = {
    RESOURCE_KEYS,
    RESOURCE_LABELS,
    ResourceManager
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.Resources = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
