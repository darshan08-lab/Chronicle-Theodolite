/* ==========================================================================
   save.js - Persistent LocalStorage Save System
   ========================================================================== */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'chronicle_theodolite_g1107_save_v1';

  const DEFAULT_DATA = {
    version: 1,
    unlockedLevel: 1,
    lastPlayedLevel: 1,
    completedLevels: {}, // { [levelId]: { bestScore, stars, bestTimeSec } }
    settings: {
      sfxVolume: 0.75,
      musicVolume: 0.40,
      muted: false,
      showHints: true,
      showLandscapeTip: true
    }
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function getStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (_) {
      // Storage blocked (private mode or restricted iframe)
    }
    return null;
  }

  function load() {
    const store = getStorage();
    if (!store) return cloneDefaults();
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      const base = cloneDefaults();
      return {
        ...base,
        ...parsed,
        completedLevels: parsed.completedLevels || {},
        settings: {
          ...base.settings,
          ...(parsed.settings || {})
        }
      };
    } catch (_) {
      return cloneDefaults();
    }
  }

  function save(data) {
    const store = getStorage();
    if (!store) return false;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function recordLevelCompletion(levelId, score, stars, timeSec, totalLevels) {
    const data = load();
    const prev = data.completedLevels[levelId];
    const bestScore = prev ? Math.max(prev.bestScore, score) : score;
    const bestStars = prev ? Math.max(prev.stars, stars) : stars;
    const bestTimeSec = prev ? Math.min(prev.bestTimeSec, timeSec) : timeSec;

    data.completedLevels[levelId] = {
      bestScore,
      stars: bestStars,
      bestTimeSec
    };

    if (levelId >= data.unlockedLevel && levelId < totalLevels) {
      data.unlockedLevel = levelId + 1;
    }
    data.lastPlayedLevel = Math.min(totalLevels, levelId + 1);
    save(data);
    return data;
  }

  function setLastPlayedLevel(levelId) {
    const data = load();
    data.lastPlayedLevel = levelId;
    save(data);
    return data;
  }

  function updateSettings(partial) {
    const data = load();
    data.settings = { ...data.settings, ...partial };
    save(data);
    return data.settings;
  }

  function resetAll() {
    const fresh = cloneDefaults();
    save(fresh);
    return fresh;
  }

  const SaveSystem = {
    STORAGE_KEY,
    load,
    save,
    recordLevelCompletion,
    setLastPlayedLevel,
    updateSettings,
    resetAll
  };

  root.Chronicle = root.Chronicle || {};
  root.Chronicle.Save = SaveSystem;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaveSystem;
  }
})(typeof window !== 'undefined' ? window : globalThis);
