# Implementation Plan: Data Room — Drive-like UX

**Branch**: `001-dataroom-drive-ux` | **Date**: 2026-07-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-dataroom-drive-ux/spec.md`

## Summary

Three frontend-only improvements on the shipped MVP: (US1) restyle and group
nodes so folders and files are visually distinct — solid folder icon vs. a
document card with a type badge, grouped under "Folders"/"Files" headings;
(US2) remove the create-folder validation flash at its root by gating error
rendering behind an interaction/submit state and resetting the dialog on close;
(US3) move folder navigation onto `react-router` so the URL reflects the open
folder, Back/Forward work, and folders are deep-linkable. The `DataStore`
contract, `Node` model, IndexedDB engine, upload, PDF viewer, search, rename,
and delete logic are unchanged. PDF-preview work is out of scope.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: existing (Vite 8, Tailwind v4, radix-ui, lucide-react,
`idb`, sonner) **plus one new**: `react-router` (react-router-dom, current
major) for US3 — see Complexity Tracking / Constitution Check.

**Storage**: unchanged — IndexedDB via `idb` behind `DataStore`.

**Testing**: manual end-to-end against acceptance scenarios; `npm run lint`
(oxlint) and `npm run build` (tsc + vite) green at every checkpoint.

**Target Platform**: modern evergreen browsers; deployed on Vercel (SPA rewrite
added for deep links).

**Project Type**: single-page web app (frontend only).

**Constraints**: no auth; PDF-only; show-only-what-works; components never touch
IndexedDB directly; strict TS; minimal comments.

## Constitution Check

*GATE.*

| Principle | Compliance |
|-----------|-----------|
| I. UX & correctness first | US1 improves recognizability; US2 removes a flash on the happy path; US3 handles the deep-link "not found" and delete-current cases explicitly. |
| II. Show only what works | No new controls for unbuilt capabilities; type badge shows only real, derived types. |
| III. Storage behind a contract | Router derives the current folder id from the URL and still reads via `useDataStore()`/hooks; no direct IndexedDB access added. |
| IV. Granular components | Grouping extracted into a `NodeSection`/grouped-grid unit; card variants stay single-responsibility. |
| V. Clean code | Lint + build gate each checkpoint; reuse `nearestExistingAncestor` from `lib/tree.ts` rather than reimplementing. |
| **Deviation** | **`react-router` is a new runtime dependency**, overriding the MVP "no router" decision. Justified by the explicit URL-navigation requirement; flagged in spec §Constitution Deviations. US3 is independently descopable if the dependency is rejected. |

## Approach by story

### US1 — Visual distinction & grouping
- Split rendering into two labeled sections. Partition `nodes` by `type`
  (data already arrives folders-first). Add a grouped container (e.g.
  `NodeSection` with a heading + `NodeGrid`); hide a section when empty
  (FR-102). Reuse in both `FolderView` and `SearchResults`.
- Restyle `NodeCard` into two visual forms keyed off `node.type`: folder =
  solid filled colored folder icon; file = document card with a corner type
  badge derived from the name/MIME (helper in `lib/file.ts`, e.g.
  `fileTypeLabel(node)` → `PDF` / fallback `FILE`). Keep hover + `⋮` menu
  identical (FR-105). Preserve `title`/truncation (FR-107).

### US2 — Create-folder flash fix
- Add a `touched` (interaction) flag; render the empty/duplicate errors only
  when `touched` (or a submit was attempted), never on the pristine state
  (FR-108).
- Suppress error rendering while `busy` and during close; reset `name` +
  `touched` on close, not just on open (FR-110/111). This closes the confirmed
  race where a post-`refresh()` sibling list re-includes the just-created name
  while the dialog is still mounted.
- Keep real E1/E3 validation intact (FR-112). Apply the same pattern to
  `rename-dialog.tsx` if the defect is present (FR-113).

### US3 — URL navigation
- Wrap the app in `BrowserRouter` (`src/main.tsx`). Routes: `/` → root,
  `/folders/:folderId` → folder, catch-all → redirect to `/` (N8).
- Derive `currentFolderId` from `useParams()` instead of `useState`; navigation
  actions (`handleNavigate`, breadcrumb clicks, search folder clicks) call
  `useNavigate()` (FR-114/115/118).
- Deep-link resolution: on a `:folderId` that fails to resolve to an existing
  **folder**, redirect to `nearestExistingAncestor` (or root) with a toast, only
  after the store read resolves (FR-116/117, N4/N5). Show existing loading state
  meanwhile.
- Delete-current-folder redirect uses `navigate(..., { replace: true })` (FR-119,
  N6).
- Add a Vercel SPA rewrite (`vercel.json`) so deep links don't 404 (FR-120, N…).

## Complexity Tracking

| Item | Why it's justified |
|------|--------------------|
| Add `react-router` dependency | Only way to meet URL-addressable folders + Back/Forward + deep-linking (US3). Minimal footprint (`BrowserRouter`, `useParams`, `useNavigate`). Descopable without affecting US1/US2. |

## Checkpoints

After each story: `npm run lint` and `npm run build` clean, app demoable. US1
and US2 are independent and can land in either order; US3 lands last (largest,
adds the dependency).
