# AGENTS.md — TARANG69 (Web/PWA)

Instructions for AI coding assistants working in this repository.

## 1. Project & Branch Policy

- **App:** TARANG69 — ตารางเรียน ม.6/9 (วิทย์-คณิต) static offline-first PWA (`Zero-Build`, no bundler, no Tailwind Play CDN).
- **`main`:** Active **Apple Calendar (Apple HIG) v2** edition.
- **`legacy-v1` / tag `v1-legacy`:** Archived v1 Pastel Modern edition (`2488f00`). **Never modify, rewrite, or force-push `legacy-v1` or `v1-legacy`.**

## 2. File Map & Synchronization Invariants

```text
├── index.html & 6_9.html      # Must remain byte-for-byte identical
├── css/styles.css             # Apple HIG tokens (Light/Dark), Responsive, Print A4
├── data/schedule.json         # Single source of truth for schedule & 4 bellPlans
├── js/
│   ├── icons.js               # Thin-stroke (1.75px) inline SVG registry
│   ├── schedule-fallback.js   # file:// fallback; must deep-equal data/schedule.json
│   ├── time-engine.js         # Pure schedule/time/filter logic (Browser + Node UMD)
│   └── app.js                 # UI controller, sheets, swipe, live 1s countdown
├── manifest.json              # PWA manifest (orientation: "any")
├── sw.js                      # Service worker (network-first local shell, SWR fonts)
├── test_tarang69.js           # Core data parity, PWA, HIG, and Bell Plan tests
└── test_timeline_redesign.js  # Time engine, weekend/non-today, countdown, filter tests
```

Whenever editing files, preserve these invariants:
1. **Schedule data:** Edit `data/schedule.json` first, then regenerate `js/schedule-fallback.js` so `schedule.json` and `TARANG69_FALLBACK_DATA` remain deep-equal.
2. **Dual entrypoints:** After editing `index.html`, copy it to `6_9.html` (`Copy-Item index.html 6_9.html -Force`).
3. **Service Worker cache:** Bump `CACHE_NAME` in `sw.js` (and update the matching version assertion in `test_tarang69.js`) whenever static assets change.

## 3. Design Rules (Apple Calendar HIG & Anti-AI Slop)

- **Surfaces:** Light (`#FFFFFF`, `#F5F5F7`, `#F2F2F7`, `#E5E5EA` hairlines) and Dark (`#000000`, `#1C1C1E`, `#2C2C2E`). Current-time indicator and Today accent use `#FF3B30` (Dark `#FF453A`).
- **Subject Cards & Now/Next Banner:** Use the 11 `data-cat` tokens (soft tinted fill + `3px` left accent bar on cards; `4px` left accent bar on `.now-next-card.has-subject-tint`). Keep breaks/after-school/weekend cards neutral.
- **Typography & Icons:** `IBM Plex Sans Thai` + system UI; enforce `font-variant-numeric: tabular-nums` on all times, countdowns, dates, and percentages. Use uniform `1.75px` SVG strokes via `js/icons.js`.
- **Forbidden:** No emojis in UI/JSON/CSS/HTML, no purple-blue gradients, no heavy drop shadows, no bouncy overshoot curves or `animate-ping`.
- **Responsive & Overflow:**
  - Keep touch targets `>= 44×44px` on mobile (`< 768px`).
  - Mobile Weekly view (`< 768px`) renders `#weeklyMobileAgenda` (`.weekly-card` hidden); Tablet/Desktop (`>= 768px`) and `@media print` render the 5-column `.weekly-card` grid. Maintain zero horizontal page overflow across viewports.

## 4. Time Engine Invariants

- Always construct local date strings (`getFullYear()`, `getMonth() + 1`, `getDate()`) — never `toISOString()` (which shifts UTC+7 dates backward between `00:00`–`06:59`).
- Only `dayRelation === 'today'` gets live `completed`/`in_progress`/`pending` statuses, progress counts, countdowns, and the red `#FF3B30` current-time line. Weekends and non-today weekdays stay `neutral`.
- All 4 `bellPlans` (`plan1`–`plan4`) must propagate to Daily Timeline, Weekly Grid, Mobile Weekly Agenda, Now & Next card (including Plan 4 lunch title), Subject Modal, and `@media print`, with daily auto-reset to `plan1`.

## 5. Verification & Git Hygiene

- **Run before committing:**
  ```powershell
  node test_tarang69.js; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node test_timeline_redesign.js
  ```
- **Local preview (Windows PowerShell):** Avoid reserved ports (e.g., `4173` may fail with `WinError 10013`); use:
  ```powershell
  python -m http.server 8080 --bind 127.0.0.1
  ```
  Test active-period states via `?sim=1100&day=จันทร์` and real-time state at `/`.
- **Security & Git:**
  - `PROJECT_CONTEXT.md` in the main worktree is intentionally untracked (contains local device/keystore details). **Never `git add` or commit it.**
  - Never push to `origin` or create tags/releases unless explicitly asked by the user.
