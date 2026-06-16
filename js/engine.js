/* Engine (v2): program-driven workouts, set logging, PRs, meals, scoring. */
window.GF = window.GF || {};
GF.engine = (function () {
  const store = GF.store;

  /* ---------------- rng + math ---------------- */
  function hashStr(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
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

  /* ---------------- units + body ---------------- */
  const kgToLb = (kg) => kg * 2.2046226;
  const lbToKg = (lb) => lb / 2.2046226;
  const cmToIn = (cm) => cm / 2.54;
  function loadDisplay(lb) {
    if (store.state.profile.units === 'metric') return { val: Math.round(lb / 2.2046226 * 2) / 2, unit: 'kg' };
    return { val: Math.round(lb), unit: 'lb' };
  }
  function inputToLb(val) { return store.state.profile.units === 'metric' ? kgToLb(val) : val; }
  function e1rm(wLb, reps) { return wLb * (1 + reps / 30); }

  function bmr() {
    const p = store.state.profile;
    const base = 10 * p.currentWeightKg + 6.25 * p.heightCm - 5 * p.age;
    return Math.round(p.sex === 'female' ? base - 161 : base + 5);
  }
  const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  function tdee() { return Math.round(bmr() * (ACTIVITY[store.state.profile.activity] || 1.375)); }
  function calorieTarget() {
    const p = store.state.profile, t = tdee();
    let deficit = 0;
    if (p.goals.lose) deficit = 500; else if (p.goals.muscle) deficit = -150;
    return Math.max(Math.round(bmr() * 1.1), t - deficit);
  }
  function proteinTargetG() { return Math.round(store.state.profile.currentWeightKg * 1.6); }

  /* ---------------- workout generation ---------------- */
  function program() { return GF.PROGRAMS[store.state.profile.program] || GF.PROGRAMS.hybrid; }

  function pickCardio(modality, rng, override, weekNum) {
    let pool = GF.LIBRARY.filter((e) => e.group === 'cardio');
    const env = store.state.profile.environment;
    if (env !== 'gym') pool = pool.filter((e) => e.equip === 'bodyweight' || e.id === 'brisk_walk');
    let want;
    if (modality === 'finisher' || modality === 'HIIT') want = pool.filter((e) => e.modality === 'HIIT');
    else if (modality === 'recovery') want = pool.filter((e) => e.modality === 'recovery' || e.modality === 'LISS');
    else want = pool.filter((e) => e.modality === 'LISS' || e.modality === 'mixed');
    if (!want || !want.length) want = pool;
    const pick = want[Math.floor(rng() * want.length)] || pool[0];
    let dur = override || pick.dur;
    if (modality === 'finisher') dur = 300;
    if (!override) dur = Math.round(dur * (1 + 0.04 * weekNum)); // engine grows a little over weeks
    return { pick, dur };
  }

  function workout(dateKey) {
    dateKey = dateKey || store.todayKey();
    const prog = program();
    const sched = prog.schedule;
    const startKey = (store.state.profile.createdAt || new Date().toISOString()).slice(0, 10);
    const dayOfProgram = Math.max(0, store.dayDiff(startKey, dateKey));
    const idx = dayOfProgram % sched.length;
    const weekNum = Math.floor(dayOfProgram / sched.length);
    const plan = sched[idx];
    const rng = mulberry32(hashStr(dateKey + ':' + prog.id + ':' + plan.key));
    const equip = store.allowedEquip();
    const used = new Set();
    const exercises = [];

    plan.blocks.forEach((block) => {
      if (block.cardio) {
        const { pick, dur } = pickCardio(block.cardio, rng, block.dur, weekNum);
        if (pick && !used.has(pick.id)) {
          used.add(pick.id);
          exercises.push(cardioEntry(pick, dur));
        } else if (pick) {
          exercises.push(cardioEntry(pick, dur));
        }
        return;
      }
      const n = block.n || 1;
      let pool = GF.byGroup(block.group, equip);
      if (!pool.length) pool = GF.byGroup(block.group); // fallback ignore equipment
      for (let i = 0; i < n; i++) {
        let cands = pool.filter((e) => !used.has(e.id));
        if (!cands.length) cands = pool;
        const pick = cands[Math.floor(rng() * cands.length)];
        used.add(pick.id);
        // a timed move (e.g. plank) runs on the timer even inside a strength block
        exercises.push(pick.type === 'cardio' ? cardioEntry(pick, pick.dur) : strengthEntry(pick, weekNum));
      }
    });

    const restBase = plan.kind === 'strength' ? 75 : plan.kind === 'hybrid' ? 45 : 30;
    exercises.forEach((e) => { if (e.kind === 'strength') e.rest = restBase; });

    return {
      dateKey, programId: prog.id, programName: prog.name, dayKey: plan.key,
      focus: plan.focus, kind: plan.kind, icon: plan.icon, sub: plan.sub, note: plan.note,
      weekNum, exercises, estCalories: estimateCalories(exercises),
    };
  }

  function strengthEntry(ex, weekNum) {
    const repTarget = Math.min(ex.rep[1], ex.rep[0] + weekNum);
    const lift = store.state.lifts[ex.id];
    const sug = liftSuggestion(ex, lift);
    return {
      kind: 'strength', id: ex.id, name: ex.name, group: ex.group, equip: ex.equip,
      muscles: ex.muscles, compound: ex.compound, inc: ex.inc, met: ex.met,
      sets: ex.sets || 3, repLow: ex.rep[0], repHigh: ex.rep[1], repTarget, rest: 75,
      last: lift && lift.last ? lift.last : null, best: lift && lift.best ? lift.best : null,
      suggestLb: sug.w, suggestNote: sug.note,
    };
  }
  function cardioEntry(ex, dur) {
    return {
      kind: 'cardio', id: ex.id, name: ex.name, group: ex.group, equip: ex.equip || 'cardio',
      muscles: ex.muscles, met: ex.met, dur: dur || ex.dur || 40,
      modality: ex.modality || (ex.group === 'core' ? 'hold' : 'LISS'), rest: 0,
    };
  }

  function liftSuggestion(ex, lift) {
    if (!lift || !lift.last || !lift.last.sets.length) {
      return { w: null, note: `Pick a weight you can control for ${ex.rep[0]}–${ex.rep[1]} clean reps.` };
    }
    const sets = lift.last.sets;
    const topW = Math.max.apply(null, sets.map((s) => s.w));
    const hitTop = sets.length >= (ex.sets || 3) && sets.every((s) => s.reps >= ex.rep[1]);
    const d = loadDisplay(topW), dInc = loadDisplay(topW + ex.inc);
    if (hitTop) return { w: topW + ex.inc, note: `You maxed the reps last time — go up to ${dInc.val} ${dInc.unit}.` };
    return { w: topW, note: `Last time: ${d.val} ${d.unit}. Match it and add a rep or two.` };
  }

  function exActiveSeconds(e) {
    if (e.kind === 'cardio') return e.dur;
    return e.sets * (e.repTarget * 3 + e.rest * 0.5);
  }
  function estimateCalories(list) {
    const kg = store.state.profile.currentWeightKg;
    let cal = 0;
    list.forEach((e) => { cal += (e.met * 3.5 * kg / 200) * (exActiveSeconds(e) / 60); });
    return Math.round(cal);
  }

  /* ---------------- XP + levels ---------------- */
  const XP = { set: 6, exercise: 10, workoutBonus: 60, waterGoal: 40, weightLog: 15, pr: 35, protein: 30, meal: 8 };
  function xpToClear(level) { return 100 + (level - 1) * 40; }
  function levelInfo(xp) {
    let level = 1, rem = xp;
    while (rem >= xpToClear(level)) { rem -= xpToClear(level); level++; }
    const span = xpToClear(level);
    return { level, into: rem, span, pct: Math.round((rem / span) * 100) };
  }
  function title(l) {
    if (l >= 20) return 'Legend'; if (l >= 15) return 'Machine'; if (l >= 11) return 'Beast';
    if (l >= 8) return 'Athlete'; if (l >= 5) return 'Grinder'; if (l >= 3) return 'Mover'; return 'Rookie';
  }
  function award(xp) {
    const s = store.state.stats, before = levelInfo(s.xp).level;
    s.xp += xp;
    const after = levelInfo(s.xp).level;
    return { leveledUp: after > before, newLevel: after };
  }

  /* ---------------- streak + stamina ---------------- */
  function computeStreak() {
    const days = store.state.days;
    const todayDone = (days[store.todayKey()] || {}).done;
    let start = todayDone ? 0 : 1, n = 0;
    for (let i = start; i < 400; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      if ((days[store.todayKey(d)] || {}).done) n++; else break;
    }
    return n;
  }
  function staminaScore() {
    const days = store.state.days;
    let cardioSec = 0, doneDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const rec = days[store.todayKey(d)];
      if (rec) { cardioSec += rec.cardioSec || 0; if (rec.done) doneDays++; }
    }
    const base = store.daysSinceStart() === 0 ? 0 : 12;
    return clamp(Math.round(base + (cardioSec / 60) * 1.3 + doneDays * 5), 0, 100);
  }

  /* ---------------- set logging + completion ---------------- */
  function checkComplete(wk, exId) {
    const rec = store.day(wk.dateKey);
    const ex = wk.exercises.find((e) => e.id === exId);
    if (!ex) return false;
    if (ex.kind === 'cardio') return !!rec.ex[exId];
    const done = (rec.sets[exId] || []).filter((s) => s && s.done).length;
    return done >= ex.sets;
  }

  function recomputeDayVolume(rec) {
    let vol = 0;
    Object.keys(rec.sets).forEach((id) => (rec.sets[id] || []).forEach((s) => { if (s && s.done) vol += s.w * s.reps; }));
    rec.volume = Math.round(vol);
  }

  function logSet(wk, exId, idx, wLb, reps) {
    const rec = store.day(wk.dateKey);
    const ex = wk.exercises.find((e) => e.id === exId);
    rec.sets[exId] = rec.sets[exId] || [];
    const prev = rec.sets[exId][idx];
    const events = { achievements: [], leveledUp: false, pr: null, workoutCompleted: false, xp: 0 };

    if (prev && prev.done) {
      store.state.stats.totalSets = Math.max(0, store.state.stats.totalSets - 1);
      store.state.stats.totalVolumeLb = Math.max(0, store.state.stats.totalVolumeLb - prev.w * prev.reps);
    }
    rec.sets[exId][idx] = { w: wLb, reps, done: true };
    store.state.stats.totalSets++;
    store.state.stats.totalVolumeLb += wLb * reps;
    const a = award(XP.set); events.xp += XP.set; events.leveledUp = a.leveledUp;
    recomputeDayVolume(rec);

    const pr = refreshLift(exId);
    if (pr.newPR) {
      store.state.stats.prCount++;
      events.pr = pr;
      const a2 = award(XP.pr); events.xp += XP.pr; events.leveledUp = events.leveledUp || a2.leveledUp;
    }
    finishIfComplete(wk, exId, events);
    store.saveSoon();
    return events;
  }

  function unlogSet(wk, exId, idx) {
    const rec = store.day(wk.dateKey);
    const prev = (rec.sets[exId] || [])[idx];
    if (prev && prev.done) {
      store.state.stats.totalSets = Math.max(0, store.state.stats.totalSets - 1);
      store.state.stats.totalVolumeLb = Math.max(0, store.state.stats.totalVolumeLb - prev.w * prev.reps);
      rec.sets[exId][idx] = { w: prev.w, reps: prev.reps, done: false };
      recomputeDayVolume(rec);
      refreshLift(exId);
      // recheck completion
      if (rec.ex[exId] && !checkComplete(wk, exId)) {
        delete rec.ex[exId];
        store.state.stats.totalExercises = Math.max(0, store.state.stats.totalExercises - 1);
        if (rec.done) { rec.done = false; store.state.stats.totalWorkouts = Math.max(0, store.state.stats.totalWorkouts - 1); }
      }
    }
    store.saveSoon();
  }

  function refreshLift(exId) {
    const rec = store.day();
    const sets = (rec.sets[exId] || []).filter((s) => s && s.done);
    if (!sets.length) return { newPR: false };
    store.state.lifts[exId] = store.state.lifts[exId] || {};
    store.state.lifts[exId].last = { date: store.todayKey(), sets: sets.map((s) => ({ w: s.w, reps: s.reps })) };
    let bestE = 0, bw = 0, br = 0;
    sets.forEach((s) => { const e = e1rm(s.w, s.reps); if (e > bestE) { bestE = e; bw = s.w; br = s.reps; } });
    const prev = store.state.lifts[exId].best;
    if (!prev || bestE > prev.e1rm + 0.01) {
      store.state.lifts[exId].best = { e1rm: bestE, w: bw, reps: br, date: store.todayKey() };
      if (prev) return { newPR: true, w: bw, reps: br, e1rm: bestE };
    }
    return { newPR: false };
  }

  function completeCardio(wk, exId, durSec) {
    const rec = store.day(wk.dateKey);
    const ex = wk.exercises.find((e) => e.id === exId);
    const events = { achievements: [], leveledUp: false, workoutCompleted: false, xp: 0 };
    if (rec.ex[exId]) return events;
    rec.ex[exId] = true;
    rec.cardioSec = (rec.cardioSec || 0) + (durSec || ex.dur);
    const cal = Math.round((ex.met * 3.5 * store.state.profile.currentWeightKg / 200) * ((durSec || ex.dur) / 60));
    rec.calories += cal; store.state.stats.totalCalories += cal;
    finishIfComplete(wk, exId, events, true);
    store.saveSoon();
    return events;
  }

  function finishIfComplete(wk, exId, events, isCardio) {
    const rec = store.day(wk.dateKey);
    if (!rec.ex[exId] && (isCardio || checkComplete(wk, exId))) {
      rec.ex[exId] = true;
      store.state.stats.totalExercises++;
      const a = award(XP.exercise); events.xp += XP.exercise; events.leveledUp = events.leveledUp || a.leveledUp;
    }
    const allDone = wk.exercises.every((e) => rec.ex[e.id]);
    if (allDone && !rec.done) {
      rec.done = true;
      store.state.stats.totalWorkouts++;
      store.state.stats.lastWorkoutDate = wk.dateKey;
      const a = award(XP.workoutBonus); events.xp += XP.workoutBonus; events.leveledUp = events.leveledUp || a.leveledUp;
      events.workoutCompleted = true;
      if (new Date().getHours() < 9 && wk.dateKey === store.todayKey()) store.state.stats.earlyBird = true;
      store.state.stats.longestStreak = Math.max(store.state.stats.longestStreak || 0, computeStreak());
    }
    Array.prototype.push.apply(events.achievements, checkAchievements());
  }

  /* ---------------- water + weight ---------------- */
  function addWater(oz) {
    const rec = store.day(), goal = store.state.profile.waterGoalOz, was = rec.water;
    rec.water = clamp(rec.water + oz, 0, goal * 2);
    if (rec.water > was) store.state.stats.totalWaterOz += (rec.water - was);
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
    const rec = store.day(), first = rec.weightKg == null;
    rec.weightKg = kg; store.state.profile.currentWeightKg = kg;
    const key = store.todayKey(), ex = store.state.weightLog.find((w) => w.date === key);
    if (ex) ex.kg = kg; else store.state.weightLog.push({ date: key, kg });
    store.state.weightLog.sort((a, b) => a.date.localeCompare(b.date));
    const events = { achievements: [], xp: 0, leveledUp: false };
    if (first) { const a = award(XP.weightLog); events.xp = XP.weightLog; events.leveledUp = a.leveledUp; }
    events.achievements = checkAchievements();
    store.saveSoon();
    return events;
  }

  /* ---------------- meals ---------------- */
  function dayMeals(dateKey) {
    dateKey = dateKey || store.todayKey();
    const rec = store.day(dateKey);
    const diet = store.state.profile.diet;
    const rng = mulberry32(hashStr(dateKey + ':meals:' + diet) + (rec.mealSeed || 0) * 7919);
    const filt = (arr) => arr.filter((m) => diet === 'omnivore' || m.veg);
    const pick = (type) => { const pool = filt(GF.MEALS_BY_TYPE[type] || []); return pool[Math.floor(rng() * pool.length)]; };
    const plan = [pick('breakfast'), pick('lunch'), pick('dinner')].filter(Boolean);
    const calTarget = calorieTarget();
    let sum = plan.reduce((a, m) => a + m.kcal, 0);
    const snackPool = filt(GF.MEALS_BY_TYPE.snack || []).slice();
    let guard = 0;
    while (sum < calTarget - 130 && snackPool.length && guard++ < 3) {
      const s = snackPool.splice(Math.floor(rng() * snackPool.length), 1)[0];
      plan.push(s); sum += s.kcal;
    }
    const protein = plan.reduce((a, m) => a + m.protein, 0);
    return { meals: plan, kcal: sum, protein, target: calTarget, proteinTarget: proteinTargetG() };
  }
  function rerollMeals() { const rec = store.day(); rec.mealSeed = (rec.mealSeed || 0) + 1; store.saveSoon(); }
  function eatMeal(mealId) {
    const rec = store.day(), m = GF.mealById[mealId];
    const events = { achievements: [], xp: 0, leveledUp: false, proteinHit: false };
    if (!m) return events;
    if (rec.mealsEaten[mealId]) { delete rec.mealsEaten[mealId]; store.saveSoon(); return events; }
    rec.mealsEaten[mealId] = true;
    store.state.stats.mealsLogged = (store.state.stats.mealsLogged || 0) + 1;
    const a = award(XP.meal); events.xp += XP.meal; events.leveledUp = a.leveledUp;
    const consumed = eatenTotals();
    if (consumed.protein >= proteinTargetG() && !rec._proteinAwarded) {
      rec._proteinAwarded = true;
      store.state.stats.daysProteinGoal = (store.state.stats.daysProteinGoal || 0) + 1;
      const a2 = award(XP.protein); events.xp += XP.protein; events.proteinHit = true; events.leveledUp = events.leveledUp || a2.leveledUp;
    }
    events.achievements = checkAchievements();
    store.saveSoon();
    return events;
  }
  function eatenTotals() {
    const rec = store.day();
    let kcal = 0, protein = 0;
    Object.keys(rec.mealsEaten).forEach((id) => { const m = GF.mealById[id]; if (m && rec.mealsEaten[id]) { kcal += m.kcal; protein += m.protein; } });
    return { kcal, protein };
  }

  /* ---------------- achievements ---------------- */
  const ACHIEVEMENTS = [
    { id: 'first_workout', name: 'First Rep', desc: 'Finish a workout', icon: 'bolt', test: (s) => s.stats.totalWorkouts >= 1 },
    { id: 'first_pr', name: 'New PR!', desc: 'Set a personal record', icon: 'rocket', test: (s) => (s.stats.prCount || 0) >= 1 },
    { id: 'pr_15', name: 'Record Breaker', desc: '15 PRs', icon: 'medal', test: (s) => (s.stats.prCount || 0) >= 15 },
    { id: 'streak_3', name: 'On Fire', desc: '3-day streak', icon: 'flame', test: () => computeStreak() >= 3 },
    { id: 'streak_7', name: 'Unbreakable', desc: '7-day streak', icon: 'fire', test: () => computeStreak() >= 7 },
    { id: 'streak_30', name: 'Relentless', desc: '30-day streak', icon: 'crown', test: (s) => computeStreak() >= 30 || (s.stats.longestStreak || 0) >= 30 },
    { id: 'sets_100', name: 'Volume Hunter', desc: 'Log 100 sets', icon: 'dumbbell', test: (s) => (s.stats.totalSets || 0) >= 100 },
    { id: 'vol_50k', name: '50K Club', desc: 'Lift 50,000 lb total', icon: 'muscle', test: (s) => (s.stats.totalVolumeLb || 0) >= 50000 },
    { id: 'vol_250k', name: 'Iron Mountain', desc: 'Lift 250,000 lb', icon: 'crown', test: (s) => (s.stats.totalVolumeLb || 0) >= 250000 },
    { id: 'gallon_1', name: 'Hydrated', desc: 'Hit a gallon', icon: 'drop', test: (s) => (s.stats.daysWaterGoal || 0) >= 1 },
    { id: 'water_7', name: 'Water Boss', desc: '7 hydration goals', icon: 'drop', test: (s) => (s.stats.daysWaterGoal || 0) >= 7 },
    { id: 'fueled', name: 'Fueled Up', desc: 'Log your first meal', icon: 'apple', test: (s) => (s.stats.mealsLogged || 0) >= 1 },
    { id: 'protein_7', name: 'Protein Pro', desc: 'Hit protein goal 7 days', icon: 'target', test: (s) => (s.stats.daysProteinGoal || 0) >= 7 },
    { id: 'workouts_10', name: 'Committed', desc: '10 workouts', icon: 'dumbbell', test: (s) => s.stats.totalWorkouts >= 10 },
    { id: 'workouts_50', name: 'Half Century', desc: '50 workouts', icon: 'trophy', test: (s) => s.stats.totalWorkouts >= 50 },
    { id: 'level_5', name: 'Level 5', desc: 'Reach level 5', icon: 'star', test: (s) => levelInfo(s.stats.xp).level >= 5 },
    { id: 'level_10', name: 'Level 10', desc: 'Reach level 10', icon: 'rocket', test: (s) => levelInfo(s.stats.xp).level >= 10 },
    { id: 'early_bird', name: 'Early Bird', desc: 'Train before 9am', icon: 'clock', test: (s) => !!s.stats.earlyBird },
    { id: 'weight_5', name: 'Lighter', desc: 'Down 5 lb', icon: 'scale', test: (s) => kgToLb(s.profile.startWeightKg - s.profile.currentWeightKg) >= 5 },
    { id: 'goal_weight', name: 'Goal Crusher', desc: 'Hit goal weight', icon: 'award', test: (s) => s.profile.currentWeightKg <= s.profile.goalWeightKg },
    { id: 'perfect_day', name: 'Perfect Day', desc: 'Workout + water + weigh-in', icon: 'sparkles', test: (s) => { const d = s.days[store.todayKey()]; return d && d.done && d.water >= s.profile.waterGoalOz && d.weightKg != null; } },
  ];
  function checkAchievements() {
    const s = store.state, fresh = [];
    ACHIEVEMENTS.forEach((a) => { if (!s.achievements[a.id] && a.test(s)) { s.achievements[a.id] = new Date().toISOString(); fresh.push(a); } });
    return fresh;
  }

  /* ---------------- summaries ---------------- */
  function weightDisplay(kg) {
    if (store.state.profile.units === 'metric') return { val: Math.round(kg * 10) / 10, unit: 'kg' };
    return { val: Math.round(kgToLb(kg) * 10) / 10, unit: 'lb' };
  }
  function progressPct() {
    const p = store.state.profile, total = p.startWeightKg - p.goalWeightKg;
    if (Math.abs(total) < 0.1) return 100;
    return clamp(Math.round(((p.startWeightKg - p.currentWeightKg) / total) * 100), 0, 100);
  }

  return {
    workout, program, estimateCalories, exActiveSeconds,
    logSet, unlogSet, completeCardio, checkComplete, addWater, logWeight,
    dayMeals, rerollMeals, eatMeal, eatenTotals,
    levelInfo, title, award, computeStreak, staminaScore,
    bmr, tdee, calorieTarget, proteinTargetG, checkAchievements, ACHIEVEMENTS,
    weightDisplay, progressPct, loadDisplay, inputToLb, e1rm,
    kgToLb, lbToKg, cmToIn, XP,
  };
})();
