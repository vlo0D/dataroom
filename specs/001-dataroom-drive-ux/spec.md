# Feature Specification: Data Room — Drive-like UX (visual, create-folder fix, URL navigation)

**Feature Branch**: `001-dataroom-drive-ux`

**Created**: 2026-07-07

**Status**: Draft

**Input**: Operator request — three follow-up improvements on top of the shipped
Data Room MVP (`specs/dataroom-mvp/`): (1) Google-Drive-like visual distinction
between folders and files, (2) fix the red validation error that flashes for a
frame when creating a folder, (3) Google-Drive-like URL navigation for folders
(address bar reflects the open folder; browser Back returns to the previous
folder; deep-linking works). **PDF-preview work is explicitly OUT of scope for
this feature** — the existing viewer is untouched.

## Overview

The Data Room MVP works end to end but reads and behaves less like a real drive
than it should. Three targeted improvements close that gap:

- **Recognizability**: folders and files currently share a near-identical card
  and are interleaved in one grid. Users can't distinguish a container from a
  document at a glance. This story restyles nodes into clearly different visual
  forms and groups them (Folders section, then Files section), the way Drive /
  Dropbox / Box do.
- **Polish/correctness**: creating a folder briefly paints a red "already
  exists" validation error a frame before the folder appears — a jarring flash
  on the happy path. This story removes the flash at its root.
- **Navigability**: navigation is held in React state only, so the URL never
  changes, the browser Back button doesn't move between folders, and a folder
  can't be linked to or reopened after reload. This story moves folder
  navigation onto the router (browser history), enabling Back/Forward and
  deep-linking.

All three are frontend-only. The `DataStore` contract, the `Node` model, the
IndexedDB engine, upload, search, rename, delete, and the PDF viewer are
unchanged. This feature edits the presentation and navigation layers only.

## Clarifications

Decisions taken by default (call out to the operator only if any is wrong):

- **URL scheme**: root Data Room is `/`; an open folder is `/folders/:folderId`
  using the existing opaque node id. Chosen because ids are already stable and
  unique; a human-readable path would require slug uniqueness the model doesn't
  guarantee.
- **File-type badge**: derived from the file name extension / MIME. In the
  current PDF-only MVP every file badge reads `PDF`; the derivation is written so
  new types (`DOC`, `IMG`, …) would render correctly without a rewrite, but no
  non-PDF support is added here (Constitution: PDF-only still holds).
- **Search + URL**: search stays a transient in-page mode (state-based) in this
  feature; syncing the query into the URL (`?q=`) is listed as an optional,
  non-blocking extra, not a requirement.
- **Router library**: `react-router` (react-router-dom) is added. This is a new
  runtime dependency and a deliberate deviation from the MVP's "state-based
  navigation, no router" decision — justified by the explicit URL-navigation
  requirement and recorded under **Constitution Deviations**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Distinguish folders from files at a glance (Priority: P1)

As a user scanning a folder, I can instantly tell which items are folders and
which are files, and folders are grouped separately from files, so the view
reads like a real drive.

**Why this priority**: Directly serves Constitution I (UX first) and the graded
priority "design & polish". It is pure presentation, independently shippable,
and the most visible quality win.

**Independent Test**: Seed a folder containing both subfolders and PDF files;
open it and confirm folders render in a distinct solid-folder form, files render
as document cards with a type badge, the two are grouped under "Folders" and
"Files" headings, and hover + the `⋮` actions menu behave identically for both.

**Acceptance Scenarios**:

1. **Given** a folder containing both folders and files, **When** it renders,
   **Then** folders appear in a dedicated "Folders" section above a "Files"
   section; the two node types are never interleaved in one row-flow.
2. **Given** a section has zero items (e.g. only files, no subfolders), **When**
   the view renders, **Then** that section's heading is omitted (no empty
   "Folders" / "Files" heading is shown).
3. **Given** a folder node, **When** it renders, **Then** it shows a solid,
   filled, colored folder icon that is visually distinct from a file card — a
   folder does not look like a document.
4. **Given** a file node, **When** it renders, **Then** it renders as a document
   card carrying a type badge (e.g. `PDF`) in a corner; the badge text is derived
   from the file's extension/MIME.
5. **Given** either a folder or a file card, **When** the user hovers or focuses
   it, **Then** the same hover treatment appears and the `⋮` actions menu
   (Rename, Delete) is reachable and behaves identically for both types.
