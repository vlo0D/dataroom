# Feature Specification: Data Room MVP

**Feature Branch**: `dataroom-mvp`

**Created**: 2026-07-06

**Status**: Draft

**Input**: Take-home task — "Build a Data Room Software MVP: a frontend SPA (like
Google Drive / Dropbox / Box) where a Data Room is the top-level drive. Create
Datarooms and upload files; folder & file CRUD; PDF viewing; mocked storage;
must work end to end. Optimize in order: (1) UX & functionality, (2) design &
polish, (3) code quality."

## Overview

A single-page **Data Room** application. The Data Room is the top-level drive:
the user browses a tree of folders and PDF files, creates and nests folders,
uploads and views PDFs, renames and deletes anything, and searches by name.
All data (metadata + file blobs) lives in the browser via IndexedDB behind a
backend-agnostic `DataStore`. There is no auth and no server.

This spec builds on an already-verified scaffold (Vite + React 19 + TS +
Tailwind v4 + shadcn/ui; `DataStore` interface + `IndexedDbStore`
implementation; `Node` model). See `## Existing Foundation`. This spec covers
the **UI layer** and the end-to-end flows on top of that foundation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse folders & files (Priority: P1)

As a user, I open the Data Room and see its top-level contents. I click into a
folder to see its nested folders and files, and I can navigate back up via
breadcrumbs. This is the backbone every other action hangs off.

**Why this priority**: Navigation is the spine of a drive. Without it, nothing
else is reachable or demonstrable. It is the smallest slice that is already a
recognizable product.

**Independent Test**: With folders/files seeded in the store, load the app, see
root contents, click into a nested folder, confirm its children render, and use
breadcrumbs to return to root — all without any create/upload/delete features.

**Acceptance Scenarios**:

1. **Given** an empty Data Room, **When** the app loads, **Then** the root shows
   a clear empty state ("This data room is empty") with the primary actions
   (New folder, Upload) visible.
2. **Given** folders and files exist at root, **When** the app loads, **Then**
   they render with folders first, then files, each sorted alphabetically, each
   showing an icon and name (files also show size).
3. **Given** a folder with nested contents, **When** the user clicks it, **Then**
   the view shows that folder's children and the breadcrumb appends the folder
   name.
4. **Given** the user is inside a nested folder, **When** they click an ancestor
   breadcrumb (or the "Data Room" root crumb), **Then** the view navigates to
   that ancestor.
5. **Given** the store is still loading, **When** the view renders, **Then** a
   loading state (skeleton/placeholder) is shown, not a flash of "empty".
6. **Given** a read from the store fails, **When** the view renders, **Then** an
   error state with a retry action is shown.

---

### User Story 2 - Create & organize folders (Priority: P1)

As a user, I create a new folder in the current location, create folders nested
inside other folders, rename folders, and delete a folder together with
everything inside it (recursively, after confirming).

**Why this priority**: "Create a Dataroom / nest folders" is a core stated
requirement and, with US1, delivers the organizational half of the MVP.

**Independent Test**: From any folder, create a subfolder, rename it, nest a
folder inside it, then delete the parent and confirm both it and its child
disappear from the view and the store.

**Acceptance Scenarios**:

1. **Given** the current folder, **When** the user clicks "New folder", enters a
   name, and confirms, **Then** the folder appears in the current view and is
   persisted.
2. **Given** a folder exists, **When** the user renames it to a new valid name,
   **Then** the new name is shown and persisted.
3. **Given** a folder with nested folders/files, **When** the user deletes it and
   confirms, **Then** the folder and all descendants (nodes + file blobs) are
   removed from view and store.
4. **Given** the create/rename dialog is open, **When** the name is empty or
   only whitespace, **Then** the confirm action is disabled with inline guidance.
5. **Given** a sibling with the same name (case-insensitive) already exists,
   **When** the user tries to create/rename to that name, **Then** confirm is
   blocked with an inline message ("A folder named 'X' already exists here").

