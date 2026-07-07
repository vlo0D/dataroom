---
description: "Task list for Data Room — Drive-like UX (visual, create-folder fix, URL navigation)"
---

# Tasks: Data Room — Drive-like UX

**Input**: `specs/001-dataroom-drive-ux/` (spec.md, plan.md)

**Prerequisites**: plan.md, spec.md

**Tests**: Automated tests are NOT required (consistent with the MVP). Validation
is manual end-to-end against the acceptance scenarios + `npm run lint` +
`npm run build` at each checkpoint.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: parallelizable (different files, no dependency)
- **[Story]**: US1 / US2 / US3 / POLISH
- Paths are relative to repo root.

## Conventions
- Only hooks call `useDataStore()`; components stay prop-driven (Constitution III/IV).
- Reuse existing helpers (`lib/tree.ts nearestExistingAncestor`, `lib/file.ts`).
- After every phase: `npm run lint` and `npm run build` must be clean.

---

## Phase A — US1: Visual distinction & grouping (P1)

- [ ] T101 [P] [US1] Add `fileTypeLabel(node)` to `src/lib/file.ts`: derive a
  short badge (`PDF`, else `FILE`) from name extension / MIME. Pure function.
- [ ] T102 [US1] Restyle `src/components/content/node-card.tsx` into two visual
  forms keyed off `node.type`: folder = solid filled colored folder icon; file =
  document card with a corner type badge (`fileTypeLabel`). Keep identical
  hover/focus + `⋮` menu; preserve `title` + truncation (FR-103/104/105/107).
- [ ] T103 [US1] Add a grouped section unit (e.g.
  `src/components/content/node-section.tsx`): heading + `NodeGrid`, rendered only
  when it has items (FR-102).
- [ ] T104 [US1] Update `src/components/content/folder-view.tsx` to partition
  `nodes` into folders/files and render "Folders" then "Files" sections
  (FR-101). Empty-state behavior unchanged when both are empty (N1).
- [ ] T105 [US1] Update `src/components/content/search-results.tsx` to use the
  same card treatment (and optionally grouping) so result types are
  distinguishable (FR-106).
- [ ] T106 [US1] Checkpoint: lint + build clean; manual pass of US1 acceptance
  scenarios 1–7.

## Phase B — US2: Create-folder flash fix (P1)

- [ ] T107 [US2] In `src/components/dialogs/create-folder-dialog.tsx`: add a
  `touched` flag; render empty/duplicate errors only when `touched` and not
  `busy` (FR-108/110). Set `touched` on first change / submit attempt.
- [ ] T108 [US2] Reset `name` **and** `touched` on close as well as open so a
  reopened dialog is pristine and no stale name is re-validated against a
  post-`refresh()` sibling list (FR-109/111).
- [ ] T109 [US2] Verify E1 duplicate + E3 empty validation still block confirm
  after interaction (FR-112).
- [ ] T110 [P] [US2] Audit `src/components/dialogs/rename-dialog.tsx` for the
  same post-submit flash; apply the same pattern if present (FR-113).
- [ ] T111 [US2] Checkpoint: lint + build clean; confirm zero red text on the
  happy path (click + Enter), duplicate/empty still validated (SC-102).

## Phase C — US3: URL navigation (P2)

- [X] T112 [US3] Add `react-router` (react-router-dom) to `package.json`; wrap
  the app in `BrowserRouter` in `src/main.tsx`.
- [X] T113 [US3] Define routes: `/` (root), `/folders/:folderId` (folder),
  catch-all → redirect `/` (N7/N8). Derive `currentFolderId` in `src/App.tsx`
  from `useParams()` instead of `useState` (FR-114).
- [X] T114 [US3] Convert navigation actions to `useNavigate()`:
  `handleNavigate` (folder → push `/folders/:id`), breadcrumb clicks, and search
  folder-result clicks (FR-115/118). Update `toolbar.tsx` / `breadcrumbs.tsx`
  callbacks accordingly.
- [X] T115 [US3] Deep-link resolution: after the store read resolves, if
  `:folderId` is missing or is not a folder, redirect to
  `nearestExistingAncestor` (or root) with a toast; show existing loading state
  until resolved — no premature redirect on cold load (FR-116/117, N4/N5).
- [X] T116 [US3] Delete-current-folder redirect uses `navigate(target, { replace:
  true })` so Back skips the deleted folder (FR-119, N6). Preserve E7 behavior.
- [X] T117 [P] [US3] Add Vercel SPA rewrite (`vercel.json`) so deep folder URLs
  serve `index.html` and don't 404 on refresh (FR-120).
- [X] T118 [US3] Checkpoint: lint + build clean; manual pass of US3 acceptance
  scenarios 1–8, including deep-link refresh and Back/Forward.

## Phase D — Polish & regression

- [X] T119 [POLISH] Full regression pass: existing MVP flows (CRUD, upload,
  viewer, search, E1–E16) unaffected (SC-106).
- [X] T120 [POLISH] Verify deployed Vercel URL reproduces US1–US3 including
  deep-link refresh (SC-105). Update README (nav is now URL-based; remove the
  "no deep-linking" known-limitation entry).

## Dependencies
- Phase A and Phase B are independent (can run in parallel / either order).
- Phase C depends on nothing in A/B functionally but should land last (largest,
  adds dependency). Phase D is final.
