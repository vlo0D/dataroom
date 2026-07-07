# Data Room Constitution

## Core Principles

### I. UX & Correctness First (NON-NEGOTIABLE)
Every feature is judged first by the quality of its flows and how gracefully it
handles the unhappy path. A feature is not "done" until its loading, empty,
error, and edge-case states are designed and implemented — not just the success
path. When forced to trade off, correctness and clarity of the user experience
win over feature count. No dead ends: every screen tells the user what happened
and what they can do next.

### II. Show Only What Works
The UI must never surface controls for capabilities that are not implemented.
No disabled-forever buttons, no "coming soon", no placeholder menu items. If it
is visible, it works end to end. Scope is trimmed by hiding, never by shipping
broken affordances.

### III. Storage Behind a Contract
The UI depends only on the `DataStore` interface (`src/lib/storage.ts`), never
on a concrete engine. IndexedDB is the current implementation; swapping it for a
remote API or in-memory mock must require zero changes in components. All
persistence flows through the store — components never touch `idb` or
`IndexedDB` directly.

### IV. Granular, Composable Components
Components are small, single-responsibility, and named for what they render.
Presentational components take data via props and are free of storage calls;
data access lives in hooks. Duplicated markup is extracted. A component that
needs a comment to explain what it does is probably two components.

### V. Clean Code, Minimal Comments
Code reads top-to-bottom like prose. Names carry the intent so comments are rare
and reserved for the non-obvious (a workaround, an invariant, a why). TypeScript
is strict — no `any`, no unchecked casts across the storage boundary. Lint stays
clean (`npm run lint`) and the production build stays green (`npm run build`)
at every checkpoint.

## Technology Constraints

- **Fixed stack**: Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui
  (radix-nova preset) + lucide icons. No CSS-in-JS, no additional UI kit.
- **Persistence**: IndexedDB via `idb`, behind `DataStore`. Blobs and metadata
  are stored locally in the browser. No backend service, no network calls for
  CRUD.
- **No authentication**: intentionally out of scope. The app is a
  single-tenant, single-user local experience.
- **Files**: PDF only. Non-PDF uploads are rejected before they reach the store.
- **Dependencies are earned**: a new library is added only when it clearly beats
  what the stack already provides (e.g. `react-pdf` only if the native
  `<iframe>` viewer proves insufficient).
- **Router exception (ratified v1.1.0)**: the MVP defaulted to state-based
  navigation with no router. For URL-addressable folders, browser Back/Forward,
  and deep-linking, `react-router-dom` is a justified addition — these
  requirements cannot be met without history integration. This override is
  deliberate and permanent for any feature that requires URL navigation.

## Development Workflow

- Work proceeds spec → plan → tasks → implement. Phase 1 (this repo's spec,
  plan, tasks) is authored before any UI code is written.
- Each user story is an independently shippable slice. After each story the app
  must build, lint clean, and be demoable.
- The MVP scope is the six functional requirements (folder + file CRUD) plus the
  two in-scope extras: name search and Vercel deploy. Anything else is out.
- The README documents design decisions and exact setup/run/deploy steps.

## Governance

This constitution governs the Data Room MVP. It supersedes ad-hoc preferences
during implementation. Any deviation (a new dependency, a shown-but-unfinished
control, a component reaching into storage directly) must be called out
explicitly and justified in review before merge. Simplicity and the graded
priorities — UX, then polish, then code quality — are the tie-breakers.

**Version**: 1.1.0 | **Ratified**: 2026-07-06 | **Last Amended**: 2026-07-07