---

### User Story 3 - Upload, view & manage PDF files (Priority: P1)

As a user, I upload PDF files into the current folder (via a button or by
dragging them onto the window), open a file to view the PDF in the app, rename
files, and delete files.

**Why this priority**: "Upload a file (PDF) and view it" is a core stated
requirement. Together with US1+US2 it completes the full CRUD MVP.

**Independent Test**: Upload a PDF into a folder, see it listed with its size,
click it to view the rendered PDF, rename it, then delete it and confirm it is
gone.

**Acceptance Scenarios**:

1. **Given** the current folder, **When** the user selects one or more PDF files
   via the Upload button, **Then** each is stored and appears in the view with
   its name and size.
2. **Given** the user drags PDF files anywhere onto the app window, **When** they
   drop, **Then** a drop overlay confirms the target and the files upload into
   the current folder.
3. **Given** the user selects/drops a non-PDF file, **When** the upload is
   attempted, **Then** that file is rejected with a clear message and no node is
   created; any valid PDFs in the same batch still upload.
4. **Given** a stored PDF, **When** the user clicks it, **Then** an in-app viewer
   opens and renders the PDF (native browser render via object URL).
5. **Given** a file exists, **When** the user renames it, **Then** the new name
   is shown and persisted (extension handling per Assumptions).
6. **Given** a file exists, **When** the user deletes it and confirms, **Then**
   the node and its blob are removed.
7. **Given** an upload is in progress, **When** the store write is pending,
   **Then** progress/pending feedback is shown and the app stays responsive.

---

### User Story 4 - Search by name (Priority: P2) — extra credit (in scope)

As a user, I type into a search box and see all folders and files whose names
match, across the whole Data Room, so I can jump to something without browsing.

**Why this priority**: Explicitly in-scope extra credit; cheap (store already
exposes `searchByName`) and high perceived value. Not required for the core MVP,
hence P2.

**Independent Test**: With items scattered across nested folders, type a query,
see matching folders/files listed with their location, clear the query, and
return to normal browsing.

**Acceptance Scenarios**:

1. **Given** items exist, **When** the user types a query, **Then** matching
   nodes (case-insensitive substring on name) are listed, debounced as they type.
2. **Given** a query with no matches, **When** results resolve, **Then** a "No
   results for 'X'" empty state is shown.
3. **Given** search results, **When** the user clears the query (or clears the
   field), **Then** the app returns to the current folder view.
4. **Given** a search result, **When** the user clicks a folder result, **Then**
   the app navigates into it; clicking a file result opens the PDF viewer.

---

### Edge Cases

Each row states the situation and the intended UX resolution. This section is a
primary grading target.

