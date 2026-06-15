/* Persistent state. Single source of truth in localStorage. */
window.GF = window.GF || {};
GF.store = (function () {
  const KEY = 'gitfit.state.v1';
  const VERSION = 1;

  function defaults() {
    return {
      version: VERSION,
      profile: {
        name: '',
        sex: 'male',
        age: 30,
        heightCm: 178,
        startWeightKg: 82,
        currentWeightKg: 82,
        goalWeightKg: 75,
        activity: 'light',
        goals: { lose: true, stamina: true, muscle: true },
        equipment: 'bodyweight',
        units: 'imperial',
        waterGoalOz: 128,
        difficulty: 1,
        createdAt: null,
        onboarded: false,
      },
      stats: {
        xp: 0, level: 1,
        streak: 0, longestStreak: 0, lastWorkoutDate: null, lastActiveDate: null,
        totalWorkouts: 0, totalExercises: 0, totalWaterOz: 0, totalCalories: 0,
      },
      days: {},                 // 'YYYY-MM-DD' -> { water, ex:{}, done, calories, weightKg }
      weightLog: [],            // [{ date, kg }]
      achievements: {},         // id -> ISO date unlocked
      settings: { sound: true, haptics: true },
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const parsed = JSON.parse(raw);
      return migrate(parsed);
    } catch (e) {
      console.warn('GitFIT: load failed, starting fresh', e);
      return defaults();
    }
  }

  function migrate(s) {
    const base = defaults();
    // shallow-merge top level, deep-merge known objects, so new fields appear after updates
    const merged = Object.assign({}, base, s);
    merged.profile = Object.assign({}, base.profile, s.profile || {});
    merged.profile.goals = Object.assign({}, base.profile.goals, (s.profile && s.profile.goals) || {});
    merged.stats = Object.assign({}, base.stats, s.stats || {});
    merged.settings = Object.assign({}, base.settings, s.settings || {});
    merged.days = s.days || {};
    merged.weightLog = s.weightLog || [];
    merged.achievements = s.achievements || {};
    merged.version = VERSION;
    return merged;
  }

  let saveTimer = null;
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('GitFIT: save failed', e);
    }
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 120);
  }

  /* ----- date helpers ----- */
  function todayKey(d) {
    d = d || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function dayDiff(aKey, bKey) {
    const a = new Date(aKey + 'T00:00:00');
    const b = new Date(bKey + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function daysSinceStart() {
    if (!state.profile.createdAt) return 0;
    return Math.max(0, dayDiff(state.profile.createdAt.slice(0, 10), todayKey()));
  }

  /* ----- day record ----- */
  function day(key) {
    key = key || todayKey();
    if (!state.days[key]) {
      state.days[key] = { water: 0, ex: {}, done: false, calories: 0, weightKg: null, quests: {} };
    }
    return state.days[key];
  }

  function reset() {
    state = defaults();
    save();
  }

  return {
    get state() { return state; },
    save, saveSoon, reset, defaults,
    todayKey, dayDiff, daysSinceStart, day,
  };
})();
