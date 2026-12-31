# Architecture

The Manifest V3 worker configures action clicks. Chrome loads the packaged index.html in a side panel. User-triggered visible review and Quick View run in the granted tab. Vite bundles React, Tailwind and local assets.

App owns navigation, optimistic updates and a FIFO promise queue. Form changes submit explicit field patches. Components never perform storage I/O. The editor buffer and explicit gig save are separate. Saving a gig and clearing the buffer use one patch.

- lib/evidence.ts defines observational records. lib/research.ts owns CSV validation, rates and keyword calculations. features/seo-analyzer/checks.ts scores drafts. These modules run without React or Chrome.
- lib/workspace.ts validates snapshots, migrates earlier formats and performs three-way merges. lib/storage.ts provides the locked browser adapter. chrome.storage.local and preview localStorage have distinct origins and stores.
- Each writer acquires the same origin Web Lock before reading, validating, merging and replacing one key. Unrelated fields keep their latest values. Gigs and observations merge by ID, collections by name and bookmarks by keyword. A competing edit to the same record, optimizer buffer or dataset fails explicitly. A restored workspace gets a fresh epoch so existing tabs cannot overwrite it.
- Readers also refresh after storage notifications, waiting for queued writes and ignoring stale responses. Keep one active editor. A conflict or quota error pauses writes. Export the in-memory copy before reloading. Compare it with a fresh backup manually.

Whole snapshots keep migration atomic at one key but make every edit proportional to workspace size. Web Locks coordinate participating same-origin contexts only. Close older extension versions first.

## Marketplace research

The market feature is isolated in src/features/market. model.ts defines records and the interchange envelope. provider.ts exposes typed read operations. The manual adapter constructs a snapshot from a reviewed form. The selection adapter pre-fills that form using labelled text or inert template text. The authorized adapter validates an entire session before it can be added. Only the form or explicit import writes records. No provider fetches remote content.

engine.ts implements normalized identity, latest listing selection, coverage, quantiles, term analysis and matched session deltas without React, browser APIs or storage. App shares the selected session across views. Workspace.tsx controls sorting. Capture.tsx handles review and entry. Indicators.tsx presents denominators, uncertainty and historical changes. The existing Competitors view retains its overview and feeds optional manual observations into Capture.

Schema 4 adds sessions as a mergeable collection keyed by session ID. Two concurrent edits to one session trigger conflict handling. Chrome local-area notifications and web storage events cause locked refreshes. A sequence check prevents stale loads overwriting later local actions. Invalid shared storage pauses affected writers until explicitly reloaded.

Context.tsx owns temporary URL review and display state. page.ts classifies supported routes. quick.ts maps latest observations to text and supplies a self-contained isolated-world renderer. It places badges after matching articles or the gig heading. It removes its own nodes on disable, navigation or timeout. There is no always-on content script. Dashboard, Keywords, Opportunities and Competitors share the market engine. Read-only demo mode is in React memory and never passed to an engine.

0.4.2 adds optional HTTPS Fiverr grants. While connected, tab changes refresh URL context only. Explicit connection or review serializes inspectVisible into the top frame. parseVisible validates one listing through the shared snapshot validator with page provenance. Blank scopes use the reserved Unspecified label excluded from scoped comparisons. Hidden badge fields use a device-local preference outside the workspace.

The 0.4.3 service worker checks the local autoBadges preference and optional HTTPS grant before injecting public/auto.js into top-frame search pages. A per-tab guard prevents duplicate activation. A throttled mutation observer and scroll listener refresh the display. The isolated script reads only local display flags, never the research workspace. It returns no listing information. Disabling removes its nodes and listeners. The package includes the script as a separate verified asset.

0.4.4 adds an optional local savedOverlay preference. The service worker validates the sender and search route and returns a reduced index of public-path matches from Fiverr sessions when both overlay options are enabled. The isolated display reconciles missing fields separately from on-card evidence. Workspace edits refresh the index. No tab text is sent to the worker. The index is never written to storage.

## Shared observations in 0.4.5

reader.ts contains the self-contained inspectVisible DOM reader and the pure normalizeCard function returning a Gig. Chrome serializes the reader for a single explicit review. Automatic mode calls it for one visible card at a time with a supplied element and skips result labels. The panel wraps the validated Gig in an attributed snapshot only after review. Auto mode remains display-only. The Vite build plugin creates a self-contained classic auto.js from src/features/market/auto.js and the same reader. It watches dependencies for rebuilds. No duplicate copy in public is needed.

Only badge formatting differs. Automatic chips use displayed field labels and dated saved fallback. Reviewed badges use snapshot source and observation time. The dashboard and competitor panels consume saved latest records. The engine takes an optional clock value for repeatable freshness tests.

metrics.ts validates local CSV batches before session creation. The background worker projects the newest known value independently for each allowed saved field per Fiverr gig path. auto.js groups these by evidence label and prefers visible values. Historical presence never populates a live status badge.

## Search research in 0.4.6

SearchBatch.tsx runs inspectVisible in batch mode only on a user action. search.ts validates the search URL and snapshots through the same page provider as single reviews. It combines successive viewports by listing identity and joins optional local evidence before filtering and sorting. The market engine computes preview statistics before persistence. Confirmation uses the existing workspace update and selection path. The automatic script separately counts distinct normalized tags per visible listing in memory. No credentials, navigation automation, remote provider or new permissions.

0.4.7 adds opt-in recognition of a visible annotation row inside one listing layout. The shared reader checks displayed symbols and hover labels. applyNotes fills missing values without overwriting native card fields. The automatic renderer and explicit review provider use the same logic. No additional host access, inter-extension messages or remote fetches are required.

## Independent observations in 0.5.0

VisitResearch listens for tab changes only during an explicitly enabled Dashboard session. It checks the active URL, tab visibility, canonical path and navigation generation. The injected reader uses rendered gig evidence with annotations disabled. visits.ts validates the result and retains public identity, timestamps and four optional fields in React memory. A frame-zero extension port supplies an isolated active search script with the temporary index. A port disconnect removes temporary values. Visible card values take precedence, then the newest known value per field from visits or enabled saved observations. SearchBatch uses the same prior-evidence policy and retains original dates on confirmation. Existing CSV import, workspace versions and backups remain compatible.