| # | Situation | Intended UX resolution |
|---|-----------|------------------------|
| E1 | Duplicate folder name on **create/rename** (same parent, case-insensitive) | Block with inline validation ("A folder named 'X' already exists here"); confirm disabled. Explicit user intent → inform, don't guess. |
| E2 | Duplicate **file** name on upload (same parent) | Do **not** block. Auto-dedupe the display name with a numeric suffix (`report.pdf` → `report (1).pdf`, `report (2).pdf`). The file name is not something the user typed inline, so silently keep both rather than reject the upload. Surface the applied name in the success toast. |
| E3 | Empty / whitespace-only name in create/rename | Trim; if empty, disable confirm with hint. Never persist an empty name. |
| E4 | Non-PDF file selected or dropped | Reject that file with a toast ("Only PDF files are supported"); valid PDFs in the same batch still upload. Validate by extension **and** MIME (`application/pdf`). |
| E5 | Empty folder opened | Show a folder-scoped empty state ("This folder is empty") with New folder / Upload actions. |
| E6 | Empty Data Room (root) on first run | Welcoming root empty state; primary actions prominent. |
| E7 | Deleting the folder the user is currently viewing (e.g. from search or ancestor action) | After delete, if the current folder no longer exists, navigate to the nearest surviving ancestor (root at worst) so the user is never stranded on a dead view. |
| E8 | Deep nesting (many levels) | Navigation always works; breadcrumb collapses middle crumbs (e.g. `Data Room / … / Parent / Current`) with the tail always visible. |
| E9 | Long file/folder names | Truncate with ellipsis in cards/rows; full name available via `title`/tooltip and in the rename dialog. |
| E10 | Large PDF upload | Show pending/progress feedback; keep UI responsive (async store write). No artificial size cap in MVP, but the pending state must appear immediately. |
| E11 | PDF blob missing/corrupt when opening viewer | Viewer shows an error state ("Couldn't load this file") with a close action instead of a blank frame. |
| E12 | Rapid/duplicate actions (double-click create, spam upload) | Confirm buttons disable while the operation is in flight to avoid duplicate nodes. |
| E13 | Delete confirmation | Destructive actions require an explicit confirm dialog that names the target and warns about recursive deletion for non-empty folders ("This will also delete N items inside"). |
| E14 | Search query cleared mid-typing / trailing whitespace | Empty/whitespace query returns to folder view (no empty result flash); queries are trimmed. |
| E15 | Store read/write error mid-session | Fail the specific action with a toast and leave prior state intact; list views offer retry. Never crash to a blank screen. |
| E16 | Object URL lifecycle | Create the object URL when the viewer opens and revoke it on close to avoid leaks. |

## Requirements *(mandatory)*

### Functional Requirements

**Folders**
- **FR-001**: Users MUST be able to create a folder in the currently viewed
  location (including at the root).
- **FR-002**: Users MUST be able to create folders nested inside other folders
  (unbounded depth).
- **FR-003**: Users MUST be able to view a folder's contents — both nested
  folders and files — and navigate into subfolders and back via breadcrumbs.
- **FR-004**: Users MUST be able to rename a folder.
- **FR-005**: Users MUST be able to delete a folder; deletion MUST recursively
  remove all nested folders and files (nodes and blobs).

**Files**
- **FR-006**: Users MUST be able to upload PDF files into the current folder via
  a button (multi-select allowed) and via drag-and-drop onto the app.
- **FR-007**: The system MUST accept only PDF files, rejecting others with clear
  feedback and without creating a node.
- **FR-008**: Users MUST be able to view an uploaded PDF rendered inside the app.
- **FR-009**: Users MUST be able to rename a file.
- **FR-010**: Users MUST be able to delete a file (node + blob).

**Search (extra credit, in scope)**
- **FR-011**: Users MUST be able to search folders and files by name
  (case-insensitive substring) across the whole Data Room, with results
  navigable (folder → open, file → view).

**Cross-cutting UX**
- **FR-012**: The system MUST distinguish and render loading, empty, error, and
  populated states for list/browse views.
- **FR-013**: The system MUST prevent duplicate folder names within the same
  parent (E1) and MUST auto-dedupe duplicate file names within the same parent
  (E2).
- **FR-014**: Destructive actions (delete) MUST require explicit confirmation
  that names the target and warns when the folder is non-empty.
- **FR-015**: The system MUST NOT display controls for unimplemented
  capabilities (Constitution II).
- **FR-016**: All persistence MUST go through the `DataStore` interface;
  components MUST NOT access IndexedDB directly (Constitution III).
- **FR-017**: After deleting the currently viewed folder, the app MUST navigate
  to the nearest surviving ancestor (E7).

### Key Entities

- **Node** *(existing, `src/types/index.ts`)*: a single tree entry. Fields:
  `id`, `name`, `type` (`'folder' | 'file'`), `parentId` (`null` at root),
  `createdAt`, `updatedAt`, and for files `size`, `mime`, `blobKey`. Folders and
  files share this shape; file-only fields are optional.