6. **Given** the search-results view (which mixes types), **When** it renders,
   **Then** each result uses the same new folder/file visual treatment so a
   folder result and a file result are distinguishable there too.
7. **Given** a very long name, **When** a card renders, **Then** the name
   truncates with ellipsis and the full name remains available via `title`
   (existing E9 behavior preserved).

---

### User Story 2 — No validation flash when creating a folder (Priority: P1)

As a user creating a folder with a valid, unique name, I never see a red error
appear — not even for a single frame — on the successful path.

**Why this priority**: Correctness/polish bug on a core P1 flow (Constitution I:
"no dead ends", graceful states). Small, isolated, high perceived-quality
impact.

**Root cause (confirmed)**: In `create-folder-dialog.tsx`, `isDuplicate` is
derived live from `siblingNames`. On a successful create, `App.handleCreateFolder`
calls `refresh()`, which reloads `nodes`; `currentSiblingNames` is recomputed to
include the folder just created and passed back into the still-mounted dialog
while `name` still holds the created value. For the render frame before the
dialog closes, `isDuplicate` flips true and the destructive message
("A folder named 'X' already exists here.") paints. `name` is reset only when
`open` becomes true (`useEffect([open])`), never on close, so the stale value
lingers through the closing frame.

**Independent Test**: Create a folder with a valid unique name and confirm (via
click and via Enter). Observe that at no point — before, during, or after the
folder appears — does any red validation text render in the dialog. Repeat with
a genuinely duplicate name and confirm the duplicate error still shows correctly
and still blocks confirm.

**Acceptance Scenarios**:

1. **Given** the create-folder dialog is open on its initial (pristine) empty
   state, **When** it first renders, **Then** no validation error is shown (empty
   and duplicate messages are both hidden until the user has interacted).
2. **Given** a valid, unique folder name entered, **When** the user confirms
   (button or Enter) and the create succeeds, **Then** no validation error is
   rendered at any frame during creation or dialog close, and a success toast
   appears.
3. **Given** a create is in flight (`busy`), **When** the sibling list or any
   derived state updates, **Then** no validation error is painted while the
   submit is pending or while the dialog is closing.
4. **Given** the dialog was used and closed, **When** it is reopened, **Then** it
   opens clean: empty input, no leftover name, no validation error.
5. **Given** a name that duplicates an existing sibling (case-insensitive),
   **When** the user has typed it, **Then** the duplicate error still shows and
   Confirm is still disabled (E1 behavior preserved — the fix must not suppress
   real validation).
6. **Given** whitespace-only or empty input after the user has interacted,
   **When** the field is evaluated, **Then** Confirm stays disabled (E3
   preserved), without the error flashing on the pristine state.
7. **Given** the same class of dialog for rename (`rename-dialog.tsx`), **When**
   audited, **Then** it exhibits no equivalent post-submit flash (apply the same
   fix pattern if the defect is present there too).

---

### User Story 3 — Drive-like URL navigation for folders (Priority: P2)

As a user, opening a folder changes the URL, the browser Back/Forward buttons
move between the folders I visited, and pasting or reloading a folder URL opens
that folder directly.

**Why this priority**: High-value navigability win, but the largest change (adds
a router dependency and re-plumbs navigation), so it is sequenced after the two
smaller P1 wins. Independently shippable once merged.

**Independent Test**: From root, click into nested folders and confirm the
address bar updates at each step; press browser Back and confirm the view
returns to the previous folder (and Forward re-advances); copy a nested folder
URL, open it in a fresh tab / reload, and confirm the app lands directly in that
folder with correct breadcrumbs.

**Acceptance Scenarios**:

1. **Given** the user is at root (`/`), **When** they open a folder, **Then** the
   URL becomes `/folders/:folderId` and the content shows that folder's children.
2. **Given** the user has navigated into one or more folders, **When** they press
   the browser Back button, **Then** the view returns to the previously viewed
   folder (or root) without a full page reload; **Forward** re-advances.
3. **Given** a valid folder URL (`/folders/:folderId`), **When** it is opened
   directly (paste / reload / new tab), **Then** the app resolves the folder from
   the store, renders its contents, and shows the correct breadcrumb path.
4. **Given** a folder URL whose id no longer exists (deleted, or bad link),
   **When** it is opened, **Then** the app does not crash or hang on a blank/
   perpetual-loading view — it shows a clear "folder not found" resolution and
   redirects to the nearest existing ancestor (root at worst) with a toast.
