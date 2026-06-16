/* Persistent state (v2). Single source of truth in localStorage. */
window.GF = window.GF || {};
GF.store = (function () {
  const KEY = 'gitfit.state.v1';
  const VERSION = 2;

  function defaults() {
    return {
      version: VERSION,
      profile: {
        name: '', sex: 'male', age: 30, heightCm: 178,
        startWeightKg: 82, currentWeightKg: 82, goalWeightKg: 75,
        activity: 'light',
        goals: { lose: true, stamina: true, muscle: true },
        program: 'hybrid',          // muscle | stamina | fatloss | hybrid
        environment: 'gym',         // gym | dumbbell | home
        diet: 'omnivore',           // omnivore | vegetarian
        units: 'imperial',
        waterGoalOz: 128,
        difficulty: 1,
        createdAt: null,
        onboarded: false,
      },
      stats: {
        xp: 0, level: 1,
        streak: 0, longestStreak: 0, lastWorkoutDate: null,
        totalWorkouts: 0, totalExercises: 0, totalSets: 0,
        totalWaterOz: 0, totalCalories: 0, totalVolumeLb: 0,
        prCount: 0, mealsLogged: 0,
      },
      days: {},                 // 'YYYY-MM-DD' -> day record
      weightLog: [],            // [{ date, kg }]
      lifts: {},                // exId -> { best:{e1rm,w,reps,date}, last:{date, sets:[{w,reps}]} }
      achievements: {},         // id -> ISO unlocked
      settings: { sound: true, haptics: true },
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return migrate(JSON.parse(raw));
    } catch (e) {
      console.warn('GitFIT: load failed, starting fresh', e);
      return defaults();
    }
  }

  function migrate(s) {
    const base = defaults();
    const m = Object.assign({}, base, s);
    m.profile = Object.assign({}, base.profile, s.profile || {});
    m.profile.goals = Object.assign({}, base.profile.goals, (s.profile && s.profile.goals) || {});
    m.stats = Object.assign({}, base.stats, s.stats || {});
    m.settings = Object.assign({}, base.settings, s.settings || {});
    m.days = s.days || {};
    m.weightLog = s.weightLog || [];
    m.lifts = s.lifts || {};
    m.achievements = s.achievements || {};
    // v1 -> v2: pick a program from existing goals if user predates programs
    if (!s.profile || !s.profile.program) m.profile.program = GF.suggestProgram(m.profile.goals);
    m.version = VERSION;
    return m;
  }

  let saveTimer = null;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('GitFIT: save failed', e); }
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 120); }

  /* ----- date helpers ----- */
  function todayKey(d) {
    d = d || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function dayDiff(aKey, bKey) {
    return Math.round((new Date(bKey + 'T00:00:00') - new Date(aKey + 'T00:00:00')) / 86400000);
  }
  function daysSinceStart() {
    if (!state.profile.createdAt) return 0;
    return Math.max(0, dayDiff(state.profile.createdAt.slice(0, 10), todayKey()));
  }

  /* ----- day record ----- */
  function day(key) {
    key = key || todayKey();
    if (!state.days[key]) {
      state.days[key] = {
        water: 0, ex: {}, sets: {}, done: false,
        calories: 0, cardioSec: 0, volume: 0,
        weightKg: null, mealSeed: 0, mealsEaten: {},
      };
    }
    const d = state.days[key];
    // backfill fields for records created by older versions
    if (d.sets == null) d.sets = {};
    if (d.volume == null) d.volume = 0;
    if (d.mealSeed == null) d.mealSeed = 0;
    if (d.mealsEaten == null) d.mealsEaten = {};
    return d;
  }

  function reset() { state = defaults(); save(); }

  /* ----- equipment available from environment ----- */
  const ENVIRONMENTS = {
    gym: ['machine', 'cable', 'dumbbell', 'barbell', 'bodyweight', 'cardio'],
    dumbbell: ['dumbbell', 'bodyweight', 'cardio'],
    home: ['bodyweight', 'cardio'],
  };
  function allowedEquip() {
    return ENVIRONMENTS[state.profile.environment] || ENVIRONMENTS.gym;
  }

  return {
    get state() { return state; },
    save, saveSoon, reset, defaults,
    todayKey, dayDiff, daysSinceStart, day, allowedEquip, ENVIRONMENTS,
  };
})();
