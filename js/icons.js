/* Inline SVG icon set. Stroke-based, inherits currentColor. */
window.GF = window.GF || {};
GF.icon = (function () {
  const s = (paths, opts = {}) =>
    `<svg viewBox="0 0 24 24" fill="${opts.fill || 'none'}" stroke="${opts.fill ? 'none' : 'currentColor'}" ` +
    `stroke-width="${opts.sw || 2}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

  return {
    home: s('<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/>'),
    dumbbell: s('<path d="M6.5 6.5 17.5 17.5"/><path d="m3 8 1.5-1.5a2 2 0 0 1 3 0L9 8M16 15l1.5 1.5a2 2 0 0 0 3 0L22 15"/><path d="M2.5 12 4 13.5M20 10.5 21.5 12"/><rect x="3" y="9" width="4" height="6" rx="1" transform="rotate(45 5 12)"/>'),
    fire: s('<path d="M12 3c.5 3-2 4-2 7a2 2 0 0 0 4 0c0-.5 0-1-.2-1.5C16 11 17 13.5 17 15.5a5 5 0 0 1-10 0C7 11 10 9 12 3Z"/>'),
    drop: s('<path d="M12 3.5c3.5 4 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-10.5Z"/>'),
    chart: s('<path d="M3 3v18h18"/><path d="m7 14 3-4 3 3 4-6"/>'),
    trophy: s('<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v4M8 21h8M9.5 21v-2.5a2.5 2.5 0 0 1 5 0V21"/>'),
    check: s('<path d="m5 12 5 5L20 6"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    minus: s('<path d="M5 12h14"/>'),
    bolt: s('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />', { fill: 'currentColor' }),
    heart: s('<path d="M12 21C5 16 3 12 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 12 19 16 12 21Z"/>'),
    timer: s('<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6M18 6l1.5-1.5"/>'),
    info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    flame: s('<path d="M12 3c.5 3-2 4-2 7a2 2 0 0 0 4 0c0-.5 0-1-.2-1.5C16 11 17 13.5 17 15.5a5 5 0 0 1-10 0C7 11 10 9 12 3Z"/>', { fill: 'currentColor' }),
    target: s('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>'),
    scale: s('<path d="M4 20h16M7 20V8a5 5 0 0 1 10 0v12"/><path d="M12 8v3M9.5 7.5 12 11l2.5-3.5"/>'),
    run: s('<circle cx="15" cy="5" r="2"/><path d="M13 8 9 11l2 3-2 5M11 14l4 1 2 4M9 11 5 12"/>'),
    muscle: s('<path d="M4 13c2 0 3-1 3-3 4 1 6-1 7 1s1 6-2 7-7 0-8-2Z"/><path d="M14 11c2-1 5 0 6 2s-1 5-3 5"/>'),
    sparkles: s('<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6 6 2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>'),
    medal: s('<circle cx="12" cy="14" r="6"/><path d="m8 3 2 5M16 3l-2 5M12 12v4M10 14h4"/>'),
    calendar: s('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/>'),
    settings: s('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2 2M17.8 17.8l2 2M2 12h3M19 12h3M4.2 19.8l2-2M17.8 6.2l2-2"/>'),
    moon: s('<path d="M20 13A8 8 0 0 1 11 4a8 8 0 1 0 9 9Z"/>'),
    apple: s('<path d="M12 7c0-2 1.5-3.5 3.5-3.5M16 8c2.5 0 4 2 4 5s-2 8-4.5 8c-1 0-1.5-.6-2.5-.6s-1.5.6-2.5.6C8 21 6 16 6 13s1.5-5 4-5c1 0 1.5.5 3 .5s2-.5 3-.5Z"/>'),
    clock: s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    star: s('<path d="m12 3 2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5L12 3Z"/>', { fill: 'currentColor' }),
    lock: s('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    crown: s('<path d="M4 18h16M4 18 3 7l5 4 4-6 4 6 5-4-1 11"/>'),
    rocket: s('<path d="M5 15c-1 2-1 5-1 5s3 0 5-1M9 12a8 8 0 0 1 8-8c2 0 3 1 3 3a8 8 0 0 1-8 8l-3-3Z"/><circle cx="14.5" cy="9.5" r="1.5"/><path d="m9 12-3 3M12 15l-1 1"/>'),
    yoga: s('<circle cx="12" cy="5" r="2"/><path d="M12 8v6M6 20l6-6 6 6M6 12h12"/>'),
    refresh: s('<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>'),
    chevR: s('<path d="m9 6 6 6-6 6"/>'),
    x: s('<path d="M6 6l12 12M18 6 6 18"/>'),
    play: s('<path d="M7 4v16l13-8z" />', { fill: 'currentColor' }),
    snow: s('<path d="M12 2v20M4.2 7l15.6 10M19.8 7 4.2 17"/>'),
    award: s('<circle cx="12" cy="9" r="6"/><path d="m9 14-1 7 4-2 4 2-1-7"/>'),
    logo: `<svg viewBox="0 0 48 48" fill="none">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="48" y2="48">
        <stop offset="0" stop-color="#c6ff3d"/><stop offset="1" stop-color="#4dffb8"/></linearGradient></defs>
      <rect x="3" y="3" width="42" height="42" rx="13" fill="url(#lg)"/>
      <path d="M16 16 32 32M11 20l2-2a2.4 2.4 0 0 1 3.4 0L18 19.6M30 31.4l1.6 1.6a2.4 2.4 0 0 0 3.4 0l2-2" stroke="#07120a" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M14 30c2.5 1 5 0 6-2 2 2.5 5 2.5 7 0" stroke="#07120a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    </svg>`,
  };
})();
