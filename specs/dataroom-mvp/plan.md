# Implementation Plan: Data Room MVP

**Branch**: `dataroom-mvp` | **Date**: 2026-07-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/dataroom-mvp/spec.md`

## Summary

Build the Data Room UI on top of the verified scaffold. The storage layer
(`DataStore` + `IndexedDbStore` + `Node` model) is done and stays untouched. This
plan delivers a state-driven SPA: a folder-browsing shell (breadcrumbs + toolbar
+ content grid), create/rename/delete dialogs, PDF upload (button + drag & drop,
PDF-only) with an in-app PDF viewer, and name search — with first-class loading,
empty, error, and edge-case states. Data access is isolated in hooks; everything
below the hooks is presentational and prop-driven, per the constitution.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Vite 8, Tailwind v4 (`@tailwindcss/vite`), shadcn/ui
(radix-nova preset, `radix-ui`), lucide-react, `idb`. No new runtime deps planned
(see Complexity Tracking for the `react-pdf` contingency).

**Storage**: IndexedDB via `idb`, behind `DataStore` (`src/lib/storage.ts`).
Blobs + metadata local to the browser. No server, no network CRUD.

**Testing**: Manual end-to-end validation against acceptance scenarios +
`quickstart.md`; `npm run lint` (oxlint) and `npm run build` (tsc + vite) green
at every checkpoint. Automated tests are not required by the task and are out of
MVP scope (noted as a follow-up).

**Target Platform**: Modern evergreen browsers (Chromium/Firefox/Safari) with
IndexedDB and native PDF rendering.

**Project Type**: Single-page web app (frontend only).

**Performance Goals**: Instant navigation between folders (reads are local);
initial interaction < 2 min to first uploaded-and-viewed PDF (SC-001); UI stays
responsive during uploads.

**Constraints**: No auth; PDF-only files; show-only-what-works; components never
touch IndexedDB directly; minimal comments; strict TS (no `any` across the store
boundary).

**Scale/Scope**: One Data Room, modest folder sizes (no virtualization),
unbounded nesting depth. ~15–20 granular components + ~4 hooks.

## Constitution Check

*GATE: must pass before and after design.*

| Principle | Compliance in this plan |
|-----------|--------------------------|
| I. UX & correctness first | Loading/empty/error states are explicit tasks per view; every edge case E1–E16 maps to a task. |
| II. Show only what works | Each story ships complete; no disabled-forever controls. Search UI lands only when `searchByName` is wired. |
| III. Storage behind a contract | Only hooks call `useDataStore()`; components receive data via props. No component imports `idb`/`indexeddb-store`. |
| IV. Granular components | Component tree below is decomposed to single-responsibility units; cards/dialogs/states are separate files. |
| V. Clean code, minimal comments | Naming-driven; lint + build gate every checkpoint; shadcn primitives reused, not reinvented. |

**Result**: PASS. No violations to justify (see Complexity Tracking for the one
conditional dependency).

## Architecture & Design

### Navigation & state model

- **State-based navigation** (no router): `App` owns `currentFolderId: string | null`
  (`null` = root) and `searchQuery: string`. Clicking a folder sets
  `currentFolderId`; breadcrumbs set it to an ancestor. A non-empty trimmed
  `searchQuery` switches the main region into search-results mode.
- **Data hooks** own all store access and the async state machine
  (`idle | loading | ready | error`):
  - `useFolderContents(parentId)` → `{ nodes, status, error, refresh }` via
    `listChildren`.
  - `useBreadcrumbs(folderId)` → ordered ancestor `Node[]` (root → current) by
    walking `parentId` with `getNode`.
  - `useSearch(query)` → debounced `searchByName`, `{ results, status }`.
  - `useUpload(parentId, onDone)` → PDF validation, dedupe naming (E2),
    sequential/parallel `uploadFile`, pending state, per-file error toasts.
- **Mutations** (create/rename/delete/upload) call the store, then trigger
  `refresh()` (and re-resolve breadcrumbs if the current folder was affected,
  E7). Optimistic UI is optional; correctness first.

### Component tree (granular, presentational)

```
App                            # owns currentFolderId + searchQuery; composes shell
└─ DataRoomLayout              # header + main region
   ├─ AppHeader
   │  ├─ Brand ("Data Room")
   │  └─ SearchBar             # controlled input, debounced -> searchQuery
   ├─ Toolbar
   │  ├─ Breadcrumbs           # collapsing path (E8), each crumb navigates
   │  ├─ NewFolderButton       # opens CreateFolderDialog
   │  └─ UploadButton          # hidden <input type=file accept=.pdf multiple>
   └─ ContentRegion           # switches on mode + status
      ├─ (search mode) SearchResults
      │  └─ NodeList / NodeCard (with location subtitle)
      ├─ (browse mode) FolderView
      │  ├─ LoadingState       # skeleton grid
      │  ├─ ErrorState         # message + Retry
      │  ├─ EmptyState         # root vs folder copy (E5/E6) + actions
      │  └─ NodeGrid
      │     └─ NodeCard        # FolderCard | FileCard variant
      │        ├─ icon + truncated name (E9) + size (files)
      │        └─ NodeActionsMenu  # Rename / Delete
      └─ UploadDropzone        # full-window drag overlay (E4/E10)

Dialogs (portal, rendered near root):
├─ CreateFolderDialog          # name input, sibling-dup + empty validation (E1/E3)
├─ RenameDialog                # shared for folder/file; same validation; ext (files)
├─ DeleteConfirmDialog         # names target, warns recursive count (E13)
└─ PdfViewerDialog             # iframe + object URL; loading + missing-blob (E11/E16)