5. **Given** the user clicks a breadcrumb ancestor, **When** navigation occurs,
   **Then** it goes through the router (URL updates) and the Back button behaves
   consistently with that navigation.
6. **Given** the user deletes the folder they are currently viewing (E7), **When**
   the delete completes, **Then** the app navigates (replacing history, not
   pushing) to the nearest surviving ancestor so Back does not return to the
   dead folder.
7. **Given** a folder result is clicked in search, **When** navigation occurs,
   **Then** the URL updates to that folder (search results become router
   navigations, consistent with browsing).
8. **Given** the app is deployed (Vercel) and a deep folder URL is requested,
   **When** the server responds, **Then** a SPA rewrite serves `index.html` so
   the client router resolves the route (no 404 on refresh of a deep link).

---

### Edge Cases

| # | Situation | Intended UX resolution |
|---|-----------|------------------------|
| N1 | Folder section OR file section is empty | Omit the empty section's heading; never render a heading with no items. If both are empty, the existing empty-state (US1 MVP) shows — grouping headings do not appear. |
| N2 | File type badge for a non-`.pdf`-derivable name | Fall back to a generic badge (e.g. `FILE`) rather than an empty/blank badge. Current MVP is PDF-only so this is a safety net, not a feature. |
| N3 | Create-folder: rapid double Enter / double-click Create | Confirm remains disabled while `busy` (existing E12); no error flash regardless (US2). |
| N4 | Deep-link to `/folders/:id` that exists but is a **file** id, not a folder | Treat as not-a-folder: redirect to nearest existing ancestor (or root) with a toast; do not attempt to render a file as a folder. |
| N5 | Deep-link while store is still opening/loading | Show the existing loading state until resolution; only decide "not found" after the store read resolves (no premature redirect on a cold load). |
| N6 | Back button after a delete-current-folder redirect | The redirect uses history `replace`, so Back skips the deleted folder and lands on a valid view. |
| N7 | Root URL variants (`/`, `/folders` with no id) | `/` is root; an id-less `/folders` path (if reachable) resolves to root, not an error. |
| N8 | Unknown / unmatched route | A catch-all route redirects to root rather than showing a blank screen. |

## Requirements *(mandatory)*

### Functional Requirements

**Visual distinction & grouping (US1)**
- **FR-101**: The folder view MUST render folders and files in two separate,
  labeled groups — "Folders" then "Files" — never interleaved.
- **FR-102**: A group heading MUST be hidden when that group has no items.
- **FR-103**: Folders MUST render with a solid, filled, colored folder icon
  visually distinct from files.
- **FR-104**: Files MUST render as a document card bearing a type badge derived
  from the file extension/MIME (currently `PDF`), with a safe generic fallback.
- **FR-105**: Hover/focus treatment and the `⋮` actions menu (Rename, Delete)
  MUST be present and behave identically for both node types.
- **FR-106**: The search-results view MUST use the same folder/file visual
  treatment so result types are distinguishable.
- **FR-107**: Long names MUST continue to truncate with ellipsis and expose the
  full name via `title` (E9 preserved).

**Create-folder validation flash (US2)**
- **FR-108**: The create-folder dialog MUST NOT render any validation error on
  its pristine (untouched) initial state.
- **FR-109**: On a successful create, no validation error may be painted at any
  frame during creation or during dialog close.
- **FR-110**: Validation-error rendering MUST be suppressed while a submit is in
  flight and while the dialog is closing.
- **FR-111**: The dialog MUST reset its input and validation state on close (not
  only on open) so a reopened dialog is clean.
- **FR-112**: Genuine duplicate-name (E1) and empty/whitespace (E3) validation
  MUST still function and still block confirm after the user interacts.
- **FR-113**: The rename dialog MUST be audited for the same class of post-submit
  flash and fixed with the same pattern if present.

**URL navigation (US3)**
- **FR-114**: Folder navigation MUST be driven by the router/browser history —
  opening a folder updates the URL to `/folders/:folderId`; root is `/`.
- **FR-115**: Browser Back/Forward MUST move between visited folders without a
  full page reload.
- **FR-116**: A folder URL MUST be deep-linkable: opening it directly resolves
  and renders that folder with correct breadcrumbs.
- **FR-117**: A folder URL that does not resolve to an existing folder (missing
  id, or an id that is a file) MUST redirect to the nearest existing ancestor
  (root at worst) with a clear message — never a crash, blank screen, or
  perpetual loading.
- **FR-118**: Breadcrumb and search-result folder navigation MUST go through the
  router so history stays consistent.
