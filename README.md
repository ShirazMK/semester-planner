# 🧱 Semester Planner

**Build your degree brick by brick.** Plan your modules, see your ECTS add up, estimate your grade average and count down to your next exams.

🌐 **Live:** https://shirazmk.github.io/semester-planner

![Semester Planner: degree progress wall, exam tickets and semesters made of bricks](assets/planner-light-full.png)

## The idea

Every module is a **brick**. Its width is its ECTS, so a 10 ECTS module is twice as wide as a 5 ECTS one, and each semester is a row of about 30 ECTS. Its texture shows where you are:

| Passed                           | In progress      | Planned                      |
| -------------------------------- | ---------------- | ---------------------------- |
| solid colour, with a grade stamp | diagonal stripes | dashed outline with hatching |

The status never depends on colour alone, so the plan also reads well for colour-blind users and in black and white.

Your whole degree is a **wall** of 180 cells (one per ECTS, adjustable), filling up as you go.

## Features

- [x] Add, edit and delete modules, with a confirmation before deleting
- [x] Form validation with a clear message next to each field (name, ECTS, semester 1–12, grade 1.0–5.0, exam date)
- [x] Modules grouped by semester, with the ECTS of each semester (heavy semesters are flagged)
- [x] Degree progress: ECTS passed against your target (180 by default), in progress and planned
- [x] Estimated grade average weighted by ECTS, clearly labelled as an estimate
- [x] Exam countdown as tickets, soonest first; past exams are hidden
- [x] Works without an account: everything is saved in localStorage
- [x] Optional accounts with Supabase: sign up, log in, log out, and modules saved per user with row-level security
- [x] On first login, an offer to move the modules from this device into the account
- [x] Loading skeletons, an inviting empty state (with a sample degree to try) and errors with a retry button
- [x] Responsive: bricks become full-width cards on phones, with a bar for their share of a semester
- [x] Light and dark mode that follows your system and remembers your choice, with no white flash on load
- [x] Accessible: keyboard only works everywhere, skip link, labelled fields, errors linked to their field, focus moved to the first error, WCAG AA contrast, reduced motion respected
- [x] The official TU Braunschweig semester deadlines, on a timeline with countdowns and a choice of your exam office
- [x] A personal checklist for the semester fee and exam registrations
- [x] The exam registration status on every brick and exam ticket
- [x] Export exams and deadlines to your calendar, with reminders
- [x] A documents panel: where each certificate is in TUconnect (Leistungen or Studienservice) and the clicks from the start page
- [x] A notice board for important updates
- [x] Optional Stud.IP sync: paste your Stud.IP calendar link and cancelled sessions, room changes and moved sessions show up as notices
- [x] Installable app that opens offline, with reminders as notifications: semester fee, exam registration and your exams. With an account they arrive even when the planner is closed
- [x] Grade simulator: try grades for open modules, or choose a target average and see what you need
- [x] Drag bricks between semesters (or Alt + ↑/↓), and "Balance my plan" to spread planned modules to about 30 ECTS per semester
- [x] Share a picture of your degree wall, with no module names and the grade only if you choose
- [x] Study countdown on each exam ticket: when to start, which study day it is, and a "Start studying" event in the calendar export
- [x] 229 tests: unit tests for the rules, hook tests, component tests and automated axe accessibility checks
- [x] CI on every push and pull request, and automatic deploys to GitHub Pages

A drafted request to GITZ for official Stud.IP and TUconnect access is in [`docs/gitz-request.md`](docs/gitz-request.md).

## Screenshots

| Dark mode                             | Phone                              |
| ------------------------------------- | ---------------------------------- |
| ![Dark mode](assets/planner-dark.png) | ![Phone layout](assets/mobile.png) |

| Empty state                                                  | Validation                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| ![Empty state with a sample degree button](assets/empty.png) | ![The form showing an error next to each invalid field](assets/form-errors.png) |

## How it works

