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
- [x] 69 tests: unit tests for the rules, hook tests, component tests and automated axe accessibility checks
- [x] CI on every push and pull request, and automatic deploys to GitHub Pages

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

## Project structure

```
src/
  App.tsx                 page layout and dialogs
  types.ts                the Module data model
  components/             bricks, semester board, progress wall, exam tickets, forms, dialogs, states
  hooks/                  useModules, useLocalStorage, useAuth, useTheme, useToday
  lib/                    validation, statistics, storage parsing, Supabase mapping, sample degree
supabase/schema.sql       table, constraints and row-level security
.github/workflows/        CI and GitHub Pages deploy
assets/                   screenshots
```

## License

[MIT](LICENSE) © 2026 Chiraz Mejhed
