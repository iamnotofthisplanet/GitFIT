/* App controller (v2): routing, set logging, timers, meals, modals, PWA. */
(function () {
  const store = GF.store, eng = GF.engine, ui = GF.ui, fx = GF.fx, view = ui.view;
  const esc = ui.esc;
  const render = () => ui.render();
  const num = (id, fb) => { const el = document.getElementById(id); const n = el ? parseFloat(el.value) : NaN; return isFinite(n) ? n : fb; };

  /* ---------------- celebrations ---------------- */
  function applyEvents(ev, opts = {}) {
    if (!ev) return;
    if (opts.tick !== false) { fx.sound.tick(); fx.haptic(10); }
    (ev.achievements || []).forEach((a, i) => setTimeout(() => {
      fx.confetti({ count: 70 }); fx.sound.win(); fx.haptic([20, 40, 20]);
      fx.toast('Achievement unlocked', { emoji: '🏅', sub: a.name + ' — ' + a.desc });
    }, 260 * i));
    if (ev.pr) {
      const d = eng.loadDisplay(ev.pr.w);
      fx.confetti({ count: 130, y: window.innerHeight * 0.42 }); fx.sound.levelup(); fx.haptic([30, 50, 30, 60]);
      fx.toast('New personal record! 💪', { emoji: '🏆', sub: `${d.val} ${d.unit} × ${ev.pr.reps} · +${eng.XP.pr} XP` });
    }
    if (ev.workoutCompleted) {
      fx.confetti({ count: 130, y: window.innerHeight * 0.4 }); fx.sound.win(); fx.haptic([30, 50, 30, 50, 60]);
      fx.toast('Workout complete!', { emoji: '🏆', sub: '+' + eng.XP.workoutBonus + ' XP bonus' });
    }
    if (ev.goalHit) { fx.confetti({ count: 80 }); fx.sound.water(); fx.haptic([20, 30, 40]); fx.toast('Hydration goal smashed!', { emoji: '💧', sub: '+' + eng.XP.waterGoal + ' XP' }); }
    if (ev.proteinHit) { fx.confetti({ count: 70 }); fx.sound.pop(); fx.toast('Protein target hit!', { emoji: '🥩', sub: '+' + eng.XP.protein + ' XP' }); }
    if (ev.leveledUp) setTimeout(() => {
      fx.confetti({ count: 120 }); fx.sound.levelup(); fx.haptic([40, 60, 40, 60]);
      fx.toast('Level ' + ev.newLevel + '!', { emoji: '⭐', sub: eng.title(ev.newLevel) + ' unlocked' });
    }, (ev.workoutCompleted || ev.pr) ? 520 : 0);
  }

  /* ---------------- session helpers ---------------- */
  function resetInputs() {
    view.curW = null; view.curR = null; view.cardioRunning = false;
    clearInterval(view._cardioInt); clearInterval(view._restInt); view.resting = false;
    const wk = eng.workout(); const ex = wk.exercises[view.sessionIdx];
    view.cardioLeft = ex && ex.kind === 'cardio' ? ex.dur : 0;
  }
  function advance() {
    const wk = eng.workout(), total = wk.exercises.length;
    if (view.sessionIdx >= total - 1) { view.sessionIdx = total; window.scrollTo(0, 0); fx.confetti({ count: 150 }); fx.sound.win(); render(); }
    else { view.sessionIdx++; resetInputs(); window.scrollTo(0, 0); render(); }
  }
  function startCardio() {
    const wk = eng.workout(), ex = wk.exercises[view.sessionIdx];
    if (!ex || ex.kind !== 'cardio') return;
    if (view.cardioRunning) { view.cardioRunning = false; clearInterval(view._cardioInt); render(); return; }
    if (!view.cardioLeft) view.cardioLeft = ex.dur;
    view.cardioRunning = true; render();
    clearInterval(view._cardioInt);
    view._cardioInt = setInterval(() => {
      view.cardioLeft--;
      const el = document.getElementById('cardio-num'); if (el) el.textContent = ui.fmtClock(Math.max(0, view.cardioLeft));
      if (view.cardioLeft <= 3 && view.cardioLeft >= 0) fx.sound.tick();
      if (view.cardioLeft <= 0) { clearInterval(view._cardioInt); view.cardioRunning = false; actions['complete-cardio'](ex.id); }
    }, 1000);
  }

  /* ---------------- modals ---------------- */
  function openModal(html) { closeModal(); const d = document.createElement('div'); d.className = 'modal-back'; d.dataset.modal = '1'; d.innerHTML = `<div class="modal"><div class="grab"></div>${html}</div>`; document.body.appendChild(d); }
  function closeModal() { document.querySelectorAll('.modal-back').forEach((m) => m.remove()); }

  function exerciseModal(id) {
    const ex = GF.byId[id]; if (!ex) return;
    const meta = ex.type === 'cardio' ? `${Math.round((ex.dur || 600) / 60)} min` : `${ex.sets || 3} × ${ex.rep[0]}–${ex.rep[1]}`;
    const best = store.state.lifts[id] && store.state.lifts[id].best;
    openModal(`<h3>${esc(ex.name)}</h3><p class="m-sub">${ex.muscles.map(esc).join(' · ')}</p>
      <div class="tag-row"><span class="tag">${esc(ex.group)}</span><span class="tag">${esc(ex.equip)}</span><span class="tag">${meta}</span>${ex.compound ? '<span class="tag">compound</span>' : ''}</div>
      ${best ? `<div class="pill good" style="margin-bottom:14px">${GF.icon.trophy} PR: ${eng.loadDisplay(best.w).val} ${eng.loadDisplay(best.w).unit} × ${best.reps}</div>` : ''}
      <ol class="ex-steps">${ex.steps.map((s, i) => `<li><span class="n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>
      <div class="pill good" style="margin:14px 0">${GF.icon.sparkles} ${esc(ex.tip)}</div>
      <button class="btn btn-ghost" data-action="modal-close">Got it</button>`);
  }
  function mealModal(id) {
    const m = GF.mealById[id]; if (!m) return;
    openModal(`<h3>${esc(m.name)}</h3><p class="m-sub">${esc(m.type)} · ${m.kcal} kcal · ${m.protein}g protein</p>
      <div class="tag-row">${m.items.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      ${m.tip ? `<div class="pill good" style="margin-bottom:14px">${GF.icon.sparkles} ${esc(m.tip)}</div>` : ''}
      <button class="btn ${store.day().mealsEaten[id] ? 'btn-ghost' : 'btn-primary'}" data-action="eat-meal" data-v="${id}">
        ${store.day().mealsEaten[id] ? GF.icon.check + ' Eaten — undo' : GF.icon.check + ' Mark as eaten'}</button>`);
  }
  function weightModal() {
    const wd = eng.weightDisplay(store.state.profile.currentWeightKg);
    openModal(`<h3>Log your weight</h3><p class="m-sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
      <div class="field"><label>Weight (${wd.unit})</label><input id="w-input" class="input" type="number" inputmode="decimal" value="${wd.val}"></div>
      <button class="btn btn-primary" data-action="save-weight">${GF.icon.check} Save weigh-in</button>`);
    setTimeout(() => { const i = document.getElementById('w-input'); if (i) { i.focus(); i.select(); } }, 60);
  }
  function targetsModal() {
    const p = store.state.profile, cw = eng.weightDisplay(p.currentWeightKg), gw = eng.weightDisplay(p.goalWeightKg);
    openModal(`<h3>Update targets</h3><p class="m-sub">Adjust your numbers anytime.</p>
      <div class="field"><label>Current weight (${cw.unit})</label><input id="t-cur" class="input" type="number" inputmode="decimal" value="${cw.val}"></div>
      <div class="field"><label>Goal weight (${gw.unit})</label><input id="t-goal" class="input" type="number" inputmode="decimal" value="${gw.val}"></div>
      <button class="btn btn-primary" data-action="save-targets">${GF.icon.check} Save</button>`);
  }
  function programModal() {
    const cur = store.state.profile.program;
    const cards = GF.PROGRAM_LIST.map((id) => { const p = GF.PROGRAMS[id];
      return `<div class="chip ${cur === id ? 'sel' : ''}" data-action="pick-program" data-v="${id}" style="padding:14px;width:100%">
        <span class="c-ico">${GF.icon[p.icon]}</span><div>${esc(p.name)} <small>${esc(p.desc)}</small></div></div>`; }).join('');
    openModal(`<h3>Choose your program</h3><p class="m-sub">Your daily workouts adapt instantly.</p><div class="stack">${cards}</div>`);
  }
  function resetModal() {
    openModal(`<h3>Reset everything?</h3><p class="m-sub">Wipes your profile, progress, lifts, streak and achievements on this device. Can't be undone.</p>
      <div class="btn-row"><button class="btn btn-ghost" data-action="modal-close">Cancel</button><button class="btn btn-hot" data-action="confirm-reset">Reset</button></div>`);
  }

  /* ---------------- onboarding ---------------- */
  function readObStep(step) {
    const o = view.ob;
    if (step === 0) { const el = document.getElementById('ob-name'); if (el) o.name = el.value.trim().slice(0, 24); }
    else if (step === 1) {
      o.age = Math.max(13, Math.min(100, num('ob-age', o.age)));
      if (o.units === 'imperial') { o.ft = num('ob-ft', o.ft); o.in = num('ob-in', o.in); o.wLb = num('ob-w', o.wLb); }
      else { o.cm = num('ob-cm', o.cm); o.wKg = num('ob-w', o.wKg); }
    } else if (step === 2) {
      if (o.units === 'imperial') o.gLb = num('ob-g', o.gLb); else o.gKg = num('ob-g', o.gKg);
      const a = document.getElementById('ob-activity'); if (a) o.activity = a.value;
    }
  }
  function commitOnboarding() {
    const o = view.ob, p = store.state.profile;
    let heightCm, startKg, goalKg;
    if (o.units === 'imperial') { heightCm = Math.round(((+o.ft || 0) * 12 + (+o.in || 0)) * 2.54); startKg = eng.lbToKg(+o.wLb || 185); goalKg = eng.lbToKg(+o.gLb || 170); }
    else { heightCm = +o.cm || 178; startKg = +o.wKg || 84; goalKg = +o.gKg || 77; }
    Object.assign(p, {
      name: o.name, sex: o.sex, age: Math.round(o.age), heightCm,
      startWeightKg: startKg, currentWeightKg: startKg, goalWeightKg: goalKg,
      activity: o.activity, goals: o.goals, units: o.units, waterGoalOz: o.waterGoalOz,
      environment: o.environment, program: o.program || GF.suggestProgram(o.goals), diet: o.diet,
      createdAt: new Date().toISOString(), onboarded: true,
    });
    store.state.weightLog = [{ date: store.todayKey(), kg: startKg }];
    eng.checkAchievements();
    store.save();
    view.route = 'today'; render();
    setTimeout(() => { fx.confetti({ count: 150 }); fx.sound.levelup(); fx.toast('Your plan is ready!', { emoji: '🚀', sub: GF.PROGRAMS[p.program].name + ' · let’s go.' }); }, 200);
  }

  /* ---------------- actions ---------------- */
  const actions = {
    nav: (v) => { resetInputs(); view.route = v; window.scrollTo(0, 0); render(); },

    'ob-units': (v) => { view.ob.units = v; render(); },
    'ob-sex': (v) => { view.ob.sex = v; render(); },
    'ob-goal': (v) => { const g = view.ob.goals; g[v] = !g[v]; if (!Object.values(g).some(Boolean)) g[v] = true; render(); },
    'ob-water': (v) => { view.ob.waterGoalOz = +v; render(); },
    'ob-env': (v) => { view.ob.environment = v; render(); },
    'ob-prog': (v) => { view.ob.program = v; render(); },
    'ob-diet': (v) => { view.ob.diet = v; render(); },
    'ob-back': () => { readObStep(view.obStep); view.obStep = Math.max(0, view.obStep - 1); render(); },
    'ob-next': () => { readObStep(view.obStep); if (view.obStep >= 4) { commitOnboarding(); return; } view.obStep++; fx.sound.tick(); fx.haptic(8); render(); },

    'start-session': () => { const wk = eng.workout(), rec = store.day(); let i = wk.exercises.findIndex((e) => !rec.ex[e.id]); view.sessionIdx = i < 0 ? 0 : i; resetInputs(); view.route = 'session'; window.scrollTo(0, 0); fx.sound.pop(); render(); },
    'end-session': () => { resetInputs(); view.route = 'today'; window.scrollTo(0, 0); render(); },
    'prev-ex': () => { view.sessionIdx = Math.max(0, view.sessionIdx - 1); resetInputs(); window.scrollTo(0, 0); render(); },
    'next-ex': () => advance(),
    'skip-rest': () => { clearInterval(view._restInt); view.resting = false; fx.sound.pop(); render(); },

    'log-set': (exId, el) => {
      const wk = eng.workout(), ex = wk.exercises.find((e) => e.id === exId), i = +el.dataset.i;
      const rec = store.day(), cur = (rec.sets[exId] || [])[i];
      if (cur && cur.done) { eng.unlogSet(wk, exId, i); fx.sound.tick(); fx.haptic(6); render(); return; }
      const bw = ex.equip === 'bodyweight';
      const wVal = num('set-w', bw ? 0 : null), rVal = Math.max(1, Math.round(num('set-r', ex.repTarget)));
      if (wVal == null || (!bw && wVal <= 0) || wVal < 0) { fx.toast('Enter a weight first', { emoji: '⚖️' }); const inp = document.getElementById('set-w'); if (inp) inp.focus(); return; }
      view.curW = wVal; view.curR = rVal;
      const ev = eng.logSet(wk, exId, i, eng.inputToLb(wVal), rVal);
      fx.confetti({ count: 22, y: window.innerHeight * 0.5 }); fx.sound.pop(); fx.haptic(16);
      applyEvents(ev, { tick: false }); render();
    },
    'cardio-toggle': () => startCardio(),
    'complete-cardio': (exId) => { const wk = eng.workout(); clearInterval(view._cardioInt); view.cardioRunning = false; const ev = eng.completeCardio(wk, exId, wk.exercises.find((e) => e.id === exId).dur); fx.confetti({ count: 60 }); fx.sound.pop(); fx.haptic(20); applyEvents(ev, { tick: false }); advance(); },

    water: (v) => { const ev = eng.addWater(+v); if (+v > 0) { fx.sound.water(); fx.haptic(12); } else fx.haptic(6); applyEvents(ev, { tick: false }); render(); },
    'ex-info': (v) => exerciseModal(v),
    'meal-info': (v) => mealModal(v),
    'eat-meal': (v) => { const ev = eng.eatMeal(v); fx.sound.pop(); fx.haptic(12); applyEvents(ev, { tick: false }); closeModal(); render(); },
    'reroll-meals': () => { eng.rerollMeals(); fx.sound.tick(); fx.haptic(8); fx.toast('Fresh meal ideas', { emoji: '🍽️' }); render(); },

    'open-weight': () => weightModal(),
    'save-weight': () => { const v = num('w-input', null); if (v == null) return; const kg = store.state.profile.units === 'metric' ? v : eng.lbToKg(v); const ev = eng.logWeight(kg); closeModal(); fx.sound.pop(); fx.haptic(14); applyEvents(ev, { tick: false }); fx.toast('Weigh-in saved', { emoji: '⚖️', sub: '+' + eng.XP.weightLog + ' XP' }); render(); },

    'open-program': () => programModal(),
    'pick-program': (v) => { store.state.profile.program = v; store.saveSoon(); closeModal(); fx.sound.win(); fx.confetti({ count: 60 }); fx.toast('Program switched', { emoji: '🔥', sub: GF.PROGRAMS[v].name }); render(); },
    'set-program': (v) => { store.state.profile.program = v; store.saveSoon(); fx.sound.tick(); fx.haptic(8); render(); },
    'set-env': (v) => { store.state.profile.environment = v; store.saveSoon(); fx.haptic(8); render(); },
    'set-diet': (v) => { store.state.profile.diet = v; store.saveSoon(); fx.haptic(8); render(); },
    'set-water-goal': (v) => { store.state.profile.waterGoalOz = +v; store.saveSoon(); fx.haptic(8); render(); },
    'set-difficulty': (v) => { store.state.profile.difficulty = +v; store.saveSoon(); fx.sound.tick(); render(); },
    'set-units': (v) => { store.state.profile.units = v; store.saveSoon(); render(); },
    'toggle-sound': () => { store.state.settings.sound = !store.state.settings.sound; store.saveSoon(); if (store.state.settings.sound) fx.sound.pop(); render(); },
    'toggle-haptics': () => { store.state.settings.haptics = !store.state.settings.haptics; store.saveSoon(); fx.haptic(20); render(); },
    'edit-targets': () => targetsModal(),
    'save-targets': () => { const metric = store.state.profile.units === 'metric', cur = num('t-cur', null), goal = num('t-goal', null); if (goal != null) store.state.profile.goalWeightKg = metric ? goal : eng.lbToKg(goal); if (cur != null) eng.logWeight(metric ? cur : eng.lbToKg(cur)); closeModal(); fx.sound.pop(); fx.toast('Targets updated', { emoji: '🎯' }); render(); },
    export: () => { const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gitfit-data-' + store.todayKey() + '.json'; a.click(); URL.revokeObjectURL(a.href); fx.toast('Data exported', { emoji: '💾' }); },
    reset: () => resetModal(),
    'confirm-reset': () => { store.reset(); closeModal(); view.route = 'today'; view.obStep = 0; view.ob = ui.obDefaults(); render(); },
    'modal-close': () => closeModal(),
  };

  /* ---------------- delegation ---------------- */
  document.addEventListener('click', (e) => {
    const back = e.target.closest('.modal-back');
    if (back && e.target === back) { closeModal(); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el.dataset.v, el); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (document.getElementById('w-input')) actions['save-weight']();
    else if (document.getElementById('t-cur')) actions['save-targets']();
  });

  /* ---------------- PWA + boot ---------------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const unlock = () => { fx.blip(1, 0.01, 'sine', 0.0001); document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);

  if (!view.ob) view.ob = ui.obDefaults();
  render();
})();
