---
description: "Task list for the Data Room MVP"
---

# Tasks: Data Room MVP

**Input**: Design documents from `specs/dataroom-mvp/` (spec.md, plan.md)

**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Tests**: Automated tests are NOT required by this task and are OUT of MVP
scope. Validation is manual end-to-end against the acceptance scenarios +
`npm run lint` + `npm run build` at each checkpoint.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies)
- **[Story]**: US1–US4, or SETUP/FOUND/POLISH
- Paths are relative to the repository root

## Conventions

- Only hooks (`src/hooks/*`) may call `useDataStore()`. Components receive data
  and callbacks via props (Constitution III/IV).
- Views render off an explicit `status` union (`idle|loading|ready|error`), never
  `isLoading && !data`.
- Keep components single-responsibility; extract duplicated markup.
- After every phase: `npm run lint` and `npm run build` must be clean.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: primitives and pure helpers with no behavior yet.

- [ ] T001 [P] [SETUP] Add missing shadcn/ui primitives via the shadcn CLI:
  `dropdown-menu` (row actions), a toast (`sonner` or shadcn `toast`), and
  `skeleton`. Land under `src/components/ui/`. Do not hand-roll.
- [ ] T002 [P] [SETUP] Create `src/lib/file.ts` with pure helpers: `isPdf(file)`
  (extension + `application/pdf` MIME, E4), `formatSize(bytes)` (human sizes,
  US1/US3 cards), `resolveUniqueName(desired, siblingNames)` → `name (n)` dedupe
  for uploads (E2).
- [ ] T003 [P] [SETUP] Create `src/lib/tree.ts` with pure helpers:
  `buildBreadcrumb(nodesById, folderId)` and `nearestExistingAncestor(...)` for
  the delete-current-folder case (E7). Keep storage-free (operate on given data).
- [ ] T004 [SETUP] Mount the toast provider (`<Toaster />`) once near the app
  root and export a `useToast`/`toast` helper for success + error feedback
  (E2/E4/E15).

**Checkpoint**: primitives + helpers exist; app still runs the old harness.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the chassis every user story mounts into — layout shell + the
folder-contents data hook + the view state machine.

**⚠️ CRITICAL**: no user story work begins until this phase is complete.

- [ ] T005 [FOUND] Create `src/hooks/use-folder-contents.ts`:
  `useFolderContents(parentId)` → `{ nodes, status, error, refresh }`, calling
  `store.listChildren(parentId)` with the `idle|loading|ready|error` machine
  (US1 AS5/AS6, E15).
- [ ] T006 [FOUND] Replace the `src/App.tsx` harness: own
  `currentFolderId: string | null` (null = root) and `searchQuery` state; compose
  `DataRoomLayout`. Delete the temporary plumbing UI.
- [ ] T007 [P] [FOUND] Create `src/components/layout/data-room-layout.tsx` (header
  + main content region shell) and `src/components/layout/app-header.tsx`
  (Brand + slot for search).
- [ ] T008 [P] [FOUND] Create shared view-state components:
  `src/components/content/loading-state.tsx` (skeleton grid),
  `src/components/content/error-state.tsx` (message + Retry callback),
  `src/components/content/empty-state.tsx` (configurable copy + action slots).
- [ ] T009 [FOUND] Create `src/components/content/content-region.tsx` that
  switches on mode (browse vs search) and `status`, wiring loading/empty/error/
  populated branches (US1 AS1/AS5/AS6). Search branch is a stub until US4.

**Checkpoint**: app boots to a real (empty) Data Room shell with correct
loading/empty/error states; build + lint clean.

---

## Phase 3: User Story 1 — Browse folders & files (P1) 🎯 MVP

**Goal**: navigate the tree — see contents, click into folders, breadcrumb back.

**Independent Test**: with seeded nodes, load app → see root contents → open a
nested folder → see its children → click a breadcrumb → return to root.

- [ ] T010 [P] [US1] `src/components/content/node-card.tsx`: folder vs file
  variant — icon, truncated name with `title` (E9), file size via `formatSize`;
  folder click navigates in, file click opens viewer (callback prop). No store
  access.
- [ ] T011 [P] [US1] `src/components/content/node-grid.tsx`: render an array of
  nodes as a responsive grid of `NodeCard`s (folders already sorted first by the
  store).
- [ ] T012 [US1] `src/components/content/folder-view.tsx`: consume
  `useFolderContents(currentFolderId)`, render via `ContentRegion`
  (loading/empty/error/grid). Root vs folder empty-state copy (E5/E6).
