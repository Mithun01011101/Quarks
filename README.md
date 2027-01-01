# Quarks

A personal habit tracker inspired by the interaction design of the Atoms app:
identity-based habits ("I will _ at _ in _, so I can become the type of person
that _"), big hold-to-complete habit cards with a burst celebration,
"don't miss twice" streaks, habit stacking, and focus sessions. Warm eggshell
theme with an ink dark mode. Built for personal use only; all assets and copy
are original.

## What's inside

- **Today** — squircle habit cards (hold to complete: fill, pop, burst,
  chime + vibration), 5-day date strip with tap-to-backfill, Compact View,
  pause/resume; the three-dot button (top-left) opens Settings
- **Focus** — pick a habit + minutes, calm countdown ring (drift-proof),
  finishing can log the habit automatically
- **Progress** — total repetitions ("votes"), best streak, 30-day rate +
  strip, per-habit month calendar with last-7-days editing
- **Settings** (in the three-dot menu) — light/dark/auto theme, sound +
  vibration toggles, reminders (ring while the app is open), JSON export
- Milestones at 7/14/30/60/100/180/365-day streaks. A streak is consecutive
  scheduled days — missing one ends it and starts a fresh run (your best run
  is kept). "Don't miss twice" is the nudge shown after a single miss, not an
  amnesty. Skips are excused and never break a streak.

## Run it

```
npm install
npm run dev        # http://localhost:5000  (or double-click "Start Quarks.bat")
```

- `npm run check` — TypeScript check
- `npm test` — streak engine, sentence grammar + login gate suites
- `npm run build` / `npm start` — production build / run
- `npm run db:push` — push schema to Neon (load DATABASE_URL into the shell
  first; drizzle-kit doesn't read .env)

## How data is stored

Without `DATABASE_URL`, everything lives in a local `quarks.json` file.
With it (in `.env`), data lives in Neon Postgres — the same database the
deployed app uses, so the PC and phone stay in sync.

## Deploying

Push to `main` and both hosts redeploy from the same code. Each one reads its
own settings file and starts its own entry point:

| | Settings | Entry point | Build |
|---|---|---|---|
| Vercel | `vercel.json` | `api/index.js` → `server/vercel.ts` | `npm run build:vercel` |
| Render | `render.yaml` | `server/index.ts` | `npm run build` |

Everything else is shared through `server/app.ts`. Render is the old host, kept
as a backup while Vercel is on trial; its free plan had started refusing to
wake the app ("Too Many Requests").

Secrets (`DATABASE_URL`, `APP_PASSWORD`, `SESSION_SECRET`) are set in each
host's dashboard, never in git. On Vercel, set them for **Production** only, so
preview builds of other branches can't touch the real data. The whole app sits
behind one shared password when `APP_PASSWORD` is set; the gate stays off for
local dev. In production the server refuses to start if `DATABASE_URL` or
`APP_PASSWORD` is missing, rather than silently running without a password or
saving data to a file the host throws away.

On Vercel the scripts, styles and icons are public files, but the page and
`/api` always go through the login gate. That relies on `build:vercel` moving
`index.html` out of the public folder, so keep that step.
