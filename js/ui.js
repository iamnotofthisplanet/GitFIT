/* UI rendering. Pure string builders + a render() that mounts to #app.
   Interaction is wired in app.js via event delegation (data-action). */
window.GF = window.GF || {};
GF.ui = (function () {
  const store = GF.store;
  const eng = GF.engine;
  const I = GF.icon;

  const view = {
    route: 'today',
    obStep: 0,
    ob: null,            // onboarding scratch
    sessionIdx: 0,
    resting: false,
    restLeft: 0,
  };

  /* ---------------- small helpers ---------------- */
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return 'Still up';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 22) return 'Good evening';
    return 'Late grind';
  }
  function ring(pct, opts = {}) {
    const size = opts.size || 116, sw = opts.stroke || 10;
    const r = (size - sw) / 2, c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    const gid = 'g' + Math.random().toString(36).slice(2, 8);
    const from = opts.from || '#c6ff3d', to = opts.to || '#4dffb8';
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${sw}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${gid})" stroke-width="${sw}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"
        style="transition:stroke-dashoffset 0.9s cubic-bezier(0.22,1,0.36,1)"/>
    </svg>`;
  }
  function wval(kg) { const d = eng.weightDisplay(kg); return `${d.val}<span style="font-size:.6em;font-weight:600"> ${d.unit}</span>`; }

  /* ============================================================
     ONBOARDING
     ============================================================ */
  function obDefaults() {
    return { name: '', units: 'imperial', sex: 'male', age: 30, ft: 5, in: 10, cm: 178,
      wLb: 180, wKg: 82, gLb: 165, gKg: 75, activity: 'light',
      goals: { lose: true, stamina: true, muscle: true }, waterGoalOz: 128 };
  }
  function onboarding() {
    if (!view.ob) view.ob = obDefaults();
    const o = view.ob, step = view.obStep, imperial = o.units === 'imperial';
    const dots = [0, 1, 2, 3].map((i) => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}"></span>`).join('');

    let body = '';
    if (step === 0) {
      body = `<div class="step">
        <h2>Let's get you set up</h2>
        <p class="step-sub">A few quick questions and your first plan is ready.</p>
        <div class="field"><label>What should we call you?</label>
          <input class="input" id="ob-name" placeholder="Your name" value="${o.name}" autocomplete="off"></div>
        <div class="seg" style="margin-top:6px">
          <button data-action="ob-units" data-v="imperial" class="${imperial ? 'sel' : ''}">lb · ft</button>
          <button data-action="ob-units" data-v="metric" class="${!imperial ? 'sel' : ''}">kg · cm</button>
        </div>
      </div>`;
    } else if (step === 1) {
      body = `<div class="step">
        <h2>About you</h2>
        <p class="step-sub">This personalizes your calories and progression.</p>
        <div class="field"><label>Sex (for calorie math)</label>
          <div class="seg">
            <button data-action="ob-sex" data-v="male" class="${o.sex === 'male' ? 'sel' : ''}">Male</button>
            <button data-action="ob-sex" data-v="female" class="${o.sex === 'female' ? 'sel' : ''}">Female</button>
          </div></div>
        <div class="field"><label>Age</label><input class="input" id="ob-age" type="number" inputmode="numeric" value="${o.age}"></div>
        <div class="field"><label>Height</label>
          ${imperial
            ? `<div class="unit-pair"><input class="input" id="ob-ft" type="number" inputmode="numeric" value="${o.ft}" placeholder="ft"><input class="input" id="ob-in" type="number" inputmode="numeric" value="${o.in}" placeholder="in"></div>`
            : `<input class="input" id="ob-cm" type="number" inputmode="numeric" value="${o.cm}" placeholder="cm">`}</div>
        <div class="field"><label>Current weight (${imperial ? 'lb' : 'kg'})</label>
          <input class="input" id="ob-w" type="number" inputmode="decimal" value="${imperial ? o.wLb : o.wKg}"></div>
      </div>`;
    } else if (step === 2) {
      body = `<div class="step">
        <h2>Your target</h2>
        <p class="step-sub">Where are we headed? You can change this anytime.</p>
        <div class="field"><label>Goal weight (${imperial ? 'lb' : 'kg'})</label>
          <input class="input" id="ob-g" type="number" inputmode="decimal" value="${imperial ? o.gLb : o.gKg}"></div>
        <div class="field"><label>How active are you, day to day?</label>
          <select class="select" id="ob-activity">
            <option value="sedentary" ${o.activity === 'sedentary' ? 'selected' : ''}>Mostly sitting</option>
            <option value="light" ${o.activity === 'light' ? 'selected' : ''}>Lightly active</option>
            <option value="moderate" ${o.activity === 'moderate' ? 'selected' : ''}>Moderately active</option>
            <option value="active" ${o.activity === 'active' ? 'selected' : ''}>Very active</option>
          </select></div>
      </div>`;
    } else {
      const g = o.goals;
      const goalChip = (k, ico, t, sub) => `<div class="chip ${g[k] ? 'sel' : ''}" data-action="ob-goal" data-v="${k}">
        <span class="c-ico">${I[ico]}</span><div>${t}<small>${sub}</small></div></div>`;
      const waterChip = (oz, t) => `<button class="water-btn ${o.waterGoalOz === oz ? '' : 'minus'}" data-action="ob-water" data-v="${oz}"
        style="${o.waterGoalOz === oz ? 'background:var(--accent-grad);color:#08120a;border-color:transparent' : ''}">${t}</button>`;
      body = `<div class="step">
        <h2>What are we chasing?</h2>
        <p class="step-sub">Pick all that apply — your daily plan adapts to these.</p>
        <div class="chip-grid">
          ${goalChip('lose', 'scale', 'Lose weight', 'Burn & lean out')}
          ${goalChip('stamina', 'run', 'Stamina', 'Cardio engine')}
          ${goalChip('muscle', 'muscle', 'Build muscle', 'Strength & tone')}
        </div>
        <div class="field" style="margin-top:22px"><label>Daily water goal</label>
          <div class="water-btns">
            ${waterChip(64, '½ gal')}${waterChip(96, '¾ gal')}${waterChip(128, '1 gallon')}${waterChip(160, '1¼ gal')}
          </div></div>
      </div>`;
    }

    return `<div class="onboard">
      <div class="brand-big">
        <div class="logo">${I.logo}</div>
        <h1>Git<span>FIT</span></h1>
        <p>Commit to yourself.</p>
      </div>
      <div class="dots">${dots}</div>
      ${body}
      <div class="onboard-foot">
        <div class="btn-row">
          ${step > 0 ? `<button class="btn btn-ghost" data-action="ob-back" style="flex:0 0 96px">Back</button>` : ''}
          <button class="btn btn-primary" data-action="ob-next">
            ${step < 3 ? 'Continue' : 'Build my plan'} ${I.chevR}
          </button>
        </div>
      </div>
    </div>`;
  }

  /* ============================================================
     SHELL
     ============================================================ */
  function shell(content) {
    const p = store.state.profile;
    const navItems = [
      ['today', 'home', 'Today'],
      ['progress', 'chart', 'Progress'],
      ['awards', 'trophy', 'Awards'],
      ['profile', 'settings', 'You'],
    ];
    const side = navItems.map(([r, ic, lbl]) =>
      `<button class="side-item ${view.route === r ? 'active' : ''}" data-action="nav" data-v="${r}">${I[ic]}<span>${lbl}</span></button>`).join('');
    const bottom = navItems.map(([r, ic, lbl]) =>
      `<button class="nav-item ${view.route === r ? 'active' : ''}" data-action="nav" data-v="${r}">${I[ic]}<span>${lbl}</span></button>`).join('');

    return `<div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="logo">${I.logo}</span><b>Git<span>FIT</span></b></div>
        ${side}
        <div class="side-foot">${p.name ? p.name + ' · ' : ''}Lvl ${eng.levelInfo(store.state.stats.xp).level}</div>
      </aside>
      <main class="main"><div class="page">${content}</div></main>
      <nav class="nav">${bottom}</nav>
    </div>`;
  }

  /* ============================================================
     TODAY
     ============================================================ */
  function today() {
    const s = store.state;
    const wk = eng.workout();
    const rec = store.day();
    const streak = eng.computeStreak();
    const li = eng.levelInfo(s.stats.xp);
    const doneCount = wk.exercises.filter((e) => rec.ex[e.id]).length;
    const wkPct = Math.round((doneCount / wk.exercises.length) * 100);

    // header
    const head = `<div class="topbar">
      <div class="hello">
        <h1>${greeting()}${s.profile.name ? ',' : ''} <span class="grad">${s.profile.name || ''}</span></h1>
        <div class="sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
      </div>
      <button class="streak-chip ${streak ? '' : 'cold'}" data-action="nav" data-v="awards">
        ${I.flame}<span>${streak}</span>
      </button>
    </div>`;

    // hero ring
    const hero = `<div class="card hero">
      <div class="ring-wrap">${ring(li.pct)}
        <div class="ring-label"><div class="lvl">${li.level}</div><div class="lvl-cap">Level</div></div>
      </div>
      <div class="hero-meta">
        <div class="eyebrow">${eng.title(li.level)}</div>
        <div class="xp-row"><span class="xp-now">${li.into}</span><span class="xp-cap">/ ${li.span} XP</span></div>
        <div class="title">${li.span - li.into} XP to level ${li.level + 1}</div>
        <div class="hero-bar"><span style="width:${li.pct}%"></span></div>
      </div>
    </div>`;

    // quick tiles
    const wd = eng.weightDisplay(s.profile.currentWeightKg);
    const lost = eng.kgToLb(s.profile.startWeightKg - s.profile.currentWeightKg);
    const tiles = `<div class="tiles">
      <button class="tile" data-action="nav" data-v="progress">
        <div class="t-ico orange">${I.scale}</div>
        <div class="t-val">${wd.val}<span style="font-size:.6em"> ${wd.unit}</span></div>
        <div class="t-lbl">${lost >= 0.1 ? '↓ ' + lost.toFixed(1) + ' lb lost' : lost <= -0.1 ? '↑ ' + Math.abs(lost).toFixed(1) + ' lb' : 'Weight'}</div>
      </button>
      <button class="tile" data-action="nav" data-v="progress">
        <div class="t-ico cyan">${I.heart}</div>
        <div class="t-val">${eng.staminaScore()}</div>
        <div class="t-lbl">Stamina</div>
      </button>
      <button class="tile" data-action="nav" data-v="awards">
        <div class="t-ico violet">${I.bolt}</div>
        <div class="t-val">${s.stats.totalWorkouts}</div>
        <div class="t-lbl">Workouts</div>
      </button>
    </div>`;

    // workout card
    const exRows = wk.exercises.map((ex) => {
      const done = !!rec.ex[ex.id];
      const amt = ex.unit === 'reps' ? `${ex.sets} × ${ex.value}` : `${ex.sets} × ${ex.value}s`;
      return `<li class="ex ${done ? 'done' : ''}" data-action="toggle-ex" data-v="${ex.id}">
        <span class="check">${I.check}</span>
        <div class="ex-main">
          <div class="ex-name">${ex.name}</div>
          <div class="ex-detail">${ex.muscles.join(' · ')}</div>
        </div>
        <span class="reps ${eng.isCardio(ex.cat) ? 'cardio' : ''}">${amt}</span>
        <button class="ex-info-btn" data-action="ex-info" data-v="${ex.id}" data-stop="1">${I.info}</button>
      </li>`;
    }).join('');

    const workoutCard = `<div class="card section-gap">
      <div class="wk-head">
        <div class="wk-badge ${wk.kind}">${I[wk.icon]}</div>
        <div class="wk-info">
          <div class="eyebrow">Today · Week ${wk.weekNum + 1}</div>
          <div class="focus">${wk.focus}</div>
          <div class="meta"><span>${wk.sub}</span></div>
          <div class="meta">
            <span><b>~${wk.minutes}</b> min</span>
            <span><b>${wk.estCalories}</b> kcal</span>
            <span><b>${wk.exercises.length}</b> moves</span>
          </div>
        </div>
      </div>
      <div class="wk-progress"><span style="width:${wkPct}%"></span></div>
      <ul class="ex-list">${exRows}</ul>
      <button class="btn ${rec.done ? 'done-state' : 'btn-primary'}" data-action="start-session" style="margin-top:16px">
        ${rec.done ? I.check + ' Workout complete — replay' : I.play + ' Start guided session'}
      </button>
    </div>`;

    // water card
    const goal = s.profile.waterGoalOz;
    const pct = Math.min(100, Math.round((rec.water / goal) * 100));
    const cups = (rec.water / 8).toFixed(rec.water % 8 ? 1 : 0);
    const waterCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.drop} Hydration</h2><span class="hint">${cups} cups</span></div>
      <div class="water-card">
        <div class="bottle">
          <div class="cap"></div>
          <div class="fill" style="height:${pct}%">${pct >= 8 ? '<div class="wave"></div>' : ''}</div>
          <div class="pct">${pct}%</div>
        </div>
        <div class="water-info">
          <div class="w-amt">${rec.water}<span> / ${goal} oz</span></div>
          <div class="w-goal">${rec.water >= goal ? '✅ Goal smashed!' : (goal - rec.water) + ' oz to go'}</div>
          <div class="water-btns">
            <button class="water-btn minus" data-action="water" data-v="-8">${I.minus}</button>
            <button class="water-btn" data-action="water" data-v="8">+8</button>
            <button class="water-btn" data-action="water" data-v="16">+16</button>
            <button class="water-btn" data-action="water" data-v="24">+24</button>
          </div>
        </div>
      </div>
    </div>`;

    // daily quests
    const weighedToday = rec.weightKg != null;
    const quest = (done, ico, name, sub, xp) => `<div class="quest ${done ? 'done' : ''}">
      <div class="q-ico">${done ? I.check : I[ico]}</div>
      <div class="quest-main"><div class="q-name">${name}</div><div class="q-sub">${sub}</div></div>
      <div class="q-xp">+${xp}</div></div>`;
    const questCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.target} Daily quests</h2>
        <span class="hint">${[rec.done, rec.water >= goal, weighedToday].filter(Boolean).length}/3</span></div>
      ${quest(rec.done, 'dumbbell', "Finish today's workout", `${doneCount}/${wk.exercises.length} moves done`, eng.XP.workoutBonus)}
      ${quest(rec.water >= goal, 'drop', 'Hit your water goal', `${rec.water}/${goal} oz`, eng.XP.waterGoal)}
      ${quest(weighedToday, 'scale', 'Log your weight', weighedToday ? 'Logged ✓' : 'Tap Progress to log', eng.XP.weightLog)}
    </div>`;

    return head + hero + `<div style="height:16px"></div>` + tiles + workoutCard + waterCard + questCard;
  }

  /* ============================================================
     GUIDED SESSION
     ============================================================ */
  function session() {
    const wk = eng.workout();
    const rec = store.day();
    const total = wk.exercises.length;
    const idx = Math.min(view.sessionIdx, total);

    if (idx >= total) {
      return `<div class="onboard" style="justify-content:center;text-align:center">
        <div class="brand-big"><div class="logo">${I.trophy}</div>
          <h1 class="text-grad">Session done!</h1>
          <p>${wk.focus} · ~${wk.estCalories} kcal torched 🔥</p>
        </div>
        <div class="card" style="margin-top:10px">
          <div class="metric-row"><span class="m-lbl">Moves completed</span><span class="m-val up">${wk.exercises.filter(e => rec.ex[e.id]).length}/${total}</span></div>
          <div class="metric-row"><span class="m-lbl">XP earned</span><span class="m-val">+${total * eng.XP.exercise + (rec.done ? eng.XP.workoutBonus : 0)}</span></div>
          <div class="metric-row"><span class="m-lbl">Streak</span><span class="m-val">${eng.computeStreak()} 🔥</span></div>
        </div>
        <div class="onboard-foot"><button class="btn btn-primary" data-action="end-session">${I.check} Back to Today</button></div>
      </div>`;
    }

    const ex = wk.exercises[idx];
    const done = !!rec.ex[ex.id];
    const lib = GF.byId[ex.id];
    const amt = ex.unit === 'reps' ? `${ex.value} reps` : `${ex.value} seconds`;

    if (view.resting) {
      return `<div class="onboard" style="justify-content:center;text-align:center">
        <div class="eyebrow">Rest</div>
        <div style="font-size:5rem;font-weight:850;font-variant-numeric:tabular-nums" class="text-grad" id="rest-num">${view.restLeft}</div>
        <p class="muted">Next: <b style="color:var(--text)">${wk.exercises[idx].name}</b></p>
        <div class="onboard-foot"><button class="btn btn-ghost" data-action="skip-rest">Skip rest ${I.chevR}</button></div>
      </div>`;
    }

    const progressDots = wk.exercises.map((e, i) =>
      `<span style="flex:1;height:5px;border-radius:9px;background:${i < idx || rec.ex[e.id] ? 'var(--accent)' : i === idx ? 'var(--surface-2)' : 'rgba(255,255,255,0.08)'};${i === idx ? 'box-shadow:0 0 0 1px var(--accent)' : ''}"></span>`).join('');

    return `<div class="onboard">
      <div class="flex-between" style="margin-bottom:14px">
        <button class="btn btn-ghost" data-action="end-session" style="width:auto;padding:10px 16px">${I.x}</button>
        <div class="eyebrow">${idx + 1} of ${total} · ${wk.focus}</div>
        <div style="width:44px"></div>
      </div>
      <div style="display:flex;gap:5px;margin-bottom:24px">${progressDots}</div>

      <div class="step" style="text-align:center">
        <div class="wk-badge ${wk.kind}" style="width:72px;height:72px;margin:0 auto 18px;border-radius:22px">${I[wk.icon]}</div>
        <h2 style="font-size:1.9rem">${ex.name}</h2>
        <div class="text-grad" style="font-size:1.5rem;font-weight:850;margin:6px 0 2px">${ex.sets} sets × ${amt}</div>
        <p class="muted">${ex.muscles.join(' · ')}${ex.rest ? ' · ' + ex.rest + 's rest' : ''}</p>
      </div>

      <div class="card" style="margin-top:22px;text-align:left">
        <ol class="ex-steps">
          ${lib.steps.map((st, i) => `<li><span class="n">${i + 1}</span><span>${st}</span></li>`).join('')}
        </ol>
        <div class="pill good" style="margin-top:14px">${I.sparkles} ${lib.tip}</div>
      </div>

      <div class="onboard-foot">
        <div class="btn-row">
          ${idx > 0 ? `<button class="btn btn-ghost" data-action="prev-ex" style="flex:0 0 96px">Back</button>` : ''}
          <button class="btn btn-primary" data-action="complete-ex" data-v="${ex.id}">
            ${done ? I.check + ' Done — next' : I.check + ' Complete'}
          </button>
        </div>
      </div>
    </div>`;
  }

  /* ============================================================
     PROGRESS
     ============================================================ */
  function progress() {
    const s = store.state;
    const log = s.weightLog;
    const wd = eng.weightDisplay(s.profile.currentWeightKg);
    const gd = eng.weightDisplay(s.profile.goalWeightKg);
    const sd = eng.weightDisplay(s.profile.startWeightKg);
    const pct = eng.progressPct();

    const head = `<div class="topbar"><div class="hello"><h1>Progress</h1>
      <div class="sub">Every data point is a rep toward the goal.</div></div></div>`;

    const goalCard = `<div class="card">
      <div class="card-title"><h2>${I.target} Weight goal</h2><span class="pill good">${pct}%</span></div>
      <div class="flex-between" style="margin:4px 0 12px">
        <div><div class="eyebrow">Start</div><div style="font-size:1.2rem;font-weight:800">${sd.val} ${sd.unit}</div></div>
        <div style="text-align:center"><div class="eyebrow">Now</div><div style="font-size:1.6rem;font-weight:850" class="text-grad">${wd.val} ${wd.unit}</div></div>
        <div style="text-align:right"><div class="eyebrow">Goal</div><div style="font-size:1.2rem;font-weight:800">${gd.val} ${gd.unit}</div></div>
      </div>
      <div class="hero-bar"><span style="width:${pct}%"></span></div>
      <div class="chart-wrap" style="margin-top:18px">
        ${log.length > 1 ? `<canvas id="weight-chart"></canvas>` :
          `<div class="chart-empty">${I.chart}<div>Log your weight a few days<br>to see your trend line.</div></div>`}
      </div>
      <button class="btn btn-primary" data-action="open-weight" style="margin-top:8px">${I.scale} Log today's weight</button>
    </div>`;

    // calorie / nutrition guidance
    const nutri = `<div class="card section-gap">
      <div class="card-title"><h2>${I.apple} Daily targets</h2><span class="hint">est.</span></div>
      <div class="metric-row"><span class="m-lbl">Maintenance (TDEE)</span><span class="m-val">${eng.tdee()} kcal</span></div>
      <div class="metric-row"><span class="m-lbl">${s.profile.goals.lose ? 'Fat-loss target' : 'Calorie target'}</span><span class="m-val up">${eng.calorieTarget()} kcal</span></div>
      <div class="metric-row"><span class="m-lbl">Protein (muscle)</span><span class="m-val">${eng.proteinTargetG()} g</span></div>
      <div class="metric-row"><span class="m-lbl">Water</span><span class="m-val">${s.profile.waterGoalOz} oz</span></div>
    </div>`;

    // stamina + lifetime stats
    const stamina = eng.staminaScore();
    const statCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.heart} Stamina & totals</h2></div>
      <div class="stamina-ring-card" style="margin-bottom:8px">
        <div class="ring-wrap" style="width:92px;height:92px">${ring(stamina, { size: 92, stroke: 9, from: '#38e8ff', to: '#9b6bff' })}
          <div class="ring-label"><div style="font-size:1.5rem;font-weight:850">${stamina}</div></div></div>
        <div><div style="font-weight:800;font-size:1.05rem">${stamina < 30 ? 'Building base' : stamina < 60 ? 'Getting stronger' : stamina < 85 ? 'Strong engine' : 'Elite cardio'}</div>
          <div class="muted" style="font-size:.88rem">Based on your last 7 days of cardio & consistency. Keep showing up.</div></div>
      </div>
      <div class="metric-row"><span class="m-lbl">Workouts completed</span><span class="m-val">${s.stats.totalWorkouts}</span></div>
      <div class="metric-row"><span class="m-lbl">Exercises crushed</span><span class="m-val">${s.stats.totalExercises}</span></div>
      <div class="metric-row"><span class="m-lbl">Calories burned</span><span class="m-val">${s.stats.totalCalories.toLocaleString()}</span></div>
      <div class="metric-row"><span class="m-lbl">Water logged</span><span class="m-val">${(s.stats.totalWaterOz / 128).toFixed(1)} gal</span></div>
      <div class="metric-row"><span class="m-lbl">Longest streak</span><span class="m-val">${Math.max(s.stats.longestStreak || 0, eng.computeStreak())} days 🔥</span></div>
    </div>`;

    return head + goalCard + nutri + statCard;
  }

  /* ============================================================
     AWARDS
     ============================================================ */
  function awards() {
    const s = store.state;
    const streak = eng.computeStreak();
    const head = `<div class="topbar"><div class="hello"><h1>Awards</h1>
      <div class="sub">Proof you showed up.</div></div></div>`;

    const streakCard = `<div class="card hero" style="background:radial-gradient(140% 120% at 0 0,rgba(255,95,90,0.18),transparent 60%),var(--surface)">
      <div class="ring-wrap">${ring(Math.min(100, (streak % 7) / 7 * 100 || (streak ? 100 : 0)), { from: '#ff9f43', to: '#ff5db1' })}
        <div class="ring-label"><div class="lvl" style="background:var(--hot-grad);-webkit-background-clip:text;background-clip:text;color:transparent">${streak}</div><div class="lvl-cap">Day streak</div></div></div>
      <div class="hero-meta">
        <div class="eyebrow">Current streak</div>
        <div class="title" style="font-size:1rem;color:var(--text)">${streak === 0 ? 'Finish a workout to light the flame 🔥' : streak < 3 ? "You're building momentum!" : streak < 7 ? 'On fire — keep it rolling!' : 'Unstoppable. Legendary consistency.'}</div>
        <div class="title">Best: ${Math.max(s.stats.longestStreak || 0, streak)} days</div>
      </div>
    </div>`;

    const unlocked = Object.keys(s.achievements).length;
    const badges = eng.ACHIEVEMENTS.map((a) => {
      const on = !!s.achievements[a.id];
      return `<div class="badge ${on ? 'unlocked' : 'locked'}">
        <div class="b-ico">${on ? I[a.icon] : I.lock}</div>
        <div class="b-name">${a.name}</div><div class="b-desc">${a.desc}</div></div>`;
    }).join('');

    const grid = `<div class="card section-gap">
      <div class="card-title"><h2>${I.medal} Achievements</h2><span class="hint">${unlocked}/${eng.ACHIEVEMENTS.length}</span></div>
      <div class="badges">${badges}</div>
    </div>`;

    return head + streakCard + grid;
  }

  /* ============================================================
     PROFILE / SETTINGS
     ============================================================ */
  function profile() {
    const s = store.state, p = s.profile;
    const head = `<div class="topbar"><div class="hello"><h1>You</h1>
      <div class="sub">Tune your plan & preferences.</div></div></div>`;

    const li = eng.levelInfo(s.stats.xp);
    const idCard = `<div class="card hero">
      <div class="ring-wrap" style="width:84px;height:84px">${ring(li.pct, { size: 84, stroke: 8 })}
        <div class="ring-label"><div class="lvl" style="font-size:1.4rem">${li.level}</div></div></div>
      <div class="hero-meta"><div style="font-size:1.3rem;font-weight:850">${p.name || 'Athlete'}</div>
        <div class="muted">${eng.title(li.level)} · ${s.stats.xp} XP · ${s.stats.totalWorkouts} workouts</div></div>
    </div>`;

    const goalChip = (k, ico, t) => `<div class="chip ${p.goals[k] ? 'sel' : ''}" data-action="set-goal" data-v="${k}" style="padding:12px">
      <span class="c-ico">${I[ico]}</span><div style="font-size:.9rem">${t}</div></div>`;

    const goalsCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.target} Focus</h2></div>
      <div class="chip-grid">
        ${goalChip('lose', 'scale', 'Lose weight')}
        ${goalChip('stamina', 'run', 'Stamina')}
        ${goalChip('muscle', 'muscle', 'Muscle')}
      </div>
    </div>`;

    const waterRow = [64, 96, 128, 160].map((oz) =>
      `<button class="water-btn ${p.waterGoalOz === oz ? '' : 'minus'}" data-action="set-water-goal" data-v="${oz}"
        style="${p.waterGoalOz === oz ? 'background:var(--accent-grad);color:#08120a;border-color:transparent' : ''}">${oz === 64 ? '½' : oz === 96 ? '¾' : oz === 128 ? '1' : '1¼'} gal</button>`).join('');

    const prefCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.settings} Preferences</h2></div>
      <div class="field"><label>Daily water goal</label><div class="water-btns">${waterRow}</div></div>
      <div class="field"><label>Difficulty (progression speed)</label>
        <div class="seg">
          ${[[1, 'Easy'], [2, 'Standard'], [3, 'Hard']].map(([v, t]) =>
            `<button data-action="set-difficulty" data-v="${v}" class="${p.difficulty == v ? 'sel' : ''}">${t}</button>`).join('')}
        </div></div>
      <div class="field"><label>Units</label>
        <div class="seg">
          <button data-action="set-units" data-v="imperial" class="${p.units === 'imperial' ? 'sel' : ''}">Imperial</button>
          <button data-action="set-units" data-v="metric" class="${p.units === 'metric' ? 'sel' : ''}">Metric</button>
        </div></div>
      <div class="metric-row" data-action="toggle-sound" style="cursor:pointer">
        <span class="m-lbl">${I.sparkles} Sound effects</span><span class="m-val ${s.settings.sound ? 'up' : ''}">${s.settings.sound ? 'On' : 'Off'}</span></div>
      <div class="metric-row" data-action="toggle-haptics" style="cursor:pointer">
        <span class="m-lbl">${I.bolt} Haptics</span><span class="m-val ${s.settings.haptics ? 'up' : ''}">${s.settings.haptics ? 'On' : 'Off'}</span></div>
    </div>`;

    const dataCard = `<div class="card section-gap">
      <div class="card-title"><h2>${I.refresh} Plan & data</h2></div>
      <button class="btn btn-ghost" data-action="edit-targets" style="margin-bottom:10px">${I.scale} Update weight & goal</button>
      <button class="btn btn-ghost" data-action="export" style="margin-bottom:10px">${I.chart} Export my data</button>
      <button class="btn btn-ghost" data-action="reset" style="color:var(--pink)">${I.x} Reset everything</button>
      <p class="muted center" style="font-size:.76rem;margin-top:14px">GitFIT saves everything on this device. Add it to your home screen for an app-like experience.</p>
    </div>`;

    return head + idCard + goalsCard + prefCard + dataCard;
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  function content() {
    switch (view.route) {
      case 'session': return session();
      case 'progress': return progress();
      case 'awards': return awards();
      case 'profile': return profile();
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
    if (view.route === 'progress' && store.state.weightLog.length > 1) {
      const pts = store.state.weightLog.slice(-30).map((w) => ({
        y: eng.weightDisplay(GF.engine.lbToKg ? w.kg : w.kg).val,
        label: w.date.slice(5),
      }));
      const goalD = eng.weightDisplay(store.state.profile.goalWeightKg);
      requestAnimationFrame(() => GF.chart.line(document.getElementById('weight-chart'), pts, { goal: goalD.val, goalLabel: goalD.val }));
    }
  }

  return { view, render, ring, onboarding, obDefaults };
})();