- [ ] T013 [P] [US1] `src/hooks/use-breadcrumbs.ts`: `useBreadcrumbs(folderId)` →
  ordered ancestor `Node[]` (root → current) by walking `parentId` via
  `getNode` + `tree.ts`.
- [ ] T014 [US1] `src/components/navigation/breadcrumbs.tsx`: render the path,
  each crumb navigates (`onNavigate(folderId|null)`); collapse middle crumbs with
  a leading "Data Room" root and always-visible tail (E8).
- [ ] T015 [US1] Wire navigation in `App`/`DataRoomLayout`: folder click and
  breadcrumb click update `currentFolderId`; folder-view + breadcrumbs re-render.

**Checkpoint**: full browse + breadcrumb navigation works end to end.

---

## Phase 4: User Story 2 — Create & organize folders (P1)

**Goal**: create (incl. nested), rename, and recursively delete folders.

**Independent Test**: create a subfolder → rename it → nest a folder inside →
delete the parent → parent and child disappear from view and store.

- [ ] T016 [P] [US2] `src/components/dialogs/create-folder-dialog.tsx`: name
  input; disable confirm on empty/whitespace (E3) and on case-insensitive sibling
  duplicate with inline message (E1); disable while in flight (E12). Takes sibling
  names + `onCreate(name)` via props.
- [ ] T017 [P] [US2] `src/components/dialogs/rename-dialog.tsx`: shared for
  folder/file; same empty + sibling-duplicate validation (E1/E3); pre-fills
  current name; for files, preserve/reapply `.pdf` extension per Assumptions.
- [ ] T018 [P] [US2] `src/components/dialogs/delete-confirm-dialog.tsx`: names the
  target; for a non-empty folder, warn it also deletes N nested items (E13);
  disable confirm while deleting (E12).
- [ ] T019 [P] [US2] `src/components/content/node-actions-menu.tsx`: per-node
  `dropdown-menu` with Rename + Delete, opening the respective dialogs
  (callbacks up to the view). Mount it in `NodeCard`.
- [ ] T020 [US2] `src/components/layout/toolbar.tsx`: host `Breadcrumbs` +
  `NewFolderButton` (opens CreateFolderDialog for `currentFolderId`). Wire
  `store.createFolder` → `refresh()` on success + success toast.
- [ ] T021 [US2] Wire rename: `store.rename(id, name)` from RenameDialog →
  `refresh()`; if a folder in the breadcrumb path was renamed, re-resolve
  breadcrumbs.
- [ ] T022 [US2] Wire delete: `store.remove(id)` (recursive) from
  DeleteConfirmDialog → `refresh()`; then apply delete-current-folder safety —
  if `currentFolderId` no longer resolves, navigate to nearest surviving ancestor
  (E7/FR-017). Pass nested-count to the dialog for its warning.

**Checkpoint**: folder create/nest/rename/delete-recursive all work with
validation and confirmation.

---

## Phase 5: User Story 3 — Upload, view & manage PDFs (P1)

**Goal**: upload PDFs (button + drag&drop, PDF-only), view them, rename/delete.

**Independent Test**: upload a PDF → see it with size → open + read it → rename →
delete → gone.

- [ ] T023 [US3] `src/hooks/use-upload.ts`: `useUpload(parentId, onDone)` —
  validate each file with `isPdf` (reject non-PDF with toast, keep valid ones,
  E4); dedupe display name via `resolveUniqueName` against current siblings (E2);
  call `store.uploadFile`; expose pending state (E10/E12); success/error toasts.
- [ ] T024 [P] [US3] `src/components/files/upload-button.tsx`: hidden
  `<input type="file" accept="application/pdf" multiple>` + button; hand files to
  `useUpload`. Mount in `Toolbar`.
- [ ] T025 [US3] `src/components/files/upload-dropzone.tsx`: app-window drag
  overlay; on drop, filter to PDFs and upload into `currentFolderId` via
  `useUpload` (E4/E10). Show the overlay only while dragging files.
- [ ] T026 [US3] `src/components/files/pdf-viewer-dialog.tsx`: large shadcn
  Dialog; on open resolve `store.getFileBlob(blobKey)`, create an object URL,
  render in `<iframe>`; loading state while resolving; missing/corrupt blob →
  error state, not a blank frame (E11); revoke the object URL on close (E16).
- [ ] T027 [US3] Wire file interactions: file `NodeCard` click opens
  `PdfViewerDialog`; reuse `NodeActionsMenu` Rename/Delete for files (rename via
  RenameDialog, delete via DeleteConfirmDialog → `store.remove` removes node +
  blob). Refresh on success.

**Checkpoint**: full PDF lifecycle — upload (both paths, PDF-only) → view →
rename → delete — works end to end.

---

