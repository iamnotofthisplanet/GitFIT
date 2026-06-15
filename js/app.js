/* App controller: routing, event delegation, session timer, modals, PWA. */
(function () {
  const store = GF.store;
  const eng = GF.engine;
  const ui = GF.ui;
  const fx = GF.fx;
  const view = ui.view;

  const render = () => ui.render();

  /* ---------------- celebration events ---------------- */
  function applyEvents(ev, opts = {}) {
    if (!ev) return;
    if (opts.tick !== false) { fx.sound.tick(); fx.haptic(10); }
    (ev.achievements || []).forEach((a, i) => {
      setTimeout(() => {
        fx.confetti({ count: 70 });
        fx.sound.win();
        fx.haptic([20, 40, 20]);
        fx.toast('Achievement unlocked', { emoji: '🏅', sub: a.name + ' — ' + a.desc });
      }, 250 * i);
    });
    if (ev.workoutCompleted) {
      fx.confetti({ count: 130, y: window.innerHeight * 0.4 });
      fx.sound.win(); fx.haptic([30, 50, 30, 50, 60]);
      fx.toast('Workout complete!', { emoji: '🏆', sub: '+' + eng.XP.workoutBonus + ' XP bonus' });
    }
    if (ev.goalHit) {
      fx.confetti({ count: 80 }); fx.sound.water(); fx.haptic([20, 30, 40]);
      fx.toast('Hydration goal smashed!', { emoji: '💧', sub: '+' + eng.XP.waterGoal + ' XP' });
    }
    if (ev.leveledUp) {
      setTimeout(() => {
        fx.confetti({ count: 110 }); fx.sound.levelup(); fx.haptic([40, 60, 40, 60]);
        fx.toast('Level ' + ev.newLevel + '!', { emoji: '⭐', sub: eng.title(ev.newLevel) + ' unlocked' });
      }, ev.workoutCompleted ? 500 : 0);
    }
  }

  /* ---------------- session rest timer ---------------- */
  function startRest(sec) {
    view.resting = true; view.restLeft = sec; render();
    clearInterval(view._restInt);
    view._restInt = setInterval(() => {
      view.restLeft--;
      const el = document.getElementById('rest-num');
      if (el) el.textContent = view.restLeft;
      if (view.restLeft <= 2 && view.restLeft >= 0) fx.sound.tick();
      if (view.restLeft <= 0) { clearInterval(view._restInt); view.resting = false; fx.sound.pop(); render(); }
    }, 1000);
  }
  function stopRest() { clearInterval(view._restInt); view.resting = false; }

  /* ---------------- modals ---------------- */
  function openModal(html) {
    closeModal();
    const d = document.createElement('div');
    d.className = 'modal-back'; d.dataset.modal = '1';
    d.innerHTML = `<div class="modal"><div class="grab"></div>${html}</div>`;
    document.body.appendChild(d);
  }
  function closeModal() { document.querySelectorAll('.modal-back').forEach((m) => m.remove()); }

  function exerciseModal(id) {
    const ex = GF.byId[id]; if (!ex) return;
    const amt = ex.type === 'reps' ? 'Reps' : ex.type === 'hold' ? 'Hold (sec)' : 'Time (sec)';
    openModal(`
      <h3>${ex.name}</h3>
      <p class="m-sub">${ex.muscles.join(' · ')}</p>
      <div class="tag-row">
        <span class="tag">${ex.cat}</span><span class="tag">${amt}</span><span class="tag">MET ${ex.met}</span>
      </div>
      <ol class="ex-steps">${ex.steps.map((s, i) => `<li><span class="n">${i + 1}</span><span>${s}</span></li>`).join('')}</ol>
      <div class="pill good" style="margin:16px 0">${GF.icon.sparkles} ${ex.tip}</div>
      <button class="btn btn-ghost" data-action="modal-close">Got it</button>`);
  }

  function weightModal() {
    const wd = eng.weightDisplay(store.state.profile.currentWeightKg);
    openModal(`
      <h3>Log your weight</h3>
      <p class="m-sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
      <div class="field"><label>Weight (${wd.unit})</label>
        <input id="w-input" class="input" type="number" inputmode="decimal" value="${wd.val}" autofocus></div>
      <button class="btn btn-primary" data-action="save-weight">${GF.icon.check} Save weigh-in</button>`);
    setTimeout(() => { const i = document.getElementById('w-input'); if (i) { i.focus(); i.select(); } }, 60);
  }

  function targetsModal() {
    const p = store.state.profile;
    const cw = eng.weightDisplay(p.currentWeightKg), gw = eng.weightDisplay(p.goalWeightKg);
    openModal(`
      <h3>Update targets</h3>
      <p class="m-sub">Adjust your numbers whenever life changes.</p>
      <div class="field"><label>Current weight (${cw.unit})</label>
        <input id="t-cur" class="input" type="number" inputmode="decimal" value="${cw.val}"></div>
      <div class="field"><label>Goal weight (${gw.unit})</label>
        <input id="t-goal" class="input" type="number" inputmode="decimal" value="${gw.val}"></div>
      <button class="btn btn-primary" data-action="save-targets">${GF.icon.check} Save</button>`);
  }

  function resetModal() {
    openModal(`
      <h3>Reset everything?</h3>
      <p class="m-sub">This wipes your profile, progress, streak and achievements on this device. It can't be undone.</p>
      <div class="btn-row">
        <button class="btn btn-ghost" data-action="modal-close">Cancel</button>
        <button class="btn btn-hot" data-action="confirm-reset">Reset</button>
      </div>`);
  }

  /* ---------------- onboarding helpers ---------------- */
  function num(id, fallback) { const el = document.getElementById(id); const n = el ? parseFloat(el.value) : NaN; return isFinite(n) ? n : fallback; }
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
    if (o.units === 'imperial') {
      heightCm = Math.round(((+o.ft || 0) * 12 + (+o.in || 0)) * 2.54);
      startKg = eng.lbToKg(+o.wLb || 180); goalKg = eng.lbToKg(+o.gLb || 165);
    } else { heightCm = +o.cm || 178; startKg = +o.wKg || 82; goalKg = +o.gKg || 75; }
    Object.assign(p, {
      name: o.name, sex: o.sex, age: Math.round(o.age), heightCm,
      startWeightKg: startKg, currentWeightKg: startKg, goalWeightKg: goalKg,
      activity: o.activity, goals: o.goals, units: o.units, waterGoalOz: o.waterGoalOz,
      createdAt: new Date().toISOString(), onboarded: true,
    });
    store.state.weightLog = [{ date: store.todayKey(), kg: startKg }];
    eng.checkAchievements();
    store.save();
    view.route = 'today';
    render();
    setTimeout(() => {
      fx.confetti({ count: 140 }); fx.sound.levelup();
      fx.toast('Your plan is ready!', { emoji: '🚀', sub: "Let's get day one done." });
    }, 200);
  }

  /* ---------------- action handlers ---------------- */
  const actions = {
    nav: (v) => { stopRest(); view.route = v; window.scrollTo(0, 0); render(); },

    // onboarding
    'ob-units': (v) => { view.ob.units = v; render(); },
    'ob-sex': (v) => { view.ob.sex = v; render(); },
    'ob-goal': (v) => { view.ob.goals[v] = !view.ob.goals[v]; render(); },
    'ob-water': (v) => { view.ob.waterGoalOz = +v; render(); },
    'ob-back': () => { readObStep(view.obStep); view.obStep = Math.max(0, view.obStep - 1); render(); },
    'ob-next': () => {
      readObStep(view.obStep);
      if (view.obStep >= 3) { commitOnboarding(); return; }
      view.obStep++; fx.sound.tick(); fx.haptic(8); render();
    },

    // today
    'toggle-ex': (v) => {
      const wk = eng.workout(); const ex = wk.exercises.find((e) => e.id === v); if (!ex) return;
      const rec = store.day(); const now = !rec.ex[v];
      const ev = eng.toggleExercise(wk, ex, now);
      if (now) { fx.sound.pop(); fx.haptic(14); }
      else { fx.sound.tick(); fx.haptic(6); }
      applyEvents(ev, { tick: false });
      render();
    },
    'ex-info': (v) => exerciseModal(v),
    water: (v) => {
      const ev = eng.addWater(+v);
      if (+v > 0) { fx.sound.water(); fx.haptic(12); } else fx.haptic(6);
      applyEvents(ev, { tick: false });
      render();
    },
    'start-session': () => {
      const wk = eng.workout(); const rec = store.day();
      let i = wk.exercises.findIndex((e) => !rec.ex[e.id]);
      view.sessionIdx = i < 0 ? 0 : i;
      view.resting = false; view.route = 'session'; window.scrollTo(0, 0); fx.sound.pop(); render();
    },

    // session
    'complete-ex': (v) => {
      const wk = eng.workout(); const ex = wk.exercises.find((e) => e.id === v); if (!ex) return;
      const total = wk.exercises.length;
      const ev = eng.toggleExercise(wk, ex, true);
      fx.confetti({ count: 26, y: window.innerHeight * 0.55 }); fx.sound.pop(); fx.haptic(18);
      applyEvents(ev, { tick: false });
      const last = view.sessionIdx >= total - 1;
      view.sessionIdx++;
      if (last) { window.scrollTo(0, 0); fx.confetti({ count: 140 }); render(); }
      else if (ex.rest > 0) startRest(ex.rest);
      else render();
    },
    'prev-ex': () => { stopRest(); view.sessionIdx = Math.max(0, view.sessionIdx - 1); render(); },
    'skip-rest': () => { stopRest(); fx.sound.pop(); render(); },
    'end-session': () => { stopRest(); view.route = 'today'; window.scrollTo(0, 0); render(); },

    // progress
    'open-weight': () => weightModal(),
    'save-weight': () => {
      const val = num('w-input', null); if (val == null) return;
      const kg = store.state.profile.units === 'metric' ? val : eng.lbToKg(val);
      const ev = eng.logWeight(kg);
      closeModal(); fx.sound.pop(); fx.haptic(14);
      applyEvents(ev, { tick: false });
      fx.toast('Weigh-in saved', { emoji: '⚖️', sub: '+' + eng.XP.weightLog + ' XP' });
      render();
    },

    // profile
    'set-goal': (v) => {
      const g = store.state.profile.goals;
      const onCount = Object.values(g).filter(Boolean).length;
      if (g[v] && onCount <= 1) { fx.toast('Keep at least one focus', { emoji: '🎯' }); return; }
      g[v] = !g[v]; store.saveSoon(); fx.haptic(8); render();
    },
    'set-water-goal': (v) => { store.state.profile.waterGoalOz = +v; store.saveSoon(); fx.haptic(8); render(); },
    'set-difficulty': (v) => { store.state.profile.difficulty = +v; store.saveSoon(); fx.sound.tick(); render(); },
    'set-units': (v) => { store.state.profile.units = v; store.saveSoon(); render(); },
    'toggle-sound': () => { store.state.settings.sound = !store.state.settings.sound; store.saveSoon(); if (store.state.settings.sound) fx.sound.pop(); render(); },
    'toggle-haptics': () => { store.state.settings.haptics = !store.state.settings.haptics; store.saveSoon(); fx.haptic(20); render(); },
    'edit-targets': () => targetsModal(),
    'save-targets': () => {
      const metric = store.state.profile.units === 'metric';
      const cur = num('t-cur', null), goal = num('t-goal', null);
      if (goal != null) store.state.profile.goalWeightKg = metric ? goal : eng.lbToKg(goal);
      if (cur != null) eng.logWeight(metric ? cur : eng.lbToKg(cur));
      closeModal(); fx.sound.pop(); fx.toast('Targets updated', { emoji: '🎯' }); render();
    },
    export: () => {
      const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'gitfit-data-' + store.todayKey() + '.json';
      a.click(); URL.revokeObjectURL(a.href);
      fx.toast('Data exported', { emoji: '💾' });
    },
    reset: () => resetModal(),
    'confirm-reset': () => {
      store.reset(); closeModal();
      view.route = 'today'; view.obStep = 0; view.ob = ui.obDefaults();
      render();
    },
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

  // Enter key submits weight modal
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (document.getElementById('w-input')) { actions['save-weight'](); }
    else if (document.getElementById('t-cur')) { actions['save-targets'](); }
  });

  /* ---------------- PWA ---------------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  // unlock audio on first interaction (browser autoplay policy)
  const unlock = () => { fx.blip(1, 0.01, 'sine', 0.0001); document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);

  /* ---------------- boot ---------------- */
  if (!view.ob) view.ob = ui.obDefaults();
  // prefill onboarding name from account hint if present
  render();
})();