Cross-cutting:
└─ Toaster / useToast          # success + error feedback (E2/E4/E15)
```

### Key design decisions

1. **Duplicate names split by intent** (E1 vs E2): a small pure helper
   `resolveUniqueName(desired, siblingNames)` produces `name (n)` for uploads;
   folder create/rename validates synchronously against sibling names and blocks.
2. **PDF viewing**: native `<iframe src={objectURL}>` inside a large shadcn
   `Dialog`. Object URL created on open, revoked on close (E16). `react-pdf` is
   deferred unless the native viewer is inadequate.
3. **Drag & drop is app-wide**: a single overlay listens on the window; drops
   route PDFs into `currentFolderId`. Non-PDFs filtered with feedback (E4).
4. **Delete-current-folder safety** (E7/E17): after any delete, re-resolve
   breadcrumbs; if `currentFolderId` no longer resolves via `getNode`, walk to
   the nearest existing ancestor (root fallback).
5. **State machine over booleans**: views render off an explicit
   `status` union, never on `isLoading && !data` guesswork — prevents empty-state
   flashes (E5/E6 vs loading).
6. **Reuse shadcn primitives**: `dialog`, `button`, `input` exist; add only the
   small primitives actually needed (e.g. `dropdown-menu` for row actions,
   `sonner`/toast, `skeleton`) via the shadcn CLI — no bespoke UI kit.

## Project Structure

### Documentation (this feature)

```text
specs/dataroom-mvp/
├── spec.md              # feature specification (done)
├── plan.md              # this file
└── tasks.md             # task breakdown (/speckit-tasks output)
```

### Source Code (repository root)

```text
src/
├── App.tsx                          # REPLACE harness: owns nav + search state
├── main.tsx                         # unchanged
├── index.css                        # Tailwind entry (add tokens if needed)
├── types/
│   └── index.ts                     # Node model (unchanged)
├── lib/
│   ├── storage.ts                   # DataStore interface (unchanged)
│   ├── indexeddb-store.ts           # IndexedDbStore (unchanged)
│   ├── store.ts                     # singleton (unchanged)
│   ├── utils.ts                     # cn() etc (unchanged)
│   ├── file.ts                      # NEW: isPdf(), formatSize(), resolveUniqueName()
│   └── tree.ts                      # NEW: breadcrumb/ancestor helpers (pure)
├── hooks/
│   ├── use-data-store.ts            # unchanged
│   ├── use-folder-contents.ts       # NEW
│   ├── use-breadcrumbs.ts           # NEW
│   ├── use-search.ts                # NEW (debounced)
│   └── use-upload.ts                # NEW
└── components/
    ├── ui/                          # shadcn primitives (+ dropdown-menu, toast, skeleton)
    ├── layout/
    │   ├── data-room-layout.tsx
    │   ├── app-header.tsx
    │   └── toolbar.tsx
    ├── navigation/
    │   ├── breadcrumbs.tsx
    │   └── search-bar.tsx
    ├── content/
    │   ├── content-region.tsx
    │   ├── folder-view.tsx
    │   ├── node-grid.tsx
    │   ├── node-card.tsx
    │   ├── node-actions-menu.tsx
    │   ├── loading-state.tsx
    │   ├── empty-state.tsx
    │   ├── error-state.tsx
    │   └── search-results.tsx
    ├── dialogs/
    │   ├── create-folder-dialog.tsx
    │   ├── rename-dialog.tsx
    │   └── delete-confirm-dialog.tsx
    ├── files/
    │   ├── upload-button.tsx
    │   ├── upload-dropzone.tsx
    │   └── pdf-viewer-dialog.tsx
    └── ...
```

**Structure Decision**: Single frontend project (existing scaffold). New code is
grouped by concern under `src/components/{layout,navigation,content,dialogs,files}`,
pure helpers under `src/lib`, and all store access under `src/hooks`. This keeps
components presentational and the storage boundary clean (Constitution III/IV).

## Delivery Phases (map to tasks.md)

- **Phase 1 — Setup**: add missing shadcn primitives, pure helpers (`file.ts`,
  `tree.ts`), toast provider. No behavior yet.
- **Phase 2 — Foundational**: replace the `App` harness with the layout shell +
  the data-hook + view state machine (loading/empty/error/populated) — the
  chassis every story mounts into. **Blocks all stories.**
- **Phase 3 — US1 (P1)**: browse + breadcrumbs + node grid/cards. MVP walking
  skeleton.
- **Phase 4 — US2 (P1)**: create / rename / delete-recursive folders + dialogs +
  dup/empty validation + delete-current-folder safety.
- **Phase 5 — US3 (P1)**: upload (button + drag&drop, PDF-only, dedupe), file
  rename/delete, PDF viewer.
- **Phase 6 — US4 (P2)**: name search + results.
- **Phase 7 — Polish & Deploy**: edge-case sweep, empty/error copy, responsive
  pass, README (design decisions + setup/deploy), Vercel deploy.

## Complexity Tracking

| Item | Why it might be needed | Simpler alternative & why it's preferred first |
|------|------------------------|-----------------------------------------------|
| `react-pdf` dependency | Richer PDF UX / content search | Native `<iframe>` + object URL renders PDFs with zero deps; adopt `react-pdf` only if the native viewer is inadequate. Content search is out of scope, so not needed for MVP. |
| Client router (react-router) | Deep-linking to folders/files | State-based nav is simpler and meets all MVP scenarios; deep-linking is explicitly out of scope. |
| List virtualization | Very large folders | Take-home data volumes are modest; documented scaling limit instead of added complexity. |

No constitution violations require justification; the above are deferred
options, not adopted complexity.