## Phase 6: User Story 4 — Search by name (P2, extra credit)

**Goal**: search folders/files by name across the whole Data Room; navigable
results.

**Independent Test**: scatter items across nested folders → type a query → see
matches → click a folder result (navigates in) / file result (opens viewer) →
clear query → back to browsing.

- [ ] T028 [US4] `src/hooks/use-search.ts`: `useSearch(query)` — debounced
  `store.searchByName(trimmed)`; empty/whitespace query resolves to no-search
  (E14); `{ results, status }`.
- [ ] T029 [P] [US4] `src/components/navigation/search-bar.tsx`: controlled input
  in `AppHeader` bound to `searchQuery`; clear (×) button.
- [ ] T030 [US4] `src/components/content/search-results.tsx`: list matches
  (reusing `NodeCard`/a list variant) with a location/breadcrumb subtitle;
  "No results for 'X'" empty state (US4 AS2). Folder result → navigate; file
  result → open viewer (US4 AS4).
- [ ] T031 [US4] In `ContentRegion`, switch to search mode when `searchQuery` is
  non-empty (trimmed); clearing returns to the current folder view without an
  empty-state flash (US4 AS3, E14).

**Checkpoint**: search works across nesting and results are navigable.

---

## Phase 7: Polish, Edge-Case Sweep & Deploy

**Purpose**: harden UX, verify every edge case, ship.

- [ ] T032 [POLISH] Edge-case verification pass: walk E1–E16 against the running
  app; fix any gaps. Confirm each has a visible, non-crashing resolution (SC-003).
- [ ] T033 [P] [POLISH] Empty/error/loading copy + iconography polish; confirm no
  control exists for an unimplemented capability (SC-004, Constitution II).
- [ ] T034 [P] [POLISH] Responsive + keyboard/focus pass on dialogs, menus, grid;
  long-name truncation + tooltips (E9); focus returns correctly on dialog close.
- [ ] T035 [P] [POLISH] Seed/demo helper (optional dev-only) so reviewers see a
  populated Data Room quickly; must not appear as production UI.
- [ ] T036 [POLISH] Write `README.md`: what it is, design decisions (IndexedDB +
  DataStore boundary, no-auth rationale, duplicate-name policy E1/E2, native PDF
  viewer, state-based nav, known scaling limits), and exact setup/run/build/deploy
  steps.
- [ ] T037 [POLISH] Deploy the static build to Vercel; verify the public URL
  reproduces local behavior (SC-005); add the URL to the README.
- [ ] T038 [POLISH] Final gate: `npm run lint` + `npm run build` clean; manual
  run-through of SC-001…SC-006.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (P1)**: no dependencies — start immediately.
- **Foundational (P2)**: depends on Setup — **blocks all user stories**.
- **US1 (P3)**: depends on Foundational. The MVP walking skeleton.
- **US2 (P4)**: depends on Foundational; builds on US1's view (adds dialogs +
  mutations). Reuses `NodeActionsMenu` shared with US3.
- **US3 (P5)**: depends on Foundational; reuses US2's Rename/Delete dialogs +
  actions menu; adds upload + viewer.
- **US4 (P6)**: depends on Foundational; reuses `NodeCard` + viewer navigation.
- **Polish/Deploy (P7)**: depends on all in-scope stories.

### Within each story

- Pure components + hooks (marked [P]) first, then the wiring task that composes
  them and connects the store.
- Mutations always route through the store, then `refresh()`.

### Parallel opportunities

- T001–T003 (Setup) in parallel.
- T007, T008 (layout + state components) in parallel within Foundational.
- T010, T011, T013 in parallel within US1; T016–T019 (dialogs + menu) in parallel
  within US2.
- Across stories, US2/US3/US4 can be split among developers after Foundational,
  coordinating on the shared dialogs/menu (US2 lands them first).

## Implementation Strategy

### MVP first

Setup → Foundational → **US1** (browse) → **US2** (folder CRUD) → **US3** (files +
viewer). At that point the full stated MVP works end to end — stop and validate
against SC-001/SC-002.

### Incremental delivery

Each story leaves the app building, lint-clean, and demoable. Add US4 (search)
and Phase 7 (polish + Vercel) on top without regressing prior stories.

## Notes

- [P] = different files, no dependencies.
- Storage stays untouched (`storage.ts`, `indexeddb-store.ts`, `store.ts`,
  `types/index.ts`); this feature is UI + hooks + pure helpers only.
- Commit after each task or logical group; keep the build green at every
  checkpoint.
- Do not add `react-pdf`, a router, or virtualization unless a concrete need
  appears (see plan Complexity Tracking); if added, note why in the README.