- **FR-119**: Deleting the currently viewed folder MUST navigate via history
  `replace` to the nearest surviving ancestor (E7 preserved, Back-safe).
- **FR-120**: The deployment MUST serve `index.html` for unmatched deep routes
  (SPA rewrite) so refreshing a deep folder URL does not 404.
- **FR-121**: All navigation MUST continue to flow through the existing
  `DataStore` contract; no component may read IndexedDB directly (Constitution
  III).

### Key Entities

- **Node** *(existing, unchanged)* — see `specs/dataroom-mvp/spec.md`.
- **Route → folder mapping** *(new, conceptual)*: `/` ↔ root (`parentId === null`);
  `/folders/:folderId` ↔ the folder with that id. The current folder id is
  derived from the URL, not from standalone component state.
- **Node group** *(new, conceptual, presentation-only)*: the partition of a
  folder's children into `folders` and `files` for grouped rendering; derived
  from `node.type`, no storage change.

## Existing Foundation *(build on, do not redo)*

- Shipped Data Room MVP (`specs/dataroom-mvp/`): browse, folder/file CRUD, PDF
  upload (button + drag), in-app PDF viewer, name search, IndexedDB behind
  `DataStore`. `npm run build` and `npm run lint` are green; deployed to Vercel.
- Relevant files this feature touches:
  - `src/components/content/node-card.tsx` — the shared card (US1).
  - `src/components/content/node-grid.tsx`, `folder-view.tsx`,
    `search-results.tsx` — grouping/rendering (US1).
  - `src/components/dialogs/create-folder-dialog.tsx` (and `rename-dialog.tsx`)
    — the flash fix (US2).
  - `src/App.tsx`, `src/components/navigation/breadcrumbs.tsx`,
    `src/components/layout/toolbar.tsx`, `src/hooks/use-breadcrumbs.ts`,
    `src/hooks/use-folder-contents.ts`, `src/main.tsx` — router wiring (US3).
  - `src/lib/tree.ts` — `nearestExistingAncestor` already exists and should be
    reused for the deep-link "not found" redirect (US3, FR-117).
- Store sorts `listChildren`/`searchByName` folders-first then by name, so the
  data for grouping already arrives ordered.

## Success Criteria *(mandatory)*

- **SC-101**: In a folder holding both types, a first-time viewer can correctly
  identify every folder vs. file at a glance, and folders and files appear under
  separate headings.
- **SC-102**: Creating a folder with a valid unique name shows zero red
  validation text across the entire interaction (verified frame-by-frame or via
  slow-motion / repeated trials); duplicate and empty validation still work.
- **SC-103**: Opening nested folders updates the URL each step; browser Back
  returns to the prior folder; a copied deep folder URL opens that exact folder
  after reload in a fresh tab, with correct breadcrumbs.
- **SC-104**: Opening a deleted/invalid folder URL lands the user on a valid view
  (nearest ancestor or root) with a message, never a crash or blank/loading
  screen.
- **SC-105**: `npm run build` and `npm run lint` are clean; deployed Vercel URL
  reproduces all of the above, including deep-link refresh without 404.
- **SC-106**: No regression to existing MVP flows (CRUD, upload, viewer, search,
  E1–E16).

## Assumptions

- Frontend-only; `DataStore`, `Node`, IndexedDB engine, upload, viewer, search,
  rename, delete logic are unchanged in behavior.
- PDF-preview / viewer changes are explicitly out of scope for this feature.
- PDF-only file support still holds; the type badge is future-proofed but adds no
  new file types.
- `react-router` (react-router-dom, current major) is the router; a lightweight
  `BrowserRouter` + `useParams`/`useNavigate` approach is expected (no heavy data
  router required), but the exact API is a Dev/plan decision.
- Deployment is Vercel; a SPA rewrite (`vercel.json` or equivalent) is added so
  deep links resolve on refresh.
- Search remains state-based in this feature; `?q=` URL sync is optional.

## Constitution Deviations *(must be reviewed)*

- **New dependency — `react-router`**: The MVP constitution/assumptions state
  navigation is "state-based, no router" and "dependencies are earned". US3
  deliberately overrides this because URL-addressable folders, Back/Forward, and
  deep-linking are explicitly required and cannot be met without history
  integration. This is the minimal library that meets the requirement and is
  flagged here per Governance. If the operator prefers avoiding the dependency,
  US3 can be descoped independently of US1/US2.
