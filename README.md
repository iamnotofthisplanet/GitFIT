<div align="center">

# 🏋️ GitFIT — *Commit to yourself.*

**An adaptive, gamified fitness coach that lives on your phone and laptop.**
Lose weight, rebuild stamina, put on muscle, and crush a gallon of water a day —
with workouts that change every single day and progress that's saved for you.

</div>

---

## ✨ What it does

| | |
|---|---|
| 🔁 **Daily adaptive workouts** | A 7-day rotating split (strength + HIIT + cardio + core + active recovery) that **regenerates every day** and **progressively overloads** week over week. Bodyweight-first, so zero equipment needed. |
| 💧 **Gallon water tracker** | A satisfying animated bottle that fills as you log. Quick-add 8 / 16 / 24 oz, daily reset, confetti when you hit your goal. |
| 🎯 **Lose weight + build muscle** | Calculates your BMR / TDEE, a fat-loss calorie target, and a protein goal. Log your weight and watch the trend line move toward your goal. |
| ❤️ **Stamina score** | A live 0–100 score built from your recent cardio and consistency, so you can *see* your engine improving. |
| 🏆 **Dopamine engine** | XP, levels, streaks 🔥, 16 unlockable achievements, confetti, haptics, and sound — every action gives you a hit. |
| 💾 **Saves everything** | All progress is stored on your device automatically. Works **offline**. Installable as an app. |

## 🚀 Use it

**The fastest way:** just open `index.html` in any browser. That's it — it runs with no build step, no install, no account.

For the full app experience (offline support + installability), serve it over HTTP:

```bash
# from the project folder
python3 -m http.server 8000
# then open http://localhost:8000
```

### 📲 Install it on your phone or laptop
GitFIT is a **Progressive Web App**, so you can add it to your home screen / dock and it opens full-screen like a native app:

- **iPhone (Safari):** Share → *Add to Home Screen*
- **Android (Chrome):** ⋮ menu → *Install app* / *Add to Home Screen*
- **Desktop (Chrome/Edge):** click the **install** icon in the address bar

### 🌐 Host it for free (recommended)
Push this repo and turn on **GitHub Pages** (Settings → Pages → Deploy from branch). Your app will be live at
`https://<you>.github.io/<repo>/` — open it on any device and install it. Because everything is static, it works on
Netlify, Vercel, Cloudflare Pages, or any static host too.

## 📅 Your first week looks like

| Day | Focus | Goal it serves |
|----|-------|----------------|
| 1 | Upper Body Power | Muscle |
| 2 | HIIT Burn | Fat loss + stamina |
| 3 | Lower Body Strength | Muscle |
| 4 | Stamina Builder | Cardio engine |
| 5 | Full-Body & Back | Strength |
| 6 | Core & Conditioning | Core + burn |
| 7 | Active Recovery | Mobility + keep the streak alive |

Every day the specific exercises, reps, and times are freshly generated, and they scale up as the weeks go by.
Tune the progression speed (Easy / Standard / Hard) and your focus areas anytime under **You**.

## 🔒 Your data

Everything lives in your browser's `localStorage` on your own device — no servers, no tracking, no account.
Use **You → Export my data** to download a JSON backup. Clearing your browser data (or "Reset everything")
wipes it, so export first if you want a backup.

## 🛠️ Under the hood

Pure HTML, CSS, and vanilla JavaScript — **no frameworks, no build, no dependencies.**

```
index.html              App shell
css/styles.css          Design system (dark glassmorphism, responsive)
js/icons.js             Inline SVG icon set
js/storage.js           State + localStorage persistence
js/exercises.js         Exercise library + weekly split
js/engine.js            Workout generation, progression, XP, streaks, achievements
js/charts.js            Dependency-free canvas weight chart
js/effects.js           Confetti, toasts, haptics, sound
js/ui.js                Screen rendering
js/app.js               Routing, interactions, PWA wiring
sw.js                   Offline service worker
manifest.webmanifest    PWA manifest
icons/                  App icons (+ gen_icons.py to regenerate them)
```

---

<div align="center">
<sub>Built for daily use. Show up, tap, and watch the numbers move. 💪</sub>
</div>