- **One data hook, two storages.** `useModules` returns the same list and the same `add`, `update` and `remove` either way. Logged out, it writes to localStorage through `useLocalStorage`; logged in, it talks to Supabase. No component knows the difference.
- **Optimistic updates.** With an account, a change shows up immediately and is saved in the background. If saving fails, the change is undone and a message explains why.
- **Rules are pure functions** in `src/lib/` (`validate.ts`, `stats.ts`, `storage.ts`), separate from React and covered by unit tests.
- **Storage that never crashes the app.** Broken JSON, blocked storage (private mode) and a full storage are all handled; the app keeps working in memory and tells you.
- **Bricks are CSS Grid.** Each semester is a 30-column grid and a brick spans as many columns as it has ECTS. Container queries hide details on narrow bricks.
- **Native `<dialog>`** for the forms, so focus trapping, Escape and the backdrop come from the browser.
- **Dates without time zone bugs.** Exam countdowns compare plain `YYYY-MM-DD` dates in UTC, so a daylight-saving change never makes a day disappear.

## Tech

React 19 · TypeScript · Vite · Supabase (Auth + Postgres with row-level security) · Vitest · React Testing Library · axe-core · oxlint · Prettier · GitHub Actions · GitHub Pages

## Run it locally

```bash
npm install
npm run dev            # start the dev server
npm test               # run all tests once
npm run build          # type-check and build to dist/
npm run lint           # lint with oxlint
npm run format         # format the code with Prettier
```

The planner runs in **local mode** out of the box. To turn on accounts:

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates the `modules` table and the row-level security policies.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the anon key (Project Settings → API).
4. For the live site, add the same two values as repository **variables** (Settings → Secrets and variables → Actions → Variables) named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

The anon key is public by design. What protects the data is row-level security: every user can only read and change their own modules.

### Stud.IP changes (optional)

Students can paste their personal Stud.IP calendar link (Stud.IP → **Planner** → **Share calendar** → **Link to this calendar**). A scheduled Edge Function checks each link every 30 minutes and turns changes into site notices: cancelled sessions, room changes and moved sessions.

1. Run [`supabase/schema.sql`](supabase/schema.sql) again: it adds `studip_feeds` and `studip_changes`.
2. Deploy the function: `supabase functions deploy studip-sync --no-verify-jwt`
3. Set its secret: `supabase secrets set CRON_SECRET=<a long random string>`
4. Enable the `pg_cron` and `pg_net` extensions, fill in the placeholders in [`supabase/studip-sync-schedule.sql`](supabase/studip-sync-schedule.sql) and run it.

How the link is protected:

- It works like a key to a timetable, so the browser can **save or replace it but never read it back** (column privileges), and only the owner's row is visible (row-level security).
- The database and the function only accept `https://studip.tu-braunschweig.de/` links, and the function refuses redirects, so it can't be used to fetch anything else.
- The function only runs with the `CRON_SECRET`, which is kept in Supabase Vault.
- Removing the link in the planner deletes it and its changes; resetting it in Stud.IP makes the old link useless.

### Reminders while the planner is closed (optional)

Reminders work without any setup while the planner is open. To also send them when it is closed (Web Push, accounts only):

1. Run [`supabase/schema.sql`](supabase/schema.sql) again: it adds `push_subscriptions` and `reminders`.
2. Create a key pair: `npx web-push generate-vapid-keys`
3. Deploy the function: `supabase functions deploy send-reminders --no-verify-jwt`
4. Set its secrets: `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:…`
5. Fill in and run [`supabase/send-reminders-schedule.sql`](supabase/send-reminders-schedule.sql) (it reuses the Stud.IP schedule's Vault secrets).
6. Give the planner the **public** key as `VITE_VAPID_PUBLIC_KEY`, in `.env.local` and as a repository variable.

How it works: the browser works out the reminders from the same data as the checklist and saves them for the account. Every hour, the function sends the ones that are due, from 9:00 Braunschweig time, only the latest one about the same thing, and never the same one twice. Turning reminders off deletes the browser's push address and the reminders not sent yet.

## Project structure

```
src/
  App.tsx                 page layout and dialogs
  types.ts                the Module data model
  components/             bricks, semester board, progress wall, exam tickets, forms, dialogs, states
  hooks/                  useModules, useLocalStorage, useAuth, useTheme, useToday
  lib/                    validation, statistics, storage parsing, Supabase mapping, sample degree
supabase/schema.sql       tables, constraints and row-level security
supabase/functions/       studip-sync and send-reminders Edge Functions, and their shared code
public/sw.js              service worker: offline copy and push notifications
.github/workflows/        CI and GitHub Pages deploy
assets/                   screenshots
```

## License

[MIT](LICENSE) © 2026 Chiraz Mejhed
