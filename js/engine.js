/* Engine: daily workout generation, progression, scoring, XP, achievements. */
window.GF = window.GF || {};
GF.engine = (function () {
  const store = GF.store;

  /* ---------------- math helpers ---------------- */
  function hashStr(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const round5 = (n) => Math.max(5, Math.round(n / 5) * 5);

  /* ---------------- unit + body math ---------------- */
  const kgToLb = (kg) => kg * 2.2046226;
  const lbToKg = (lb) => lb / 2.2046226;
  const cmToIn = (cm) => cm / 2.54;

  function bmr() {
    const p = store.state.profile;
    const base = 10 * p.currentWeightKg + 6.25 * p.heightCm - 5 * p.age;
    return Math.round(p.sex === 'female' ? base - 161 : base + 5);
  }
  const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  function tdee() {
    return Math.round(bmr() * (ACTIVITY[store.state.profile.activity] || 1.375));
  }
  function calorieTarget() {
    const p = store.state.profile;
    const t = tdee();
    let deficit = 0;
    if (p.goals.lose) deficit = 500;
    else if (p.goals.muscle) deficit = -150; // small surplus for lean gain
    return Math.max(Math.round(bmr() * 1.1), t - deficit);
  }
  function proteinTargetG() {
    // 1.6 g/kg supports muscle retention/growth in a deficit
    return Math.round(store.state.profile.currentWeightKg * 1.6);
  }

  /* ---------------- workout generation ---------------- */
  function progressFactor(weekNum) {
    const diff = store.state.profile.difficulty || 1;
    return clamp(1 + 0.06 * weekNum + 0.09 * (diff - 1), 1, 2.4);
  }

  function setsFor(kind, rng) {
    if (kind === 'recovery') return 1;
    if (kind === 'cardio') return 3;
    return 3;
  }

  function workout(dateKey) {
    dateKey = dateKey || store.todayKey();
    const startKey = (store.state.profile.createdAt || new Date().toISOString()).slice(0, 10);
    const dayOfProgram = Math.max(0, store.dayDiff(startKey, dateKey));
    const splitIndex = dayOfProgram % GF.SPLIT.length;
    const weekNum = Math.floor(dayOfProgram / GF.SPLIT.length);
    const plan = GF.SPLIT[splitIndex];
    const rng = mulberry32(hashStr(dateKey + ':' + plan.key));
    const pf = progressFactor(weekNum);

    const used = new Set();
    const exercises = plan.pools.map((pool) => {
      let pick;
      if (pool === 'walk') {
        pick = GF.byId.walk;
      } else {
        // 'walk' is reserved for its own dedicated slot, never drawn at random
        let candidates = GF.LIBRARY.filter((e) => e.cat === pool && e.id !== 'walk' && !used.has(e.id));
        if (!candidates.length) candidates = GF.LIBRARY.filter((e) => e.cat === pool && e.id !== 'walk');
        pick = candidates[Math.floor(rng() * candidates.length)];
      }
      used.add(pick.id);

      const sets = pick.id === 'walk' ? 1 : setsFor(plan.kind, rng);
      let value, unit;
      if (pick.type === 'reps') {
        value = Math.max(4, Math.round(pick.base * pf));
        unit = 'reps';
      } else {
        value = pick.id === 'walk' ? Math.round(pick.base * (1 + 0.05 * weekNum)) : round5(pick.base * pf);
        unit = 'sec';
      }
      const rest = plan.kind === 'cardio' ? 20 : plan.kind === 'recovery' ? 0 : 45;
      return { id: pick.id, name: pick.name, cat: pick.cat, type: pick.type, sets, value, unit, met: pick.met, rest, muscles: pick.muscles };
    });

    return {
      dateKey, splitKey: plan.key, focus: plan.focus, kind: plan.kind, icon: plan.icon,
      sub: plan.sub, minutes: plan.minutes, weekNum, exercises,
      estCalories: estimateCalories(exercises),
    };
  }

  function exActiveSeconds(ex) {
    if (ex.type === 'reps') return ex.sets * ex.value * 3; // ~3s per rep
    return ex.sets * ex.value;
  }
  function estimateCalories(exercises) {
    const kg = store.state.profile.currentWeightKg;
    let cal = 0;
    exercises.forEach((ex) => {
      const min = exActiveSeconds(ex) / 60;
      cal += (ex.met * 3.5 * kg / 200) * min;
    });
    return Math.round(cal);
  }

  /* ---------------- XP + levels ---------------- */
  const XP = { exercise: 12, workoutBonus: 60, waterGoal: 40, weightLog: 15, perfectDay: 50 };

  function xpToClear(level) { return 100 + (level - 1) * 40; }
  function levelInfo(xp) {
    let level = 1, rem = xp;
    while (rem >= xpToClear(level)) { rem -= xpToClear(level); level++; }
    const span = xpToClear(level);
    return { level, into: rem, span, pct: Math.round((rem / span) * 100) };
  }
  function title(level) {
    if (level >= 20) return 'Legend';
    if (level >= 15) return 'Machine';
    if (level >= 11) return 'Beast';
    if (level >= 8) return 'Athlete';
    if (level >= 5) return 'Grinder';
    if (level >= 3) return 'Mover';
    return 'Rookie';
  }
  function award(xp) {
    const s = store.state.stats;
    const before = levelInfo(s.xp).level;
    s.xp += xp;
    const after = levelInfo(s.xp).level;
    return { leveledUp: after > before, newLevel: after };
  }

  /* ---------------- streak ---------------- */
  function computeStreak() {
    const days = store.state.days;
    const todayDone = (days[store.todayKey()] || {}).done;
    let start = todayDone ? 0 : 1; // forgiving: today pending doesn't break it yet
    let n = 0;
    for (let i = start; i < 400; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = store.todayKey(d);
      if (days[key] && days[key].done) n++;
      else break;
    }
    return n;
  }

  /* ---------------- stamina score ---------------- */
  function staminaScore() {
    const days = store.state.days;
    let cardioSec = 0, completedDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const rec = days[store.todayKey(d)];
      if (rec) { cardioSec += rec.cardioSec || 0; if (rec.done) completedDays++; }
    }
    const cardioMin = cardioSec / 60;
    const base = store.daysSinceStart() === 0 ? 0 : 12;
    const score = base + cardioMin * 1.4 + completedDays * 5;
    return clamp(Math.round(score), 0, 100);
  }

  /* ---------------- actions ---------------- */
  function isCardio(cat) { return cat === 'cardio'; }

  function toggleExercise(wk, ex, done) {
    const rec = store.day(wk.dateKey);
    const events = { achievements: [], leveledUp: false, workoutCompleted: false, xp: 0 };
    if (done && !rec.ex[ex.id]) {
      rec.ex[ex.id] = true;
      store.state.stats.totalExercises++;
      const sec = exActiveSeconds(ex);
      const cal = Math.round((ex.met * 3.5 * store.state.profile.currentWeightKg / 200) * (sec / 60));
      rec.calories += cal;
      store.state.stats.totalCalories += cal;
      if (isCardio(ex.cat)) rec.cardioSec = (rec.cardioSec || 0) + sec;
      const a = award(XP.exercise); events.leveledUp = a.leveledUp; events.xp += XP.exercise;
    } else if (!done && rec.ex[ex.id]) {
      delete rec.ex[ex.id];
      store.state.stats.totalExercises = Math.max(0, store.state.stats.totalExercises - 1);
    }

    // workout completion = every exercise checked
    const allDone = wk.exercises.every((e) => rec.ex[e.id]);
    if (allDone && !rec.done) {
      rec.done = true;
      store.state.stats.totalWorkouts++;
      store.state.stats.lastWorkoutDate = wk.dateKey;
      const a = award(XP.workoutBonus); events.leveledUp = events.leveledUp || a.leveledUp;
      events.xp += XP.workoutBonus;
      events.workoutCompleted = true;
      if (new Date().getHours() < 9 && wk.dateKey === store.todayKey()) store.state.stats.earlyBird = true;
      const streak = computeStreak();
      store.state.stats.longestStreak = Math.max(store.state.stats.longestStreak || 0, streak);
    } else if (!allDone && rec.done) {
      rec.done = false;
      store.state.stats.totalWorkouts = Math.max(0, store.state.stats.totalWorkouts - 1);
    }
    events.achievements = checkAchievements();
    store.saveSoon();
    return events;
  }

  function addWater(oz) {
    const rec = store.day();
    const goal = store.state.profile.waterGoalOz;
    const was = rec.water;
    rec.water = clamp(rec.water + oz, 0, goal * 2);
    const delta = rec.water - was;
    if (delta > 0) store.state.stats.totalWaterOz += delta;
    const events = { goalHit: false, achievements: [], xp: 0, leveledUp: false };
    if (was < goal && rec.water >= goal) {
      events.goalHit = true;
      store.state.stats.daysWaterGoal = (store.state.stats.daysWaterGoal || 0) + 1;
      const a = award(XP.waterGoal); events.xp = XP.waterGoal; events.leveledUp = a.leveledUp;
    }
    events.achievements = checkAchievements();
    store.saveSoon();
    return events;
  }

  function logWeight(kg) {
    const rec = store.day();
    const firstToday = rec.weightKg == null;
    rec.weightKg = kg;
    store.state.profile.currentWeightKg = kg;
    const key = store.todayKey();
    const existing = store.state.weightLog.find((w) => w.date === key);
    if (existing) existing.kg = kg;
    else store.state.weightLog.push({ date: key, kg });
    store.state.weightLog.sort((a, b) => a.date.localeCompare(b.date));
    const events = { achievements: [], xp: 0, leveledUp: false };
    if (firstToday) { const a = award(XP.weightLog); events.xp = XP.weightLog; events.leveledUp = a.leveledUp; }
    events.achievements = checkAchievements();
    store.saveSoon();
    return events;
  }

  /* ---------------- achievements ---------------- */
  const ACHIEVEMENTS = [
    { id: 'first_workout', name: 'First Rep', desc: 'Finish a workout', icon: 'bolt', test: (s) => s.stats.totalWorkouts >= 1 },
    { id: 'streak_3', name: 'On Fire', desc: '3-day streak', icon: 'flame', test: () => computeStreak() >= 3 },
    { id: 'streak_7', name: 'Unbreakable', desc: '7-day streak', icon: 'fire', test: () => computeStreak() >= 7 },
    { id: 'streak_30', name: 'Relentless', desc: '30-day streak', icon: 'crown', test: () => computeStreak() >= 30 || (store.state.stats.longestStreak || 0) >= 30 },
    { id: 'gallon_1', name: 'Hydrated', desc: 'Hit a gallon', icon: 'drop', test: (s) => (s.stats.daysWaterGoal || 0) >= 1 },
    { id: 'water_7', name: 'Water Boss', desc: '7 hydration goals', icon: 'drop', test: (s) => (s.stats.daysWaterGoal || 0) >= 7 },
    { id: 'workouts_10', name: 'Committed', desc: '10 workouts done', icon: 'dumbbell', test: (s) => s.stats.totalWorkouts >= 10 },
    { id: 'workouts_25', name: 'Iron Habit', desc: '25 workouts done', icon: 'medal', test: (s) => s.stats.totalWorkouts >= 25 },
    { id: 'workouts_50', name: 'Half Century', desc: '50 workouts done', icon: 'trophy', test: (s) => s.stats.totalWorkouts >= 50 },
    { id: 'ex_100', name: 'Centurion', desc: '100 exercises', icon: 'target', test: (s) => s.stats.totalExercises >= 100 },
    { id: 'level_5', name: 'Level 5', desc: 'Reach level 5', icon: 'star', test: (s) => levelInfo(s.stats.xp).level >= 5 },
    { id: 'level_10', name: 'Level 10', desc: 'Reach level 10', icon: 'rocket', test: (s) => levelInfo(s.stats.xp).level >= 10 },
    { id: 'early_bird', name: 'Early Bird', desc: 'Train before 9am', icon: 'clock', test: (s) => !!s.stats.earlyBird },
    { id: 'weight_5', name: 'Lighter', desc: 'Down 5 lb', icon: 'scale', test: (s) => kgToLb(s.profile.startWeightKg - s.profile.currentWeightKg) >= 5 },
    { id: 'perfect_day', name: 'Perfect Day', desc: 'Workout + water + weigh-in', icon: 'sparkles', test: (s) => { const d = s.days[store.todayKey()]; return d && d.done && d.water >= s.profile.waterGoalOz && d.weightKg != null; } },
    { id: 'goal_weight', name: 'Goal Crusher', desc: 'Hit your goal weight', icon: 'award', test: (s) => s.profile.currentWeightKg <= s.profile.goalWeightKg },
  ];

  function checkAchievements() {
    const s = store.state;
    const fresh = [];
    ACHIEVEMENTS.forEach((a) => {
      if (!s.achievements[a.id] && a.test(s)) {
        s.achievements[a.id] = new Date().toISOString();
        fresh.push(a);
      }
    });
    return fresh;
  }

  /* ---------------- summaries ---------------- */
  function weightDisplay(kg) {
    if (store.state.profile.units === 'metric') return { val: Math.round(kg * 10) / 10, unit: 'kg' };
    return { val: Math.round(kgToLb(kg) * 10) / 10, unit: 'lb' };
  }
  function progressPct() {
    const p = store.state.profile;
    const total = p.startWeightKg - p.goalWeightKg;
    if (Math.abs(total) < 0.1) return 100;
    const done = p.startWeightKg - p.currentWeightKg;
    return clamp(Math.round((done / total) * 100), 0, 100);
  }

  return {
    workout, estimateCalories, toggleExercise, addWater, logWeight,
    levelInfo, title, award, computeStreak, staminaScore,
    bmr, tdee, calorieTarget, proteinTargetG, checkAchievements, ACHIEVEMENTS,
    weightDisplay, progressPct, kgToLb, lbToKg, cmToIn, XP, isCardio,
  };
})();