- **Data Room**: the conceptual top-level drive = the set of nodes with
  `parentId === null` and everything beneath them. There is a single Data Room
  in the MVP (the root).
- **File blob**: the raw PDF bytes, stored in a separate blobs store keyed by
  `blobKey`, resolved for viewing via `getFileBlob`.
- **Breadcrumb path**: the ordered chain of ancestor folders from root to the
  current folder, derived by walking `parentId`.

## Existing Foundation *(already built & verified — build on, do not redo)*

- Vite + React 19 + TypeScript; Tailwind v4 via `@tailwindcss/vite` (no
  `tailwind.config.js`); path alias `@/*` → `src/*`.
- shadcn/ui initialized (`components.json`, radix-nova preset, lucide); base
  components present: `button`, `dialog`, `input` in `src/components/ui/`.
- `src/types/index.ts` — the `Node` model (above).
- `src/lib/storage.ts` — `DataStore` interface: `listChildren(parentId)`,
  `getNode(id)`, `createFolder(name, parentId)`, `uploadFile(file, parentId)`,
  `rename(id, name)`, `remove(id)` *(recursive)*, `getFileBlob(blobKey)`,
  `searchByName(query)`.
- `src/lib/indexeddb-store.ts` — `IndexedDbStore` via `idb`: nodes store +
  `byParent` index + blobs store; atomic upload (blob + node in one tx);
  recursive delete of nested nodes and blobs; case-insensitive name search;
  results sorted folders-first then name. Root listing scans+filters because
  IndexedDB skips `null` indexed keys.
- `src/lib/store.ts` — app-wide singleton `store: DataStore = new IndexedDbStore()`.
- `src/hooks/use-data-store.ts` — `useDataStore()` returns the singleton.
- `src/App.tsx` — a temporary plumbing harness that proves the store works; it
  is **replaced** by the real UI in this feature.
- `npm run build` passes, dev server serves 200, `npm run lint` is clean.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can create a folder, nest a folder inside it, upload a
  PDF, and open that PDF to read it — with no instructions — in under 2 minutes.
- **SC-002**: All six core functional flows (folder create / nest / view /
  rename / delete-recursive; file upload / view / rename / delete) work end to
  end against the persisted store, and survive a page reload.
- **SC-003**: Every edge case E1–E16 has a visible, non-crashing UX resolution
  matching the table above.
- **SC-004**: No control is shown for any capability that is not fully
  implemented (0 dead/disabled-forever affordances).
- **SC-005**: `npm run build` and `npm run lint` are clean; the app is deployed
  to a public Vercel URL that reproduces local behavior.
- **SC-006**: Searching by name returns correct matches across nested folders and
  results are navigable.

## Assumptions

- **Single user, single Data Room, local-only.** No auth, no sharing, no
  multi-tenant. The root (`parentId === null`) is the one Data Room. (Confirmed
  decision — auth/Firebase explicitly out of scope.)
- **PDF-only** for files, per the task ("PDF only for now").
- **PDF rendering** uses the browser-native viewer via an `<iframe>` + object
  URL first; `react-pdf` is adopted only if the native approach proves
  insufficient (e.g. for search-in-content, which is out of scope).
- **File-name extension on rename**: renaming a file edits the display name; the
  `.pdf` extension is preserved/reapplied so files remain recognizable. (Dev to
  choose the least-surprising behavior; documented in README.)
- **Duplicate-name policy** differs by intent: folders/typed names are blocked
  (E1), uploaded file names are auto-deduped (E2). This is a deliberate,
  documented UX decision.
- **Navigation is state-based** (current folder id in app state), not URL-routed;
  a router is not added unless a clear need appears. Deep-linking to a folder/file
  is out of scope for the MVP.
- **No pagination / virtualization** in the MVP; folder sizes are assumed modest
  for a take-home. Called out as a known scaling limit in the README.
- **Search matches names only**, not file contents (content search is out of
  scope).
