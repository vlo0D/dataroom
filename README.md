# Data Room MVP

A browser-based data room SPA — organize PDF files in folders, view them in-app, search by name. No server, no auth. Built as a take-home project.

## Setup & Run

**Requirements**: Node.js 20+

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build → dist/
npm run lint      # oxlint
```

## Design Decisions

### Storage: IndexedDB behind a contract

All data (folder/file metadata + PDF blobs) lives in the browser's IndexedDB, accessed exclusively through the `DataStore` interface (`src/lib/storage.ts`). Components never touch IndexedDB directly. Swapping the backend (e.g. to a remote API or in-memory mock) requires changing only the singleton in `src/lib/store.ts`.

### Navigation: URL-based via react-router

The open folder is reflected in the URL (`/` = root, `/folders/:id` = subfolder), derived from `useParams()` in `AppContent`. Clicking a folder, following a breadcrumb, or clicking a search result all call `useNavigate()`, which writes to browser history. This gives browser Back/Forward and deep-linking for free.

`react-router-dom` was added deliberately — state-based navigation cannot provide URL-addressable folders or Back/Forward without reinventing the router. `vercel.json` adds a SPA rewrite so deep-link refreshes are served `index.html` instead of 404ing. Deep-link resolution handles invalid or file IDs by redirecting to the nearest existing ancestor (or root) with a toast; a loading state is held until the store resolves to avoid premature redirects on cold start.

### Duplicate name policy (deliberate split)

- **Folders / typed names**: blocked with inline validation. Creating or renaming a folder to a name that already exists in the same parent is rejected with an error message. The user is making an intentional choice and should be informed.
- **Uploaded files**: auto-deduped silently with a numeric suffix (`report.pdf` → `report (1).pdf`). File names come from the OS, not from the user's typing, so silently keeping both is the least-surprising behavior. A toast reports the applied name if it was changed.

### PDF extension on rename

Renaming a file strips `.pdf` from the input field (so the user edits just the base name) and re-appends `.pdf` on save. The extension cannot be removed — files are always `.pdf`.

### PDF viewing: native iframe

PDFs open in a full-window `<Dialog>` with a native `<iframe src={objectURL}>`. An object URL is created when the viewer opens and revoked on close to avoid memory leaks. `react-pdf` was not adopted — the native approach requires zero additional dependencies and handles all MVP needs.

### Drag-and-drop: app-wide overlay

A single window-level listener (`UploadDropzone`) handles drag events globally. Only files dragged in are recognized; other drag operations are ignored.

### State machine (no boolean soup)

All list views use an explicit `status: 'idle' | 'loading' | 'ready' | 'error'` union. The loading skeleton appears before data arrives, preventing an "empty state flash" on load.

### Delete safety (E7)

When a node is deleted, the app checks whether the current folder or any of its ancestors was deleted. If so, it navigates to the nearest surviving ancestor (falling back to root).

## Known Limitations

- **No pagination / virtualization** — folders with thousands of items may slow the UI. The take-home scope is modest; adding a virtual list is a clear follow-up.
- **Single Data Room** — the root (`parentId === null`) is the one data room. Multi-room support would require a top-level entity and auth.
- **PDF only** — non-PDF files are rejected at upload time (validated by extension + MIME type).
- **No automated tests** — validation is manual end-to-end. Unit tests for pure helpers (`lib/file.ts`, `lib/tree.ts`) and integration tests via a mock `DataStore` are the obvious next additions.
- **Local storage only** — data lives in the browser's IndexedDB; clearing browser data wipes everything.
