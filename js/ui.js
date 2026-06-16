/* UI rendering (v2). String builders mounted to #app; interaction in app.js. */
window.GF = window.GF || {};
GF.ui = (function () {
  const store = GF.store, eng = GF.engine, I = GF.icon;

  const view = { route: 'today', obStep: 0, ob: null, sessionIdx: 0, resting: false, restLeft: 0, cardioLeft: 0, cardioRunning: false };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Still up'; if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon'; if (h < 22) return 'Good evening'; return 'Late grind';
  }
  function ring(pct, opts = {}) {
    const size = opts.size || 116, sw = opts.stroke || 10, r = (size - sw) / 2, c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100), gid = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${opts.from || '#c6ff3d'}"/><stop offset="1" stop-color="${opts.to || '#4dffb8'}"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${sw}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${gid})" stroke-width="${sw}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"
        style="transition:stroke-dashoffset .9s cubic-bezier(.22,1,.36,1)"/></svg>`;
  }
  const mins = (s) => Math.round(s / 60);
  function fmtSets(sets) { return sets.map((s) => { const d = eng.loadDisplay(s.w); return `${d.val}×${s.reps}`; }).join(', '); }

  /* ============================================================ ONBOARDING */
  function obDefaults() {
    return { name: '', units: 'imperial', sex: 'male', age: 30, ft: 5, in: 10, cm: 178,
      wLb: 185, wKg: 84, gLb: 170, gKg: 77, activity: 'light',
      goals: { lose: true, stamina: true, muscle: true }, waterGoalOz: 128,
      environment: 'gym', program: null, diet: 'omnivore' };
  }
  function onboarding() {
    if (!view.ob) view.ob = obDefaults();
    const o = view.ob, step = view.obStep, imp = o.units === 'imperial';
    const dots = [0, 1, 2, 3, 4].map((i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('');
    let body = '';

    if (step === 0) {
      body = `<div class="step"><h2>Let's set you up</h2><p class="step-sub">90 seconds to your first dialed-in plan.</p>
        <div class="field"><label>What should we call you?</label>
          <input class="input" id="ob-name" placeholder="Your name" value="${esc(o.name)}" maxlength="24" autocomplete="off"></div>
        <div class="seg" style="margin-top:6px">
          <button data-action="ob-units" data-v="imperial" class="${imp ? 'sel' : ''}">lb · ft</button>
          <button data-action="ob-units" data-v="metric" class="${!imp ? 'sel' : ''}">kg · cm</button></div></div>`;
    } else if (step === 1) {
      body = `<div class="step"><h2>About you</h2><p class="step-sub">Personalizes your calories & macros.</p>
        <div class="field"><label>Sex (for calorie math)</label><div class="seg">
          <button data-action="ob-sex" data-v="male" class="${o.sex === 'male' ? 'sel' : ''}">Male</button>
          <button data-action="ob-sex" data-v="female" class="${o.sex === 'female' ? 'sel' : ''}">Female</button></div></div>
        <div class="field"><label>Age</label><input class="input" id="ob-age" type="number" inputmode="numeric" value="${o.age}"></div>
        <div class="field"><label>Height</label>${imp
          ? `<div class="unit-pair"><input class="input" id="ob-ft" type="number" value="${o.ft}" placeholder="ft"><input class="input" id="ob-in" type="number" value="${o.in}" placeholder="in"></div>`
          : `<input class="input" id="ob-cm" type="number" value="${o.cm}" placeholder="cm">`}</div>
        <div class="field"><label>Current weight (${imp ? 'lb' : 'kg'})</label>
          <input class="input" id="ob-w" type="number" inputmode="decimal" value="${imp ? o.wLb : o.wKg}"></div></div>`;
    } else if (step === 2) {
      body = `<div class="step"><h2>Your target</h2><p class="step-sub">Where are we headed?</p>
        <div class="field"><label>Goal weight (${imp ? 'lb' : 'kg'})</label>
          <input class="input" id="ob-g" type="number" inputmode="decimal" value="${imp ? o.gLb : o.gKg}"></div>
        <div class="field"><label>Daily activity outside the gym</label>
          <select class="select" id="ob-activity">
            <option value="sedentary" ${o.activity === 'sedentary' ? 'selected' : ''}>Mostly sitting</option>
            <option value="light" ${o.activity === 'light' ? 'selected' : ''}>Lightly active</option>
            <option value="moderate" ${o.activity === 'moderate' ? 'selected' : ''}>Moderately active</option>
            <option value="active" ${o.activity === 'active' ? 'selected' : ''}>Very active</option></select></div></div>`;
    } else if (step === 3) {
      const g = o.goals;
      const chip = (k, ic, t, s) => `<div class="chip ${g[k] ? 'sel' : ''}" data-action="ob-goal" data-v="${k}">
        <span class="c-ico">${I[ic]}</span><div>${t}<small>${s}</small></div></div>`;
      const wbtn = (oz, t) => `<button class="water-btn ${o.waterGoalOz === oz ? '' : 'minus'}" data-action="ob-water" data-v="${oz}"
        style="${o.waterGoalOz === oz ? 'background:var(--accent-grad);color:#08120a;border-color:transparent' : ''}">${t}</button>`;
      body = `<div class="step"><h2>What are we chasing?</h2><p class="step-sub">Pick all that apply.</p>
        <div class="chip-grid">
          ${chip('lose', 'scale', 'Lose weight', 'Burn & lean out')}
          ${chip('stamina', 'run', 'Stamina', 'Cardio engine')}
          ${chip('muscle', 'muscle', 'Build muscle', 'Strength & size')}</div>
        <div class="field" style="margin-top:22px"><label>Daily water goal</label>
          <div class="water-btns">${wbtn(64, '½ gal')}${wbtn(96, '¾ gal')}${wbtn(128, '1 gallon')}${wbtn(160, '1¼ gal')}</div></div></div>`;
    } else {
      const suggested = o.program || GF.suggestProgram(o.goals);
      const envChip = (k, t, s) => `<div class="chip ${o.environment === k ? 'sel' : ''}" data-action="ob-env" data-v="${k}" style="padding:13px">
        <span class="c-ico">${I.dumbbell}</span><div>${t}<small>${s}</small></div></div>`;
      const progCard = (id) => { const p = GF.PROGRAMS[id]; const sel = suggested === id;
        return `<div class="chip ${sel ? 'sel' : ''}" data-action="ob-prog" data-v="${id}" style="padding:14px;width:100%">
          <span class="c-ico">${I[p.icon]}</span><div>${p.name} <small>${p.tagline}</small></div>
          ${sel ? `<span class="pill good" style="margin-left:auto">Pick</span>` : ''}</div>`; };
      body = `<div class="step"><h2>Your training</h2><p class="step-sub">Tune it now — change anytime in You.</p>
        <div class="field"><label>Where do you train?</label><div class="chip-grid">
          ${envChip('gym', 'Full gym', 'Machines & weights')}
          ${envChip('dumbbell', 'Dumbbells', 'Home with DBs')}
          ${envChip('home', 'Bodyweight', 'No equipment')}</div></div>
        <div class="field"><label>Program</label><div class="stack">${GF.PROGRAM_LIST.map(progCard).join('')}</div></div>
        <div class="field"><label>Diet style (for meal ideas)</label><div class="seg">
          <button data-action="ob-diet" data-v="omnivore" class="${o.diet === 'omnivore' ? 'sel' : ''}">Omnivore</button>
          <button data-action="ob-diet" data-v="vegetarian" class="${o.diet === 'vegetarian' ? 'sel' : ''}">Vegetarian</button></div></div></div>`;
    }

    return `<div class="onboard"><div class="brand-big"><div class="logo">${I.logo}</div>
        <h1>Git<span>FIT</span></h1><p>Commit to yourself.</p></div>
      <div class="dots">${dots}</div>${body}
      <div class="onboard-foot"><div class="btn-row">
        ${step > 0 ? `<button class="btn btn-ghost" data-action="ob-back" style="flex:0 0 92px">Back</button>` : ''}
        <button class="btn btn-primary" data-action="ob-next">${step < 4 ? 'Continue' : 'Build my plan'} ${I.chevR}</button>
      </div></div></div>`;
  }

  /* ============================================================ SHELL */
  function shell(content) {
    const p = store.state.profile;
    const items = [['today', 'home', 'Today'], ['train', 'dumbbell', 'Train'], ['fuel', 'apple', 'Fuel'], ['stats', 'chart', 'Stats'], ['you', 'settings', 'You']];
    const side = items.map(([r, ic, l]) => `<button class="side-item ${view.route === r ? 'active' : ''}" data-action="nav" data-v="${r}">${I[ic]}<span>${l}</span></button>`).join('');
    const bottom = items.map(([r, ic, l]) => `<button class="nav-item ${view.route === r ? 'active' : ''}" data-action="nav" data-v="${r}">${I[ic]}<span>${l}</span></button>`).join('');
    return `<div class="shell"><aside class="sidebar">
        <div class="brand"><span class="logo">${I.logo}</span><b>Git<span>FIT</span></b></div>${side}
        <div class="side-foot">${esc(p.name) || 'Athlete'} · Lvl ${eng.levelInfo(store.state.stats.xp).level}</div></aside>
      <main class="main"><div class="page">${content}</div></main>
      <nav class="nav">${bottom}</nav></div>`;
  }

  /* ============================================================ TODAY */
  function today() {
    const s = store.state, wk = eng.workout(), rec = store.day(), streak = eng.computeStreak();
    const li = eng.levelInfo(s.stats.xp);
    const doneCount = wk.exercises.filter((e) => rec.ex[e.id]).length;
    const wkPct = Math.round((doneCount / wk.exercises.length) * 100);
    const goal = s.profile.waterGoalOz, wpct = Math.min(100, Math.round((rec.water / goal) * 100));
    const eaten = eng.eatenTotals(), pT = eng.proteinTargetG();

    const head = `<div class="topbar"><div class="hello">
        <h1>${greeting()}${s.profile.name ? ',' : ''} <span class="grad">${esc(s.profile.name)}</span></h1>
        <div class="sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div></div>
      <button class="streak-chip ${streak ? '' : 'cold'}" data-action="nav" data-v="stats">${I.flame}<span>${streak}</span></button></div>`;

    const hero = `<div class="card hero"><div class="ring-wrap">${ring(li.pct)}
        <div class="ring-label"><div class="lvl">${li.level}</div><div class="lvl-cap">Level</div></div></div>
      <div class="hero-meta"><div class="eyebrow">${eng.title(li.level)}</div>
        <div class="xp-row"><span class="xp-now">${li.into}</span><span class="xp-cap">/ ${li.span} XP</span></div>
        <div class="title">${li.span - li.into} XP to level ${li.level + 1}</div>
        <div class="hero-bar"><span style="width:${li.pct}%"></span></div></div></div>`;

    const wd = eng.weightDisplay(s.profile.currentWeightKg);
    const lost = eng.kgToLb(s.profile.startWeightKg - s.profile.currentWeightKg);
    const tiles = `<div class="tiles">
      <button class="tile" data-action="nav" data-v="stats"><div class="t-ico orange">${I.scale}</div>
        <div class="t-val">${wd.val}<span style="font-size:.6em"> ${wd.unit}</span></div>
        <div class="t-lbl">${lost >= 0.1 ? '↓ ' + lost.toFixed(1) + ' lb' : lost <= -0.1 ? '↑ ' + Math.abs(lost).toFixed(1) + ' lb' : 'Weight'}</div></button>
      <button class="tile" data-action="nav" data-v="stats"><div class="t-ico cyan">${I.heart}</div>
        <div class="t-val">${eng.staminaScore()}</div><div class="t-lbl">Stamina</div></button>
      <button class="tile" data-action="nav" data-v="stats"><div class="t-ico violet">${I.muscle}</div>
        <div class="t-val">${(s.stats.totalVolumeLb / 1000).toFixed(s.stats.totalVolumeLb >= 10000 ? 0 : 1)}k</div><div class="t-lbl">Volume lb</div></button></div>`;

    const wkCard = `<div class="card section-gap"><div class="wk-head">
        <div class="wk-badge ${wk.kind}">${I[wk.icon]}</div>
        <div class="wk-info"><div class="eyebrow">${esc(wk.programName)} · Week ${wk.weekNum + 1}</div>
          <div class="focus">${esc(wk.focus)}</div>
          <div class="meta"><span>${esc(wk.sub)}</span></div>
          <div class="meta"><span><b>~${wk.estCalories}</b> kcal</span><span><b>${wk.exercises.length}</b> moves</span><span><b>${doneCount}/${wk.exercises.length}</b> done</span></div></div></div>
      <div class="wk-progress"><span style="width:${wkPct}%"></span></div>
      <button class="btn ${rec.done ? 'done-state' : 'btn-primary'}" data-action="start-session" style="margin-top:14px">
        ${rec.done ? I.check + ' Session complete — replay' : I.play + ' Start session'}</button>
      <button class="btn btn-ghost" data-action="nav" data-v="train" style="margin-top:9px">${I.dumbbell} View full workout</button></div>`;

    const water = `<div class="card section-gap"><div class="card-title"><h2>${I.drop} Hydration</h2>
        <span class="hint">${(rec.water / 8).toFixed(rec.water % 8 ? 1 : 0)} cups</span></div>
      <div class="water-card"><div class="bottle"><div class="cap"></div>
          <div class="fill" style="height:${wpct}%">${wpct >= 8 ? '<div class="wave"></div>' : ''}</div><div class="pct">${wpct}%</div></div>
        <div class="water-info"><div class="w-amt">${rec.water}<span> / ${goal} oz</span></div>
          <div class="w-goal">${rec.water >= goal ? '✅ Goal smashed!' : (goal - rec.water) + ' oz to go'}</div>
          <div class="water-btns">
            <button class="water-btn minus" data-action="water" data-v="-8">${I.minus}</button>
            <button class="water-btn" data-action="water" data-v="8">+8</button>
            <button class="water-btn" data-action="water" data-v="16">+16</button>
            <button class="water-btn" data-action="water" data-v="24">+24</button></div></div></div></div>`;

    const weighed = rec.weightKg != null;
    const proteinHit = eaten.protein >= pT;
    const q = (done, ic, name, sub, xp) => `<div class="quest ${done ? 'done' : ''}"><div class="q-ico">${done ? I.check : I[ic]}</div>
      <div class="quest-main"><div class="q-name">${name}</div><div class="q-sub">${sub}</div></div><div class="q-xp">+${xp}</div></div>`;
    const quests = `<div class="card section-gap"><div class="card-title"><h2>${I.target} Daily quests</h2>
        <span class="hint">${[rec.done, rec.water >= goal, proteinHit, weighed].filter(Boolean).length}/4</span></div>
      ${q(rec.done, 'dumbbell', 'Finish your workout', `${doneCount}/${wk.exercises.length} moves`, eng.XP.workoutBonus)}
      ${q(rec.water >= goal, 'drop', 'Hit your water goal', `${rec.water}/${goal} oz`, eng.XP.waterGoal)}
      ${q(proteinHit, 'apple', 'Hit your protein target', `${eaten.protein}/${pT} g`, eng.XP.protein)}
      ${q(weighed, 'scale', 'Log your weight', weighed ? 'Logged ✓' : 'Tap to weigh in', eng.XP.weightLog)}</div>`;

    return head + hero + `<div style="height:16px"></div>` + tiles + wkCard + water + quests;
  }

  /* ============================================================ TRAIN */
  function train() {
    const s = store.state, prog = eng.program(), wk = eng.workout(), rec = store.day();
    const sched = prog.schedule;
    const startKey = (s.profile.createdAt || new Date().toISOString()).slice(0, 10);
    const todayIdx = Math.max(0, store.dayDiff(startKey, store.todayKey())) % sched.length;

    const head = `<div class="topbar"><div class="hello"><h1>Train</h1>
        <div class="sub">${esc(prog.name)} · ${esc(prog.tagline)}</div></div>
      <button class="streak-chip" data-action="open-program">${I.refresh}<span style="font-size:.8rem">Switch</span></button></div>`;

    const week = `<div class="card"><div class="card-title"><h2>This week</h2><span class="hint">${sched.length}-day cycle</span></div>
      <div class="week-row">${sched.map((d, i) => `<div class="day-pill ${i === todayIdx ? 'today' : ''} ${d.kind}">
        <span class="dp-ico">${I[d.icon]}</span><span class="dp-name">${d.focus.split(' ')[0]}</span>
        ${i === todayIdx ? '<span class="dp-tag">Today</span>' : ''}</div>`).join('')}</div></div>`;

    const exRows = wk.exercises.map((ex) => {
      const done = !!rec.ex[ex.id];
      const detail = ex.kind === 'cardio'
        ? `${mins(ex.dur)} min · ${ex.modality}`
        : `${ex.sets} × ${ex.repLow}–${ex.repHigh}${ex.last ? ' · last ' + fmtSets(ex.last.sets) : ''}`;
      const right = ex.kind === 'cardio' ? `<span class="reps cardio">${mins(ex.dur)}m</span>`
        : `<span class="reps">${ex.sets}×${ex.repTarget}</span>`;
      return `<li class="ex ${done ? 'done' : ''}" data-action="ex-info" data-v="${ex.id}">
        <span class="check">${done ? I.check : ''}</span>
        <div class="ex-main"><div class="ex-name">${esc(ex.name)}</div><div class="ex-detail">${detail}</div></div>
        ${right}<button class="ex-info-btn" data-action="ex-info" data-v="${ex.id}" data-stop="1">${I.info}</button></li>`;
    }).join('');

    const sessionCard = `<div class="card section-gap"><div class="wk-head">
        <div class="wk-badge ${wk.kind}">${I[wk.icon]}</div>
        <div class="wk-info"><div class="eyebrow">Today · Week ${wk.weekNum + 1}</div>
          <div class="focus">${esc(wk.focus)}</div><div class="meta"><span>${esc(wk.sub)}</span></div></div></div>
      ${wk.note ? `<div class="pill good" style="margin:6px 0 4px">${I.sparkles} ${esc(wk.note)}</div>` : ''}
      <ul class="ex-list">${exRows}</ul>
      <button class="btn btn-primary" data-action="start-session" style="margin-top:14px">${I.play} Start guided session</button></div>`;

    return head + week + sessionCard;
  }

  /* ============================================================ FUEL */
  function fuel() {
    const s = store.state, rec = store.day(), plan = eng.dayMeals(), eaten = eng.eatenTotals();
    const calPct = Math.min(100, Math.round((eaten.kcal / plan.target) * 100));
    const proPct = Math.min(100, Math.round((eaten.protein / plan.proteinTarget) * 100));

    const head = `<div class="topbar"><div class="hello"><h1>Fuel</h1>
        <div class="sub">Hit your numbers, grow the results.</div></div>
      <button class="streak-chip cold" data-action="reroll-meals">${I.refresh}<span style="font-size:.8rem">Reroll</span></button></div>`;

    const rings = `<div class="card"><div class="macro-rings">
        <div class="macro"><div class="ring-wrap" style="width:96px;height:96px">${ring(calPct, { size: 96, stroke: 9, from: '#ff9f43', to: '#ff5db1' })}
          <div class="ring-label"><div style="font-size:1.2rem;font-weight:850">${eaten.kcal}</div><div class="lvl-cap">kcal</div></div></div>
          <div class="macro-lbl">of ${plan.target} target</div></div>
        <div class="macro"><div class="ring-wrap" style="width:96px;height:96px">${ring(proPct, { size: 96, stroke: 9, from: '#c6ff3d', to: '#4dffb8' })}
          <div class="ring-label"><div style="font-size:1.2rem;font-weight:850">${eaten.protein}</div><div class="lvl-cap">protein</div></div></div>
          <div class="macro-lbl">of ${plan.proteinTarget}g target</div></div></div>
      <div class="muted center" style="font-size:.82rem;margin-top:6px">Tap a meal to mark it eaten. Reroll for fresh ideas.</div></div>`;

    const order = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };
    const meals = plan.meals.slice().sort((a, b) => order[a.type] - order[b.type]).map((m) => {
      const ate = !!rec.mealsEaten[m.id];
      return `<div class="meal ${ate ? 'eaten' : ''}" data-action="eat-meal" data-v="${m.id}">
        <div class="meal-check">${ate ? I.check : I[mealIcon(m.type)]}</div>
        <div class="meal-main"><div class="meal-top"><span class="meal-type">${m.type}</span>
            <span class="meal-macros">${m.kcal} kcal · ${m.protein}g P</span></div>
          <div class="meal-name">${esc(m.name)}</div>
          <div class="meal-items">${m.items.map(esc).join(' · ')}</div></div>
        <button class="ex-info-btn" data-action="meal-info" data-v="${m.id}" data-stop="1">${I.info}</button></div>`;
    }).join('');
    const list = `<div class="card section-gap"><div class="card-title"><h2>${I.apple} Today's meals</h2>
        <span class="hint">~${plan.kcal} kcal · ${plan.protein}g P</span></div>${meals}</div>`;

    const tip = `<div class="card section-gap"><div class="card-title"><h2>${I.sparkles} Coach's note</h2></div>
      <p class="muted" style="font-size:.92rem">${s.profile.goals.muscle ? 'Aim to land near your protein target every day — it’s what turns training into muscle. ' : ''}${s.profile.goals.lose ? 'Staying near your calorie target with high protein keeps the loss as fat, not muscle. ' : ''}Spread protein across meals (~30–40g each) for best results.</p></div>`;

    return head + rings + list + tip;
  }
  function mealIcon(t) { return t === 'breakfast' ? 'clock' : t === 'snack' ? 'star' : 'apple'; }

  /* ============================================================ STATS */
  function stats() {
    const s = store.state, log = s.weightLog;
    const wd = eng.weightDisplay(s.profile.currentWeightKg), gd = eng.weightDisplay(s.profile.goalWeightKg), sd = eng.weightDisplay(s.profile.startWeightKg);
    const pct = eng.progressPct(), stamina = eng.staminaScore();
    const head = `<div class="topbar"><div class="hello"><h1>Stats</h1><div class="sub">Proof you're showing up.</div></div></div>`;

    const goalCard = `<div class="card"><div class="card-title"><h2>${I.target} Weight goal</h2><span class="pill good">${pct}%</span></div>
      <div class="flex-between" style="margin:4px 0 12px">
        <div><div class="eyebrow">Start</div><div style="font-size:1.15rem;font-weight:800">${sd.val} ${sd.unit}</div></div>
        <div style="text-align:center"><div class="eyebrow">Now</div><div style="font-size:1.5rem;font-weight:850" class="text-grad">${wd.val} ${wd.unit}</div></div>
        <div style="text-align:right"><div class="eyebrow">Goal</div><div style="font-size:1.15rem;font-weight:800">${gd.val} ${gd.unit}</div></div></div>
      <div class="hero-bar"><span style="width:${pct}%"></span></div>
      <div class="chart-wrap" style="margin-top:18px">${log.length > 1 ? '<canvas id="weight-chart"></canvas>'
        : `<div class="chart-empty">${I.chart}<div>Log your weight a few days<br>to see your trend.</div></div>`}</div>
      <button class="btn btn-primary" data-action="open-weight" style="margin-top:8px">${I.scale} Log today's weight</button></div>`;

    const staminaCard = `<div class="card section-gap"><div class="card-title"><h2>${I.heart} Stamina</h2></div>
      <div class="stamina-ring-card"><div class="ring-wrap" style="width:92px;height:92px">${ring(stamina, { size: 92, stroke: 9, from: '#38e8ff', to: '#9b6bff' })}
        <div class="ring-label"><div style="font-size:1.5rem;font-weight:850">${stamina}</div></div></div>
        <div><div style="font-weight:800">${stamina < 30 ? 'Building base' : stamina < 60 ? 'Getting stronger' : stamina < 85 ? 'Strong engine' : 'Elite cardio'}</div>
          <div class="muted" style="font-size:.88rem">From your last 7 days of cardio & consistency. Keep showing up.</div></div></div></div>`;

    const totalVol = s.stats.totalVolumeLb;
    const totals = `<div class="card section-gap"><div class="card-title"><h2>${I.medal} Lifetime</h2></div>
      <div class="stat-grid">
        <div class="stat-cell"><div class="sc-val">${s.stats.totalWorkouts}</div><div class="sc-lbl">Workouts</div></div>
        <div class="stat-cell"><div class="sc-val">${s.stats.totalSets || 0}</div><div class="sc-lbl">Sets</div></div>
        <div class="stat-cell"><div class="sc-val">${s.stats.prCount || 0}</div><div class="sc-lbl">PRs ⚡</div></div>
        <div class="stat-cell"><div class="sc-val">${(totalVol / 1000).toFixed(totalVol >= 10000 ? 0 : 1)}k</div><div class="sc-lbl">Volume lb</div></div>
        <div class="stat-cell"><div class="sc-val">${s.stats.totalCalories.toLocaleString()}</div><div class="sc-lbl">Cal burned</div></div>
        <div class="stat-cell"><div class="sc-val">${(s.stats.totalWaterOz / 128).toFixed(1)}</div><div class="sc-lbl">Gallons</div></div></div></div>`;

    const streak = eng.computeStreak();
    const streakCard = `<div class="card section-gap hero" style="background:radial-gradient(140% 120% at 0 0,rgba(255,95,90,.18),transparent 60%),var(--surface)">
      <div class="ring-wrap">${ring(streak ? Math.max(14, (streak % 7) / 7 * 100 || 100) : 0, { from: '#ff9f43', to: '#ff5db1' })}
        <div class="ring-label"><div class="lvl" style="background:var(--hot-grad);-webkit-background-clip:text;background-clip:text;color:transparent">${streak}</div><div class="lvl-cap">streak</div></div></div>
      <div class="hero-meta"><div class="eyebrow">Current streak</div>
        <div class="title" style="color:var(--text)">${streak === 0 ? 'Finish a workout to light the flame 🔥' : streak < 3 ? 'Momentum building!' : streak < 7 ? 'On fire — keep rolling!' : 'Legendary consistency.'}</div>
        <div class="title">Best: ${Math.max(s.stats.longestStreak || 0, streak)} days</div></div></div>`;

    const unlocked = Object.keys(s.achievements).length;
    const badges = eng.ACHIEVEMENTS.map((a) => { const on = !!s.achievements[a.id];
      return `<div class="badge ${on ? 'unlocked' : 'locked'}"><div class="b-ico">${on ? I[a.icon] : I.lock}</div>
        <div class="b-name">${a.name}</div><div class="b-desc">${a.desc}</div></div>`; }).join('');
    const ach = `<div class="card section-gap"><div class="card-title"><h2>${I.trophy} Achievements</h2><span class="hint">${unlocked}/${eng.ACHIEVEMENTS.length}</span></div>
      <div class="badges">${badges}</div></div>`;

    return head + goalCard + staminaCard + totals + streakCard + ach;
  }

  /* ============================================================ YOU */
  function you() {
    const s = store.state, p = s.profile, li = eng.levelInfo(s.stats.xp);
    const head = `<div class="topbar"><div class="hello"><h1>You</h1><div class="sub">Tune your plan & preferences.</div></div></div>`;
    const id = `<div class="card hero"><div class="ring-wrap" style="width:84px;height:84px">${ring(li.pct, { size: 84, stroke: 8 })}
        <div class="ring-label"><div class="lvl" style="font-size:1.4rem">${li.level}</div></div></div>
      <div class="hero-meta"><div style="font-size:1.3rem;font-weight:850">${esc(p.name) || 'Athlete'}</div>
        <div class="muted">${eng.title(li.level)} · ${s.stats.xp} XP · ${s.stats.totalWorkouts} workouts</div></div></div>`;

    const progRow = GF.PROGRAM_LIST.map((id) => { const pr = GF.PROGRAMS[id]; const sel = p.program === id;
      return `<div class="chip ${sel ? 'sel' : ''}" data-action="set-program" data-v="${id}" style="padding:12px">
        <span class="c-ico">${I[pr.icon]}</span><div style="font-size:.92rem">${pr.name}<small>${pr.tagline}</small></div></div>`; }).join('');
    const programCard = `<div class="card section-gap"><div class="card-title"><h2>${I.dumbbell} Program</h2></div>
      <div class="chip-grid">${progRow}</div>
      <p class="muted" style="font-size:.84rem;margin-top:10px">${esc(GF.PROGRAMS[p.program].desc)}</p></div>`;

    const envSeg = ['gym', 'dumbbell', 'home'].map((k) => `<button data-action="set-env" data-v="${k}" class="${p.environment === k ? 'sel' : ''}">${k === 'gym' ? 'Full gym' : k === 'dumbbell' ? 'Dumbbells' : 'Bodyweight'}</button>`).join('');
    const waterRow = [64, 96, 128, 160].map((oz) => `<button class="water-btn ${p.waterGoalOz === oz ? '' : 'minus'}" data-action="set-water-goal" data-v="${oz}"
      style="${p.waterGoalOz === oz ? 'background:var(--accent-grad);color:#08120a;border-color:transparent' : ''}">${oz === 64 ? '½' : oz === 96 ? '¾' : oz === 128 ? '1' : '1¼'} gal</button>`).join('');
    const prefs = `<div class="card section-gap"><div class="card-title"><h2>${I.settings} Preferences</h2></div>
      <div class="field"><label>Where you train</label><div class="seg">${envSeg}</div></div>
      <div class="field"><label>Diet style</label><div class="seg">
        <button data-action="set-diet" data-v="omnivore" class="${p.diet === 'omnivore' ? 'sel' : ''}">Omnivore</button>
        <button data-action="set-diet" data-v="vegetarian" class="${p.diet === 'vegetarian' ? 'sel' : ''}">Vegetarian</button></div></div>
      <div class="field"><label>Daily water goal</label><div class="water-btns">${waterRow}</div></div>
      <div class="field"><label>Difficulty (progression speed)</label><div class="seg">
        ${[[1, 'Easy'], [2, 'Standard'], [3, 'Hard']].map(([v, t]) => `<button data-action="set-difficulty" data-v="${v}" class="${p.difficulty == v ? 'sel' : ''}">${t}</button>`).join('')}</div></div>
      <div class="field"><label>Units</label><div class="seg">
        <button data-action="set-units" data-v="imperial" class="${p.units === 'imperial' ? 'sel' : ''}">Imperial</button>
        <button data-action="set-units" data-v="metric" class="${p.units === 'metric' ? 'sel' : ''}">Metric</button></div></div>
      <div class="metric-row" data-action="toggle-sound" style="cursor:pointer"><span class="m-lbl">${I.sparkles} Sound effects</span><span class="m-val ${s.settings.sound ? 'up' : ''}">${s.settings.sound ? 'On' : 'Off'}</span></div>
      <div class="metric-row" data-action="toggle-haptics" style="cursor:pointer"><span class="m-lbl">${I.bolt} Haptics</span><span class="m-val ${s.settings.haptics ? 'up' : ''}">${s.settings.haptics ? 'On' : 'Off'}</span></div></div>`;

    const data = `<div class="card section-gap"><div class="card-title"><h2>${I.refresh} Plan & data</h2></div>
      <button class="btn btn-ghost" data-action="edit-targets" style="margin-bottom:10px">${I.scale} Update weight & goal</button>
      <button class="btn btn-ghost" data-action="export" style="margin-bottom:10px">${I.chart} Export my data</button>
      <button class="btn btn-ghost" data-action="reset" style="color:var(--pink)">${I.x} Reset everything</button>
      <p class="muted center" style="font-size:.76rem;margin-top:14px">GitFIT saves everything privately on this device. Add to your home screen for the app experience.</p></div>`;

    return head + id + programCard + prefs + data;
  }

  /* ============================================================ SESSION */
  function session() {
    const wk = eng.workout(), rec = store.day(), total = wk.exercises.length;
    const idx = Math.min(view.sessionIdx, total);

    if (idx >= total) {
      const xp = wk.exercises.reduce((a, e) => a + (e.kind === 'cardio' ? eng.XP.exercise : e.sets * eng.XP.set + eng.XP.exercise), 0) + (rec.done ? eng.XP.workoutBonus : 0);
      return `<div class="onboard" style="justify-content:center;text-align:center">
        <div class="brand-big"><div class="logo">${I.trophy}</div><h1 class="text-grad">Session done!</h1>
          <p>${esc(wk.focus)} · ~${wk.estCalories} kcal · ${(rec.volume || 0).toLocaleString()} lb moved 🔥</p></div>
        <div class="card" style="margin-top:6px">
          <div class="metric-row"><span class="m-lbl">Moves completed</span><span class="m-val up">${wk.exercises.filter((e) => rec.ex[e.id]).length}/${total}</span></div>
          <div class="metric-row"><span class="m-lbl">Volume today</span><span class="m-val">${(rec.volume || 0).toLocaleString()} lb</span></div>
          <div class="metric-row"><span class="m-lbl">Streak</span><span class="m-val">${eng.computeStreak()} 🔥</span></div></div>
        <div class="onboard-foot"><button class="btn btn-primary" data-action="end-session">${I.check} Back to Today</button></div></div>`;
    }

    if (view.resting) {
      return `<div class="onboard" style="justify-content:center;text-align:center">
        <div class="eyebrow">Rest</div><div style="font-size:5rem;font-weight:850" class="text-grad" id="rest-num">${view.restLeft}</div>
        <p class="muted">Next set coming up — breathe.</p>
        <div class="onboard-foot"><button class="btn btn-ghost" data-action="skip-rest">Skip rest ${I.chevR}</button></div></div>`;
    }

    const ex = wk.exercises[idx], lib = GF.byId[ex.id];
    const dots = wk.exercises.map((e, i) => `<span style="flex:1;height:5px;border-radius:9px;background:${i < idx || rec.ex[e.id] ? 'var(--accent)' : i === idx ? 'var(--surface-2)' : 'rgba(255,255,255,.08)'};${i === idx ? 'box-shadow:0 0 0 1px var(--accent)' : ''}"></span>`).join('');
    const header = `<div class="flex-between" style="margin-bottom:12px">
        <button class="btn btn-ghost" data-action="end-session" style="width:auto;padding:10px 15px">${I.x}</button>
        <div class="eyebrow">${idx + 1} of ${total} · ${esc(wk.focus)}</div><div style="width:42px"></div></div>
      <div style="display:flex;gap:5px;margin-bottom:22px">${dots}</div>`;

    let bodyCard;
    if (ex.kind === 'cardio') {
      const left = view.cardioLeft || ex.dur;
      bodyCard = `<div class="step" style="text-align:center">
        <div class="wk-badge cardio" style="width:72px;height:72px;margin:0 auto 16px;border-radius:22px">${I[wk.icon]}</div>
        <h2 style="font-size:1.8rem">${esc(ex.name)}</h2>
        <div class="text-grad" style="font-size:1.3rem;font-weight:850;margin:4px 0">${mins(ex.dur)} min · ${ex.modality}</div>
        <p class="muted">${ex.muscles.join(' · ')}</p></div>
      <div class="card" style="text-align:center;margin-top:18px">
        <div class="eyebrow">Timer</div>
        <div id="cardio-num" style="font-size:3.4rem;font-weight:850;font-variant-numeric:tabular-nums" class="${view.cardioRunning ? 'text-grad' : ''}">${fmtClock(left)}</div>
        <div class="btn-row" style="margin-top:6px">
          <button class="btn btn-ghost" data-action="cardio-toggle">${view.cardioRunning ? I.timer + ' Pause' : I.play + ' Start'}</button>
          <button class="btn btn-primary" data-action="complete-cardio" data-v="${ex.id}">${I.check} Done</button></div></div>
      <div class="card" style="text-align:left;margin-top:14px"><ol class="ex-steps">
        ${lib.steps.map((st, i) => `<li><span class="n">${i + 1}</span><span>${esc(st)}</span></li>`).join('')}</ol>
        <div class="pill good" style="margin-top:12px">${I.sparkles} ${esc(lib.tip)}</div></div>`;
    } else {
      const setsState = rec.sets[ex.id] || [];
      const d = ex.suggestLb ? eng.loadDisplay(ex.suggestLb) : null;
      const unit = store.state.profile.units === 'metric' ? 'kg' : 'lb';
      const prefillW = d ? d.val : '';
      const pills = Array.from({ length: ex.sets }).map((_, i) => {
        const set = setsState[i]; const done = set && set.done;
        return `<button class="set-pill ${done ? 'done' : ''}" data-action="log-set" data-v="${ex.id}" data-i="${i}">
          ${done ? `${eng.loadDisplay(set.w).val}×${set.reps}` : 'Set ' + (i + 1)}</button>`;
      }).join('');
      bodyCard = `<div class="step" style="text-align:center">
        <div class="wk-badge strength" style="width:72px;height:72px;margin:0 auto 16px;border-radius:22px">${I[wk.icon]}</div>
        <h2 style="font-size:1.8rem">${esc(ex.name)}</h2>
        <div class="text-grad" style="font-size:1.25rem;font-weight:850;margin:4px 0">${ex.sets} sets × ${ex.repLow}–${ex.repHigh} reps</div>
        <p class="muted">${ex.muscles.join(' · ')}${ex.compound ? ' · compound' : ''}</p></div>
      <div class="card" style="margin-top:16px">
        <div class="pill good" style="margin-bottom:14px">${I.bolt} ${esc(ex.suggestNote)}</div>
        <div class="logger">
          <div class="log-field"><label>Weight (${unit})</label><input class="input log-input" id="set-w" type="number" inputmode="decimal" value="${prefillW}" placeholder="—"></div>
          <div class="log-field"><label>Reps</label><input class="input log-input" id="set-r" type="number" inputmode="numeric" value="${ex.repTarget}"></div></div>
        <div class="set-pills">${pills}</div>
        <div class="muted center" style="font-size:.78rem;margin-top:8px">Set your weight & reps, then tap each set as you finish it.</div></div>
      <div class="card" style="text-align:left;margin-top:14px"><ol class="ex-steps">
        ${lib.steps.map((st, i) => `<li><span class="n">${i + 1}</span><span>${esc(st)}</span></li>`).join('')}</ol>
        <div class="pill good" style="margin-top:12px">${I.sparkles} ${esc(lib.tip)}</div></div>`;
    }

    const foot = `<div class="onboard-foot"><div class="btn-row">
        ${idx > 0 ? `<button class="btn btn-ghost" data-action="prev-ex" style="flex:0 0 92px">Back</button>` : ''}
        <button class="btn ${rec.ex[ex.id] ? 'btn-primary' : 'btn-ghost'}" data-action="next-ex">${idx < total - 1 ? 'Next exercise ' + I.chevR : 'Finish ' + I.check}</button></div></div>`;

    return `<div class="onboard">${header}${bodyCard}${foot}</div>`;
  }
  function fmtClock(sec) { const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; }

  /* ============================================================ ROUTER */
  function content() {
    switch (view.route) {
      case 'train': return train();
      case 'fuel': return fuel();
      case 'stats': return stats();
      case 'you': return you();
      default: return today();
    }
  }
  function render() {
    const app = document.getElementById('app');
    if (!store.state.profile.onboarded) { app.innerHTML = onboarding(); return; }
    if (view.route === 'session') { app.innerHTML = `<div class="page">${session()}</div>`; afterRender(); return; }
    app.innerHTML = shell(content());
    afterRender();
  }
  function afterRender() {
    if (view.route === 'stats' && store.state.weightLog.length > 1) {
      const pts = store.state.weightLog.slice(-30).map((w) => ({ y: eng.weightDisplay(w.kg).val, label: w.date.slice(5) }));
      const gd = eng.weightDisplay(store.state.profile.goalWeightKg);
      requestAnimationFrame(() => GF.chart.line(document.getElementById('weight-chart'), pts, { goal: gd.val, goalLabel: gd.val }));
    }
  }

  return { view, render, ring, esc, onboarding, obDefaults, fmtClock };
})();
