/* ==========================================================================
   laser.js - Sight Raycasting & Golden Laser Viaduct Construction
   ========================================================================== */
(function (root) {
  'use strict';

  const MAX_RAY_DIST = 1800;

  /**
   * Intersects ray P + t*D (t >= 0) with axis-aligned rectangle.
   * Returns smallest positive t or null.
   */
  function rayRectDistance(ox, oy, dx, dy, rect) {
    const minX = rect.x;
    const maxX = rect.x + rect.w;
    const minY = rect.y;
    const maxY = rect.y + rect.h;

    let tmin = -Infinity;
    let tmax = Infinity;

    if (Math.abs(dx) < 1e-8) {
      if (ox < minX || ox > maxX) return null;
    } else {
      const invD = 1 / dx;
      let t1 = (minX - ox) * invD;
      let t2 = (maxX - ox) * invD;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < minY || oy > maxY) return null;
    } else {
      const invD = 1 / dy;
      let t1 = (minY - oy) * invD;
      let t2 = (maxY - oy) * invD;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }

    if (tmax < Math.max(0, tmin)) return null;
    const hitT = tmin >= 0 ? tmin : tmax;
    return hitT > 2 ? hitT : null;
  }

  /**
   * Intersects ray P + t*D (t >= 0) with circle (cx, cy, r).
   * Returns closest positive t along ray if ray passes within radius r.
   */
  function rayCircleDistance(ox, oy, dx, dy, cx, cy, r) {
    const fx = cx - ox;
    const fy = cy - oy;
    const proj = fx * dx + fy * dy;
    if (proj <= 4) return null; // target behind or on origin
    const perpSq = (fx * fx + fy * fy) - proj * proj;
    const rSq = r * r;
    if (perpSq > rSq) return null;
    const offset = Math.sqrt(Math.max(0, rSq - perpSq));
    const t = proj - offset;
    return t > 4 ? t : proj;
  }

  /**
   * Evaluates what the active theodolite's straight sight line hits.
   */
  function evaluateSightRay(theodolite, world) {
    const rad = theodolite.getAngleRad();
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const ox = theodolite.x;
    const oy = theodolite.y;

    // 1. Find nearest blocking obstacle (stone walls, pillars, or solid platforms marked blocksSight)
    let nearestBlockDist = MAX_RAY_DIST;
    let blockingEntity = null;

    const obstacles = world.obstacles || [];
    for (const obs of obstacles) {
      if (obs.destroyed) continue;
      const t = rayRectDistance(ox, oy, dx, dy, obs);
      if (t !== null && t < nearestBlockDist) {
        nearestBlockDist = t;
        blockingEntity = obs;
      }
    }

    // 2. Find nearest target (Bridge Socket or Chronicle Seal)
    let nearestTarget = null;
    let nearestTargetDist = Infinity;

    const targets = [
      ...(world.sockets || []).map(s => ({ kind: 'socket', ref: s })),
      ...(world.seals || []).map(s => ({ kind: 'seal', ref: s }))
    ];

    for (const entry of targets) {
      const target = entry.ref;
      if (target.allowedTheodoliteId && target.allowedTheodoliteId !== theodolite.id) {
        continue;
      }
      const radius = target.hitRadius || 18;
      const tCenterDist = Math.hypot(target.x - ox, target.y - oy);
      const tHit = rayCircleDistance(ox, oy, dx, dy, target.x, target.y, radius);
      if (tHit !== null && tCenterDist < nearestTargetDist) {
        nearestTargetDist = tCenterDist;
        nearestTarget = { kind: entry.kind, target, dist: tCenterDist };
      }
    }

    // 3. Determine sight outcome
    if (nearestTarget && nearestTarget.dist <= nearestBlockDist + 6) {
      const { kind, target } = nearestTarget;
      const endX = target.x;
      const endY = target.y;

      // Check fading ink zone lock
      const inkZone = findInkZoneForTarget(target, world.inkZones || []);
      if (inkZone && inkZone.isFadedOut()) {
        return {
          status: 'ink_faded',
          kind,
          target,
          inkZone,
          endX,
          endY,
          reason: 'Marginalia ink faded! Restore ink before surveying.'
        };
      }

      if (kind === 'socket') {
        if (target.connected) {
          return {
            status: 'already_built',
            kind,
            target,
            endX,
            endY,
            reason: 'Laser viaduct already constructed here.'
          };
        }
        const cost = target.cost || { seals: 1, energy: 1, brass: 1, material: 1, ink: 0 };
        const canAfford = world.resources.canAfford(cost);
        return {
          status: canAfford ? 'valid_socket' : 'insufficient_resources',
          kind,
          target,
          cost,
          endX,
          endY,
          reason: canAfford ? 'Viaduct alignment locked!' : 'Insufficient resources for viaduct.'
        };
      }

      if (kind === 'seal') {
        const cost = target.cost || { energy: 1 };
        const canAfford = world.resources.canAfford(cost);
        return {
          status: canAfford ? 'valid_seal' : 'insufficient_resources',
          kind,
          target,
          cost,
          endX,
          endY,
          reason: canAfford ? 'Chronicle Seal aligned! Ready to pulse.' : 'Insufficient Parchment Energy.'
        };
      }
    }

    // Blocked by stone obstacle before hitting any target
    if (blockingEntity) {
      return {
        status: 'blocked',
        kind: null,
        target: null,
        endX: ox + dx * nearestBlockDist,
        endY: oy + dy * nearestBlockDist,
        reason: 'Sight beam obstructed by stone masonry.'
      };
    }

    return {
      status: 'miss',
      kind: null,
      target: null,
      endX: ox + dx * MAX_RAY_DIST,
      endY: oy + dy * MAX_RAY_DIST,
      reason: 'No valid Bridge Socket or Chronicle Seal in sight.'
    };
  }

  function findInkZoneForTarget(target, inkZones) {
    for (const z of inkZones) {
      if (target.inkZoneId && z.id === target.inkZoneId) return z;
      if (
        target.x >= z.x &&
        target.x <= z.x + z.w &&
        target.y >= z.y &&
        target.y <= z.y + z.h
      ) {
        return z;
      }
    }
    return null;
  }

  class LaserViaduct {
    constructor({ id, x1, y1, x2, y2, socketId, theodoliteId }) {
      this.id = id;
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      // Ensure left-to-right ordered endpoints for collision sampling
      if (this.x1 <= this.x2) {
        this.lx = this.x1; this.ly = this.y1;
        this.rx = this.x2; this.ry = this.y2;
      } else {
        this.lx = this.x2; this.ly = this.y2;
        this.rx = this.x1; this.ry = this.y1;
      }
      this.socketId = socketId;
      this.theodoliteId = theodoliteId;
      this.length = Math.hypot(x2 - x1, y2 - y1);
      this.buildAnim = 0; // animates 0 -> 1
    }

    update(dt) {
      if (this.buildAnim < 1) {
        this.buildAnim = Math.min(1, this.buildAnim + dt * 3.5);
      }
    }

    /**
     * Returns bridge surface Y at world X if X is within span, else null.
     */
    getSurfaceYAt(px) {
      if (px < this.lx - 6 || px > this.rx + 6) return null;
      const span = Math.max(1, this.rx - this.lx);
      const t = Math.max(0, Math.min(1, (px - this.lx) / span));
      return this.ly + (this.ry - this.ly) * t;
    }
  }

  const exported = {
    MAX_RAY_DIST,
    rayRectDistance,
    rayCircleDistance,
    evaluateSightRay,
    findInkZoneForTarget,
    LaserViaduct
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.LaserSys = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
