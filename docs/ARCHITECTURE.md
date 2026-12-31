# Architecture

The Manifest V3 worker configures action clicks. Chrome loads the packaged index.html in a side panel. No extension code runs on marketplace pages. Vite bundles React, Tailwind and local assets.

App owns navigation, optimistic updates and a FIFO promise queue. Form changes submit explicit field patches. Components never perform storage I/O. The editor buffer and explicit gig save are separate. Saving a gig and clearing the buffer use one patch.

- lib/evidence.ts defines observational records. lib/research.ts owns CSV validation, rates and keyword calculations. features/seo-analyzer/checks.ts scores drafts. These modules run without React or Chrome.
- lib/workspace.ts validates snapshots, migrates earlier formats and performs three-way merges. lib/storage.ts provides the locked browser adapter. chrome.storage.local and preview localStorage have distinct origins and stores.
- Each writer acquires the same origin Web Lock before reading, validating, merging and replacing one key. Unrelated fields keep their latest values. Gigs and observations merge by ID, collections by name and bookmarks by keyword. A competing edit to the same record, optimizer buffer or dataset fails explicitly. A restored workspace gets a fresh epoch so existing tabs cannot overwrite it.
- Readers refresh at load and after their own committed writes. No live subscription exists. Keep one active editor. A conflict or quota error pauses writes. Export the in-memory copy before reloading. Compare it with a fresh backup manually.

Whole snapshots keep migration atomic at one key but make every edit proportional to workspace size. Web Locks coordinate participating same-origin contexts only. Close older extension versions first.
