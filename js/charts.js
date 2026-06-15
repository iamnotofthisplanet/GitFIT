/* Tiny dependency-free canvas line chart for weight trend. */
window.GF = window.GF || {};
GF.chart = (function () {
  function line(canvas, points, opts = {}) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 300, h = rect.height || 200;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    if (!points.length) return;

    const padX = 14, padTop = 16, padBot = 26;
    const vals = points.map((p) => p.y);
    let min = Math.min(...vals), max = Math.max(...vals);
    if (opts.goal != null) { min = Math.min(min, opts.goal); max = Math.max(max, opts.goal); }
    if (min === max) { min -= 1; max += 1; }
    const range = max - min;
    min -= range * 0.12; max += range * 0.12;

    const x = (i) => padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2);
    const y = (v) => padTop + (1 - (v - min) / (max - min)) * (h - padTop - padBot);

    // goal line
    if (opts.goal != null) {
      ctx.strokeStyle = 'rgba(155,107,255,0.55)';
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(padX, y(opts.goal)); ctx.lineTo(w - padX, y(opts.goal)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(155,107,255,0.9)'; ctx.font = '600 10px -apple-system, sans-serif';
      ctx.fillText('Goal ' + (opts.goalLabel || opts.goal), padX + 2, y(opts.goal) - 5);
    }

    // area fill
    const grad = ctx.createLinearGradient(0, padTop, 0, h);
    grad.addColorStop(0, 'rgba(198,255,61,0.30)');
    grad.addColorStop(1, 'rgba(198,255,61,0.0)');
    ctx.beginPath();
    points.forEach((p, i) => { i ? ctx.lineTo(x(i), y(p.y)) : ctx.moveTo(x(i), y(p.y)); });
    ctx.lineTo(x(points.length - 1), h - padBot);
    ctx.lineTo(x(0), h - padBot);
    ctx.closePath(); ctx.fillStyle = grad; ctx.fill();

    // line
    ctx.beginPath();
    points.forEach((p, i) => { i ? ctx.lineTo(x(i), y(p.y)) : ctx.moveTo(x(i), y(p.y)); });
    ctx.strokeStyle = '#c6ff3d'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(198,255,61,0.5)'; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;

    // points (last few)
    points.forEach((p, i) => {
      const last = i === points.length - 1;
      ctx.beginPath(); ctx.arc(x(i), y(p.y), last ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = last ? '#c6ff3d' : 'rgba(255,255,255,0.55)'; ctx.fill();
      if (last) { ctx.strokeStyle = '#07090b'; ctx.lineWidth = 2; ctx.stroke(); }
    });

    // x labels (first + last)
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '600 10px -apple-system, sans-serif';
    ctx.fillText(points[0].label || '', padX, h - 8);
    const lastLbl = points[points.length - 1].label || '';
    ctx.fillText(lastLbl, w - padX - ctx.measureText(lastLbl).width, h - 8);
  }

  return { line };
})();
