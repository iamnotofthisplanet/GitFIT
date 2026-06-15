/* Juice: confetti bursts, toasts, haptics, blip sounds. */
window.GF = window.GF || {};
GF.fx = (function () {
  const COLORS = ['#c6ff3d', '#4dffb8', '#38e8ff', '#9b6bff', '#ff5db1', '#ffd23f', '#ff9f43'];
  let particles = [];
  let raf = null;
  const canvas = () => document.getElementById('fx-canvas');

  function sizeCanvas(c) {
    const dpr = window.devicePixelRatio || 1;
    c.width = window.innerWidth * dpr;
    c.height = window.innerHeight * dpr;
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function confetti(opts = {}) {
    if (reduceMotion()) return;
    const c = canvas(); if (!c) return;
    sizeCanvas(c);
    const ctx = c.getContext('2d');
    const cx = opts.x != null ? opts.x : window.innerWidth / 2;
    const cy = opts.y != null ? opts.y : window.innerHeight * 0.35;
    const count = opts.count || 90;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 11;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 4,
        size: 5 + Math.random() * 7,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        life: 1, shape: Math.random() > 0.5 ? 'rect' : 'circ',
      });
    }
    if (!raf) raf = requestAnimationFrame(() => tick(ctx, c));
  }

  function tick(ctx, c) {
    ctx.clearRect(0, 0, c.width, c.height);
    particles.forEach((p) => {
      p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.009;
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);
    if (particles.length) raf = requestAnimationFrame(() => tick(ctx, c));
    else { raf = null; ctx.clearRect(0, 0, c.width, c.height); }
  }

  /* ---------- toast ---------- */
  function toast(text, opts = {}) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${opts.emoji ? `<span class="t-emoji">${opts.emoji}</span>` : ''}
      <div class="t-text">${text}${opts.sub ? `<small>${opts.sub}</small>` : ''}</div>`;
    layer.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 380); }, opts.duration || 2400);
  }

  /* ---------- haptics ---------- */
  function haptic(pattern) {
    if (!GF.store.state.settings.haptics) return;
    if (navigator.vibrate) { try { navigator.vibrate(pattern || 12); } catch (e) {} }
  }

  /* ---------- sound (web audio blips) ---------- */
  let actx = null;
  function ensureAudio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    return actx;
  }
  function blip(freq = 660, dur = 0.09, type = 'sine', vol = 0.12) {
    if (!GF.store.state.settings.sound) return;
    const ac = ensureAudio(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(vol, ac.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  }
  function chord(notes) { notes.forEach((n, i) => setTimeout(() => blip(n, 0.16, 'triangle', 0.1), i * 70)); }

  const sound = {
    tick: () => blip(720, 0.06, 'square', 0.07),
    pop: () => { blip(523, 0.08, 'sine', 0.1); setTimeout(() => blip(784, 0.1, 'sine', 0.1), 50); },
    win: () => chord([523, 659, 784, 1046]),
    levelup: () => chord([392, 523, 659, 784, 1046]),
    water: () => { blip(400, 0.12, 'sine', 0.09); setTimeout(() => blip(600, 0.14, 'sine', 0.08), 60); },
  };

  function reduceMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  window.addEventListener('resize', () => { const c = canvas(); if (c && particles.length) sizeCanvas(c); });

  return { confetti, toast, haptic, sound, blip };
})();
